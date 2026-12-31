import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import * as sass from 'sass';
import {
	HUB_BADGE_TOOLTIP_ADAPTER,
	HubBadge,
	HubChip,
	HubChipSet,
	type HubBadgeTooltipAdapter,
	type HubBadgeTooltipHandle
} from './index';

(globalThis as Record<string, unknown>)['IS_REACT_ACT_ENVIRONMENT'] = true;

let host: HTMLElement;
let root: Root;
const render = (node: ReactNode) => act(async () => root.render(node));
const find = (selector: string) => host.querySelector<HTMLElement>(selector)!;

beforeEach(() => {
	host = document.body.appendChild(document.createElement('div'));
	root = createRoot(host);
});
afterEach(async () => {
	await act(async () => root.unmount());
	host.remove();
});

describe('features of the badge', () => {
	it('points the neutral, light and dark badges at their own accent', async () => {
		for (const color of ['neutral', 'light', 'dark']) {
			await render(<HubBadge color={color}>Tag</HubBadge>);
			expect(find('hub-badge').getAttribute('data-variant')).toBe(color);
			expect(find('hub-badge').style.getPropertyValue('--hub-badge-accent')).toContain(`--hub-sys-color-${color}`);
		}
	});

	it('pins the status dot to the corner that is asked for, and takes it away', async () => {
		await render(<HubBadge dotOverlay>Tag</HubBadge>);
		expect(find('hub-badge').classList).toContain('hub-badge--overlay-top-end');
		expect(find('.hub-badge__dot').getAttribute('aria-hidden')).toBe('true');
		for (const corner of ['top-start', 'bottom-end', 'bottom-start'] as const) {
			await render(
				<HubBadge dotOverlay dotPlacement={corner}>
					Tag
				</HubBadge>
			);
			expect(find('hub-badge').classList).toContain('hub-badge--dot-overlay');
			expect(find('hub-badge').className).toBe(
				`hub-badge hub-badge--solid hub-badge--md hub-badge--pill hub-badge--dot-overlay hub-badge--overlay-${corner}`
			);
		}
		await render(<HubBadge>Tag</HubBadge>);
		expect(find('.hub-badge__dot')).toBeNull();
	});

	it('reflects the pressed state of an interactive badge only', async () => {
		await render(
			<HubBadge interactive active>
				Tag
			</HubBadge>
		);
		expect(find('.hub-badge__content').getAttribute('aria-pressed')).toBe('true');
		expect(find('hub-badge').classList).toContain('hub-badge--active');
		await render(<HubBadge interactive>Tag</HubBadge>);
		expect(find('.hub-badge__content').getAttribute('aria-pressed')).toBe('false');
		await render(<HubBadge active>Tag</HubBadge>);
		expect(find('.hub-badge__content').hasAttribute('aria-pressed')).toBe(false);
		expect(find('hub-badge').classList).not.toContain('hub-badge--active');
	});

	it('answers to click, Enter and Space, and to nothing while disabled', async () => {
		const onSelected = vi.fn();
		const onRemoved = vi.fn();
		const badge = (disabled: boolean) => (
			<HubBadge interactive removable disabled={disabled} onSelected={onSelected} onRemoved={onRemoved}>
				Tag
			</HubBadge>
		);
		const use = () =>
			act(async () => {
				const action = find('.hub-badge__content');
				action.click();
				for (const key of ['Enter', ' ', 'a']) {
					action.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
				}
				find('.hub-badge__remove').click();
			});
		await render(badge(false));
		await use();
		expect([onSelected.mock.calls.length, onRemoved.mock.calls.length]).toEqual([3, 1]);
		await render(badge(true));
		await use();
		expect([onSelected.mock.calls.length, onRemoved.mock.calls.length]).toEqual([3, 1]);
	});

	it('shows its own text as a tooltip only while it is cut', async () => {
		const width = vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(200);
		await render(<HubBadge> Waiting for approval </HubBadge>);
		expect(find('hub-badge').getAttribute('title')).toBe('Waiting for approval');
		width.mockReturnValue(0);
		await render(<HubBadge>Done</HubBadge>);
		/* The new text is seen by the observer of the content. */
		await act(async () => new Promise((resolve) => setTimeout(resolve)));
		expect(find('hub-badge').hasAttribute('title')).toBe(false);
		width.mockRestore();
	});

	it('takes an adapter given to the context, and lets its tooltip go with the badge', async () => {
		const handle: HubBadgeTooltipHandle = { update: vi.fn(), destroy: vi.fn() };
		const adapter: HubBadgeTooltipAdapter = { attach: vi.fn(() => handle) };
		await render(
			<HUB_BADGE_TOOLTIP_ADAPTER.Provider value={adapter}>
				<HubBadge tooltip="Full text">Tag</HubBadge>
			</HUB_BADGE_TOOLTIP_ADAPTER.Provider>
		);
		expect(adapter.attach).toHaveBeenCalledExactlyOnceWith(find('hub-badge'), 'Full text');
		expect(handle.destroy).not.toHaveBeenCalled();
		await render(null);
		expect(handle.destroy).toHaveBeenCalledOnce();
	});
});

