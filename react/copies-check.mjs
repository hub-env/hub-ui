/**
 * Finds code written twice: in a React package and in an Angular one, or in two React packages. What
 * both sides need belongs in a file without a framework that both import.
 *
 * It compares runs of lines after taking out what says nothing: comments, imports, closing brackets.
 *
 * Usage: node react/copies-check.mjs badges …      exit code 1 when it finds a copy
 */
import fs from 'node:fs';
import path from 'node:path';

const here = import.meta.dirname;
const RUN = 6;
const walk = (dir) =>
	fs
		.readdirSync(dir, { withFileTypes: true })
		.flatMap((e) =>
			e.isDirectory()
				? ['node_modules', 'schematics', 'dist', 'react-18'].includes(e.name)
					? []
					: walk(path.join(dir, e.name))
				: [path.join(dir, e.name)]
		);
const isCode = (file) => /\.tsx?$/.test(file) && !/\.(spec|test)\.tsx?$|\.d\.ts$/.test(file);

/** `[text, line number]` of the lines that carry something. */
function lines(code) {
	/* What goes away leaves its line breaks, so the numbers are still the ones of the file. */
	const blank = (text) => text.replace(/[^\n]/g, '');
	const bare = code
		.replace(/\/\*[\s\S]*?\*\//g, blank)
		.replace(/(^|\s)\/\/.*$/gm, '')
		.replace(/^(import|export)( type)? \{[^}]*\} from .*$/gm, blank);
	return bare
		.split('\n')
		.map((text, i) => [
			text
				.trim()
				.replace(/\bthis\./g, '')
				.replace(/\s+/g, ' ')
				.replace(/[;,]$/, ''),
			i + 1
		])
		.filter(([text]) => text.length > 3 && /[a-z]/i.test(text) && !/^(import|export \*|export \{|@)/.test(text));
}

const runs = new Map();
function learn(name, code) {
	const list = lines(code);
	for (let i = 0; i + RUN <= list.length; i++) {
		const key = list
			.slice(i, i + RUN)
			.map(([text]) => text)
			.join('\n');
		if (key.length > 90 && !runs.has(key)) runs.set(key, `${name}:${list[i][1]}`);
	}
}

/** Copies in the React package `lib`. `extra` adds a piece of code to it, to see that a copy is noticed. */
export function check(lib, extra) {
	runs.clear();
	for (const file of walk(path.join(here, '../projects')).filter(isCode))
		learn(path.relative(path.join(here, '..'), file), fs.readFileSync(file, 'utf8'));
	for (const other of fs.readdirSync(here).filter((d) => d !== lib && fs.existsSync(path.join(here, d, 'src'))))
		for (const file of walk(path.join(here, other, 'src')).filter(isCode))
			learn(path.relative(path.join(here, '..'), file), fs.readFileSync(file, 'utf8'));
	const found = [];
	const own = walk(path.join(here, lib, 'src'))
		.filter(isCode)
		.map((file) => [path.relative(path.join(here, '..'), file), fs.readFileSync(file, 'utf8')]);
	for (const [name, code] of extra ? [...own, ['spoiled', extra]] : own) {
		const list = lines(code);
		for (let i = 0; i + RUN <= list.length; i++) {
			const where = runs.get(
				list
					.slice(i, i + RUN)
					.map(([text]) => text)
					.join('\n')
			);
			if (!where) continue;
			found.push(`${name}:${list[i][1]} is also in ${where}`);
			i += RUN - 1;
		}
	}
	return found;
}

if (process.argv[1] === import.meta.filename) {
	for (const lib of process.argv.slice(2)) {
		const found = check(lib);
		if (found.length) process.exitCode = 1;
		console.log(`${lib.padEnd(14)} ${found.length} copies`);
		found.forEach((text) => console.log(`   ${text}`));
	}
}
