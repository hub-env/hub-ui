import { act, render } from '@testing-library/react';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { StrictMode, useEffect } from 'react';
import { HubOutletProvider } from 'react-hub-ui-utils';
import { compileString } from 'sass';
import {
	HUB_TOAST_CONFIG,
	HUB_TOAST_DEFAULT_CONFIG,
	HubToastProvider,
	createHubToast,
	createHubToastConfig,
	useHubToast,
	useHubToastConfig,
	type HubToastApi,
	type HubToastConfigApi,
	type HubToastPosition
} from './index';

const toasts = () => [...document.querySelectorAll<HTMLElement>('hub-toast')];
const run = (change: () => unknown) => act(async () => void change());
const wait = (ms: number) => act(async () => void vi.advanceTimersByTime(ms));
const over = (type: 'mouseover' | 'mouseout') =>
	run(() =>
		toasts()[0]
			.querySelector('.hub-toast__body')!
			.dispatchEvent(new MouseEvent(type, { bubbles: true }))
	);

/** The api that a component under `wrap` receives. */
function mount(config: Parameters<typeof HubToastProvider>[0] = {}) {
	const seen: { api: HubToastApi; renders: HubToastApi[] } = { api: null!, renders: [] };
	function Reader() {
		seen.api = useHubToast();
		seen.renders.push(seen.api);
		return null;
	}
	const tree = (props: Parameters<typeof HubToastProvider>[0]) => (
		<HubToastProvider {...props}>
			<Reader />
		</HubToastProvider>
	);
	const view = render(tree(config));
	return { seen, update: (next: Parameters<typeof HubToastProvider>[0]) => view.rerender(tree(next)) };
}

beforeEach(() => vi.useFakeTimers());
afterEach(async () => {
	await run(() => createHubToast().clear());
	vi.useRealTimers();
});

describe('the toasts in React', () => {
	it('keeps the default of a prop that the provider receives as undefined', async () => {
		const { seen } = mount({ timeOut: undefined, positionClass: undefined });
		await run(() => seen.api.info('a'));
		expect(toasts()[0].parentElement?.className).toBe('hub-toast-container toast-top-right');
		await wait(HUB_TOAST_DEFAULT_CONFIG.timeOut);
		expect(toasts()).toHaveLength(0);
	});

	it('gives the same api while the values of its provider do not change', () => {
		const { seen, update } = mount({ timeOut: 1000 });
		const first = seen.api;
		update({ timeOut: 1000 });
		expect(seen.api).toBe(first);
		update({ timeOut: 2000 });
		expect(seen.api).not.toBe(first);
	});

	it('closes after timeOut and stays when it is 0', async () => {
		const api = createHubToast();
		await run(() => api.info('short', '', { timeOut: 100 }));
		await run(() => api.info('kept', '', { timeOut: 0 }));
		await wait(100_000);
		expect(toasts().map((toast) => toast.textContent)).toEqual(['kept×']);
	});

	it('waits extendedTimeOut once the pointer leaves', async () => {
		await run(() => createHubToast().info('a', '', { timeOut: 100, extendedTimeOut: 300 }));
		await over('mouseover');
		await wait(10_000);
		expect(toasts()).toHaveLength(1);
		await over('mouseout');
		await wait(299);
		expect(toasts()).toHaveLength(1);
		await wait(1);
		expect(toasts()).toHaveLength(0);
	});

	it.each([true, 'timeOut'] as const)('does not start the countdown with disableTimeOut %s', async (disableTimeOut) => {
		await run(() => createHubToast().info('a', '', { timeOut: 100, disableTimeOut }));
		await wait(10_000);
		expect(toasts()).toHaveLength(1);
	});

	it('keeps counting under the pointer with disableTimeOut extendedTimeOut', async () => {
		await run(() => createHubToast().info('a', '', { timeOut: 100, disableTimeOut: 'extendedTimeOut' }));
		await over('mouseover');
		await wait(100);
		expect(toasts()).toHaveLength(0);
	});

	it('writes the close button and the progress bar it is asked for', async () => {
		const api = createHubToast();
		await run(() => api.info('a', 'Title', { closeButton: false, progressBar: true, timeOut: 1000 }));
		const [toast] = toasts();
		expect(toast.querySelector('.hub-toast__close')).toBeNull();
		expect(toast.querySelector('.hub-toast__title')?.textContent).toBe('Title');
		await wait(500);
		const bar = toast.querySelector('[role="progressbar"]')!;
		expect(['valuenow', 'valuemin', 'valuemax'].map((name) => bar.getAttribute(`aria-${name}`))).toEqual([
			'50',
			'0',
			'100'
		]);
		expect(toast.querySelector('.hub-toast__progress > .hub-toast__progress-bar')).not.toBeNull();
	});

	it('tells each tap and each end to whoever subscribed', async () => {
		const tapped = vi.fn();
		const hidden = vi.fn();
		let ref!: ReturnType<HubToastApi['info']>;
		await run(() => (ref = createHubToast().info('a', '', { tapToDismiss: false })));
		ref.onTap.subscribe(tapped);
		ref.onHidden.subscribe(hidden);
		await run(() => toasts()[0].click());
		await run(() => toasts()[0].click());
		await run(() => ref.manualClose());
		expect([tapped.mock.calls.length, hidden.mock.calls.length]).toEqual([2, 1]);
	});

	it('closes with its button without counting a tap', async () => {
		const tapped = vi.fn();
		await run(() => createHubToast().info('a').onTap.subscribe(tapped));
		await run(() => toasts()[0].querySelector('button')!.click());
		expect(toasts()).toHaveLength(0);
		expect(tapped).not.toHaveBeenCalled();
	});

	it('counts maxOpened across the corners and drops the oldest with autoDismiss', async () => {
		const api = createHubToast({ maxOpened: 1 });
		await run(() => api.info('first'));
		await run(() => expect(api.info('second', '', { positionClass: 'toast-bottom-left' }).dropped).toBe(true));
		await run(() => api.info('third', '', { positionClass: 'toast-bottom-left', autoDismiss: true }));
		expect(toasts().map((toast) => toast.textContent)).toEqual(['third×']);
	});

	it('orders the list by newestOnTop', async () => {
		const api = createHubToast();
		await run(() => api.info('a', '', { newestOnTop: false }));
		await run(() => api.info('b', '', { newestOnTop: false }));
		expect(api.toasts.map((toast) => toast.message)).toEqual(['a', 'b']);
		await run(() => api.info('c'));
		expect(api.toasts.map((toast) => toast.message)).toEqual(['c', 'a', 'b']);
	});

	it.each([
		'toast-top-right',
		'toast-top-left',
		'toast-top-center',
		'toast-bottom-right',
		'toast-bottom-left',
		'toast-bottom-center'
	] as HubToastPosition[])('opens in %s', async (positionClass) => {
		await run(() => createHubToast().info('a', '', { positionClass }));
		expect(toasts()[0].parentElement?.classList).toContain(positionClass);
		expect(toasts()[0].parentElement?.parentElement).toBe(document.body);
	});

	it.each([
		['error', 'alert', 'assertive'],
		['warning', 'alert', 'assertive'],
		['info', 'status', 'polite'],
		['success', 'status', 'polite']
	])('announces a toast of type %s as %s', async (type, role, live) => {
		await run(() => createHubToast().show('a', '', {}, type));
		const [toast] = toasts();
		expect([toast.getAttribute('role'), toast.getAttribute('aria-live')]).toEqual([role, live]);
		expect(toast.getAttribute('aria-atomic')).toBe('true');
		expect(toast.dataset['type']).toBe(type);
	});

	it('opens one toast from an effect under StrictMode in the tree of the outlet, and counts its time once', async () => {
		const shown: string[] = [];
		let opened = false;
		function Opener() {
			const api = useHubToast();
			useEffect(() => {
				if (opened) return;
				opened = true;
				api.success('saved', '', { timeOut: 100 }).onHidden.subscribe(() => shown.push('hidden'));
			}, [api]);
			return <output>{api.toasts.length}</output>;
		}
		const view = render(
			<StrictMode>
				<HubOutletProvider>
					<Opener />
				</HubOutletProvider>
			</StrictMode>
		);
		await run(() => undefined);
		expect(toasts()).toHaveLength(1);
		expect(view.container.querySelector('output')?.textContent).toBe('1');
		await wait(100);
		expect(toasts()).toHaveLength(0);
		expect(shown).toEqual(['hidden']);
		expect(view.container.querySelector('output')?.textContent).toBe('0');
		view.unmount();
	});

	it('resolves the options of one toast over those of the context', () => {
		let api!: HubToastConfigApi;
		function Reader() {
			api = useHubToastConfig();
			return null;
		}
		render(
			<HUB_TOAST_CONFIG.Provider value={{ timeOut: 1 }}>
				<Reader />
			</HUB_TOAST_CONFIG.Provider>
		);
		expect(api.defaults).toEqual({ ...HUB_TOAST_DEFAULT_CONFIG, timeOut: 1 });
		expect(api.resolve({ timeOut: 2 }).timeOut).toBe(2);
		expect(createHubToastConfig({ maxOpened: 3 }).resolve().maxOpened).toBe(3);
	});
});

