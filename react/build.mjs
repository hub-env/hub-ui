/**
 * Builds the React packages from their own source plus the Angular-free files of their Angular twin,
 * and then their stylesheets.
 *
 * Usage: node react/build.mjs [library…]     every package when none is named, each one after those it uses
 *   OUT_DIR=<folder>   somewhere else than `dist/react/<library>`
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'tsdown';

const here = import.meta.dirname;
const exists = (name) => fs.existsSync(path.join(here, name, 'src/index.ts'));
/** The packages in the order they need each other. */
function every(names = fs.readdirSync(here).filter(exists), order = new Set()) {
	for (const name of names) {
		if (order.has(name)) continue;
		const peers = JSON.parse(fs.readFileSync(path.join(here, name, 'package.json'), 'utf8')).peerDependencies ?? {};
		every(
			Object.keys(peers)
				.map((peer) => peer.replace('react-hub-ui-', ''))
				.filter((peer) => exists(peer) && !order.has(peer)),
			order
		);
		order.add(name);
	}
	return [...order];
}
const capital = (text) => text[0].toUpperCase() + text.slice(1);
const component = (tag) => `Hub${tag.split('-').map(capital).join('')}`;
/** What each comment of the shared SCSS says in React. The first ones have no rule of their own to follow. */
const WORDS = [
	[/ \(see (?:the )?`?[\w-]+\.component\.scss`?\)/g, ''],
	[/\b[\w-]+\.component\.scss\b/g, 'the styles of the component'],
	[/\b(Hub\w+)Component uses ViewEncapsulation\.None, so color rules/g, '$1 lets its color rules be reused: they'],
	[/\b(Hub\w+)Component\b/g, '$1'],
	[/`provideHub(\w+)\(\{ (\w+) \}\)`/g, '`<Hub$1Provider $2="…">`'],
	[/\bAngular adds\b/g, 'The library adds'],
	[/\bthe directive accept\b/g, 'the button accept'],
	[/project an(\s+\/\/)?(\s+)`<ng-template hubFileIcon>`( into the field)?/g, 'use$1$2`renderIcon`'],
	[/component's own `:host` defaults/g, "component's own defaults"],
	[
		/Loaded globally by `<hub-icon>` \(ViewEncapsulation\.None\)[\s\S]*?include this sheet:/g,
		'Part of `react-hub-ui-icons/styles.css`. To load it on its own:'
	],
	[
		/This stylesheet is injected at RUNTIME, so it always lands after the sheet the(\s+\/\/) consuming application shipped\./g,
		'This sheet may be loaded after the one of your application.'
	],
	[
		/\/\/ Import this when you use the `\[hubIcon\]`[\s\S]*?injects these styles on its own\)\./g,
		'// Included in `react-hub-ui-icons/styles.css`, with the rest of the styles of the package.'
	],
	[
		/The component ships its own structure: nothing here has to be imported for a(\s+\/\/) sheet to render\. /g,
		'The structure of the sheet is in `react-hub-ui-spreadsheet/styles.css`.\n// '
	],
	[
		/Component structure ships compiled with each component: nothing here has to[\s\S]*?paginator to render\. /g,
		'The structure of the table, the list and the paginator is in `react-hub-ui-paginable/styles.css`.\n// '
	],
	[
		/Component-specific structure ships with each component\./g,
		'The structure of each component is in\n// `react-hub-ui-forms/styles.css`.'
	],
	[/\bng-hub-ui-(?!ds\b)/g, 'react-hub-ui-'],
	[/hub-button(?:,| or) \[hubButton\]/g, '.hub-btn'],
	[/`<hub-([\w-]+)>` \/ `\[hub\w+\]`/g, (_, tag) => `\`<hub-${tag}>\``],
	[/`\[hub(Prepend|Append)\]`/g, (_, side) => `\`${side.toLowerCase()}Content\``],
	[
		/`\[(?:hub([A-Z]\w+)|(tooltip))\]`( directive)?/g,
		(_, name, old, kind) => `\`useHub${name ?? capital(old)}\`${kind ? ' hook' : ''}`
	],
	[/`\[(\w+)\]`/g, '`$1`'],
	[/`<hub-([\w-]+)>`/g, (_, tag) => `\`${component(tag)}\``],
	[/<hub-([\w-]+)([^>]*)>/g, (_, tag, props) => `<${component(tag)}${props.replace(/\bclass=/, 'className=')}>`]
];
/* A comment that still explains how Angular does it says nothing to who installs this package. */
const OF_ANGULAR = /\bAngular\b|ng-template|ViewEncapsulation|\.component\.scss|:host|\bdirective\b|\[hub[A-Z]/;
const speakReact = (scss) =>
	scss.replace(/[ \t]*\/\*[\s\S]*?\*\/|[ \t]*\/\/.*(?:\n[ \t]*\/\/.*)*/g, (comment) => {
		const said = WORDS.reduce((text, [from, to]) => text.replace(from, to), comment);
		return OF_ANGULAR.test(said) ? '' : said;
	});
const names = process.argv.length > 2 ? process.argv.slice(2) : every();
for (const name of names) {
	const root = path.resolve(here, name);
	const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
	const outDir = process.env.OUT_DIR ?? path.join(here, '../dist/react', name);
	/* Types count too: a file that only mentions a type of Angular puts it in the types of the package. */
	const angular = new Set();
	await build({
		cwd: root,
		entry: { index: 'src/index.ts' },
		outDir,
		format: 'esm',
		platform: 'neutral',
		target: 'es2022',
		clean: true,
		config: false,
		logLevel: 'warn',
		tsconfig: path.join(here, 'tsconfig.json'),
		dts: true,
		deps: { neverBundle: [/^react(-dom)?(\/|$)/, /^react-hub-ui-/] },
		/* The bundler drops the directive of each file, so the bundle gets it back when it holds components. */
		banner: fs.readdirSync(path.join(root, 'src'), { recursive: true }).some((f) => f.endsWith('.tsx'))
			? { js: "'use client';" }
			: undefined,
		plugins: [
			{
				name: 'hub-siblings',
				resolveId(source, importer) {
					/* A shared file asks for the Angular package: in React the answer is its React twin. */
					if (source.startsWith('ng-hub-ui-')) return { id: source.replace('ng-', 'react-'), external: true };
					if (source.startsWith('@angular/')) {
						angular.add(`${path.relative(path.join(here, '..'), importer ?? '')} brings ${source}`);
						return { id: source, external: true };
					}
					return null;
				}
			}
		]
	});
	if (angular.size) {
		console.error(`${pkg.name} cannot carry Angular:\n   ${[...angular].join('\n   ')}`);
		process.exitCode = 1;
		continue;
	}
	/* The comments of the shared files name the Angular packages. `ng-hub-ui-ds` has that name in React too. */
	const types = path.join(outDir, 'index.d.ts');
	fs.writeFileSync(
		types,
		fs
			.readFileSync(types, 'utf8')
			.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/\bng-hub-ui-(?!ds\b)/g, 'react-hub-ui-'))
	);
	for (const file of ['package.json', 'README.md', 'README.es.md', 'CHANGELOG.md', 'BREAKING_CHANGES.md', 'LICENSE'])
		if (fs.existsSync(path.join(root, file))) fs.copyFileSync(path.join(root, file), path.join(outDir, file));
	/* The SCSS a theme starts from is the one the Angular package publishes. */
	const twin = path.join(here, '../projects', name);
	const assets = fs.existsSync(path.join(twin, 'ng-package.json'))
		? (JSON.parse(fs.readFileSync(path.join(twin, 'ng-package.json'), 'utf8')).assets ?? [])
		: [];
	const scss = path.join(outDir, 'styles');
	for (const { input } of assets.filter((a) => a.output === 'styles'))
		fs.cpSync(path.join(twin, input), scss, {
			recursive: true,
			filter: (file) => fs.statSync(file).isDirectory() || file.endsWith('.scss')
		});
	for (const file of fs.existsSync(scss) ? fs.readdirSync(scss, { recursive: true }) : [])
		if (file.endsWith('.scss'))
			fs.writeFileSync(path.join(scss, file), speakReact(fs.readFileSync(path.join(scss, file), 'utf8')));
	/* Each build empties the folder, the sheet included. */
	const styles = spawnSync(process.execPath, [path.join(here, 'styles.mjs'), name], { encoding: 'utf8' });
	if (styles.status) {
		console.error(styles.stderr || styles.stdout);
		process.exitCode = 1;
	}
	console.log(
		name,
		fs
			.readdirSync(outDir)
			.map((f) => `${f} ${fs.statSync(path.join(outDir, f)).size}`)
			.join(' | ')
	);
}