describe('the variables of the stylesheet', () => {
	let folder: string;
	let sheet: string;
	beforeAll(() => {
		folder = mkdtempSync(path.join(tmpdir(), 'hub-badges-'));
		execFileSync('node', ['react/styles.mjs', 'badges'], { stdio: 'ignore', env: { ...process.env, OUT: folder } });
		sheet = readFileSync(path.join(folder, 'react/badges/styles.css'), 'utf8');
	}, 60_000);
	afterAll(() => rmSync(folder, { recursive: true, force: true }));

	/** Whether the sheet gives each variable a value or a use. */
	const missing = (names: string[]) => names.filter((name) => !new RegExp(`var\\(${name}[,)]`).test(sheet));

	it('reads the type and spacing variables', () => {
		expect(
			missing(
				['font-size', 'padding-x', 'padding-y', 'gap', 'border-width', 'border-radius', 'font-weight'].map(
					(name) => `--hub-badge-${name}`
				)
			)
		).toEqual([]);
	});

	it('reads the layout variables', () => {
		expect(missing(['--hub-badge-direction', '--hub-badge-align'])).toEqual([]);
	});

	it('reads the variables of the dot and the dismiss button', () => {
		expect(missing(['--hub-badge-dot-size', '--hub-badge-remove-size', '--hub-badge-remove-hover-bg'])).toEqual([]);
	});

	it('reads the variables of the pressed state and of the corner dot', () => {
		expect(missing(['--hub-badge-active-bg', '--hub-badge-overlay-offset'])).toEqual([]);
	});

	it('reads the variables of the chips and of their set', () => {
		expect(missing(['--hub-chip-set-gap', '--hub-chip-bg', '--hub-chip-color'])).toEqual([]);
	});
});

describe('the Sass mixins', () => {
	const compile = (body: string) =>
		sass.compileString(`@use 'index' as hub; .hub-badge { ${body} }`, {
			loadPaths: ['projects/badges/src/lib/styles'],
			style: 'compressed'
		}).css;

	it('sets only the tokens the theme mixin is given', () => {
		const css = compile('@include hub.hub-badge-theme($accent: red, $border-radius: 0, $font-weight: 500);');
		expect(css).toBe('.hub-badge{--hub-badge-accent: red;--hub-badge-border-radius: 0;--hub-badge-font-weight: 500}');
	});

	it('registers a colour with explicit values', () => {
		const css = compile(`@include hub.hub-badge-variant-rules('brand', $accent: red, $bg: blue, $fg: white);`);
		expect(css).toContain('.hub-badge[data-variant=brand]');
		expect(css).toContain('--hub-badge-accent: red');
		expect(css).toContain('--hub-badge-bg: blue');
		expect(css).toContain('--hub-badge-color: white');
	});

	it('registers a colour from its design system family', () => {
		const css = compile(`@include hub.hub-badge-color-rules('brand');`);
		expect(css).toContain('.hub-badge[data-variant=brand]');
		expect(css).toContain('var(--hub-sys-color-brand, var(--hub-sys-color-primary))');
	});

	it('derives the accent family from one slot', () => {
		const css = compile('@include hub.hub-badge-accent-family();');
		for (const role of ['emphasis', 'subtle', 'border', 'on']) expect(css).toContain(`--hub-badge-accent-${role}:`);
	});
});
