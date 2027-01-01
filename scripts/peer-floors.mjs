#!/usr/bin/env node
/**
 * peer-floors — works out the lowest Angular each library can honestly claim, and keeps the
 * declared `peerDependencies` equal to it.
 *
 * A peer range is a promise, and until now the promises disagreed: four different floors across
 * the libraries, none of them derived from anything. This derives them from three facts that can
 * be checked rather than argued about:
 *
 *   1. The Angular APIs the source uses. `model()` cannot work before 17.2, `@let` before 18.1.
 *   2. The `minVersion` markers ng-packagr writes into the partial-Ivy output. The Angular linker
 *      refuses to link a library whose marker is above the consumer's version, so this is the
 *      floor Angular itself enforces. Only read when `dist/<lib>` exists.
 *   3. The Angular types that leak into the published `.d.ts`, which a consumer's TypeScript has
 *      to know about.
 *
 * The floor is the highest of the three. `--check` fails when a declared range disagrees with it,
 * which is what CI runs; `--write` rewrites the ranges.
 *
 * Run: `node scripts/peer-floors.mjs [--check|--write]`
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PROJECTS = path.join(ROOT, 'projects');
const DIST = path.join(ROOT, 'dist');

/**
 * Angular APIs that pin a minimum version, newest first.
 *
 * Each entry is deliberate: adding one raises the floor of every library that uses it, so the
 * version must be the release the API became stable, not the one it was previewed in.
 */
