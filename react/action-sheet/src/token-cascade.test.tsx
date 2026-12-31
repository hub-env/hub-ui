import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

/* Angular reads the styles it injects. React ships a stylesheet built from the same source, so the
 * same is asked of that file. */

const DECLARED = ['--hub-action-sheet-accent', '--hub-action-sheet-accent-emphasis'];

function shippedCss(): string {
	execFileSync('node', ['react/styles.mjs', 'action-sheet'], { stdio: 'ignore' });
	return readFileSync('dist/react/action-sheet/styles.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
}

const rulesOf = (css: string) =>
	[...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector: selector.trim(), body }));

describe('action-sheet token cascade', () => {
	let css: string;
	/* It starts a process of its own, which a busy machine may take long to attend. */
	beforeAll(() => {
		css = shippedCss();
	}, 60_000);

	it('claims no token on the host, so an application `:root` reaches the sheet', () => {
		const declared = new Set(
			rulesOf(css).flatMap((rule) =>
				[...rule.body.matchAll(/(--hub-action-sheet-[a-z-]+)\s*:/g)].map((match) => match[1])
			)
		);

		expect([...declared].sort()).toEqual([...DECLARED].sort());
	});

	it('reads each token with its own default rather than a bare value', () => {
		const read = new Set([...css.matchAll(/var\((--hub-action-sheet-[a-z-]+),/g)].map((match) => match[1]));
		const hooks = [
			'z-index',
			'backdrop-bg',
			'bg',
			'color',
			'border-color',
			'border-radius',
			'shadow',
			'max-width',
			'padding',
			'gap',
			'inset',
			'duration',
			'header-color',
			'sub-header-color',
			'group-title-color',
			'action-color',
			'action-bg',
			'action-hover-bg',
			'action-min-height',
			'action-padding-x',
			'action-gap',
			'action-font-size',
			'action-radius',
			'action-disabled-opacity',
			'destructive-color',
			'accent',
			'accent-subtle',
			'selected-color',
			'selected-bg',
			'handle-width',
			'handle-height',
			'handle-color',
			'focus-ring-width',
			'focus-ring-color'
		].map((name) => `--hub-action-sheet-${name}`);

		expect([...read]).toEqual(expect.arrayContaining(hooks));
	});

	it('keeps the design-system chain in the defaults it falls back to', () => {
		for (const [token, system] of [
			['bg', 'surface-page, #fff'],
			['color', 'text-body, #212529'],
			['border-color', 'border-color-default, #dee2e6'],
			['destructive-color', 'color-danger, #dc3545'],
			['accent', 'color-primary, #0d6efd']
		])
			expect(css).toContain(`var(--hub-action-sheet-${token}, var(--hub-sys-${system}))`);
	});

	it('derives the selection from the live accent slot', () => {
		const [selected] = rulesOf(css).filter((rule) => rule.selector.startsWith('.hub-action-sheet__action--selected'));

		expect(selected.body).toContain('color-mix(in oklch, var(--hub-action-sheet-accent,');
	});

	it('drops the animations and the drag transition for readers who ask for less motion', () => {
		const [, quiet] = css.split('@media (prefers-reduced-motion: reduce)');
		expect(quiet).toMatch(/animation: none/);
		expect(quiet).toMatch(/transition: none/);
	});

	it('maps each semantic variant to its accent', () => {
		for (const variant of ['primary', 'secondary', 'success', 'danger', 'warning', 'info', 'neutral', 'light', 'dark'])
			expect(css).toContain(`.hub-action-sheet[data-variant=${variant}]`);
	});
});
