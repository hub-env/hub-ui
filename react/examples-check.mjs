/**
 * Proves that each example of the site is the same thing in Angular and in React: same markup, same
 * accessibility tree, same look, same place and same answer to the mouse and the keyboard.
 *
 * It opens the examples of a library twice, side by side, with the clock and the random numbers under
 * control, and compares them after loading and after every step of an automatic walk: point at each
 * control, press it, leave with Escape, reach it with the keyboard and use its keys.
 *
 * It does the same with the playground of each library that has one: every control, value by value.
 *
 * An example whose text speaks of Angular, `<hub-icon name="house" />`, says something else in React. Those
 * words are declared one by one in `src/app/i18n/react/<library>.json`, `{ "examples": { "id": [["from", "to"]] } }`,
 * and changed on the Angular side before comparing. One that the example does not say is a difference. A part of
 * an example about something React does not have, `{ "without": "<selector>", "of": "runInZone" }`, is taken out,
 * and `of` has to be an exception of the package. The texts of the site that the page says in its own way in
 * React are changed too, whole.
 *
 * Usage: node react/examples-check.mjs <site root> [library…]
 *   PAGE=examples|playground   only one of the two pages
 *   SAME=1            Angular against Angular. What differs here is not steady: no React version could match it
 *   VIEW=mobile|dark|rtl   instead of a light desktop
 *   EXAMPLE=a,b       only these examples
 *   CONTROLS=5        how many controls of each example it uses (12 by default)
 *   WORKERS=6         pairs of pages open at the same time (4 by default)
 *   TRIES=3           a difference counts when it shows up in this many attempts, each on new pages and the later
 *                     ones slower (1 by default).
 *                     A busy machine may be late once; a real difference is always there
 *   BREAK=markup|look|answer|scroll|page|missing   spoils the React side on purpose: the check has to notice
 *   TEXTS=<folder>    takes `<library>.json` from there when it exists, for words still being written
 *   OUT=<file>        writes the result as JSON
 */
import { createServer } from 'node:http';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import ts from 'typescript';
import { angularSurface } from './api-check.mjs';

const site = path.resolve(process.argv[2]);
const { chromium } = createRequire(path.join(site, 'package.json'))('playwright');
const www = path.resolve(site, process.env.WWW ?? 'dist/check/browser');
const view = process.env.VIEW ?? 'desktop';
const limit = Number(process.env.CONTROLS ?? 12);
const same = Boolean(process.env.SAME);
const TRIES = Number(process.env.TRIES ?? 1);
const MISSING = 'there is no React version of it';
const NO_EXAMPLES = ['ds', 'mcp', 'installer'];
const wanted = process.argv.slice(3);
const libs = fs
	.readdirSync(path.join(site, 'libraries/projects'))
	.filter((d) => !d.startsWith('.') && !NO_EXAMPLES.includes(d) && (!wanted.length || wanted.includes(d)));

const types = {
	'.js': 'text/javascript',
	'.css': 'text/css',
	'.html': 'text/html',
	'.json': 'application/json',
	'.svg': 'image/svg+xml',
	'.woff2': 'font/woff2'
};
const server = createServer((req, res) => {
	let file = path.join(www, decodeURIComponent(new URL(req.url, 'http://x').pathname));
	if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
	if (!fs.existsSync(file) && !path.extname(file)) file = path.join(www, 'index.html');
	if (!file.startsWith(www) || !fs.existsSync(file)) return res.writeHead(404).end();
	res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' });
	fs.createReadStream(file).pipe(res);
}).listen(0);
const base = `http://localhost:${server.address().port}`;
/* The browser animates the scroll of the keyboard on its own, out of reach of the clock the pages are given. */
const browser = await chromium.launch({ args: ['--disable-smooth-scrolling'] });

/**
 * `<hub-badge variant="soft">` leaves `variant="soft"` written in the page, and `<button hubButton>`
 * leaves `hubbutton`. They are how Angular is told things, not part of the result, so they are left
 * out, unless the browser itself gives that attribute a meaning on that element.
 */
const written = { tags: {}, any: [] };
for (const lib of libs.length
	? fs.readdirSync(path.join(site, 'libraries/projects')).filter((d) => !d.startsWith('.') && !NO_EXAMPLES.includes(d))
	: []) {
	for (const item of angularSurface(lib).filter((i) => i.selector)) {
		const inputs = item.inputs.map((i) => i.toLowerCase());
		for (const one of item.selector.split(',')) {
			const tag = /^\s*([a-z][\w-]*)/.exec(one)?.[1];
			const names = [...one.matchAll(/\[([\w-]+)/g)].map((m) => m[1].toLowerCase());
			if (tag?.includes('-') && !names.length) (written.tags[tag] ??= []).push(...inputs);
			else written.any.push(...names, ...inputs);
		}
	}
	/*
	 * `<i hubChipLeading>` says where the icon goes, and stays written too. So does a directive the library keeps to
	 * itself. No attribute of the browser has a capital letter.
	 */
	const sources = path.join(site, 'libraries/projects', lib, 'src');
	for (const file of fs.readdirSync(sources, { recursive: true }).filter((f) => /\.(ts|html)$/.test(f)))
		for (const [, slot, own] of fs
			.readFileSync(path.join(sources, file), 'utf8')
			.matchAll(/<ng-content[^>]*\sselect="([^"]+)"|\bselector: '([^']+)'/g))
			written.any.push(
				...[...(slot ?? own).matchAll(/\[([\w-]+)/g)].flatMap(([, name]) =>
					slot || /[A-Z]/.test(name) ? [name.toLowerCase()] : []
				)
			);
}

/** The words of each example that change from Angular to React, `[from, to]` by its id. */
const wordsOf = (lib) => {
	const file = [process.env.TEXTS, 'src/app/i18n/react']
		.map((folder) => folder && path.resolve(site, folder, `${lib}.json`))
		.find((one) => one && fs.existsSync(one));
	return (file && JSON.parse(fs.readFileSync(file, 'utf8')).examples) ?? {};
};

/** What the site says in Angular and what it says in React, for the texts the page of a library changes. */
async function textsOf(lib) {
	const file = path.join(site, 'src/app/generated/react', `${lib}.ts`);
	if (!fs.existsSync(file)) return [];
	const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
		compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 }
	});
	const { REACT_DOCS } = await import(`data:text/javascript,${encodeURIComponent(outputText)}`);
	const language = view === 'rtl' ? 'ar' : 'en';
	const [own, english] = [language, 'en'].map((name) =>
		JSON.parse(fs.readFileSync(path.join(site, `src/app/i18n/docs/${name}.json`), 'utf8'))
	);
	const at = (dictionary, key) => key.split('.').reduce((branch, part) => branch?.[part], dictionary);
	return Object.entries(REACT_DOCS.texts).flatMap(([key, said]) => {
		const text = at(own, key) ?? at(english, key);
		return typeof text === 'string' ? [[text.replace(/\s+/g, ' ').trim(), said[language] ?? said.en]] : [];
	});
}

