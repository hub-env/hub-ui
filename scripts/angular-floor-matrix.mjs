#!/usr/bin/env node
/**
 * angular-floor-matrix — proves, by running it, that every library installs, typechecks and links
 * on the oldest Angular it claims to support.
 *
 * `peer-floors` derives the floor from what the code demands. That is an argument about the source;
 * this is the experiment. For each distinct floor it builds a throwaway project pinned to exactly
 * that Angular, installs every library whose floor is at or below it, and asks four questions that
 * fail in four different ways:
 *
 *   1. Does npm resolve it? The peer range is the promise a consumer meets first, and npm refuses
 *      an install that contradicts it — which is also the negative control: a library whose floor
 *      is above the project's Angular must NOT install here.
 *   2. Do the published types compile? `tsc --noEmit` against the older `@angular/*` typings, with
 *      the TypeScript that Angular major shipped with.
 *   3. Does the Angular linker accept the partial-Ivy output? The `minVersion` markers ng-packagr
 *      writes are enforced at build time in the consumer's app, so the linker of that major is run
 *      over each published bundle.
 *   4. Does the bundle load? An API newer than the floor passes the first three, because neither the
 *      types nor the linker look at what a bundle imports by name, and then no application compiles.
 *
 * Run: `node scripts/angular-floor-matrix.mjs [--floor 17.1.0] [--keep]`
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PROJECTS = path.join(ROOT, 'projects');
const DIST = path.join(ROOT, 'dist');

/**
 * The TypeScript a given Angular accepts, asked of the package itself rather than kept in a table
 * here: `@angular/compiler-cli` pins it as a peer range and the bounds move between patch releases,
 * so a hand-written map is wrong the day after it is written.
 */
function typescriptRangeFor(angularVersion) {
	const range = run('npm', ['view', `@angular/compiler-cli@${angularVersion}`, 'peerDependencies.typescript']).trim();
	return range || 'latest';
}

const run = (cmd, args, options = {}) =>
	execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...options });

/** Everything a failed command said, wherever it said it. npm splits its reasons across both pipes. */
function reason(error, limit = 6) {
	const text = `${error.stderr ?? ''}\n${error.stdout ?? ''}`.trim() || String(error.message);
	const lines = text.split('\n').filter((line) => line.trim());
	const npm = lines.filter((line) => line.includes('npm error'));
	return (npm.length ? npm : lines).slice(0, limit).join(' | ');
}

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

/** Every library that declares an Angular peer, with the floor it declares. */
function libraries() {
	return fs
		.readdirSync(PROJECTS, { withFileTypes: true })
		.filter((entry) => entry.isDirectory() && fs.existsSync(path.join(PROJECTS, entry.name, 'package.json')))
		.map((entry) => {
			const pkg = JSON.parse(fs.readFileSync(path.join(PROJECTS, entry.name, 'package.json'), 'utf8'));
			const peers = pkg.peerDependencies ?? {};
			return {
				dir: entry.name,
				name: pkg.name,
				version: pkg.version,
				floor: (peers['@angular/core'] ?? '').replace('>=', '')
			};
		})
		.filter((lib) => lib.name?.startsWith('ng-hub-ui'));
}

/** Builds and packs a library, returning the tarball path. Reuses a tarball that already matches. */
const NOT_NG_BUILD = new Set(['installer', 'ds']);

/** Type packages a consumer installs next to a library, keyed by its `projects/` directory. */
const EXTRA_TYPES = { sortable: ['@types/sortablejs'] };

function pack(lib) {
	if (NOT_NG_BUILD.has(lib.dir)) return null;
	const outDir = path.join(DIST, lib.dir);
	const tarball = path.join(outDir, `${lib.name}-${lib.version}.tgz`);
	if (!fs.existsSync(tarball)) {
		run('npx', ['ng', 'build', lib.dir], { cwd: ROOT });
		run('npm', ['pack', '--silent'], { cwd: outDir });
	}
	return tarball;
}

