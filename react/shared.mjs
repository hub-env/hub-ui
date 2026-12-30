/**
 * Tells which files of the Angular libraries React can use as they are: no Angular in them nor in
 * anything they load at run time. Imports used only as types do not count, because they disappear
 * from the code. They do stay in the types of the package, so a file whose types reach Angular is
 * listed apart: its tests run as they are, but it has to let go of that type before React exports it.
 *
 * Usage: node react/shared.mjs            prints the figures of each library
 *        node react/shared.mjs forms      prints the files of one library, and what blocks the rest
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const NOT_PORTED = ['ds', 'installer', 'mcp'];
const projects = fs.realpathSync(path.join(import.meta.dirname, '../projects'));
const isBarrel = (file) => /public[-_]api\.ts$|\/index\.ts$/.test(file);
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

/** What a file loads when it runs, and what it exports. */
function read(file, lib) {
	const code = fs.readFileSync(file, 'utf8');
	const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true);
	const info = {
		lib,
		spec: file.endsWith('.spec.ts'),
		lines: code.split('\n').length,
		angular: false,
		uses: [],
		exports: new Set(),
		mentions: [...code.matchAll(/from '([^']+)'/g)].map((m) => m[1])
	};
	const values = new Set();
	const visit = (node) => {
		if (
			ts.isImportDeclaration(node) ||
			ts.isTypeNode(node) ||
			ts.isInterfaceDeclaration(node) ||
			ts.isTypeAliasDeclaration(node)
		)
			return;
		if (ts.isIdentifier(node)) values.add(node.text);
		node.forEachChild(visit);
	};
	visit(source);
	source.forEachChild((node) => {
		if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) {
			let names = null;
			if (ts.isImportDeclaration(node)) {
				const clause = node.importClause;
				if (clause?.isTypeOnly) return;
				if (clause?.namedBindings && ts.isNamedImports(clause.namedBindings)) {
					names = clause.namedBindings.elements
						.filter((e) => !e.isTypeOnly && values.has(e.name.text))
						.map((e) => (e.propertyName ?? e.name).text);
					if (!names.length && !clause.name) return;
				}
			} else {
				if (node.isTypeOnly) return;
				if (node.exportClause && ts.isNamedExports(node.exportClause))
					names = node.exportClause.elements.filter((e) => !e.isTypeOnly).map((e) => (e.propertyName ?? e.name).text);
			}
			const from = node.moduleSpecifier.text;
			if (from.startsWith('@angular')) info.angular = true;
			else if (from.startsWith('.') || from.startsWith('ng-hub-ui-'))
				info.uses.push({ from, names, passes: ts.isExportDeclaration(node) });
		} else if (node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) {
			(ts.isVariableStatement(node)
				? node.declarationList.declarations.map((d) => d.name.getText())
				: node.name
					? [node.name.text]
					: []
			).forEach((name) => info.exports.add(name));
		}
	});
	return info;
}

const files = new Map();
const entries = new Map();
for (const lib of fs
	.readdirSync(projects)
	.filter((d) => !NOT_PORTED.includes(d) && fs.existsSync(path.join(projects, d, 'src')))) {
	for (const file of walk(path.join(projects, lib)).filter((f) => f.endsWith('.ts') && !f.endsWith('.d.ts')))
		files.set(file, read(file, lib));
	const entry = ['src/public-api.ts', 'src/public_api.ts', 'src/index.ts']
		.map((f) => path.join(projects, lib, f))
		.find((f) => files.has(f));
	if (entry) entries.set(`ng-hub-ui-${lib}`, entry);
}

const target = (file, from) => {
	if (from.startsWith('ng-hub-ui-')) return entries.get(from) ?? null;
	const base = path.resolve(path.dirname(file), from);
	return [base, `${base}.ts`, path.join(base, 'index.ts')].find((f) => files.has(f)) ?? null;
};

/** The file that declares a name, going through the ones that only pass it on. */
function declaring(file, name, seen = new Set()) {
	if (!file || seen.has(file)) return null;
	seen.add(file);
	const info = files.get(file);
	if (info.exports.has(name)) return file;
	for (const use of info.uses.filter((u) => u.passes && (!u.names || u.names.includes(name)))) {
		const found = declaring(target(file, use.from), name, seen);
		if (found) return found;
	}
	return null;
}

const known = new Map();
/** Why React cannot use a file, or an empty list. */
function blockers(file, stack = []) {
	if (known.has(file)) return known.get(file);
	if (stack.includes(file)) return [];
	const info = files.get(file);
	const out = info.angular ? ['Angular'] : [];
	for (const use of info.uses) {
		const next = target(file, use.from);
		if (!next) {
			if (!/\.(json|css|scss)$/.test(use.from)) out.push(`${use.from} not found`);
			continue;
		}
		const loaded = use.names ? use.names.map((name) => declaring(next, name)).filter(Boolean) : [next];
		for (const one of new Set(loaded)) if (blockers(one, [...stack, file]).length) out.push(path.relative(projects, one));
	}
	if (!stack.length || !out.length) known.set(file, out);
	return out;
}

/** Whether the types of a file reach Angular, by itself or through what it mentions. */
function reaches(file, seen = new Set()) {
	if (seen.has(file)) return false;
	seen.add(file);
	return files.get(file).mentions.some((from) => {
		if (from.startsWith('@angular')) return true;
		const next = from.startsWith('.') ? target(file, from) : null;
		return next ? reaches(next, seen) : false;
	});
}

/** `{ library: { code: [file], types: [file], specs: [file], blocked: [[file, reasons]], lines, sharedLines } }`, with paths from `projects`. */
export function shared() {
	const result = {};
	for (const [file, info] of files) {
		const lib = (result[info.lib] ??= { code: [], types: [], specs: [], blocked: [], lines: 0, sharedLines: 0 });
		if (isBarrel(file)) continue;
		const why = blockers(file);
		const name = path.relative(projects, file);
		if (info.spec) {
			if (!why.length) lib.specs.push(name);
			continue;
		}
		lib.lines += info.lines;
		if (why.length) {
			if (!info.angular) lib.blocked.push([name, why]);
			continue;
		}
		lib.code.push(name);
		if (reaches(file)) lib.types.push(name);
		lib.sharedLines += info.lines;
	}
	return result;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
	const all = shared();
	const one = all[process.argv[2]];
	if (one) {
		console.log(
			[
				'Files React can use as they are:',
				...one.code,
				'',
				'Tests that run as they are:',
				...one.specs,
				'',
				'Of those files, the ones whose types reach Angular:',
				...one.types,
				'',
				'No Angular in them, but they load a file that has it:',
				...one.blocked.map(([f, why]) => `${f} ← ${why.join(', ')}`)
			].join('\n   ')
		);
	} else {
		for (const [lib, r] of Object.entries(all))
			console.log(
				`${lib.padEnd(14)} ${String(r.sharedLines).padStart(6)} of ${String(r.lines).padStart(6)} lines · ${String(r.specs.length).padStart(3)} test files${r.types.length ? ` · ${r.types.length} files whose types reach Angular` : ''}`
			);
		const sum = (key) =>
			Object.values(all).reduce((total, r) => total + (Array.isArray(r[key]) ? r[key].length : r[key]), 0);
		console.log(`TOTAL ${sum('sharedLines')} of ${sum('lines')} lines · ${sum('specs')} test files`);
	}
}
