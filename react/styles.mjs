/**
 * Builds the stylesheet of each React package from the SCSS of its Angular twin.
 *
 * Angular scopes a component's rules to its host element. React has no host, so `:host` becomes the
 * root class of the component, which is its selector (`hub-badge` → `.hub-badge`).
 *
 * Usage: node react/styles.mjs [library…]
 *   OUT=<folder>   writes there instead of in `dist`
 *   WEIGHT=0       leaves out the classes that stand for Angular's attribute, for the tests that read the sheet
 */
import fs from 'node:fs';
import path from 'node:path';
import postcss from 'postcss';
import selectorParser from 'postcss-selector-parser';
import * as sass from 'sass';
import ts from 'typescript';

const here = import.meta.dirname;
const projects = fs.realpathSync(path.join(here, '../projects'));
const NOT_PORTED = ['ds', 'installer', 'mcp'];
/**
 * Rules Angular writes and never applies, because the element they are for does not carry its marker:
 * it is outside the component, or it belongs to who uses it. React leaves them out to look the same.
 * When Angular gets them right, they leave this list.
 */
const NEVER_APPLIES = {
	breadcrumbs: [/^\[dir=/],
	paginable: [/\.hub-list__drag-handle\b/]
};
/** Classes Angular dresses only in its own template: the element named here belongs to another one, so its rules never reach it. */
const NOT_FOR = {
	nav: {
		'hub-nav-slot': '.hub-nav-mobile-panel__start, .hub-nav-mobile-panel__end',
		'hub-nav-slot--start': '.hub-nav-mobile-panel__start',
		'hub-nav-slot--end': '.hub-nav-mobile-panel__end'
	},
	paginable: { 'hub-table__search-input': 'hub-input' }
};
/**
 * The rows a table paints. Whoever uses it can write others, which do not carry Angular's marker, so a
 * rule that says `*` or `tr` never reaches them nor their cells. The row that says there is nothing has no
 * class and is always alone, and asking for that first keeps the browser from looking inside every other row.
 */
const OWN_ROWS = {
	paginable: '.hub-table__head-row, .hub-table__filter-row, .hub-table__body-row, :only-child:has(> td > hub-state-outlet)'
};
/** Whether the selectors go as they were written, and not with the weight they have in Angular. */
const AS_WRITTEN = process.env.WEIGHT === '0';
const dist = process.env.OUT ?? path.join(here, '../dist');
const wanted = process.argv.slice(2);
const every = fs.readdirSync(projects).filter((d) => !NOT_PORTED.includes(d) && !d.startsWith('.'));
const libs = every.filter((d) => !wanted.length || wanted.includes(d));

const walk = (dir) =>
	fs
		.readdirSync(dir, { withFileTypes: true })
		.flatMap((e) =>
			e.isDirectory()
				? ['node_modules', 'schematics', 'dist'].includes(e.name)
					? []
					: walk(path.join(dir, e.name))
				: [path.join(dir, e.name)]
		);

/** The sheets a library offers to be loaded by name. The ones that start with `_` are pieces of others. */
function publishedSheets(lib) {
	const file = path.join(projects, lib, 'ng-package.json');
	const { assets = [] } = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
	return assets
		.filter((asset) => asset.output === 'styles')
		.map((asset) => path.join(projects, lib, asset.input))
		.flatMap((dir) =>
			fs
				.readdirSync(dir)
				.filter((name) => /^[^_].*\.scss$/.test(name))
				.sort()
				.map((name) => path.join(dir, name))
		);
}

/** The styled components of a library, read from their decorators. */
function componentsOf(lib) {
	const found = [];
	for (const file of walk(path.join(projects, lib)).filter(
		(f) => f.endsWith('.ts') && !f.endsWith('.spec.ts') && !f.endsWith('.d.ts')
	)) {
		const code = fs.readFileSync(file, 'utf8');
		if (!code.includes('@Component')) continue;
		const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true);
		source.forEachChild((node) => {
			if (!ts.isClassDeclaration(node)) return;
			const decorator = ts
				.getDecorators(node)
				?.find((d) => ts.isCallExpression(d.expression) && d.expression.expression.getText() === 'Component');
			if (!decorator) return;
			const meta = Object.fromEntries(
				decorator.expression.arguments[0].properties.map((p) => [p.name?.getText(), p.initializer])
			);
			const text = (n) => (n && ts.isStringLiteralLike(n) ? n.text : null);
			const urls = meta.styleUrl ? [text(meta.styleUrl)] : meta.styleUrls ? meta.styleUrls.elements.map(text) : [];
			const inline = !meta.styles
				? []
				: ts.isArrayLiteralExpression(meta.styles)
					? meta.styles.elements.map(text)
					: [text(meta.styles)];
			const host = meta.host?.properties?.find((p) => ['class', "'class'"].includes(p.name.getText()));
			found.push({
				name: node.name.text,
				uses: meta.imports?.elements?.map((e) => e.getText()) ?? [],
				file,
				selector: text(meta.selector),
				global: /None/.test(meta.encapsulation?.getText() ?? ''),
				hostClass: text(host?.initializer),
				sheets: [
					...urls.map((u) => ({ file: path.resolve(path.dirname(file), u), code: null })),
					...inline.filter((c) => c?.trim()).map((c) => ({ file, code: c }))
				]
			});
		});
	}
	/* With equal weights the last rule wins, and Angular loads a component before the ones it is made of. */
	const order = new Set();
	const visit = (c, path = []) => {
		if (order.has(c) || path.includes(c)) return;
		for (const next of found.filter((other) => c.uses.includes(other.name)).reverse()) visit(next, [...path, c]);
		order.add(c);
	};
	[...found].reverse().forEach((c) => visit(c));
	return [...order].reverse();
}

