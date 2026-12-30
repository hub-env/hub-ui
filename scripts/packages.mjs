/**
 * What the repository holds and how each package is built and tested. The build, test and publish
 * commands share it.
 *
 * The Angular packages come from `angular.json`, so a library is picked up as soon as it is registered
 * there. The React ones are the folders of `react/` with a `src/index.ts`, and take the path of that
 * folder as their name: `badges` is the Angular package and `react/badges` the React one. Only the
 * packages without a build of either kind are written down here.
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Packages outside `angular.json`. npm packs them from their own folder instead of from `dist/`. */
const STANDALONE = {
	ds: {
		build: 'npm --prefix projects/ds run build:styles',
		test: 'npm --prefix projects/ds test'
	},
	installer: {
		build: 'npx tsc -p projects/installer/tsconfig.schematics.json',
		test: 'npm --prefix projects/installer test'
	},
	mcp: {
		build: 'npx tsc -p projects/mcp/tsconfig.json && chmod +x projects/mcp/dist/server.js'
	}
};

const readJson = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));

const isReact = (name) => name.startsWith('react/');

const reactPackages = fs
	.readdirSync(path.join(ROOT, 'react'))
	.filter((name) => fs.existsSync(path.join(ROOT, 'react', name, 'src/index.ts')))
	.map((name) => `react/${name}`);

/** Every package: the name of its folder in `projects/`, or `react/` and the name for a React one. */
export const packages = [
	...Object.keys(readJson('angular.json').projects),
	...Object.keys(STANDALONE),
	...reactPackages
].sort();

/** The folder npm publishes: the build output, or the package itself when it has no build of its own. */
export const publishDir = (name) => path.join(ROOT, name in STANDALONE ? 'projects' : 'dist', name);

/**
 * Siblings a library compiles against. The tsconfig of an Angular one points at their BUILT output
 * (`../../dist/utils`) and a React one reads their types from `dist/react`, so they have to be built
 * before it.
 */
function siblings(name) {
	if (name in STANDALONE) return [];
	if (isReact(name))
		return Object.keys(readJson(`${name}/package.json`).peerDependencies ?? {})
			.map((peer) => peer.replace('react-hub-ui-', 'react/'))
			.filter((peer) => reactPackages.includes(peer));
	const tsconfig = fs.readFileSync(path.join(ROOT, 'projects', name, 'tsconfig.lib.json'), 'utf8');
	return [...tsconfig.matchAll(/\.\.\/\.\.\/dist\/([\w-]+)/g)].map((match) => match[1]);
}

/**
 * The given packages plus the siblings they need, in an order where each one comes after what it uses.
 *
 * @param {string[]} names
 * @returns {string[]}
 */
export function buildOrder(names) {
	const order = new Set();
	const visit = (name) => {
		if (order.has(name)) return;
		siblings(name).forEach(visit);
		order.add(name);
	};
	names.forEach(visit);
	return [...order];
}

/** Builds one package. Throws when the build fails. */
export function build(name) {
	const command = isReact(name) ? `node react/build.mjs ${path.basename(name)}` : `npx ng build ${name}`;
	execSync(STANDALONE[name]?.build ?? command, { stdio: 'inherit', cwd: ROOT });
}

/** Whether a directory tree holds at least one `*.spec.ts`. */
function hasSpec(dir) {
	return fs
		.readdirSync(dir, { withFileTypes: true })
		.filter((entry) => entry.name !== 'node_modules')
		.some((entry) => (entry.isDirectory() ? hasSpec(path.join(dir, entry.name)) : entry.name.endsWith('.spec.ts')));
}

/**
 * The command that tests a package, or `null` when it has no tests yet. The Angular test builder
 * throws on a library without specs instead of reporting zero tests, so that case is ruled out first.
 *
 * A React package is tested with its own tests and with those of its Angular twin, which run on the
 * React components.
 *
 * @param {string} name
 * @returns {string | null}
 */
export function testCommand(name) {
	if (name in STANDALONE) return STANDALONE[name].test ?? null;
	if (isReact(name)) return `npx vitest run -c react/vitest.config.mjs ${name}/ projects/${path.basename(name)}/`;
	return hasSpec(path.join(ROOT, 'projects', name)) ? `npx ng test ${name} --no-watch` : null;
}

/**
 * The packages named on the command line, or every one when none is named. An unknown name stops the
 * command and prints the valid ones.
 *
 * @returns {string[]}
 */
export function selectedPackages() {
	const names = process.argv.slice(2).filter((argument) => !argument.startsWith('-'));
	const unknown = names.filter((name) => !packages.includes(name));
	if (unknown.length) {
		console.error(`Unknown package: ${unknown.join(', ')}\nAvailable: ${packages.join(', ')}`);
		process.exit(1);
	}
	return names.length ? names : packages;
}

/**
 * Runs a step for each package and reports the ones that failed at the end, so one broken package does
 * not hide the state of the rest. Exits with 1 when any fails.
 *
 * @param {string[]} names
 * @param {(name: string) => void} step Throws when it fails.
 * @param {string} done What the summary says happened to the packages, such as `built`.
 */
export function runAll(names, step, done) {
	const failed = [];
	for (const name of names) {
		console.log(`\n── ${name} ──`);
		try {
			step(name);
		} catch {
			failed.push(name);
		}
	}

	if (failed.length) {
		console.error(`\n✗ ${failed.length} of ${names.length} failed: ${failed.join(', ')}`);
		process.exit(1);
	}
	console.log(`\n✓ ${names.length} ${done}`);
}