const ANGULAR_API = [
	// Template syntax counts too, and only the linker ever complains about it: the compiler of an
	// older Angular refuses `@else if (x; as y)` outright with "as expression is only allowed on the
	// primary @if block". Bisected against the linker of every major: 20.1 refuses it, 20.2 accepts.
	{ re: /@else\s+if\s*\([^\n]*?;\s*as\s+\w/, version: '20.2.0', label: '`as` on an `@else if`', template: true },
	{ re: /\bhttpResource\s*\(/, version: '20.0.0', label: 'httpResource()' },
	{ re: /\bresource\s*\(\s*\{/, version: '19.2.0', label: 'resource()' },
	{ re: /\blinkedSignal\s*[(<]/, version: '19.0.0', label: 'linkedSignal()' },
	{ re: /\bprovideAppInitializer\s*\(/, version: '19.0.0', label: 'provideAppInitializer()' },
	{ re: /\bafterRenderEffect\s*[(<]/, version: '19.0.0', label: 'afterRenderEffect()' },
	{ re: /@let\s+\w/, version: '18.1.0', label: '@let' },
	{ re: /\boutput\s*\(/, version: '17.3.0', label: 'output()' },
	{ re: /\bmodel\s*[(<]/, version: '17.2.0', label: 'model()' },
	{ re: /\b(?:viewChild|viewChildren|contentChild|contentChildren)\s*[(<.]/, version: '17.2.0', label: 'signal queries' },
	{ re: /\binput\s*[(<]|\binput\.required\s*[(<]/, version: '17.1.0', label: 'input()' },
	{ re: /\bbooleanAttribute\b|\bnumberAttribute\b/, version: '16.1.0', label: 'booleanAttribute' },
	{ re: /@if\b|@for\b|@switch\b/, version: '17.0.0', label: 'built-in control flow' },
	{ re: /\bsignal\s*[(<]|\bcomputed\s*\(|\beffect\s*\(/, version: '16.0.0', label: 'signals' }
];

/** Angular types whose presence in a published `.d.ts` a consumer's TypeScript must understand. */
/**
 * Angular types whose shape changed, detected in the published `.d.ts` by the arity the compiler
 * emitted. `AbstractControl` grew a third type parameter in Angular 21, and a library that exposes
 * a form control emits it with three whatever its source wrote — so its types cannot compile on an
 * older Angular even though nothing in its source says so. Only a build reveals this.
 */
const ANGULAR_TYPE_SHAPES = [
	{ re: /AbstractControl<[^>]*,[^>]*,[^>]*>/, version: '21.0.0', label: 'AbstractControl with three type parameters' }
];

const ANGULAR_TYPES = {
	HttpResourceRef: '20.0.0',
	ResourceRef: '19.0.0',
	InputSignalWithTransform: '17.3.0',
	OutputEmitterRef: '17.3.0',
	OutputRef: '17.3.0',
	ModelSignal: '17.2.0',
	InputSignal: '17.1.0',
	WritableSignal: '16.0.0',
	Signal: '16.0.0'
};

/** Every `@angular/*` package a library may declare; they all release in lockstep. */
const ANGULAR_PEERS = [
	'@angular/animations',
	'@angular/common',
	'@angular/core',
	'@angular/forms',
	'@angular/platform-browser',
	'@angular/router'
];

const parse = (v) =>
	String(v)
		.replace(/^[^\d]*/, '')
		.split('.')
		.map((n) => parseInt(n, 10) || 0);
const cmp = (a, b) => {
	const [x, y] = [parse(a), parse(b)];
	for (let i = 0; i < 3; i++) {
		if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
	}
	return 0;
};
const highest = (versions) => versions.filter(Boolean).sort(cmp).pop();

/**
 * Angular releases no library can name as its minimum, and the one to ask for in their place. The
 * compiler of 19.0 and 19.1.0 breaks on a `track` that mixes `?.` and `??`, which is what the
 * template of `panels` compiles to, so an application with it does not build there even though every
 * API exists. All the packages that need Angular 19 ask for the same version, since most of them are
 * installed together.
 */
const BROKEN_COMPILER = { from: '19.0.0', fixed: '19.2.0' };
const withWorkingCompiler = (version) =>
	version && cmp(version, BROKEN_COMPILER.from) >= 0 && cmp(version, BROKEN_COMPILER.fixed) < 0
		? BROKEN_COMPILER.fixed
		: version;

/**
 * Comments and template literals are stripped before matching: both carry documentation that
 * names APIs the code does not call, and a floor raised by a JSDoc line would be a lie.
 */
function stripTs(source) {
	return source
		.replace(/\/\*[\s\S]*?\*\//g, ' ')
		.replace(/^\s*\/\/.*$/gm, ' ')
		.replace(/`(?:[^`\\]|\\[\s\S])*`/g, ' ');
}

/**
 * The inline templates in a `.ts`, which `stripTs` removes along with every other backtick string.
 * Template syntax has a floor of its own, so it has to be read back — but only from `template:`,
 * never from a documentation snippet that happens to sit in a JSDoc block.
 */
function inlineTemplates(source) {
	const withoutComments = source.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' ');
	return [...withoutComments.matchAll(/template:\s*`((?:[^`\\]|\\[\s\S])*)`/g)]
		.map((match) => stripHtml(match[1]))
		.join('\n');
}

const stripHtml = (source) => source.replace(/<!--[\s\S]*?-->/g, ' ');

function walk(dir, test, found = []) {
	if (!fs.existsSync(dir)) return found;
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		if (entry.name === 'node_modules') continue;
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) walk(full, test, found);
		else if (test(entry.name)) found.push(full);
	}
	return found;
}

/** The floor the source demands, with the APIs that set it. */
function sourceFloor(lib) {
	const files = walk(
		path.join(PROJECTS, lib, 'src'),
		(n) => (n.endsWith('.ts') || n.endsWith('.html')) && !n.includes('.spec.')
	);
	const hits = new Map();
	for (const file of files) {
		const source = fs.readFileSync(file, 'utf8');
		const isHtml = file.endsWith('.html');
		const code = isHtml ? stripHtml(source) : stripTs(source);
		const template = isHtml ? code : inlineTemplates(source);
		for (const { re, version, label, template: templateOnly } of ANGULAR_API) {
			const text = templateOnly ? template : code;
			if (!hits.has(label) && text && re.test(text)) hits.set(label, version);
		}
	}
	const floor = highest([...hits.values()]);
	return { floor, reasons: [...hits].filter(([, v]) => v === floor).map(([label]) => label) };
}

/** The floor the Angular linker enforces, read from the partial-Ivy markers. Needs a build. */
function linkerFloor(lib) {
	const files = walk(path.join(DIST, lib, 'fesm2022'), (n) => n.endsWith('.mjs'));
	const versions = [];
	for (const file of files) {
		for (const m of fs.readFileSync(file, 'utf8').matchAll(/minVersion:\s*"([\d.]+)"/g)) versions.push(m[1]);
	}
	return highest(versions);
}

/** The floor the published type surface demands. Needs a build. */
function typesFloor(lib) {
	const files = walk(path.join(DIST, lib), (n) => n.endsWith('.d.ts'));
	const versions = [];
	for (const file of files) {
		const text = fs.readFileSync(file, 'utf8');
		for (const m of text.matchAll(/import\s*\{([^}]*)\}\s*from\s*'@angular\/[^']+'/g)) {
			for (const raw of m[1].split(',')) {
				const sym = raw.trim().split(/\s+as\s+/)[0];
				if (ANGULAR_TYPES[sym]) versions.push(ANGULAR_TYPES[sym]);
			}
		}

		// ng-packagr writes most Angular types namespaced (`i0.InputSignalWithTransform`), which the
		// import scan above never sees. Missing those put three libraries on a floor where their own
		// `.d.ts` did not compile, and only the live matrix caught it.
		for (const [name, version] of Object.entries(ANGULAR_TYPES)) {
			if (new RegExp(`[A-Za-z_$][\\w$]*\\.${name}\\b`).test(text)) versions.push(version);
		}
		for (const { re, version } of ANGULAR_TYPE_SHAPES) {
			if (re.test(text)) versions.push(version);
		}
	}
	return highest(versions);
}

/**
 * The floor a library inherits from the Hub UI packages it hard-depends on. An optional peer is
 * skipped: the consumer chooses whether to install it, so it cannot raise this library's own floor.
 */
function internalFloor(lib, declared) {
	const meta = JSON.parse(fs.readFileSync(path.join(PROJECTS, lib, 'package.json'), 'utf8')).peerDependenciesMeta ?? {};
	let highestFloor = null;
	let from = null;
	for (const name of Object.keys(declared)) {
		if (!name.startsWith('ng-hub-ui') || meta[name]?.optional) continue;
		const dir = libs.find((candidate) => packageName(candidate) === name);
		if (!dir) continue;
		const peer = (JSON.parse(fs.readFileSync(path.join(PROJECTS, dir, 'package.json'), 'utf8')).peerDependencies ?? {})[
			'@angular/core'
		];
		const version = peer?.replace('>=', '');
		if (version && (!highestFloor || cmp(version, highestFloor) > 0)) {
			highestFloor = version;
			from = name;
		}
	}
	return { floor: highestFloor, from };
}

/** The published name of a library, by its `projects/` directory. */
function packageName(dir) {
	return JSON.parse(fs.readFileSync(path.join(PROJECTS, dir, 'package.json'), 'utf8')).name;
}

const libs = fs
	.readdirSync(PROJECTS, { withFileTypes: true })
	.filter((e) => e.isDirectory() && fs.existsSync(path.join(PROJECTS, e.name, 'package.json')))
	.map((e) => e.name)
	.sort();

const mode = process.argv.includes('--write') ? 'write' : process.argv.includes('--check') ? 'check' : 'report';
const problems = [];
const undecided = [];
const rows = [];

for (const lib of libs) {
	const pkgPath = path.join(PROJECTS, lib, 'package.json');
	const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
	const declared = pkg.peerDependencies ?? {};
	const angularPeers = ANGULAR_PEERS.filter((name) => name in declared);
	if (!angularPeers.length) {
		rows.push({ lib, floor: '—', declared: '—', note: 'no Angular peer' });
		continue;
	}

	const { floor: src, reasons } = sourceFloor(lib);
	const linker = linkerFloor(lib);
	const types = typesFloor(lib);

	// A library is only installable where its own hard peers are. `signature` asked for Angular 17.2
	// while requiring `ng-hub-ui-forms`, which asks for 19 — a promise npm refuses at install time,
	// and one no amount of reading `signature`'s own source would have caught.
	const inherited = internalFloor(lib, declared);
	const floor = withWorkingCompiler(highest([src, linker, types, inherited.floor]));
	if (inherited.floor && cmp(inherited.floor, highest([src, linker, types]) ?? '0.0.0') > 0) {
		reasons.length = 0;
		reasons.push(`${inherited.from} needs ${inherited.floor}`);
	}

	// Nothing to derive from: the library uses no Angular API this table knows and has no build to
	// read. Guessing a floor here would invent the very kind of unbacked promise this script exists
	// to remove, so the declaration is left alone and reported for a human to settle.
	if (!floor) {
		rows.push({
			lib,
			floor: '?',
			declared: [...new Set(angularPeers.map((n) => declared[n]))].join(' / '),
			note: 'cannot derive — decide by hand',
			built: true
		});
		undecided.push(lib);
		continue;
	}

	const want = `>=${floor}`;
	const wrong = angularPeers.filter((name) => declared[name] !== want);

	rows.push({
		lib,
		floor,
		declared: [...new Set(angularPeers.map((n) => declared[n]))].join(' / '),
		note: reasons.join(', ') || (linker ? `linker ${linker}` : ''),
		built: Boolean(linker)
	});

	// Without a build, two of the three signals are missing: the linker markers and the published
	// types both live in `dist`. What is left can prove a declaration is too LOW — the source calls
	// an API that did not exist — but never that it is too high, because the evidence for the higher
	// floor is exactly what is absent. CI runs before any library is built, so a strict comparison
	// there would demand floors be lowered to what cannot be seen.
	const proven = Boolean(linker || types);
	const tooLow = wrong.filter((name) => cmp(declared[name].replace('>=', ''), floor) < 0);
	const disagreeing = proven ? wrong : tooLow;

	if (disagreeing.length) {
		problems.push(`${lib}: ${disagreeing.map((n) => `${n} ${declared[n]} → ${want}`).join(', ')}`);
		if (mode === 'write') {
			for (const name of angularPeers) {
				// Never lower a floor on evidence that is merely absent: only a build can justify that.
				if (!proven && cmp(declared[name].replace('>=', ''), floor) > 0) continue;
				pkg.peerDependencies[name] = want;
			}
			fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, '\t')}\n`);
		}
	}
}

const pad = (s, n) => String(s).padEnd(n);
console.log(`${pad('library', 15)}${pad('declared', 22)}${pad('floor', 10)}why`);
for (const r of rows) {
	const flag = r.built === false && r.floor !== '—' ? ' (not built — source only)' : '';
	console.log(`${pad(r.lib, 15)}${pad(r.declared, 22)}${pad(r.floor, 10)}${r.note}${flag}`);
}

const unproven = rows.filter((row) => row.built === false && row.floor !== '—' && row.floor !== '?');
if (unproven.length) {
	console.log(
		`\nRead from source only (no build present): ${unproven.length} librar${unproven.length === 1 ? 'y' : 'ies'}. A floor above what the source shows is accepted here, since the linker markers and the published types live in dist.`
	);
}

if (undecided.length) {
	console.log(`\nNo floor could be derived for: ${undecided.join(', ')}. Left untouched.`);
}

if (!problems.length) {
	console.log('\n✓ Every Angular peer range matches the floor its own code demands.');
	process.exit(0);
}

console.log(`\n${problems.length} librar${problems.length === 1 ? 'y' : 'ies'} disagree with their floor:`);
for (const p of problems) console.log(`  - ${p}`);

if (mode === 'write') {
	console.log('\nRewritten. Re-run with --check to confirm.');
	process.exit(0);
}
if (mode === 'check') {
	console.log('\nRun `npm run peers:floors -- --write` to bring them in line.');
	process.exit(1);
}