/**
 * What stands for the host. A class weighs the same as the attribute Angular adds. A host without a
 * class of its own is matched by its tag, inside an `:is()` that brings it up to the same weight.
 */
function rootNode(root) {
	if (!root.tag) return selectorParser.className({ value: root.name });
	const list = [selectorParser.tag({ value: root.name }), selectorParser.className({ value: `${root.name}-host` })].map((n) =>
		selectorParser.selector({ nodes: [n] })
	);
	return selectorParser.pseudo({ value: ':is', nodes: list });
}

const isHostContext = (node) => node.type === 'pseudo' && node.value === ':host-context';

/**
 * Writes `:host-context(x)` the way Angular does: the host itself when it matches, or the host inside
 * something that does. With two of them, `a` and `b` may be the same element or one inside the other.
 * Followed by `:host(y)`, Angular only keeps the first case.
 */
function withoutHostContext(one, root) {
	const at = one.nodes.findIndex(isHostContext);
	if (at < 0) return [one.toString()];
	const isEnd = (node) => !node || node.type === 'combinator';
	let [start, end] = [at, at];
	while (!isEnd(one.nodes[start - 1])) start--;
	while (!isEnd(one.nodes[end])) end++;
	const part = one.nodes.slice(start, end);
	const contexts = part.filter(isHostContext).map((node) => node.nodes[0].toString().trim());
	const own = part
		.filter((node) => !isHostContext(node))
		.map((node) => (node.value === ':host' ? (node.nodes?.[0]?.toString() ?? '') : node.toString()))
		.join('')
		.trim();
	const onItself = part.some((node) => node.value === ':host' && node.nodes?.length);
	const text = (nodes) => nodes.map(String).join('');
	const combined = contexts
		.slice(1)
		.reduce((all, next) => all.flatMap((one) => [next + one, `${next} ${one}`, `${one} ${next}`]), [contexts[0]]);
	return combined.flatMap((context) => {
		/* A tag has to come first in its part, so what the host itself matches is written after it. */
		const outer = context.split(' ');
		const same = `${outer.slice(0, -1).join(' ')} ${rootNode(root)}${outer.at(-1)}${own}`.trim();
		const inside = `${context} ${rootNode(root)}${own}`;
		return (onItself ? [same] : [same, inside]).map(
			(host) => text(one.nodes.slice(0, start)) + host + text(one.nodes.slice(end))
		);
	});
}

/** Keeps the rules for the rows of a table, and for their cells, away from those it has not painted. */
function onlyOwnRows(one, rows) {
	const parts = [[]];
	for (const node of one.nodes) {
		if (node.value === '::ng-deep') break;
		if (node.type === 'combinator') parts.push([]);
		parts.at(-1).push(node);
	}
	parts.forEach((part, i) => {
		const inGroup = /^(> )?\s*(thead|tbody|:not\(caption\))/.test((parts[i - 1] ?? []).join('').trim());
		if (!inGroup || part[0].value.trim() !== '>' || part.some((node) => node.type === 'class')) return;
		one.insertAfter(part.at(-1), selectorParser.pseudo({ value: `:where(${rows})` }));
	});
}

