/**
 * Runs the tests of the Angular libraries on the React packages.
 *
 * A test file is taken as it is. What changes is what it imports: a file with Angular in it gives
 * stand-ins instead of its classes, made from what the class declares (selector, inputs, outputs) and
 * tied to the React item of the same name; `@angular/*` gives the few pieces a test needs. The
 * templates of the tests are painted by React in `template.tsx`.
 *
 * Whatever cannot be told from the names goes in the `bench.tsx` of each package.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import ts from 'typescript';
import { reactNames } from '../api-check.mjs';
import { parityOf } from '../parity.mjs';
import { shared } from '../shared.mjs';

const here = import.meta.dirname;
const tools = path.dirname(here);
const projects = fs.realpathSync(path.join(tools, '../projects'));
const VIRTUAL = '\0bench:';
const SHEET = '\0bench-sheet:';
/** A test that looks at the styles of the page. Parsing them takes time, so the rest go without. */
const READS_TEXT = /querySelectorAll\('style'\)|\bstyleSheets\b/;
/** A test that takes the styles from the compiled definition of a component. */
const READS_COMPILED = /ɵcmp\b[^;]*\bstyles\b/;
const READS_STYLES = /querySelectorAll\('style'\)|\bstyleSheets\b|\bgetComputedStyle\b/;
/** Name of a class whose match in React paints nothing, to see that its tests notice. */
const BREAK = process.env.BREAK;
const ANGULAR = {
	'@angular/core': 'core.ts',
	'@angular/core/testing': 'testing.tsx',
	'@angular/platform-browser': 'browser.ts',
	'@angular/platform-browser/animations': 'browser.ts',
	'@angular/platform-browser/animations/async': 'browser.ts',
	'@angular/common': 'common.ts',
	'@angular/common/http': 'http.ts',
	'@angular/common/http/testing': 'http.ts',
	'@angular/common/testing': 'router.ts',
	'@angular/forms': 'forms.ts',
	'@angular/router': 'router.ts',
	'@angular/router/testing': 'router.ts'
};

const libOf = (file) => path.relative(projects, file).split(path.sep)[0];
const isIn = (file) => file?.startsWith(projects + path.sep);
/** What the tests of a library share: components to mount and tools, which are not part of the library. */
const isOfTests = (file) => file?.includes(`${path.sep}testing${path.sep}`);
const parsed = new Map();
const parse = (file) => {
	if (!parsed.has(file))
		parsed.set(file, ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true));
	return parsed.get(file);
};
const entryOf = (lib) =>
	['src/public-api.ts', 'src/public_api.ts', 'src/index.ts']
		.map((f) => path.join(projects, lib, f))
		.find((f) => fs.existsSync(f));

function target(importer, from) {
	const lib = /^ng-hub-ui-([\w-]+)$/.exec(from)?.[1];
	if (lib) return entryOf(lib) ?? null;
	if (!from.startsWith('.')) return null;
	const base = path.resolve(path.dirname(importer), from);
	return [`${base}.ts`, path.join(base, 'index.ts'), base].find((f) => fs.existsSync(f) && fs.statSync(f).isFile()) ?? null;
}

const decorators = (node) => (ts.canHaveDecorators(node) ? (ts.getDecorators(node) ?? []) : []);
const decoratorOf = (node, names) =>
	decorators(node)
		.map((d) => d.expression)
		.find((e) => ts.isCallExpression(e) && names.includes(e.expression.getText()));
const KINDS = { Component: 'component', Directive: 'directive', Pipe: 'pipe', Injectable: 'service', NgModule: 'module' };

/** `Map name → [file, node]` of everything a file exports, through the files it passes on. */
const exported = new Map();
function exportsOf(file) {
	if (exported.has(file)) return exported.get(file);
	const names = new Map();
	exported.set(file, names);
	const source = parse(file);
	source.forEachChild((node) => {
		if (ts.isExportDeclaration(node) && node.moduleSpecifier) {
			const next = target(file, node.moduleSpecifier.text);
			if (!next) return;
			const from = exportsOf(next);
			if (!node.exportClause) from.forEach((value, name) => names.set(name, value));
			else if (ts.isNamedExports(node.exportClause))
				for (const e of node.exportClause.elements) {
					const found = from.get((e.propertyName ?? e.name).text);
					if (found) names.set(e.name.text, found);
				}
		} else if (node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) {
			if (ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)) return;
			const own = ts.isVariableStatement(node)
				? node.declarationList.declarations.map((d) => d.name.getText())
				: node.name
					? [node.name.text]
					: [];
			own.forEach((name) => names.set(name, [file, node]));
		}
	});
	return names;
}

