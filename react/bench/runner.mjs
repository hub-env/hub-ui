import fs from 'node:fs';
import path from 'node:path';
import { VitestTestRunner } from 'vitest/runners';

const tools = path.join(import.meta.dirname, '..');

/**
 * Leaves out of the bench the tests a package has written by hand, which are listed by their full
 * title in its `by-hand.json`. `tests-check.mjs` asks for each of them among the tests of the package.
 */
export default class BenchRunner extends VitestTestRunner {
	onCollected(files) {
		for (const file of files) {
			const lib = /\/projects\/([\w-]+)\//.exec(file.filepath)?.[1];
			const list = lib && path.join(tools, lib, 'by-hand.json');
			if (!list || !fs.existsSync(list)) continue;
			const titles = new Set(JSON.parse(fs.readFileSync(list, 'utf8')));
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
