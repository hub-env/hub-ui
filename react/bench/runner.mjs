import fs from 'node:fs';
import path from 'node:path';
import { VitestTestRunner } from 'vitest/runners';
import { parityOf } from '../parity.mjs';

const tools = path.join(import.meta.dirname, '..');

const read = (file) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : []);

/**
 * Leaves out of the bench the tests a package has written by hand, which are listed by their full
 * title in its `by-hand.json`. `tests-check.mjs` asks for each of them among the tests of the package.
 * The ones that its `parity.json` explains stay out too; `EXCEPTIONS=1` runs them, to see whether one
 * of them has a twin after all.
 */
export default class BenchRunner extends VitestTestRunner {
	onCollected(files) {
		for (const file of files) {
			const lib = /\/projects\/([\w-]+)\//.exec(file.filepath)?.[1];
			if (!lib) continue;
			const explained = process.env.EXCEPTIONS ? [] : Object.keys(parityOf(lib).tests);
			const titles = new Set([...read(path.join(tools, lib, 'by-hand.json')), ...explained]);
			const visit = (task, parents) => {
				const names = task === file ? [] : [...parents, task.name];
				if (task.type === 'test' && titles.has(names.join(' '))) task.mode = 'skip';
				task.tasks?.forEach((child) => visit(child, names));
			};
			visit(file, []);
		}
		return super.onCollected?.(files);
	}
}