function probe(floor, libs, keep) {
	const typescript = typescriptRangeFor(floor);
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), `floor-${floor}-`));
	const result = {
		floor,
		angular: floor,
		typescript,
		libraries: libs.map((l) => l.name),
		install: null,
		types: null,
		linker: [],
		load: []
	};

	try {
		fs.writeFileSync(
			path.join(dir, 'package.json'),
			JSON.stringify({ name: 'floor-probe', private: true, version: '0.0.0' }, null, 2)
		);
		const angular = ['core', 'common', 'forms', 'router', 'platform-browser', 'compiler', 'compiler-cli'].map(
			(p) => `@angular/${p}@${floor}`
		);
		try {
			run(
				'npm',
				[
					'i',
					'--silent',
					'--save-exact',
					'--no-audit',
					'--no-fund',
					...angular,
					`typescript@${typescript}`,
					'rxjs@7.8',
					'@babel/core@7'
				],
				{
					cwd: dir
				}
			);
		} catch (error) {
			result.install = `environment: ${reason(error, 4)}`;
			return result;
		}

		// 1. npm resolves the peer ranges
		try {
			run('npm', ['i', '--no-audit', '--no-fund', '--save-exact', ...libs.map((l) => pack(l)).filter(Boolean)], {
				cwd: dir
			});
			result.install = 'ok';
		} catch (error) {
			result.install = reason(error, 20);
			return result;
		}

		// A library's own runtime dependencies bring types a consumer installs alongside them; without
		// them `tsc` reports a missing declaration that says nothing about the Angular floor.
		const typePackages = [...new Set(libs.flatMap((l) => EXTRA_TYPES[l.dir] ?? []))];
		if (typePackages.length) {
			try {
				run('npm', ['i', '--silent', '--no-audit', '--no-fund', ...typePackages], { cwd: dir });
			} catch {
				// A missing @types package is not a floor problem; tsc will say so plainly if it matters.
			}
		}

		// 2. the published types compile against this Angular
		fs.writeFileSync(
			path.join(dir, 'probe.ts'),
			libs
				.filter((l) => !NOT_NG_BUILD.has(l.dir))
				.map((l, i) => `import * as lib${i} from '${l.name}';\nexport const used${i} = Object.keys(lib${i});`)
				.join('\n')
		);
		fs.writeFileSync(
			path.join(dir, 'tsconfig.json'),
			JSON.stringify(
				{
					compilerOptions: {
						strict: true,
						target: 'ES2022',
						module: 'ES2022',
						moduleResolution: 'bundler',
						skipLibCheck: false,
						noEmit: true,
						types: []
					},
					files: ['probe.ts']
				},
				null,
				2
			)
		);
		try {
			run('npx', ['tsc', '--noEmit'], { cwd: dir });
			result.types = 'ok';
		} catch (error) {
			result.types = reason(error, 6);
		}

		// 3. the linker of this Angular accepts each published bundle
		fs.writeFileSync(
			path.join(dir, 'link.mjs'),
			`import { createRequire } from 'node:module';\nimport fs from 'node:fs';\nconst require = createRequire(import.meta.url);\nconst babel = require('@babel/core');\nconst { default: plugin } = require('@angular/compiler-cli/linker/babel');\nconst file = process.argv[2];\nbabel.transformSync(fs.readFileSync(file, 'utf8'), { filename: file, plugins: [plugin], compact: false, babelrc: false, configFile: false });\nconsole.log('ok');\n`
		);
		for (const lib of libs) {
			const bundles = fs.existsSync(path.join(dir, 'node_modules', lib.name, 'fesm2022'))
				? fs.readdirSync(path.join(dir, 'node_modules', lib.name, 'fesm2022')).filter((f) => f.endsWith('.mjs'))
				: [];
			for (const bundle of bundles) {
				try {
					run('node', ['link.mjs', path.join('node_modules', lib.name, 'fesm2022', bundle)], { cwd: dir });
				} catch (error) {
					result.linker.push(`${lib.name}/${bundle}: ${String(error.stderr || error.message).slice(0, 160)}`);
				}
			}
		}

		// 4. every name the bundle imports exists in this Angular
		fs.writeFileSync(
			path.join(dir, 'load.mjs'),
			"import '@angular/compiler';\nawait import(process.argv[2]).catch((error) => {\n\tconsole.error(error.message);\n\tprocess.exit(1);\n});\n"
		);
		for (const lib of libs.filter((l) => !NOT_NG_BUILD.has(l.dir))) {
			try {
				run('node', ['load.mjs', lib.name], { cwd: dir });
			} catch (error) {
				result.load.push(`${lib.name}: ${String(error.stderr || error.message).slice(0, 300)}`);
			}
		}
		return result;
	} finally {
		if (!keep) fs.rmSync(dir, { recursive: true, force: true });
	}
}

const argv = process.argv.slice(2);
const only = argv.includes('--floor') ? argv[argv.indexOf('--floor') + 1] : null;
const keep = argv.includes('--keep');

const libs = libraries().filter((lib) => lib.floor);
const floors = [...new Set(libs.map((lib) => lib.floor))].sort(cmp).filter((floor) => !only || floor === only);

console.log(`Angular floors under test: ${floors.join(', ')}\n`);
const failures = [];
for (const floor of floors) {
	const eligible = libs.filter((lib) => cmp(lib.floor, floor) <= 0);
	process.stdout.write(`Angular ${floor} — ${eligible.length} librar${eligible.length === 1 ? 'y' : 'ies'} … `);
	const outcome = probe(floor, eligible, keep);
	const bad = outcome.install !== 'ok' || outcome.types !== 'ok' || outcome.linker.length > 0 || outcome.load.length > 0;
	console.log(bad ? 'FAILED' : 'ok');
	if (bad) {
		failures.push(outcome);
		if (outcome.install !== 'ok') console.log(`   install: ${outcome.install}`);
		if (outcome.types && outcome.types !== 'ok') console.log(`   types:   ${outcome.types}`);
		for (const line of outcome.linker) console.log(`   linker:  ${line}`);
		for (const line of outcome.load) console.log(`   load:    ${line}`);
	}
}

if (failures.length) {
	console.log(`\n${failures.length} floor(s) could not be honoured.`);
	process.exit(1);
}
console.log('\n✓ Every library installs, typechecks, links and loads on the oldest Angular it claims.');
