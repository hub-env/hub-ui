/**
 * Proves that the generated stylesheets dress the libraries exactly as Angular's own do.
 *
 * It opens the example pages of the built site, reads every computed property, takes out the styles
 * Angular wrote for the libraries, puts the generated ones in their place and reads again. The markup
 * does not change, so any difference comes from the stylesheets.
 *
 * It reads the quick build of the site (`dist/check/browser`). `WWW=dist/ng-hub-ui/browser` reads the
 * full one, where the sheets load in the order a visitor gets.
 *
 * Usage: node react/styles-check.mjs <site root> [library…]
 */
import { createServer } from 'node:http';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const site = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, '../..'));
const { chromium } = createRequire(path.join(site, 'package.json'))('playwright');
/* The quick build has a single index.html and draws every page in the browser; the full one has a file per page. */
const www = path.join(site, process.env.WWW ?? 'dist/check/browser');
const dist = path.join(import.meta.dirname, '../dist');
const components = JSON.parse(fs.readFileSync(path.join(dist, 'components.json'), 'utf8')).filter((c) => c.styled);
/* `BREAK=badges` leaves the sheet of badges out on purpose: the check has to notice. */
const sheets = fs
	.readdirSync(path.join(dist, 'react'))
	.filter((d) => d !== process.env.BREAK && fs.existsSync(path.join(dist, 'react', d, 'styles.css')));
if (process.env.REVERSE) sheets.reverse();
const css = sheets.map((d) => fs.readFileSync(path.join(dist, 'react', d, 'styles.css'), 'utf8')).join('\n');
const wanted = process.argv.slice(3);
const NO_EXAMPLES = ['ds', 'mcp'];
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
const browser = await chromium.launch();

/** Runs inside the page: both readings, with the swap in between, and the differences. */
const compare = ({ css, components }) => {
	const freeze = document.createElement('style');
	freeze.textContent =
		'*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}';
	document.head.append(freeze);
	const elements = [...document.querySelectorAll('example-viewer *')].filter(
		(e) => !(e instanceof SVGElement && e.tagName !== 'svg')
	);
	const names = [...getComputedStyle(document.body)].filter((p) => !p.startsWith('--'));
	const read = () =>
		elements.map((e) =>
			[null, '::before', '::after'].map((pseudo) => {
				const s = getComputedStyle(e, pseudo);
				return pseudo && s.content === 'none' ? null : names.map((n) => s.getPropertyValue(n));
			})
		);
	const ids = new Set();
	for (const c of components)
		for (const one of c.selector.split(','))
			for (const e of document.querySelectorAll(one))
				for (const a of e.attributes) if (a.name.startsWith('_nghost-')) ids.add(a.name.slice('_nghost-'.length));
	/* The build inlines part of the site's own sheet in the first <style>: that one is not Angular's. */
	const all = [...document.querySelectorAll('style')].filter((s) => s !== freeze && !s.textContent.startsWith('@font-face'));
	const own = all.filter((s) => {
		const t = s.textContent;
		const id = /_ng(?:host|content)-([\w-]+)/.exec(t)?.[1];
		return id ? ids.has(id) : /\.hub-/.test(t);
	});
	const before = read();
	own.forEach((s) => (s.disabled = true));
	const bare = read();
	const mine = document.createElement('style');
	mine.textContent = css;
	(own[0] ?? document.head.lastChild).before(mine);
	const after = read();
	const describe = (e) =>
		`${e.closest('example-viewer')?.id ?? ''} ${e.tagName.toLowerCase()}${typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 3).join('.') : ''}`;
	const differ = (x, y) => {
		const out = [];
		x.forEach((el, i) =>
			el.forEach((p, k) => {
				const q = y[i][k];
				if (!p !== !q)
					out.push([
						describe(elements[i]) + ['', '::before', '::after'][k],
						'pseudo',
						p ? 'shown' : 'none',
						q ? 'shown' : 'none'
					]);
				else if (p)
					p.forEach((v, n) => {
						if (v !== q[n]) out.push([describe(elements[i]) + ['', '::before', '::after'][k], names[n], v, q[n]]);
					});
			})
		);
		return out;
	};
	const real = differ(before, after);
	return {
		examples: document.querySelectorAll('example-viewer').length,
		elements: elements.length,
		swapped: own.length,
		control: differ(before, bare).length,
		differences: real.length,
		sample: real.slice(0, 400)
	};
};

const queue = [...libs];
const results = [];
await Promise.all(
	Array.from({ length: 4 }, async () => {
		const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
		/* The built site is enough: what it would ask the network for has no part in the styles. */
		await page.route(
			(url) => url.hostname !== 'localhost',
			(route) => route.abort()
		);
		for (let lib = queue.shift(); lib; lib = queue.shift()) {
			try {
				await page.goto(`${base}/en/${lib}/examples/`, { waitUntil: 'load', timeout: 12000 });
				await page.waitForSelector('example-viewer', { timeout: 10000 });
				/* The site's sheet starts as print-only and a load handler turns it on, which offline does not run. */
				await page.evaluate(() => document.querySelectorAll('link[rel=stylesheet]').forEach((l) => (l.media = 'all')));
				await page.waitForTimeout(1200);
				results.push({ lib, ...(await page.evaluate(compare, { css, components })) });
			} catch (error) {
				results.push({
					lib,
					examples: 0,
					elements: 0,
					swapped: 0,
					control: 0,
					differences: NaN,
					sample: [],
					error: String(error).split('\n')[0]
				});
			}
		}
	})
);
await browser.close();
server.close();

results.sort((a, b) => a.lib.localeCompare(b.lib));
for (const r of results)
	console.log(
		`${r.lib.padEnd(14)} examples ${String(r.examples).padStart(3)} · elements ${String(r.elements).padStart(5)} · sheets swapped ${String(r.swapped).padStart(2)} · without styles ${String(r.control).padStart(6)} · differences ${r.error ?? r.differences}`
	);
const sum = (k) => results.reduce((a, r) => a + r[k], 0);
process.exitCode = results.every((r) => r.differences === 0) ? 0 : 1;
console.log(
	`TOTAL examples ${sum('examples')} · elements ${sum('elements')} · without styles ${sum('control')} · differences ${sum('differences')}`
);
fs.writeFileSync(
	process.env.OUT ?? path.join(dist, process.env.REVERSE ? 'styles-check-reverse.json' : 'styles-check.json'),
	JSON.stringify(results, null, '\t')
);
