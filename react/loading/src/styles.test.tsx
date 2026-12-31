import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { act } from 'react';
import { compileString } from 'sass';
import { createHubLoading } from './index';

/* Angular reads the rules it injects and looks for its own scope markers. React ships a stylesheet
 * built from the same source, where the scope is the element of the component: the same is asked
 * of it. */

(globalThis as Record<string, unknown>)['IS_REACT_ACT_ENVIRONMENT'] = true;

interface Rule {
	selector: string;
	body: string;
}

const KEYFRAME_STEP = /^(from|to|\d+(\.\d+)?%)(\s*,\s*(from|to|\d+(\.\d+)?%))*$/;
let sheet: string;
beforeAll(() => {
	execFileSync('node', ['react/styles.mjs', 'loading'], { stdio: 'ignore' });
	sheet = readFileSync('dist/react/loading/styles.css', 'utf8');
	/* Compiling the stylesheet takes longer than a hook is given on a busy machine. */
}, 60_000);

/** The rules of one component, with or without the conditional ones. */
function rulesOf(component: 'hub-loading' | 'hub-loading-bar', conditional = true): Rule[] {
	let own = sheet.split(`/* ${component} */`)[1].split(/\/\* hub-[\w-]+ \*\//)[0];
	own = own.replace(/\/\*[\s\S]*?\*\//g, '');
	/* A block of an at-rule holds rules, so it is the one with braces inside its braces. */
	if (!conditional) own = own.replace(/@[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
	return [...own.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
		.map(([, selector, body]) => ({ selector: selector.trim(), body }))
		.filter(({ selector }) => !KEYFRAME_STEP.test(selector));
}

/**
 * Every selector carries the class of the component or of one of its parts, which is what scopes it
 * here. The names of the loading indicator are not a prefix of those of the bar, only the reverse.
 */
const scoped = (component: string) => new RegExp(`\\.${component}(?![a-z]|-[a-z])`);
const escaped = (component: 'hub-loading' | 'hub-loading-bar') =>
	rulesOf(component)
		.flatMap(({ selector }) => selector.split(/,(?![^(]*\))/))
		.filter((selector) => !scoped(component).test(selector));

describe('hub-loading stylesheet', () => {
	it('emits no rule that escapes into the application cascade', () => {
		expect(rulesOf('hub-loading').length).toBeGreaterThan(0);
		expect(escaped('hub-loading')).toEqual([]);
	});

	it('declares its tokens on the host at zero specificity', () => {
		const declaring = rulesOf('hub-loading', false).filter(
			({ selector, body }) => /--hub-loading-[a-z-]+\s*:/.test(body) && !selector.includes('hub-loading--')
		);

		expect(declaring.length).toBeGreaterThan(0);
		for (const { selector } of declaring) expect(selector).toBe(':where(.hub-loading)');
	});

	it('matches every mode and size modifier on the host', () => {
		const modifiers = rulesOf('hub-loading').filter(({ selector }) => selector.includes('hub-loading--'));

		expect(modifiers.length).toBeGreaterThan(0);
		for (const { selector } of modifiers)
			expect(selector).toMatch(/\.hub-loading\.hub-loading--[a-z-]+|\.hub-loading--[a-z-]+\.hub-loading(?![\w-])/);
	});
});

describe('the overlay HubLoadingService mounts on document.body', () => {
	it('carries the component stylesheet with it', async () => {
		const loading = createHubLoading();

		await act(async () => loading.show({ message: 'Saving…' }));
		await act(async () => new Promise<void>((done) => setTimeout(done)));

		/* The class the sheet is written for is on the element, wherever it hangs. */
		const overlay = document.body.querySelector(':scope > hub-loading.hub-loading.hub-loading--fullscreen');
		expect(overlay).toBeTruthy();
		expect(rulesOf('hub-loading').some(({ selector }) => selector.includes('hub-loading--fullscreen'))).toBe(true);

		await act(async () => loading.hideAll());
	});
});

describe('hub-loading-bar stylesheet', () => {
	it('emits no rule that escapes into the application cascade', () => {
		expect(rulesOf('hub-loading-bar').length).toBeGreaterThan(0);
		expect(escaped('hub-loading-bar')).toEqual([]);
	});

	it('declares its tokens on the host at zero specificity', () => {
		const declaring = rulesOf('hub-loading-bar', false).filter(
			({ selector, body }) =>
				/--hub-loading-bar-[a-z-]+\s*:/.test(body) &&
				!selector.includes('hub-loading-bar--') &&
				!selector.includes('dir=')
		);

		expect(declaring.length).toBeGreaterThan(0);
		for (const { selector } of declaring) expect(selector).toBe(':where(.hub-loading-bar)');
	});

	it('flips the sweep for an RTL ancestor and for an RTL bar alike', () => {
		const rtl = rulesOf('hub-loading-bar').filter(({ selector }) => /\[dir=["']?rtl["']?\]/.test(selector));

		expect(rtl.length).toBe(1);
		const halves = rtl[0].selector.split(',').map((half) => half.trim());
		expect(halves.length).toBe(2);
		expect(
			halves.some((half) =>
				/^(\[dir=["']?rtl["']?\]\.hub-loading-bar|\.hub-loading-bar\[dir=["']?rtl["']?\])$/.test(half)
			)
		).toBe(true);
		expect(halves.some((half) => /^\[dir=["']?rtl["']?\]\s+\.hub-loading-bar$/.test(half))).toBe(true);
	});
});

describe('the variables of the stylesheets', () => {
	const own = [
		'accent',
		'size',
		'speed',
		'gap',
		'text-color',
		'font-size',
		'backdrop-bg',
		'backdrop-blur',
		'z-index',
		'image-size',
		'thickness'
	];
	const bar = [
		'accent',
		'height',
		'track-bg',
		'radius',
		'speed',
		'fade',
		'easing',
		'glow-color',
		'glow-blur',
		'glow-spread',
		'indeterminate-speed',
		'offset',
		'z-index'
	];
	const text = (component: 'hub-loading' | 'hub-loading-bar') =>
		rulesOf(component)
			.map(({ body }) => body)
			.join('');

	it.each(own)('reads --hub-loading-%s in the indicator', (name) => {
		expect(text('hub-loading')).toContain(`var(--hub-loading-${name}`);
	});

	it.each(bar)('reads --hub-loading-bar-%s in the bar', (name) => {
		expect(text('hub-loading-bar')).toContain(`var(--hub-loading-bar-${name}`);
	});

	it('calms the animations for who asks for less motion', () => {
		const reduced = sheet.split('@media (prefers-reduced-motion: reduce)').slice(1).join('');

		expect(reduced).toContain('--hub-loading-speed');
		expect(reduced).toContain('--hub-loading-bar-indeterminate-speed');
	});

	it.each([
		['hub-loading-theme', '$accent: red, $size: 3rem', ['--hub-loading-accent: red', '--hub-loading-size: 3rem']],
		[
			'hub-loading-bar-theme',
			'$accent: red, $height: 2px',
			['--hub-loading-bar-accent: red', '--hub-loading-bar-height: 2px']
		]
	])('ships the %s mixin, which sets only what it is given', (mixin, given, expected) => {
		const { css } = compileString(`@use 'styles/index' as hub; .shell { @include hub.${mixin}(${given}); }`, {
			loadPaths: ['dist/react/loading']
		});

		expect(css.match(/--hub-[\w-]+: [^;]+/g)).toEqual(expected);
	});
});
