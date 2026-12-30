/**
 * Proves that everything an Angular package offers has its match in the React one. Both sides are read
 * from the compiled types, which is what a user of the package gets.
 *
 * What React lacks on purpose is listed in the `parity.json` of its package (see `parity.mjs`).
 *
 * Usage: node react/api-check.mjs badges …          exit code 1 when something is missing
 *        node react/api-check.mjs --list badges …   what the React package has to offer, name by name
 *   ANGULAR_DIST=<folder>                           compiled Angular packages, `dist` by default
 */
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { parityOf, problemOf } from './parity.mjs';

const here = import.meta.dirname;
const dist = path.join(here, '../dist');
const angularDist = path.resolve(process.env.ANGULAR_DIST ?? dist);
const HOOKS = /^ng(On|Do|After)[A-Z]/;
/* Angular asks a form control for these. React gets `value` and its companions instead. */
const FORM_BRIDGE = [
	'writeValue',
	'registerOnChange',
	'registerOnTouched',
	'setDisabledState',
	'validate',
	'registerOnValidatorChange'
];
const FORM_PROPS = ['value', 'defaultValue', 'onValueChange', 'name', 'disabled'];
/* Public only because a template calls them, unless the documentation names them. */
const FOR_TEMPLATES = /^(on|handle|is|has|get|track|build|notify)[A-Z]|(Click|Clicked|Keydown|Enter|Leave)$/;
const capital = (text) => text[0].toUpperCase() + text.slice(1);
/** The prop of an output: `removed` is `onRemoved`, and one that already starts with `on` keeps its name. */
export const outputProp = (output) => (/^on[A-Z]/.test(output) ? output : `on${capital(output)}`);
const withHub = (text) => (text.startsWith('Hub') ? text : `Hub${text}`);
/** `hubTooltipPlacement` of `[hubTooltip]` is `placement` in a hook that already says it is a tooltip. */
export const shorten = (input, selector = '') => {
	const prefix = [...selector.matchAll(/\[([\w-]+)\]/g)].map((m) => m[1]).find((name) => input.startsWith(name));
	const rest = prefix && input.slice(prefix.length);
	return prefix === undefined ? input : rest ? rest[0].toLowerCase() + rest.slice(1) : '';
};

/**
 * The React names an Angular item may have; the first one is the usual one. When the short name is
 * taken in the same library, a component keeps its Angular name and a directive is always a hook.
 */
export function reactNames({ name, kind, pipe }, items) {
	if (kind === 'pipe') return [pipe];
	if (/^provide[A-Z]/.test(name)) return [`${withHub(name.slice(7))}Provider`];
	if (!['component', 'directive', 'service'].includes(kind)) return [name];
	const base = shortName(name);
	if (kind === 'service') return [`use${base}`];
	const taken = items.some(
		(i) =>
			i.name !== name &&
			(i.name === base || (kind === 'directive' && i.kind === 'component' && shortName(i.name) === base))
	);
	if (kind === 'component') return [taken ? name : base];
	return taken ? [`use${base}`] : [base, `use${base}`];
}
const shortName = (name) => withHub(name.replace(/(Component|Directive|Service)$/, ''));