/** Turns the selectors Angular understands into plain ones. */
function toPlain(css, root, from, global, { never = [], notFor = {}, ownRows } = {}) {
	const sheet = postcss.parse(css, { from });
	const problems = [];
	const loose = [];
	const weightless = [];
	sheet.walkRules((rule) => {
		if (rule.parent.type === 'atrule' && /keyframes$/.test(rule.parent.name)) return;
		/* Angular adds the mark of the component to `:root` too, and no page carries it there. */
		const kept = rule.selectors.filter(
			(one) => !never.some((pattern) => pattern.test(one)) && (global || !/^:root\b/.test(one))
		);
		if (!kept.length) rule.remove();
		else if (kept.length < rule.selectors.length) rule.selectors = kept;
	});
	sheet.walkRules((rule) => {
		if (!Object.keys(notFor).some((name) => rule.selector.includes(name))) return;
		rule.selector = selectorParser((list) =>
			list.walkClasses((n) => {
				/* `:where()` keeps the weight as it was. */
				if (notFor[n.value])
					n.parent.insertAfter(n, selectorParser.pseudo({ value: `:not(:where(${notFor[n.value]}))` }));
			})
		).processSync(rule.selector);
	});
	if (ownRows && !AS_WRITTEN)
		sheet.walkRules((rule) => {
			if (rule.parent.type === 'atrule' && /keyframes$/.test(rule.parent.name)) return;
			rule.selector = selectorParser((list) => list.each((one) => onlyOwnRows(one, ownRows))).processSync(rule.selector);
		});
	/*
	 * Angular adds an attribute to every part of a selector, so each part weighs one class more. The
	 * same weight is kept here by repeating a class, or two libraries would tie and the order decide.
	 */
	if (!global && !AS_WRITTEN) {
		sheet.walkRules((rule) => {
			if (rule.parent.type === 'rule' || (rule.parent.type === 'atrule' && /keyframes$/.test(rule.parent.name))) return;
			rule.selector = selectorParser((list) =>
				list.each((one) => {
					const parts = [[]];
					let deep = false;
					one.each((n) => {
						if (n.type === 'pseudo' && n.value === '::ng-deep') deep = true;
						if (n.type === 'combinator') parts.push([]);
						else if (!deep) parts.at(-1).push(n);
					});
					const marked = parts.filter(
						(nodes) =>
							nodes.some(
								(n) =>
									['class', 'tag', 'attribute', 'id', 'universal'].includes(n.type) ||
									(n.type === 'pseudo' && [':is', ':not'].includes(n.value))
							) && !nodes.some((n) => n.type === 'pseudo' && /^:host/.test(n.value))
					);
					const anchor = marked.flat().find((n) => n.type === 'class');
					if (anchor)
						for (let i = 0; i < marked.length; i++)
							anchor.parent.insertAfter(anchor, selectorParser.className({ value: anchor.value }));
					else if (marked.length) weightless.push(one.toString().trim());
				})
			).processSync(rule.selector);
		});
	}
	sheet.walkRules((rule) => {
		if (rule.parent.type === 'atrule' && /keyframes$/.test(rule.parent.name)) return;
		if (!/:host|::ng-deep/.test(rule.selector)) return;
		if (rule.selector.includes(':host-context'))
			rule.selector = selectorParser()
				.astSync(rule.selector)
				.nodes.flatMap((one) => withoutHostContext(one, root))
				.map((one) => one.trim())
				.join(',\n');
		rule.selector = selectorParser((list) => {
			list.walkPseudos((p) => {
				if (p.value === '::ng-deep') {
					const next = p.next();
					if (next?.type === 'combinator' && next.value.trim() === '') next.remove();
					p.remove();
				} else if (p.value === ':host') {
					if (p.nodes?.length > 1) problems.push(`${rule.selector}: several selectors in :host()`);
					const extra = p.nodes?.[0]?.clone().nodes ?? [];
					/* A variant of the root says enough by itself, and the name before it is only weight. */
					const isVariant = extra.some((n) => n.type === 'class' && n.value.startsWith(`${root.name}--`));
					p.replaceWith(...(AS_WRITTEN && isVariant ? [] : [rootNode(root)]), ...extra.map((n) => n.clone()));
				}
			});
		}).processSync(rule.selector, { lossless: true });
	});
	/* Without Angular's marker a bare `nav`, `.dropdown` or the tag of another component would reach the whole page: it stays under the root. */
	if (!global) {
		sheet.walkRules((rule) => {
			if (rule.parent.type === 'atrule' && /keyframes$/.test(rule.parent.name)) return;
			if (rule.parent.type === 'rule') return;
			rule.selector = selectorParser((list) => {
				list.each((one) => {
					let named = false;
					one.walk((n) => {
						if (
							(n.type === 'class' && n.value.startsWith('hub-')) ||
							(n.type === 'tag' && n.value === root.name) ||
							(n.type === 'attribute' && /^hub/.test(n.attribute)) ||
							(n.type === 'pseudo' && n.value === ':root')
						)
							named = true;
					});
					if (named || !one.nodes.length) return;
					loose.push(one.toString().trim());
					one.first.spaces.before = '';
					one.prepend(selectorParser.combinator({ value: ' ' }));
					one.prepend(rootNode(root));
				});
			}).processSync(rule.selector);
		});
	}
	return { css: sheet.toString(), problems, loose, weightless };
}

