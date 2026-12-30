/**
 * Runs the tests of the React packages and those of the Angular ones: as they are when they cover
 * files both versions share, and on the React components, with the bench of `bench/`, when they do not.
 *
 * Usage, from `libraries`:  npx vitest run -c react/vitest.config.mjs [text of a path…]
 *   REACT=18                the same on the copy kept in `react-18/`
 *   ONLY=react | shared     one of the two groups. The bench goes with `react`
 *
 * It runs from `libraries` because some shared tests read files by paths that start there.
 */
import path from 'node:path';
import { defineConfig } from 'vitest/config';
import { angularBench, benchSpecs } from './bench/plugin.mjs';
import { shared } from './shared.mjs';

const here = import.meta.dirname;
const previous = process.env.REACT === '18' ? path.join(here, 'react-18/node_modules') : null;

/*
 * The testing library comes from the same folder as React. Taken from the main install it would
 * load React 19 by itself, and the test would mix both versions.
 */
const SWAPPED = ['react-dom', 'react', '@testing-library/react', '@testing-library/dom'];
const swap = previous
	? SWAPPED.map((name) => ({ find: new RegExp(`^${name}(?=/|$)`), replacement: path.join(previous, name) }))
	: [];

const folder = path.basename(here);
const groups = {
	react: [
		`${folder}/*/src/**/*.test.{ts,tsx}`,
		`${folder}/react-version.test.tsx`,
		...benchSpecs().map((file) => `projects/${file}`)
	],
	shared: Object.values(shared()).flatMap((lib) => lib.specs.map((file) => `projects/${file}`))
};

export default defineConfig({
	plugins: [angularBench()],
	root: path.join(here, '..'),
	/* A shared file asks for the Angular package of its sibling: in React the answer is the React one. */
	resolve: {
		alias: [...swap, { find: /^(?:ng|react)-hub-ui-([\w-]+)$/, replacement: path.join(here, '$1/src/index.ts') }],
		preserveSymlinks: true
	},
	esbuild: { jsx: 'automatic' },
	/* Global functions, as in the Angular tests. They also let the testing library clean up after each test. */
	test: {
		environment: 'jsdom',
		globals: true,
		setupFiles: ['test-setup.ts'],
		runner: path.join(here, 'bench/runner.mjs'),
		include: process.env.ONLY ? groups[process.env.ONLY] : [...groups.react, ...groups.shared]
	}
});
