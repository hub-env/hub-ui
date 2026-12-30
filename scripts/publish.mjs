#!/usr/bin/env node
/**
 * publish — builds one package and publishes it to npm. A bare `npm publish` inside `dist/` would ship
 * whatever was built last, so releases always go through here.
 *
 * Run: `npm run publish badges`, or `npm run publish react/badges` for the React package. Add `-- --dry-run`
 * to see what npm would send without publishing it.
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, build, buildOrder, packages, publishDir, selectedPackages } from './packages.mjs';

const names = selectedPackages();
if (names.length !== 1) {
	console.error(`Name the package to publish: npm run publish <package>\nAvailable: ${packages.join(', ')}`);
	process.exit(1);
}

const [name] = names;
buildOrder([name]).forEach(build);

const dir = publishDir(name);

// npm leaves out a missing entry of `files` without a word, and the package would reach users incomplete.
const { files = [] } = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
const missing = files.filter((entry) => !/[*!]/.test(entry) && !fs.existsSync(path.join(dir, entry)));
if (missing.length) {
	console.error(`${name} lists files that do not exist: ${missing.join(', ')}`);
	process.exit(1);
}

// The tarball is kept so a release can be inspected. It goes outside `dir` because `npm publish` packs
// everything in there, and a tarball left inside would be shipped in the next one.
const packs = path.join(ROOT, 'dist', '.packs');
fs.mkdirSync(packs, { recursive: true });
execSync(`npm pack --pack-destination "${packs}"`, { stdio: 'inherit', cwd: dir });

const dryRun = process.argv.includes('--dry-run') ? ' --dry-run' : '';
execSync(`npm publish${dryRun}`, { stdio: 'inherit', cwd: dir });