const loads = new Map();
/** Whether a file needs Angular to run, by itself or through what it loads. */
function hasAngular(file, stack = []) {
	if (loads.has(file)) return loads.get(file);
	if (stack.includes(file)) return false;
	const source = parse(file);
	const used = new Set();
	const visit = (node) => {
		if (
			ts.isImportDeclaration(node) ||
			ts.isTypeNode(node) ||
			ts.isInterfaceDeclaration(node) ||
			ts.isTypeAliasDeclaration(node)
		)
			return;
		if (ts.isIdentifier(node)) used.add(node.text);
		node.forEachChild(visit);
	};
	visit(source);
	let found = false;
	source.forEachChild((node) => {
		if (found || !(ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) || !node.moduleSpecifier) return;
		const clause = node.importClause;
		if (clause?.isTypeOnly || node.isTypeOnly) return;
		if (
			clause?.namedBindings &&
			ts.isNamedImports(clause.namedBindings) &&
			!clause.namedBindings.elements.some((e) => !e.isTypeOnly && used.has(e.name.text))
		)
			return;
		const from = node.moduleSpecifier.text;
		const next = target(file, from);
		found = from.startsWith('@angular') || Boolean(next && hasAngular(next, [...stack, file]));
	});
	if (!stack.length || found) loads.set(file, found);
	return found;
}

const literal = (node) => {
	if (!node) return undefined;
	if (ts.isStringLiteralLike(node)) return node.text;
	if (ts.isNumericLiteral(node)) return Number(node.text);
	if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
	if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
	if (node.kind === ts.SyntaxKind.NullKeyword) return null;
	if (ts.isAsExpression(node)) return literal(node.expression);
	return undefined;
};
const property = (object, name) =>
	object && ts.isObjectLiteralExpression(object)
		? object.properties.find((p) => ts.isPropertyAssignment(p) && p.name.getText() === name)?.initializer
		: undefined;

/** What a class says of itself: selector, inputs, outputs and the rest of its members, those it inherits too. */
function describeClass(file, node) {
	const info = { inputs: {}, outputs: {}, signals: [], methods: [], fields: [] };
	const base = node.heritageClauses?.find((h) => h.token === ts.SyntaxKind.ExtendsKeyword)?.types[0]?.expression;
	if (base && ts.isIdentifier(base)) {
		const found = findClass(file, base.text);
		if (found) Object.assign(info, describeClass(...found));
	}
	for (const [name, kind] of Object.entries(KINDS)) {
		const call = decoratorOf(node, [name]);
		if (!call) continue;
		info.kind = kind;
		info.selector = literal(property(call.arguments[0], 'selector')) ?? info.selector;
		info.exportAs = literal(property(call.arguments[0], 'exportAs')) ?? info.exportAs;
		info.pipe = literal(property(call.arguments[0], 'name'));
		info.host = property(call.arguments[0], 'host') ? true : info.host;
	}
	for (const m of node.members) {
		const name = m.name?.getText();
		if (!name || name.startsWith('#')) continue;
		const init = ts.isPropertyDeclaration(m) ? m.initializer : undefined;
		const call = init && ts.isCallExpression(init) ? init : null;
		const made = call?.expression.getText().replace(/\.required$/, '');
		const inputCall = decoratorOf(m, ['Input']);
		const outputCall = decoratorOf(m, ['Output']);
		if (made === 'input' || made === 'model') {
			const required = call.expression.getText().endsWith('.required');
			const options = call.arguments[required ? 0 : 1];
			const alias = literal(property(options, 'alias')) ?? name;
			info.inputs[name] = {
				alias,
				required,
				model: made === 'model',
				transform: property(options, 'transform')?.getText(),
				initial: required ? undefined : literal(call.arguments[0])
			};
			if (made === 'model') info.outputs[`${name}Change`] = `${alias}Change`;
		} else if (inputCall) {
			const given = inputCall.arguments[0];
			info.inputs[name] = {
				alias: literal(given) ?? literal(property(given, 'alias')) ?? name,
				plain: true,
				transform: property(given, 'transform')?.getText(),
				initial: literal(init)
			};
		} else if (made === 'output' || made === 'outputFromObservable' || outputCall)
			info.outputs[name] = literal(outputCall?.arguments[0]) ?? literal(property(call?.arguments[0], 'alias')) ?? name;
		else if (made === 'linkedSignal' && info.inputs[/^\(\) => this\.(\w+)\(\)$/.exec(call.arguments[0].getText())?.[1]])
			/* The input is `_name`, and this is the name that everybody uses for it. */
			info.inputs[name] = Object.assign(info.inputs[`_${name}`], { linked: true });
		else if (
			[
				'signal',
				'computed',
				'linkedSignal',
				'viewChild',
				'contentChild',
				'contentChildren',
				'viewChildren',
				'toSignal'
			].includes(made)
		)
			info.signals.push(name);
		else if (call && /\.asReadonly$/.test(made)) info.signals.push(name);
		else if (ts.isMethodDeclaration(m)) info.methods.push(name);
		else info.fields.push(name);
	}
	return info;
}
function findClass(file, name) {
	const source = parse(file);
	let found = null;
	source.forEachChild((node) => {
		if (ts.isClassDeclaration(node) && node.name?.text === name) found = [file, node];
		else if (!found && ts.isImportDeclaration(node) && node.importClause?.namedBindings) {
			const bindings = node.importClause.namedBindings;
			const one = ts.isNamedImports(bindings) && bindings.elements.find((e) => e.name.text === name);
			const next = one && target(file, node.moduleSpecifier.text);
			if (next) found = exportsOf(next).get((one.propertyName ?? one.name).text) ?? null;
		}
	});
	return found && ts.isClassDeclaration(found[1]) ? found : null;
}

