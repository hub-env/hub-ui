#!/usr/bin/env node
/**
 * test-libs — runs the tests of every package that has them, or of the ones you name.
 *
 * Run: `npm test` or `npm test badges`. The React packages are `react/badges`, `react/modal`…
 */
import { execSync } from 'node:child_process';
import { ROOT, runAll, selectedPackages, testCommand } from './packages.mjs';

const names = selectedPackages();
const testable = names.filter(testCommand);
const untested = names.filter((name) => !testable.includes(name));

if (untested.length) console.log(`No tests yet: ${untested.join(', ')}`);

runAll(testable, (name) => execSync(testCommand(name), { stdio: 'inherit', cwd: ROOT }), 'tested');