/** Exported items of an Angular package, with the inputs, outputs and methods of its classes. */
export function angularSurface(lib) {
	const folder = path.join(angularDist, lib, 'types');
	const texts = ['README.md', 'FUNCTIONALITIES.md']
		.map((f) => path.join(here, '../projects', lib, f))
		.filter(fs.existsSync)
		.map((f) => fs.readFileSync(f, 'utf8'))
		.join('\n');
	const items = new Map();
	/* The `signals` entries speak the language of Angular Signal Forms, which has no React side. */
	for (const file of fs.readdirSync(folder).filter((f) => f.endsWith('.d.ts') && !f.endsWith('-signals.d.ts'))) {
		const source = ts.createSourceFile(
			file,
			fs.readFileSync(path.join(folder, file), 'utf8'),
			ts.ScriptTarget.Latest,
			true
		);
		/* The compiler renames what clashes, so the name inside the file may not be the public one. */
		const publicNames = new Map();
		source.forEachChild((n) => {
			if (ts.isExportDeclaration(n) && n.exportClause)
				n.exportClause.elements.forEach((e) => publicNames.set((e.propertyName ?? e.name).text, e.name.text));
		});
		const keys = (n) =>
			n && ts.isTypeLiteralNode(n)
				? n.members.map((m) => {
						const own = m.name.text ?? m.name.getText();
						if (m.type && ts.isTypeLiteralNode(m.type))
							return m.type.members.find((x) => /alias/.test(x.name.getText()))?.type?.literal?.text ?? own;
						return m.type?.literal?.text ?? own;
					})
				: [];
		source.forEachChild((n) => {
			const names = ts.isVariableStatement(n)
				? n.declarationList.declarations.map((d) => d.name.text)
				: n.name
					? [n.name.text]
					: [];
			for (const local of names.filter((x) => publicNames.has(x))) {
				const name = publicNames.get(local);
				if (name.startsWith('ɵ')) continue;
				const item = items.get(name) ?? { name, kind: 'type', inputs: [], outputs: [], methods: [], form: false };
				items.set(name, item);
				if (ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n)) continue;
				item.kind = 'value';
				if (!ts.isClassDeclaration(n)) continue;
				for (const m of n.members) {
					const tag = m.type && ts.isTypeReferenceNode(m.type) ? m.type.typeName.getText() : '';
					const args = m.type?.typeArguments ?? [];
					if (/(Component|Directive)Declaration$/.test(tag)) {
						item.kind = tag.includes('Component') ? 'component' : 'directive';
						item.selector = args[1]?.getText().slice(1, -1);
						item.inputs = keys(args[3]);
						item.outputs = keys(args[4]);
					} else if (tag.endsWith('PipeDeclaration')) {
						item.kind = 'pipe';
						item.pipe = args[1]?.getText().slice(1, -1);
					} else if (tag.endsWith('InjectableDeclaration') && item.kind === 'value') item.kind = 'service';
					else if (tag.endsWith('NgModuleDeclaration')) item.kind = 'module';
				}
				const hidden = [ts.SyntaxKind.PrivateKeyword, ts.SyntaxKind.ProtectedKeyword, ts.SyntaxKind.StaticKeyword];
				const all = [
					...new Set(
						n.members
							.filter((m) => ts.isMethodDeclaration(m) && !m.modifiers?.some((x) => hidden.includes(x.kind)))
							.map((m) => m.name.getText())
					)
				];
				item.form = all.includes('writeValue');
				item.methods = all.filter(
					(m) =>
						!HOOKS.test(m) &&
						!m.startsWith('ɵ') &&
						!FORM_BRIDGE.includes(m) &&
						(!FOR_TEMPLATES.test(m) || new RegExp(`\\b${m}\\s*\\(`).test(texts))
				);
			}
		});
	}
	return [...items.values()].filter((i) => i.kind !== 'module');
}

/** What a compiled React package exports, by its name, with the type checker that reads it. */
export function reactModule(lib) {
	if (modules.has(lib)) return modules.get(lib);
	const file = path.join(dist, 'react', lib, 'index.d.ts');
	const program = ts.createProgram([file], {
		target: ts.ScriptTarget.ES2022,
		module: ts.ModuleKind.Preserve,
		moduleResolution: ts.ModuleResolutionKind.Bundler,
		jsx: ts.JsxEmit.ReactJSX,
		skipLibCheck: true,
		types: [],
		paths: { 'react-hub-ui-*': [path.join(dist, 'react/*')] }
	});
	const checker = program.getTypeChecker();
	const exports = new Map(
		checker
			.getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(file)))
			.map((symbol) => [symbol.name, symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol])
	);
	modules.set(lib, { checker, exports });
	return modules.get(lib);
}
const modules = new Map();

/** Exported items of the React package. A component or a hook carries the names its users can write. */
function reactSurface(lib) {
	const { checker, exports } = reactModule(lib);
	const own = (type) => new Set(checker.getPropertiesOfType(checker.getApparentType(type)).map((p) => p.name));
	const found = new Map();
	for (const [name, real] of exports) {
		const value = Boolean(real.flags & ts.SymbolFlags.Value);
		const entry = {
			value,
			type: Boolean(real.flags & ts.SymbolFlags.Type),
			props: new Set(),
			result: new Set(),
			handle: new Set(),
			parameters: 0
		};
		if (value) {
			const call = checker.getTypeOfSymbol(real).getCallSignatures()[0];
			const first = call?.parameters[0] && checker.getTypeOfSymbol(call.parameters[0]);
			/* A component has its props in the first parameter. A hook may take a value first and options after it. */
			for (const one of name.startsWith('use') ? (call?.parameters ?? []) : (call?.parameters.slice(0, 1) ?? []))
				own(checker.getNonNullableType(checker.getTypeOfSymbol(one))).forEach((name) => entry.props.add(name));
			entry.parameters = call?.parameters.length ?? 0;
			if (call) entry.result = own(call.getReturnType());
			/* The methods a component offers are read from what its `ref` holds. */
			const ref = first?.getProperty('ref');
			const holds = ref && checker.getNonNullableType(checker.getTypeOfSymbol(ref));
			for (const one of holds?.isUnion() ? holds.types : holds ? [holds] : []) {
				const current = one.getProperty('current');
				if (current) entry.handle = own(checker.getNonNullableType(checker.getTypeOfSymbol(current)));
			}
		}
		found.set(name, entry);
	}
	return found;
}

