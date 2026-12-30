/**
 * Proves that every test of an Angular library has its twin in React: a test of the same package with
 * the same full title that passes on React 19 and on React 18. It is either the Angular test itself,
 * run on the React components by the bench of `bench/`, or one the package has written. The files both
 * versions share (`shared.mjs`) run as they are and count by themselves.
 *
 * It reads the reports of the three runs, which are left in `dist/check/tests`:
 *   npx ng test <lib> --no-watch --reporters=json --output-file=<that folder>/angular-<lib>.json
 *   npx vitest run -c react/vitest.config.mjs --reporter=json --outputFile=<that folder>/react-19.json
 *   REACT=18 ONLY=react npx vitest run -c react/vitest.config.mjs --reporter=json --outputFile=<that folder>/react-18.json
 *
 * Usage: node react/tests-check.mjs badges …      exit code 1 when a twin is missing
 */
import fs from 'node:fs';
import path from 'node:path';
import { parityOf, problemOf } from './parity.mjs';
import { shared } from './shared.mjs';

const here = import.meta.dirname;
const folder = path.resolve(process.env.REPORTS ?? path.join(here, '../dist/check/tests'));
const read = (name) => JSON.parse(fs.readFileSync(path.join(folder, `${name}.json`), 'utf8')).testResults;
const files = shared();

export function check(lib, runs = { 19: read('react-19'), 18: read('react-18') }) {
	const { tests: exceptions } = parityOf(lib);
	const written = `/${path.basename(here)}/${lib}/`;
	const isOwn = ({ name }) =>
		name.includes(written) ||
		(name.includes(`/projects/${lib}/`) && !files[lib].specs.includes(name.split('/projects/')[1]));
	const passed = Object.fromEntries(
		Object.entries(runs).map(([version, results]) => [
			version,
			new Set(
				results
					.filter(isOwn)
					.flatMap((r) => r.assertionResults.filter((a) => a.status === 'passed').map((a) => a.fullName))
			)
		])
	);
	const both = (title) => Object.values(passed).every((titles) => titles.has(title));
	const missing = [];
	const used = new Set();
	const count = { angular: 0, shared: 0, twins: 0 };
	for (const result of read(`angular-${lib}`)) {
		const file = result.name.split('/projects/')[1];
		if (result.status !== 'passed') missing.push(`${file}: it fails in Angular`);
		if (files[lib].specs.includes(file)) {
			const twin = runs[19].find((r) => r.name.endsWith(`/projects/${file}`));
			count.angular += result.assertionResults.length;
			if (twin?.status === 'passed' && twin.assertionResults.length === result.assertionResults.length)
				count.shared += twin.assertionResults.length;
			else missing.push(`${file}: a shared file that does not pass whole in React`);
			continue;
		}
		for (const { fullName, status } of result.assertionResults) {
			if (status !== 'passed') continue;
			count.angular++;
			const reason = exceptions[fullName];
			if (reason) used.add(fullName);
			if (both(fullName)) {
				count.twins++;
				if (reason) missing.push(`${fullName}: it has a twin, so its exception is not needed`);
				continue;
			}
			const problem = reason ? problemOf(reason, both, both) : 'no twin';
			if (problem) missing.push(`${fullName}: ${problem}`);
		}
	}
	for (const title of Object.keys(exceptions))
		if (!used.has(title)) missing.push(`${title}: exception for a test Angular does not have`);
	for (const [version, results] of Object.entries(runs))
		for (const r of results.filter((x) => isOwn(x) && x.status !== 'passed'))
			missing.push(`${r.name.split(`/${lib}/`).slice(1).join(`/${lib}/`)}: it fails on React ${version}`);
	return { ...count, exceptions: Object.keys(exceptions).length, missing };
}

if (process.argv[1] === import.meta.filename) {
	const runs = { 19: read('react-19'), 18: read('react-18') };
	let failed = false;
	for (const lib of process.argv.slice(2)) {
		const r = check(lib, runs);
		failed ||= r.missing.length > 0;
		console.log(
			`${lib.padEnd(14)} ${r.angular} tests in Angular · ${r.shared} shared · ${r.twins} twins · ${r.exceptions} exceptions · ${r.missing.length} missing`
		);
		r.missing.forEach((m) => console.log(`   ${m}`));
	}
	process.exitCode = failed ? 1 : 0;
}