const walk = (dir) =>
	fs
		.readdirSync(dir, { withFileTypes: true })
		.flatMap((e) =>
			e.isDirectory()
				? ['node_modules', 'schematics', 'dist'].includes(e.name)
					? []
					: walk(path.join(dir, e.name))
				: [path.join(dir, e.name)]
		);
const items = new Map();
/** The decorated classes of a library: the names they take in React depend on one another. */
function itemsOf(lib) {
	if (!items.has(lib))
		items.set(
			lib,
			[...exportsOf(entryOf(lib))].map(([name, [, node]]) => ({
				name,
				kind: ts.isClassDeclaration(node)
					? (Object.entries(KINDS).find(([d]) => decoratorOf(node, [d]))?.[1] ?? 'value')
					: 'value'
			}))
		);
	return items.get(lib);
}

/** The module a test gets instead of a file with Angular. */
function standInModule(file) {
	const lib = libOf(file);
	const glue = path.join(tools, lib, 'bench.tsx');
	const packed = fs.existsSync(path.join(tools, lib, 'src/index.ts'));
	const { exceptions } = parityOf(lib);
	const out = [
		/* A test may create a pipe or a service without asking for the test bed. */
		`import ${JSON.stringify(path.join(here, 'testing.tsx'))};`,
		`import { standIn, providerOf, choose } from ${JSON.stringify(path.join(here, 'stand-in.tsx'))};`,
		packed ? `import * as react from 'react-hub-ui-${lib}';` : 'const react = {};',
		fs.existsSync(glue) ? `import glue from ${JSON.stringify(glue)};` : 'const glue = {};'
	];
	const everything = `import * as all from ${JSON.stringify(VIRTUAL + entryOf(lib))};`;
	let real = false;
	for (const [name, [declared, node]] of exportsOf(file)) {
		if (declared !== file) {
			const from = hasAngular(declared) ? VIRTUAL + declared : declared;
			out.push(`export { ${node.name?.text ?? name} as ${name} } from ${JSON.stringify(from)};`);
			continue;
		}
		const kind = ts.isClassDeclaration(node) && Object.entries(KINDS).find(([d]) => decoratorOf(node, [d]))?.[1];
		if (kind) {
			const info = { ...describeClass(file, node), lib, name };
			info.kind = kind;
			const reason = exceptions[name];
			let names = reactNames({ name, kind, pipe: info.pipe }, itemsOf(lib));
			if (reason?.kind === 'covered-by') {
				info.coveredBy = reason.by;
				if (!reason.by.includes('.')) names = [reason.by];
			}
			/* An old name is the same thing as the one that took its place. */
			if (reason?.kind === 'alias-of') {
				const [from, current] = exportsOf(entryOf(lib)).get(reason.of);
				names = reactNames({ name: reason.of, kind, pipe: describeClass(from, current).pipe }, itemsOf(lib));
			}
			out.push(
				`export const ${name} = standIn(${JSON.stringify(info)}, ${JSON.stringify(names)}.map((n) => [n, ${name === BREAK ? '() => null' : 'react[n]'}]), glue[${JSON.stringify(name)}]${reason?.kind === 'alias-of' ? ` ?? glue[${JSON.stringify(reason.of)}]` : ''}, react${kind === 'module' ? ', () => all' : ''});`
			);
			if (kind === 'module' && !out.includes(everything)) out.unshift(everything);
		} else if (/^provide[A-Z]/.test(name)) {
			const [provider] = reactNames({ name, kind: 'value' }, []);
			out.push(
				`export const ${name} = providerOf(${JSON.stringify(name)}, react[${JSON.stringify(provider)}], glue[${JSON.stringify(name)}], react);`
			);
		} else {
			real = true;
			out.push(`export const ${name} = choose(${JSON.stringify(name)}, react, glue, real);`);
		}
	}
	if (real) out.push(`import * as real from ${JSON.stringify(`${file}?real`)};`);
	return out.join('\n');
}