let sheets = 0;
const total = { problems: 0, left: 0, unprefixed: 0, tags: new Map(), noClass: [] };
for (const lib of libs) {
	const parts = [];
	const loadPaths = [
		path.join(projects, lib, 'src/lib/styles'),
		path.join(projects, lib, 'src'),
		path.join(projects, '..', 'node_modules'),
		path.join(projects, '../../node_modules'),
		projects
	];
	for (const c of componentsOf(lib)) {
		const first = c.selector?.split(',')[0].trim() ?? '';
		const root = c.hostClass
			? { name: c.hostClass.split(/\s+/)[0] }
			: /^[a-z]+(-[a-z]+)+$/.test(first)
				? { name: first, tag: true }
				: { name: 'hub-resizable' };
		if (!c.global && c.sheets.length && !c.hostClass) total.noClass.push(`${lib}: ${c.name} (${c.selector})`);
		for (const s of c.sheets) {
			const options = { loadPaths, style: 'expanded', charset: false, logger: sass.Logger.silent };
			const compiled =
				s.code === null
					? sass.compile(s.file, options)
					: sass.compileString(s.code, { ...options, url: new URL(`file://${s.file}`) });
			const { css, problems, loose, weightless } = toPlain(
				compiled.css.replace(/\/\*[\s\S]*?\*\//g, ''),
				root,
				s.file,
				c.global,
				{ never: NEVER_APPLIES[lib], notFor: NOT_FOR[lib], ownRows: OWN_ROWS[lib] }
			);
			if (weightless.length)
				console.log(
					`   ${lib} ${c.name}: no class to add weight to: ${[...new Set(weightless)].join(', ').slice(0, 160)}`
				);
			if (loose.length)
				console.log(
					`   ${lib} ${c.name}: ${loose.length} rules put under the root: ${[...new Set(loose)].join(', ').slice(0, 200)}`
				);
			problems.forEach((p) => console.log(`   ${lib} ${c.name}: ${p}`));
			total.problems += problems.length;
			sheets++;
			parts.push(`/* ${c.selector} */\n${css}`);
		}
	}
	/* A library that draws nothing by itself may publish sheets, as utils does with its tooltip. */
	if (!parts.length)
		for (const file of publishedSheets(lib)) {
			const { css } = sass.compile(file, { loadPaths, style: 'expanded', charset: false, logger: sass.Logger.silent });
			parts.push(css.replace(/\/\*[\s\S]*?\*\/\s*/g, ''));
			sheets++;
		}
	if (!parts.length) continue;
	const rules = parts.join('\n\n');
	/* It only counts as the first thing of a file, and only a sheet with letters outside ASCII needs it. */
	const out = /[^\x00-\x7f]/.test(rules) ? `@charset "UTF-8";\n${rules}` : rules;
	total.left += (out.match(/:host|::ng-deep|_ngcontent|_nghost/g) ?? []).length;
	postcss.parse(out).walkRules((rule) => {
		if (rule.parent.type === 'atrule' && /keyframes$/.test(rule.parent.name)) return;
		selectorParser((list) =>
			list.walkTags((t) => {
				if (t.value.includes('-')) total.tags.set(t.value, (total.tags.get(t.value) ?? 0) + 1);
			})
		).processSync(rule.selector);
	});
	const dir = path.join(dist, 'react', lib);
	fs.mkdirSync(dir, { recursive: true });
	fs.writeFileSync(path.join(dir, 'styles.css'), out);
	console.log(`${lib.padEnd(14)} ${String(parts.length).padStart(2)} sheets → ${(out.length / 1024).toFixed(1)} KB`);
}
console.log(`\n${sheets} sheets · Angular-only selectors left: ${total.left} · problems: ${total.problems}`);
console.log('custom element names used as selectors:', [...total.tags].map(([k, v]) => `${k} ×${v}`).join(', ') || 'none');
console.log(
	`encapsulated components without a class on their host (${total.noClass.length}):\n   ${total.noClass.join('\n   ')}`
);

/* The list the comparison uses to tell the styles of the libraries from those of the site. */
fs.writeFileSync(
	path.join(dist, 'components.json'),
	JSON.stringify(
		every.flatMap((lib) =>
			componentsOf(lib).map((c) => ({
				lib,
				name: c.name,
				selector: c.selector,
				global: c.global,
				styled: c.sheets.length > 0
			}))
		),
		null,
		'\t'
	)
);