describe('the stylesheet of the toasts', () => {
	let sheet = '';

	// The sheet is built by another process, which takes a while on a busy machine.
	beforeAll(() => {
		vi.useRealTimers();
		execFileSync('node', ['react/styles.mjs', 'toast'], { stdio: 'ignore' });
		sheet = readFileSync('dist/react/toast/styles.css', 'utf8');
	}, 60_000);

	it.each([
		'bg',
		'color',
		'accent',
		'accent-subtle',
		'accent-emphasis',
		'accent-on',
		'border',
		'border-width',
		'border-radius',
		'shadow',
		'min-width',
		'max-width',
		'padding-x',
		'padding-y',
		'gap',
		'font-size',
		'title-font-size',
		'title-font-weight',
		'progress-bg',
		'progress-height',
		'close-opacity',
		'close-opacity-hover',
		'container-gap',
		'container-offset',
		'container-zindex'
	])('declares --hub-toast-%s', (token) => {
		expect(sheet).toMatch(new RegExp(`--hub-toast-${token}\\s*:`));
	});

	it.each(['success', 'warning', 'info', 'primary', 'secondary', 'neutral', 'light', 'dark'])(
		'takes the accent of %s from the design system',
		(type) => {
			expect(sheet).toContain(`data-type=${type}]`);
			expect(sheet).toContain(`--hub-sys-color-${type}`);
		}
	);

	it('paints error with the danger family', () => {
		expect(sheet).toMatch(/data-type=error\][^{]*\{[^}]*--hub-sys-color-danger/);
	});

	it('drops the entry animation for readers who ask for less motion', () => {
		expect(sheet).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*?animation: none/);
	});

	it('writes only the tokens it is given with the theming mixin', () => {
		const { css } = compileString("@use 'index' as *; .brand { @include hub-toast-theme($accent: red); }", {
			loadPaths: ['dist/react/toast/styles']
		});
		expect(css).toContain('--hub-toast-accent: red');
		expect(css).not.toContain('--hub-toast-bg');
	});
});