/** What each item needs from its React match: `[key, wanted, test]`. */
function* wants(item) {
	for (const input of item.inputs) {
		const short = item.kind === 'directive' ? shorten(input, item.selector) : input;
		yield [
			`${item.name}.${input}`,
			`prop ${short || `${input}, or the first value of its hook`}`,
			(m) => m.props.has(input) || (short ? m.props.has(short) : m.parameters > 0)
		];
	}
	for (const output of item.outputs) {
		yield [`${item.name}.${output}`, `prop ${outputProp(output)}`, (m) => m.props.has(outputProp(output))];
		const model = output.endsWith('Change') ? output.slice(0, -6) : '';
		if (item.inputs.includes(model))
			yield [
				`${item.name}.default${capital(model)}`,
				`prop default${capital(model)}`,
				(m) => m.props.has(`default${capital(model)}`)
			];
	}
	if (item.form)
		for (const prop of FORM_PROPS.filter((p) => !item.inputs.includes(p)))
			yield [`${item.name}.${prop}`, `prop ${prop}, of a form field`, (m) => m.props.has(prop)];
	if (item.kind === 'service')
		for (const method of item.methods)
			yield [`${item.name}.${method}()`, `method ${method} of what its hook returns`, (m) => m.result.has(method)];
	else if (['component', 'directive'].includes(item.kind))
		for (const method of item.methods)
			yield [
				`${item.name}.${method}()`,
				`method ${method} of its ref`,
				(m) => m.handle.has(method) || m.result.has(method)
			];
}

/** Compares one library and returns what is missing, with the number of things looked at. `twin` is another React package, to see that the check notices. */
export function check(lib, twin = lib) {
	const { exceptions } = parityOf(lib);
	const react = reactSurface(twin);
	const items = angularSurface(lib);
	const missing = [];
	const used = new Set();
	let looked = 0;
	/** Looks for `HubFoo` or `HubFoo.prop` in what React offers. */
	const exists = (text) => {
		const [name, member] = text.split('.');
		const match = react.get(name);
		return Boolean(match && (!member || match.props.has(member) || match.result.has(member) || match.handle.has(member)));
	};
	const known = (name) => items.some((i) => i.name === name) && !exceptions[name];
	const need = (key, ok, wanted) => {
		looked++;
		if (!exceptions[key]) {
			if (!ok) missing.push(`${key} → ${wanted}`);
			return;
		}
		used.add(key);
		const problem = ok ? 'it has a match, so its exception is not needed' : problemOf(exceptions[key], exists, known);
		if (problem) missing.push(`${key}: ${problem}`);
	};
	for (const item of items) {
		const names = reactNames(item, items);
		const match = names.map((name) => react.get(name)).find((m) => m && (item.kind === 'type' ? m.type : m.value));
		const whole = Boolean(match);
		need(item.name, whole, names.join(' or '));
		if (whole) for (const [key, wanted, test] of wants(item)) need(key, test(match), wanted);
	}
	for (const key of Object.keys(exceptions))
		if (!used.has(key)) missing.push(`${key}: exception for something Angular does not have`);
	return { looked, missing, exceptions: Object.keys(exceptions).length };
}

if (process.argv[1] === import.meta.filename) {
	const list = process.argv.includes('--list');
	const libs = process.argv.slice(2).filter((a) => !a.startsWith('--'));
	let failed = false;
	for (const lib of libs) {
		if (list) {
			const items = angularSurface(lib);
			console.log(`\n${lib}: ${items.length} items`);
			for (const item of items.filter((i) => i.kind !== 'type')) {
				console.log(
					`   ${item.kind.padEnd(9)} ${item.name}${item.selector ? ` ${item.selector}` : ''} → ${reactNames(item, items).join(' or ')}`
				);
				const all = [...wants(item)].map(([, wanted]) =>
					wanted.replace(/^prop |^method | of its ref$| of what .*$/g, '')
				);
				if (all.length) console.log(`             ${all.join(', ')}`);
			}
			console.log(
				`   types: ${items
					.filter((i) => i.kind === 'type')
					.map((i) => i.name)
					.join(', ')}`
			);
			continue;
		}
		const { looked, missing, exceptions } = check(lib);
		failed ||= missing.length > 0;
		console.log(`${lib.padEnd(14)} ${looked} looked at · ${missing.length} missing · ${exceptions} exceptions`);
		missing.forEach((m) => console.log(`   ${m}`));
	}
	process.exitCode = failed ? 1 : 0;
}