/** Runs in the page before anything else: the same "random" numbers on both sides, and the readers. */
const prepare = ({ written, words, texts }) => {
	let seed = 7;
	const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
	Math.random = next;
	crypto.getRandomValues = (list) => {
		for (let i = 0; i < list.length; i++) list[i] = Math.floor(next() * 256);
		return list;
	};
	crypto.randomUUID = () => 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(next() * 16).toString(16));

	const REFERS = new Set([
		'id',
		'for',
		'aria-labelledby',
		'aria-describedby',
		'aria-controls',
		'aria-activedescendant',
		'aria-owns',
		'aria-details',
		'aria-errormessage',
		'aria-flowto',
		'headers',
		'list',
		'popovertarget',
		'name'
	]);
	const hash = (text) => {
		let h = 5381;
		for (let i = 0; i < text.length; i++) h = (h * 33) ^ text.charCodeAt(i);
		return (h >>> 0).toString(36);
	};

	/** Generated names change between versions, so each one is replaced by the order in which it appears. */
	const namer = () => {
		const seen = new Map();
		return (id) => {
			if (!seen.has(id)) seen.set(id, `#${seen.size + 1}`);
			return seen.get(id);
		};
	};

	const any = new Set(written.any);
	const native = new Map();
	/** Whether the browser knows this attribute on this kind of element. */
	const means = (e, attribute) => {
		if (!native.has(e.localName)) {
			const names = new Set(['for', 'class']);
			for (const key in e) names.add(key.toLowerCase());
			native.set(e.localName, names);
		}
		return native.get(e.localName).has(attribute);
	};
	const ALWAYS = /^(aria-.*|class|style|id|role|tabindex|dir|lang|hidden|inert)$/;

	/**
	 * React writes what a field holds as an attribute too, and Angular only as a property. The property is
	 * compared below, so the attribute says nothing new. In a box, `value` is what the form sends.
	 */
	const mirrors = (e, attribute) => {
		if (e.localName !== 'input') return false;
		if (/^(checkbox|radio)$/.test(e.type)) return attribute === 'checked';
		if (attribute !== 'value') return false;
		/* A range rounds what it is given to its step, and a number drops what it cannot read. */
		const field = e.cloneNode();
		field.value = e.getAttribute('value');
		return field.value === e.value;
	};
	/** Angular numbers the options whose value is not a text («0: 10») to find them again. The number is its own. */
	const held = (e, value) =>
		/^(select|option)$/.test(e.localName) && /^\d+: /.test(value) ? value.replace(/^\d+: (null$|undefined$)?/, '') : value;
	const attributes = (e, name) => {
		const out = [];
		/* The order in which each framework writes them would change which name is seen first. */
		for (const a of [...e.attributes].sort((x, y) => (x.name < y.name ? -1 : 1))) {
			if (/^(_ng|ng-|ng$|ngskiphydration$)/.test(a.name)) continue;
			if (mirrors(e, a.name)) continue;
			/* Neither is valid below 1, so the browser takes no notice, and React does not write it. */
			if (/^(rows|cols)$/.test(a.name) && Number(a.value) < 1) continue;
			if (!ALWAYS.test(a.name) && (written.tags[e.localName]?.includes(a.name) || (any.has(a.name) && !means(e, a.name))))
				continue;
			let value = a.value;
			if (a.name === 'class') {
				value = [...e.classList]
					.filter((c) => !/^ng-/.test(c))
					.map((c) => (/-owner-\d+$/.test(c) ? name(c) : c))
					.sort()
					.join(' ');
				if (!value) continue;
			} else if (a.name === 'style') {
				value = [...e.style]
					.sort()
					.map((p) => `${p}:${e.style.getPropertyValue(p)}`)
					.join(';');
				if (!value) continue;
			} else if (REFERS.has(a.name)) value = value.split(/\s+/).filter(Boolean).map(name).join(' ');
			else if (a.name === 'href' && /^#./.test(value)) value = `#${name(value.slice(1))}`;
			/* React refuses a link that runs code. Both of these go nowhere, and the page would say if one did. */
			else if (a.name === 'href' && value === 'javascript:void(0)') value = '#';
			else if (a.name === 'value') value = held(e, value);
			else if (/^data-.*-(owner|key|id)$/.test(a.name))
				value = value
					.split(':')
					.map((piece) => (/^(root|\d*)$/.test(piece) ? piece : name(piece)))
					.join(':');
			else if (value.startsWith('blob:')) value = 'blob:';
			else value = value.replace(/url\(#([^)]+)\)/g, (_, id) => `url(${name(id)})`);
			out.push(`${a.name}="${value}"`);
		}
		/* What the person sees in a field is not in its attributes. */
		for (const p of ['value', 'checked', 'selected', 'indeterminate', 'open'])
			if (
				p in e &&
				typeof e[p] !== 'object' &&
				!(p === 'value' && ['LI', 'BUTTON', 'PROGRESS', 'METER'].includes(e.tagName))
			)
				out.push(`.${p}=${p === 'value' ? held(e, e[p]) : e[p]}`);
		return out.sort().join(' ');
	};
	/**
	 * An adapter of React needs an element of its own to paint in, where Angular paints next to a comment.
	 * This one has no box and says nothing, so it is read as if its content were in its place.
	 */
	const wraps = (e) => e.localName === 'span' && e.attributes.length === 1 && e.style.cssText === 'display: contents;';
	const pieces = (parent) => [...parent.childNodes].flatMap((e) => (wraps(e) ? pieces(e) : [e]));
	const elements = (root) => [...root.querySelectorAll('*')].filter((e) => !wraps(e));
	const write = (node, name, depth, out) => {
		out.push(`${'  '.repeat(depth)}<${node.localName} ${attributes(node, name)}>`);
		inside(node, name, depth + 1, out);
	};
	/** Each framework cuts a sentence into pieces of its own, so the text is read as a whole. */
	const inside = (parent, name, depth, out) => {
		/* The text of a field of several lines is its value too. */
		if (parent.localName === 'textarea') return;
		let text = '';
		const flush = () => {
			const t = text.replace(/\s+/g, ' ').trim();
			if (t) out.push(`${'  '.repeat(depth)}"${t}"`);
			text = '';
		};
		for (const child of pieces(parent)) {
			if (child.nodeType === Node.TEXT_NODE) text += child.data;
			else if (child.nodeType === Node.ELEMENT_NODE && !['SCRIPT', 'STYLE', 'LINK'].includes(child.tagName)) {
				flush();
				write(child, name, depth, out);
			}
		}
		flush();
	};
	/** The example without the element that carries it, which is only the frame each framework needs. */
	const stage = () => document.querySelector('.hub-playground__stage');
	/** A playground shows a component of the library, or one of the site made for it, which is a frame too. */
	const ofPlayground = () => {
		const shown = stage().firstElementChild;
		const own = shown?.localName.includes('-') && !(shown.localName in written.tags);
		return own ? shown : stage();
	};
	const outlet = (id) => document.querySelector(`example-viewer[id="${id}"] .example-viewer-body > *`);
	/** An Angular example can write on its own element. In React that is one element more, inside of the outlet. */
	const frame = (id) => {
		if (id === 'playground') return ofPlayground();
		const shown = outlet(id);
		return shown?.dataset.framed === undefined ? shown : shown.firstElementChild;
	};
	/** The example, and what it hangs from the body: panels, dialogs, messages. */
	const roots = (id) =>
		[
			frame(id),
			...[...document.body.children].filter(
				(e) =>
					!['APP-ROOT', 'SCRIPT', 'STYLE', 'LINK', 'NOSCRIPT'].includes(e.tagName) &&
					!(window.__still ?? []).includes(e)
			)
		].filter(Boolean);
	/** The example and everything it is inside of: one of them scrolls, which one depends on the width. */
	const around = (id) => {
		const list = [];
		for (let e = frame(id); e; e = e.parentElement) list.push(e);
		return list;
	};
	const found = new Set();
	const reworded = new WeakMap();
	/** Says an example with the words of React. A text is changed again when Angular writes it again. */
	const whole = new Map(texts);
	const pairs = (id) => (words[id] ?? []).filter(Array.isArray);
	const inReact = (id, data) => {
		/* Words that take several lines are a piece of code, and its lines are part of how it looks. */
		for (const [from, to] of pairs(id))
			if (from.includes('\n') && data.includes(from)) {
				found.add(`${id} ${from}`);
				return data.replace(from, () => to);
			}
		const before = data.replace(/\s+/g, ' ');
		let text = whole.has(before.trim()) ? before.replace(before.trim(), () => whole.get(before.trim())) : before;
		for (const [from, to] of pairs(id))
			if (text.includes(from)) {
				found.add(`${id} ${from}`);
				text = text.replace(from, () => to);
			}
		return text === before ? data : text;
	};
	const reword = (id) => {
		if (!words[id] && !whole.size) return;
		for (const { without } of words[id] ?? []) {
			const part = without && !found.has(`${id} ${without}`) && frame(id)?.querySelector(without);
			if (!part) continue;
			found.add(`${id} ${without}`);
			part.remove();
		}
		for (const root of roots(id)) {
			const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
			for (let node = walker.nextNode(); node; node = walker.nextNode()) {
				if (reworded.get(node) === node.data) continue;
				const text = inReact(id, node.data);
				if (text !== node.data) node.data = text;
				reworded.set(node, text);
			}
			/* The frame some examples have on the site is told its texts as attributes, which stay written. */
			for (const e of root.querySelectorAll('app-example-container'))
				for (const name of ['title', 'description']) {
					const data = e.getAttribute(name);
					if (data === null || reworded.get(e)?.[name] === data) continue;
					const text = inReact(id, data);
					if (text !== data) e.setAttribute(name, text);
					reworded.set(e, { ...reworded.get(e), [name]: text });
				}
		}
	};
	const CONTROLS =
		'button, a[href], input, select, textarea, summary, [role=button], [role=tab], [role=menuitem], [role=option], [role=switch], [role=checkbox], [role=slider], [role=gridcell], [tabindex="0"], [contenteditable]';

	/** What a person could use now in the example, in the order of the page. */
	const usable = (id) =>
		[...document.querySelectorAll(`example-viewer[id="${id}"] .example-viewer-body :is(${CONTROLS})`)].filter(
			(e) => e.checkVisibility() && !e.disabled && !e.closest('[inert]')
		);

	window.__hub = {
		/** Without this an example that nobody wrote in React would show the Angular one and pass. */
		isReact: (id) => (id === 'playground' ? stage().firstElementChild : outlet(id))?.localName === 'react-outlet',
		tabs: () => document.querySelectorAll('.hub-playground__tab').length,
		tab: (i) => document.querySelectorAll('.hub-playground__tab')[i]?.click(),
		reset: () => document.querySelector('.hub-playground__reset')?.click(),
		/**
		 * The tree takes the number of a field from its attribute, which only React writes, where a browser
		 * takes it from the field. While the tree is read, both have it.
		 */
		spin: (on) => {
			for (const e of document.querySelectorAll('input[type=number]'))
				if (on && e.value && !e.hasAttribute('value')) {
					e.setAttribute('value', e.value);
					e.dataset.spin = '';
				} else if (!on && 'spin' in e.dataset) {
					e.removeAttribute('value');
					delete e.dataset.spin;
				}
		},
		/** `[control, value]` of everything the playground lets the reader change. */
		values: () =>
			[...document.querySelectorAll('.hub-playground__controls .hub-playground__field')].flatMap((field, i) => {
				const label = field.querySelector('.hub-playground__label-text')?.textContent.trim() ?? String(i);
				const box = field.querySelector('input[type=checkbox]');
				if (box) return [[i, label, !box.checked]];
				const list = field.querySelector('select');
				if (list) return [...list.options].map((o) => [i, label, o.value]);
				const input = field.querySelector('input');
				if (!input) return [];
				if (input.type === 'color') return [[i, label, '#7c3aed']];
				if (['number', 'range'].includes(input.type))
					return [...new Set([input.min || '0', input.max || '7'])].map((v) => [i, label, v]);
				return [
					[i, label, 'Another text'],
					[i, label, '']
				];
			}),
		set: (i, value) => {
			const input = document
				.querySelectorAll('.hub-playground__controls .hub-playground__field')
				[i]?.querySelector('input, select');
			if (!input) return;
			if (typeof value === 'boolean') {
				if (input.checked !== value) input.click();
				return;
			}
			input.value = value;
			for (const type of ['input', 'change']) input.dispatchEvent(new Event(type, { bubbles: true }));
		},
		ids: () => [...document.querySelectorAll('example-viewer')].map((e) => e.id).filter(Boolean),
		start: () => {
			window.__still = [...document.body.children];
		},
		/** Leaves only one example on the page, seen from the top: the rest would slow every reading down. */
		only: (id) => {
			document.querySelectorAll('example-viewer').forEach((e) => {
				e.style.display = e.id === id ? '' : 'none';
			});
			around(id).forEach((e) => (e.scrollTop = 0));
			reword(id);
		},
		/** Words that were going to change and the example never says. */
		unsaid: (id) =>
			(words[id] ?? [])
				.map((one) => (Array.isArray(one) ? one[0] : one.without))
				.filter((from) => !found.has(`${id} ${from}`)),
		spoil: (how) => {
			const body = document.querySelector('.hub-playground__stage, example-viewer .example-viewer-body');
			const first = body.querySelector('[class*=hub-]');
			if (how === 'markup') first.setAttribute('aria-label', 'spoiled');
			/* Only the look changes here: the markup stays as it was, or the first comparison would already tell. */
			if (how === 'look')
				document.head.append(
					Object.assign(document.createElement('style'), {
						textContent:
							':is(.example-viewer-body, .hub-playground__stage) [class*=hub-]{letter-spacing:.1px!important}'
					})
				);
			if (how === 'answer')
				document.addEventListener(
					'click',
					(e) => {
						if (e.target.closest?.('.example-viewer-body')) e.stopImmediatePropagation();
					},
					true
				);
			if (how === 'scroll')
				document.addEventListener('keydown', (e) => {
					for (let p = e.target; p; p = p.parentElement) p.scrollTop += 9;
				});
			if (how === 'page') document.body.classList.add('spoiled');
		},
		/**
		 * Text of the example as it is now, with the element that has the focus and what it does to the
		 * page around it. The last line says how far everything is scrolled.
		 */
		markup: (id) => {
			reword(id);
			const name = namer();
			const out = [];
			const said = attributes(frame(id), name).match(/(?<![\w-])(tabindex|role|aria-[\w-]+)="[^"]*"/g);
			if (said) out.push(`frame: ${said.join(' ')}`);
			roots(id).forEach((r, i) => (i ? write(r, name, 0, out) : inside(r, name, 0, out)));
			const all = roots(id).flatMap((r, i) => [...(i ? [r] : []), ...elements(r)]);
			out.push(`focus: ${all.indexOf(document.activeElement)}`);
			for (const e of [document.documentElement, document.body]) out.push(`${e.localName}: ${attributes(e, name)}`);
			const scrolled = (e, who) =>
				Math.max(Math.abs(e.scrollLeft), Math.abs(e.scrollTop)) > 1 ? [`${who} ${e.scrollLeft},${e.scrollTop}`] : [];
			out.push(
				[
					'scroll:',
					...around(id).flatMap((e) => scrolled(e, 'page')),
					...all.flatMap((e, i) => scrolled(e, `#${i}`))
				].join(' ')
			);
			return out;
		},
		/** One line per element: a digest of every computed property of it and of its two pseudo-elements. */
		look: (id) =>
			window.__hub.dressed(id).map((e) =>
				[null, '::before', '::after']
					.map((pseudo) => {
						const s = getComputedStyle(e, pseudo);
						return pseudo && s.content === 'none'
							? '-'
							: hash(
									[...s]
										.filter((p) => !p.startsWith('--'))
										.map((p) => s.getPropertyValue(p))
										.join('|')
								);
					})
					.join(' ')
			),
		dressed: (id) =>
			roots(id)
				.flatMap((r, i) => [...(i ? [r] : []), ...elements(r)])
				.filter((e) => !(e instanceof SVGElement && e.tagName !== 'svg')),
		/** Every property of one element, to say in what it differs. */
		properties: (id, i) => {
			const e = window.__hub.dressed(id)[i];
			return [
				['who', `<${e.localName} class="${e.getAttribute('class') ?? ''}">`],
				...[null, '::before', '::after'].flatMap((pseudo) => {
					const s = getComputedStyle(e, pseudo);
					return [...s].filter((n) => !n.startsWith('--')).map((n) => [`${n}${pseudo ?? ''}`, s.getPropertyValue(n)]);
				})
			];
		},
		controls: (id) => usable(id).length,
		/** Brings a control to the middle of the screen and says where the pointer has to go. */
		mark: (id, i) => {
			const e = usable(id)[i];
			if (!e) return null;
			const box = (e.scrollIntoView({ block: 'center' }), e.getBoundingClientRect());
			return {
				x: box.x + box.width / 2,
				y: box.y + box.height / 2,
				link: Boolean(e.closest('a[href]:not([href^="#"])')),
				typing: e.matches(
					'input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]), textarea, [contenteditable]'
				),
				file: e.matches('input[type=file], input[type=color]')
			};
		},
		focus: (id, i) => usable(id)[i]?.focus(),
		/** Goes back up from the end of the page, until a whole screen is left below. Says whether it has moved. */
		makeRoom: (id) =>
			around(id).filter((e) => {
				const before = e.scrollTop;
				const left = e.scrollHeight - e.clientHeight - before;
				if (before) e.scrollTop -= Math.max(0, e.clientHeight - left);
				return e.scrollTop !== before;
			}).length > 0,
		onLink: () => document.activeElement?.matches('a[href]:not([href^="#"])') ?? false
	};
};

const START = new Date('2026-06-15T10:00:00');
async function open(lib, framework, where = 'examples', framesFirst = false) {
	const context = await browser.newContext({
		viewport: view === 'mobile' ? { width: 390, height: 844 } : { width: 1440, height: 900 },
		reducedMotion: 'reduce',
		colorScheme: view === 'dark' ? 'dark' : 'light',
		locale: 'en-GB',
		timezoneId: 'Europe/Madrid'
	});
	const page = await context.newPage();
	const errors = [];
	page.on('pageerror', (e) => errors.push(String(e).split('\n')[0]));
	await page.route(
		(url) => url.hostname !== 'localhost',
		(route) => route.abort()
	);
	/* A whole frame of the browser, which keeps its own pace once the clock is ours. */
	await page.addInitScript(() => {
		const next = window.requestAnimationFrame.bind(window);
		const { port1, port2 } = new MessageChannel();
		window.__frame = () =>
			new Promise((done) => {
				port1.onmessage = done;
				next(() => port2.postMessage(0));
			});
	});
	await page.clock.install({ time: START });
	/*
	 * A browser runs at once all that was left for the next frame. The stopped clock lets real frames go by between
	 * one piece of work and the next, and on a busy machine the pointer entered what one of them had just drawn
	 * before the other had given it the focus.
	 */
	await page.addInitScript(() => {
		const ask = window.requestAnimationFrame;
		let last = 0;
		let asked = false;
		const waiting = new Map();
		window.requestAnimationFrame = (work) => {
			waiting.set(++last, work);
			if (!asked) {
				asked = true;
				ask((now) => {
					asked = false;
					for (const id of [...waiting.keys()]) {
						const run = waiting.get(id);
						waiting.delete(id);
						try {
							run?.(now);
						} catch (error) {
							reportError(error);
						}
					}
				});
			}
			return last;
		};
		window.cancelAnimationFrame = (id) => void waiting.delete(id);
	});
	/*
	 * A browser usually paints the frame that follows a click before it runs the timers the click has left. With
	 * the clock stopped those timers always come first, and what Angular has not painted by then has no size yet.
	 * The first attempt takes that order, and the later ones the one of a browser.
	 */
	if (framesFirst)
		await page.addInitScript(() => {
			const later = window.setTimeout;
			window.setTimeout = (run, wait, ...rest) => later(run, wait >= 1 ? wait : 17, ...rest);
		});
	/* The cookie notice covers the controls of a small screen until somebody answers it. */
	await page.addInitScript(() => localStorage.setItem('hub-ui.analytics-consent', 'denied'));
	/* Chosen as a reader who comes back, and not in the address: some examples write the address, and it has to be one. */
	await page.addInitScript((chosen) => sessionStorage.setItem('hub-ui.framework', chosen), framework);
	/*
	 * The site writes in the address which example is on screen, and moves the page there later on. Without its
	 * marks it stops. They go as soon as they appear: React takes longer to arrive, and only its page had the time.
	 */
	await page.addInitScript(() => {
		const marks = '[data-hub-nav-scroll-spy-section]:has(example-viewer)';
		window.__marks = new MutationObserver(() =>
			document.querySelectorAll(marks).forEach((e) => e.removeAttribute('data-hub-nav-scroll-spy-section'))
		);
		window.__marks.observe(document, {
			subtree: true,
			childList: true,
			attributes: true,
			attributeFilter: ['data-hub-nav-scroll-spy-section']
		});
	});
	const asItIs = framework === 'react' || same;
	await page.addInitScript(prepare, {
		written,
		words: asItIs ? {} : wordsOf(lib),
		texts: asItIs ? [] : await textsOf(lib)
	});
	await page.goto(`${base}/${view === 'rtl' ? 'ar' : 'en'}/${lib}/${where}/`, {
		waitUntil: 'load',
		timeout: 20000
	});
	await page.waitForSelector(
		where === 'playground' ? '.hub-playground__stage > *' : 'example-viewer .example-viewer-body > *',
		{ timeout: 15000 }
	);
	/* React comes after the page, and an example may measure itself as soon as it is painted: before the styles below. */
	if (framework === 'react')
		await page
			.waitForFunction(
				() => {
					const outlets = [
						...document.querySelectorAll(
							'.example-viewer-body > react-outlet, .hub-playground__stage > react-outlet'
						)
					];
					return outlets.length > 0 && outlets.every((outlet) => outlet.hasChildNodes());
				},
				undefined,
				{ timeout: 10000 }
			)
			.catch(() => undefined);
	/* A link that leaves the page would end the walk: the page stays, and where it wanted to go is compared. */
	await page.route('**/*', (route) => {
		if (!route.request().isNavigationRequest()) return route.fallback();
		errors.push(`it leaves for ${new URL(route.request().url()).pathname}`);
		return route.fulfill({ status: 204 });
	});
	await page.evaluate(() => {
		window.__marks.disconnect();
		document.querySelectorAll('link[rel=stylesheet]').forEach((l) => (l.media = 'all'));
		const still = document.createElement('style');
		/* The page names each framework, and a longer name may take one more line and move the examples down. */
		still.textContent =
			/* At the end of the page, what leaves takes the scroll back with it, and how far depends on who repaints first. */
			'body::after{content:"";display:block;height:200vh}' +
			/* The browser corrects the scroll of the page for what comes or goes on it, and how much depends on that too. */
			'html{overflow-anchor:none}' +
			'.library-page__header-content>*,.library-page__content :is(h2,h3,h4,p)[class*=library-page__],.example-viewer-title p{white-space:nowrap!important;overflow:hidden!important}' +
			'*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important}';
		document.head.append(still);
	});
	await page.waitForTimeout(900);
	await page.clock.pauseAt(new Date(START.getTime() + 60_000));
	await page.clock.runFor(1500);
	await page.evaluate(() => window.__hub.start());
	return { page, errors, context };
}

/**
 * Lets about a quarter of a second go by. A browser tells the page that something has moved or changed size
 * before the next frame runs, and a component may depend on that order, so each jump of the clock waits
 * for a real frame. The time is not a round number, so that no interval ends exactly with it: whether it
 * has already run would depend on which of the two pages started it first.
 */
const settle = async (page, jumps = [20, 243]) => {
	for (const time of jumps) {
		await page.evaluate(() => window.__frame());
		await page.clock.runFor(time);
	}
};
/** The same, a frame at a time, for a second look. */
const settleCarefully = (page) => settle(page, [20, 20, 20, 20, 20, 163]);
/**
 * Two frames go by between pressing and letting go, and between one key and the next, as with a person. With
 * the clock stopped they would come together, and what a page does after the first would never be seen. In the
 * second one the browser says what the pointer is over, when what was there has gone: with a single frame, a
 * tooltip opened before or after the clock moved, by chance.
 */
const breathe = async (page) => {
	await page.evaluate(() => window.__frame());
	await page.evaluate(() => window.__frame());
	await page.clock.runFor(20);
};
const press = async (page, { x, y }) => {
	await page.mouse.move(x, y);
	await page.mouse.down();
	await breathe(page);
	await page.mouse.up();
};
const strike = async (page, key) => {
	await page.keyboard.down(key);
	await breathe(page);
	await page.keyboard.up(key);
};
const type = async (page, text) => {
	for (const key of text) {
		await strike(page, key);
		await breathe(page);
	}
	/*
	 * The browser keeps the caret in sight at every key, and how far it moves the page depends on whether the
	 * framework repaints before or after it. With the whole field in sight, both pages end in the same place.
	 */
	await page.evaluate(() => document.activeElement.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
};
/** The same value, allowing for the hundredths of a pixel the browser loses when a sentence comes in several pieces. */
const alike = (a = '', b = '', margin = /px/.test(a) ? 0.05 : 0) => {
	if (a === b) return true;
	const numbers = /-?\d+(?:\.\d+)?/g;
	if (a.replace(numbers, '') !== b.replace(numbers, '')) return false;
	const [x, y] = [a.match(numbers) ?? [], b.match(numbers) ?? []];
	return x.every((value, i) => Math.abs(value - y[i]) <= margin);
};
/** The scroll moves by whole pixels, so those hundredths may take it to the next one. */
const equal = (a, b) => a.slice(0, -1).join('\n') === b.slice(0, -1).join('\n') && alike(a.at(-1), b.at(-1), 1);
const firstDifference = (a, b) => {
	const i = a.findIndex((line, n) => line !== b[n]);
	const at = i < 0 ? a.length : i;
	return `${a[at]?.trim() ?? '(nothing)'}  ≠  ${b[at]?.trim() ?? '(nothing)'}`;
};

/** Compares some examples of a library: the ones it is given, or the first ones, leaving the rest in the queue. */
async function compareLibrary({ lib, ids: given, where, attempt }) {
	const [a, b] = await Promise.all([
		open(lib, 'angular', where, attempt > 1),
		open(lib, same || process.env.BREAK === 'missing' ? 'angular' : 'react', where, attempt > 1)
	]);
	const both = (action) => Promise.all([action(a.page), action(b.page)]);
	const calm = attempt > 1 ? settleCarefully : settle;
	const problems = [];
	let ids = given;
	let steps = 0;
	let seen = '';
	if (process.env.BREAK) await b.page.evaluate((how) => window.__hub.spoil(how), process.env.BREAK);
	/** Compares what has gone wrong since the last time, so that each error belongs to an example. */
	const compareErrors = (id) => {
		const [x, y] = [a.errors.splice(0), b.errors.splice(0)];
		if (x.join() !== y.join()) problems.push([id, 'errors and pages it leaves for', firstDifference(x, y)]);
	};
	const compareWords = async (id) => {
		const unsaid = await a.page.evaluate((one) => window.__hub.unsaid(one), id);
		if (unsaid.length) problems.push([id, 'words that change', `the example never says "${unsaid[0]}"`]);
	};
	const finish = async (examples) => {
		compareErrors('');
		await Promise.all([a.context.close(), b.context.close()]);
		return { lib, examples, steps, problems, ids };
	};
	/** An example passes only when it is really drawn by React. */
	const isThere = async (id) => {
		if (same || (await b.page.evaluate((one) => window.__hub.isReact(one), id))) return true;
		problems.push([id, 'at the start', MISSING]);
		return false;
	};
	const compare = async (id, step, look) => {
		steps++;
		const readBoth = () => both((p) => p.evaluate((one) => window.__hub.markup(one), id));
		let [x, y] = await readBoth();
		/* The clock is under control, but not what the browser announces when it is ready, such as a size or a scroll: a busy machine takes longer. */
		for (let tries = 0; tries < 7 && !equal(x, y); tries++) {
			await both(async (p) => {
				await p.waitForTimeout(30 * 2 ** tries);
				await calm(p);
			});
			[x, y] = await readBoth();
		}
		if (!equal(x, y)) {
			problems.push([id, step, firstDifference(x, y)]);
			return false;
		}
		/* Reading every style is the slow part, so it waits for the markup to change. */
		const text = x.slice(0, -1).join('\n');
		if (look && seen !== text) {
			seen = text;
			let [m, n] = await both((p) => p.evaluate((one) => window.__hub.look(one), id));
			/* The browser notices what is under the pointer a moment after the page moves. */
			for (let tries = 0; tries < 5 && m.join() !== n.join(); tries++) {
				await both(async (p) => {
					await p.waitForTimeout(60 * 2 ** tries);
					await calm(p);
				});
				[m, n] = await both((p) => p.evaluate((one) => window.__hub.look(one), id));
			}
			const doubtful = m.flatMap((v, i) => (v === n[i] ? [] : [i]));
			const [v, w] = doubtful.length
				? await both((p) =>
						p.evaluate(([one, list]) => list.map((i) => window.__hub.properties(one, i)), [id, doubtful])
					)
				: [[], []];
			const bad = v.flatMap((values, k) => {
				const what = values.flatMap(([key, value], i) =>
					i && !alike(value, w[k][i]?.[1]) ? [`${key}: ${value} ≠ ${w[k][i]?.[1]}`] : []
				);
				return what.length ? [`${values[0][1]} in ${what.slice(0, 6).join(' · ')}`] : [];
			});
			if (bad.length) {
				/* The innermost one is usually the cause: its parents only follow its size. */
				problems.push([id, step, `${bad.length} of ${m.length} elements look different, such as ${bad.at(-1)}`]);
				return false;
			}
		}
		return true;
	};
	if (where === 'playground') {
		const [tabs] = await both((p) => p.evaluate(() => window.__hub.tabs()));
		for (let i = 0; i < Math.max(tabs, 1); i++) {
			await both(async (p) => {
				await p.evaluate((n) => window.__hub.tab(n), i);
				await calm(p);
			});
			if (!(await isThere('playground'))) continue;
			if (!(await compare('playground', `tab ${i + 1}`, true))) continue;
			const [values] = await both((p) => p.evaluate(() => window.__hub.values()));
			for (const [control, label, value] of values) {
				await both(async (p) => {
					await p.evaluate(() => window.__hub.reset());
					await calm(p);
					await p.evaluate(([n, v]) => window.__hub.set(n, v), [control, value]);
					await calm(p);
				});
				await compare('playground', `tab ${i + 1}: ${label} = ${JSON.stringify(value)}`, true);
			}
		}
		await compareWords('playground');
		return finish(0);
	}
	const only = process.env.EXAMPLE?.split(',');
	if (!ids) {
		const [all, others] = await both((p) => p.evaluate(() => window.__hub.ids()));
		if (all.join() !== others.join()) problems.push(['', 'list of examples', `${all.length} ≠ ${others.length}`]);
		ids = all.filter((one) => !only || only.includes(one));
		for (let i = PART; i < ids.length; i += PART) queue.unshift({ lib, where, ids: ids.slice(i, i + PART) });
		ids = ids.slice(0, PART);
	}
	for (const id of ids) {
		compareErrors('');
		await both(async (p) => {
			await p.evaluate((one) => window.__hub.only(one), id);
			await calm(p);
		});
		if (!(await isThere(id)) || !(await compare(id, 'at the start', true))) continue;
		const [names, otherNames] = await both(async (p) => {
			await p.evaluate(() => window.__hub.spin(true));
			const tree = await p
				.locator(`example-viewer[id="${id}"] .example-viewer-body`)
				.ariaSnapshot()
				.catch((e) => String(e).split('\n')[0]);
			await p.evaluate(() => window.__hub.spin(false));
			return tree.replace(/blob:\S+/g, 'blob:').replaceAll('javascript:void(0)', '"#"');
		});
		if (names !== otherNames) {
			problems.push([id, 'accessibility tree', firstDifference(names.split('\n'), otherNames.split('\n'))]);
			continue;
		}
		const count = Math.min(limit, await a.page.evaluate((one) => window.__hub.controls(one), id));
		walk: for (let i = 0; i < count; i++) {
			const [m, n] = await both((p) => p.evaluate(([one, k]) => window.__hub.mark(one, k), [id, i]));
			if (!m) break;
			if (!n || Math.abs(m.x - n.x) > 1 || Math.abs(m.y - n.y) > 1) {
				problems.push([id, `control ${i + 1}`, `in another place: ${m.x}, ${m.y}  ≠  ${n?.x}, ${n?.y}`]);
				break;
			}
			const actions = [
				['point at', (p) => p.mouse.move(m.x, m.y)],
				...(m.link || m.file
					? []
					: [
							['press', (p) => press(p, m)],
							['Escape after pressing', (p) => strike(p, 'Escape')]
						]),
				['focus', (p) => p.evaluate(([one, n]) => window.__hub.focus(one, n), [id, i])],
				...(m.typing ? [['type', (p) => type(p, '1a')]] : []),
				...(m.link || m.file
					? []
					: ['ArrowDown', 'ArrowRight', 'Home', 'End', 'Enter', 'Space', 'Escape'].map((key) => [
							key,
							/* The focus may have gone to a link, and then the key would leave the page. */
							async (p) => (key === 'Enter' && (await p.evaluate(() => window.__hub.onLink()))) || strike(p, key)
						])),
				['leave', (p) => p.mouse.move(2, 2)]
			];
			for (const [name, action] of actions) {
				await both(async (p) => {
					await action(p);
					await calm(p);
				});
				if (!(await compare(id, `control ${i + 1}: ${name}`, name === 'press'))) break walk;
				/*
				 * At the end of the page, what leaves takes the scroll with it before the other half has been painted.
				 * A layer may close when the page moves, so the next key waits for that.
				 */
				if (name === 'End')
					await both(async (p) => {
						if (await p.evaluate((one) => window.__hub.makeRoom(one), id)) await calm(p);
					});
			}
		}
		await both(async (p) => {
			await p.keyboard.press('Escape');
			await calm(p);
		});
		compareErrors(id);
		await compareWords(id);
	}
	return finish(ids.length);
}

const PART = 6;
/** The playgrounds are the ones whose page asks for one. */
const hasPlayground = (lib) =>
	fs.existsSync(
		path.join(
			site,
			'src/app/pages',
			lib === 'paginable' ? 'table' : lib,
			`${lib === 'paginable' ? 'table' : lib}-playground.ts`
		)
	);
const pages = process.env.PAGE ? [process.env.PAGE] : process.env.EXAMPLE ? ['examples'] : ['examples', 'playground'];
const queue = libs.flatMap((lib) =>
	pages.filter((where) => where === 'examples' || hasPlayground(lib)).map((where) => ({ lib, where }))
);
const parts = [];
const steadied = [];
let busy = 0;
await Promise.all(
	Array.from({ length: Number(process.env.WORKERS ?? 4) }, async () => {
		/* A part being compared may leave more in the queue, so an empty queue is not the end while one is open. */
		while (queue.length || busy) {
			const part = queue.shift();
			if (!part) {
				await new Promise((resolve) => setTimeout(resolve, 100));
				continue;
			}
			busy++;
			const failed = (error) => ({
				lib: part.lib,
				examples: 0,
				steps: 0,
				problems: [['', 'could not be compared', String(error).split('\n')[0]]]
			});
			/* On a busy machine a page may take too long to open, so an error gets a second chance. */
			const result = await compareLibrary(part)
				.catch(() => compareLibrary(part))
				.catch(failed);
			const { lib, where, attempt = 1 } = part;
			const doubtful = result.problems.filter(([, , what]) => what !== MISSING).map(([id]) => id);
			if (doubtful.length && attempt < TRIES) {
				/* An error of the page belongs to no example, so all of them are looked at again. */
				const ids = where === 'playground' ? undefined : doubtful.includes('') ? result.ids : [...new Set(doubtful)];
				queue.push({ lib, where, ids, attempt: attempt + 1 });
				result.problems = result.problems.filter(([id, , what]) => what === MISSING && !ids?.includes(id));
				result.examples -= ids?.length ?? 0;
			} else if (attempt > 1 && !doubtful.length) steadied.push(`${lib} ${part.ids?.join(', ') ?? where}`);
			parts.push(result);
			busy--;
		}
	})
);
await browser.close();
server.close();

const results = libs.map((lib) => {
	const own = parts.filter((p) => p.lib === lib);
	return {
		lib,
		examples: own.reduce((sum, p) => sum + p.examples, 0),
		steps: own.reduce((sum, p) => sum + p.steps, 0),
		problems: own.flatMap((p) => p.problems)
	};
});
for (const r of results) {
	console.log(
		`${r.lib.padEnd(14)} examples ${String(r.examples).padStart(3)} · steps ${String(r.steps).padStart(5)} · different ${String(new Set(r.problems.map((p) => p[0])).size).padStart(3)}`
	);
	r.problems.forEach(([id, step, what]) => console.log(`     ${id} · ${step}: ${what.slice(0, 900)}`));
}
if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(results, null, '\t'));
if (steadied.length) console.log(`The same at another attempt: ${steadied.join(' · ')}`);
const total = (key) => results.reduce((sum, r) => sum + r[key], 0);
const different = results.reduce((sum, r) => sum + new Set(r.problems.map((p) => p[0])).size, 0);
console.log(`TOTAL examples ${total('examples')} · steps ${total('steps')} · different ${different}`);
process.exitCode = different ? 1 : 0;