/** The Angular tests that run on the bench: those of the libraries with a React package that do not run as they are. */
export function benchSpecs() {
	const alone = shared();
	return Object.keys(alone)
		.filter((lib) => fs.existsSync(path.join(tools, lib, 'src/index.ts')))
		.flatMap((lib) =>
			walk(path.join(projects, lib))
				.map((file) => path.relative(projects, file))
				.filter((file) => file.endsWith('.spec.ts') && !alone[lib].specs.includes(file))
		);
}

/**
 * The generated stylesheet of a package, made from the sources of this moment.
 *
 * @param isRead Whether the test looks for selectors in its text. Then it goes as it was written, without
 * the classes that stand for the attribute Angular adds, which only count for the browser.
 */
function sheetOf(lib, isRead) {
	const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-sheet-'));
	execFileSync(process.execPath, [path.join(tools, 'styles.mjs'), lib], {
		env: { ...process.env, OUT: folder, ...(isRead ? { WEIGHT: '0' } : {}) }
	});
	const file = path.join(folder, 'react', lib, 'styles.css');
	const css = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
	fs.rmSync(folder, { recursive: true });
	return css;
}

/** Vite plugin. It only touches what is asked for from the folder of the Angular libraries. */
export function angularBench() {
	return {
		name: 'hub-angular-bench',
		enforce: 'pre',
		resolveId(source, importer) {
			if (source.startsWith(VIRTUAL) || source.startsWith(SHEET)) return source;
			const from = importer?.startsWith(VIRTUAL) ? null : importer?.replace(/\?real$/, '');
			if (source.endsWith('?real')) return source;
			/* A test wants the Angular classes, which are stand-ins. Anybody else wants the code, and that is React's. */
			const sibling = /^ng-hub-ui-([\w-]+)$/.exec(source)?.[1];
			if (sibling && !from?.endsWith('.spec.ts') && !isOfTests(from)) return path.join(tools, sibling, 'src/index.ts');
			if (!isIn(from)) return null;
			if (source.startsWith('@angular/')) return ANGULAR[source] ? path.join(here, ANGULAR[source]) : null;
			const file = target(from, source);
			if (!file || !isIn(file) || file.endsWith('.spec.ts')) return null;
			if (isOfTests(file)) return file;
			return hasAngular(file) ? VIRTUAL + file : file;
		},
		load(id) {
			if (id.startsWith(SHEET)) {
				const [lib, isRead] = id.slice(SHEET.length).split('?');
				const css = JSON.stringify(sheetOf(lib, Boolean(isRead)));
				const from = JSON.stringify(path.join(here, 'stand-in.tsx'));
				if (isRead === 'compiled') return `import { compileWith } from ${from};\ncompileWith(${css});`;
				return `import { register } from ${JSON.stringify(path.join(here, 'sheet.ts'))};\nregister(${css});`;
			}
			if (id.startsWith(VIRTUAL)) return standInModule(id.slice(VIRTUAL.length));
			if (id.endsWith('?real')) return fs.readFileSync(id.slice(0, -5), 'utf8');
			return null;
		},
		transform(code, id) {
			if (!isIn(id) || !id.endsWith('.spec.ts')) return null;
			const sheets = [
				...(READS_STYLES.test(code) ? [READS_TEXT.test(code) ? '?read' : ''] : []),
				...(READS_COMPILED.test(code) ? ['?compiled'] : [])
			];
			if (!sheets.length) return null;
			return {
				code: [code, ...sheets.map((sheet) => `import ${JSON.stringify(SHEET + libOf(id) + sheet)};`)].join('\n'),
				map: null
			};
		}
	};
}
