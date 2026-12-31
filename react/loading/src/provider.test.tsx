import { act, StrictMode, useEffect, type ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import {
	HUB_LOADING_BAR_CONFIG,
	HUB_LOADING_BAR_DEFAULT_CONFIG,
	HubLoadingBar,
	HubLoadingBarProvider,
	hubLoadingBarTrickle
} from './bar';
import { createHubLoadingBar, LoadingBarState, useHubLoadingBar, type HubLoadingBarApi } from './bar-service';
import { HUB_LOADING_CONFIG, HUB_LOADING_DEFAULT_CONFIG, HubLoadingProvider } from './config';
import { HubLoading } from './loading';
import { createHubLoading, useHubLoading } from './loading-service';

(globalThis as Record<string, unknown>)['IS_REACT_ACT_ENVIRONMENT'] = true;

describe('HubLoadingBarProvider with isolated', () => {
	it('keeps its own callers and inherits the defaults around it', async () => {
		const host = document.createElement('div');
		const root = createRoot(host);
		let own: HubLoadingBarApi | undefined;
		function Inner() {
			own = useHubLoadingBar();
			return <HubLoadingBar />;
		}
		await act(async () =>
			root.render(
				<HubLoadingBarProvider delay={0} ariaLabel="Page">
					<HubLoadingBar />
					<HubLoadingBarProvider isolated>
						<Inner />
					</HubLoadingBarProvider>
				</HubLoadingBarProvider>
			)
		);

		await act(async () => own!.start());

		const [page, inner] = host.querySelectorAll('hub-loading-bar');
		expect(inner.classList.contains('hub-loading-bar--visible')).toBe(true);
		expect(inner.getAttribute('aria-label')).toBe('Page');
		expect(page.classList.contains('hub-loading-bar--visible')).toBe(false);
		expect(createHubLoadingBar().isActive).toBe(false);

		await act(async () => root.unmount());
	});
});

describe('the loading providers in React', () => {
	afterEach(async () => {
		await act(async () => {
			createHubLoading().hideAll();
			createHubLoadingBar().reset();
		});
		vi.useRealTimers();
	});

	async function mount(node: ReactNode) {
		const host = document.body.appendChild(document.createElement('div'));
		const root = createRoot(host);
		const render = (next: ReactNode) => act(async () => root.render(next));
		await render(node);
		return { host, render, unmount: async () => (await act(async () => root.unmount()), host.remove()) };
	}

	/** Starts the bar as soon as `busy` is true, as a page does with its own work. */
	function Work({ busy = true }: { busy?: boolean }) {
		const bar = useHubLoadingBar();
		useEffect(() => {
			if (!busy) return;
			bar.start();
			return () => bar.complete();
		}, [bar, busy]);
		return <HubLoadingBar />;
	}

	const visible = (host: HTMLElement) =>
		host.querySelector('hub-loading-bar')!.classList.contains('hub-loading-bar--visible');

	it('takes a prop left undefined as not given, in the indicators', async () => {
		const page = await mount(
			<HubLoadingProvider size={undefined} ariaLabel={undefined} variant={undefined} backdrop={undefined}>
				<HubLoading mode="overlay" />
			</HubLoadingProvider>
		);
		const loading = page.host.querySelector('hub-loading')!;

		expect(loading.classList.contains('hub-loading--md')).toBe(true);
		expect(loading.classList.contains('hub-loading--backdrop')).toBe(true);
		expect(loading.getAttribute('aria-label')).toBe('Loading');
		await page.unmount();
	});

	it('takes a prop left undefined as not given, in the bar', async () => {
		vi.useFakeTimers();
		const page = await mount(
			<HubLoadingBarProvider delay={undefined} trickleFn={undefined} min={undefined} ariaLabel={undefined}>
				<Work />
			</HubLoadingBarProvider>
		);

		expect(visible(page.host)).toBe(false);
		await act(async () => vi.advanceTimersByTime(100 + 250));

		expect(createHubLoadingBar().progress).toBe(18);
		expect(page.host.querySelector('hub-loading-bar')!.getAttribute('aria-label')).toBe('Loading');
		await page.unmount();
	});

	it('keeps its pace for work started by an effect in StrictMode', async () => {
		const page = await mount(
			<StrictMode>
				<HubLoadingBarProvider delay={0} min={30}>
					<Work />
				</HubLoadingBarProvider>
			</StrictMode>
		);

		expect(visible(page.host)).toBe(true);
		expect(createHubLoadingBar().progress).toBe(30);
		await page.unmount();
	});

	it('keeps its pace for work started in the same commit that renders it again', async () => {
		const app = (busy: boolean) => (
			<HubLoadingBarProvider delay={0} min={30}>
				<Work busy={busy} />
			</HubLoadingBarProvider>
		);
		const page = await mount(app(false));

		await page.render(app(true));

		expect(visible(page.host)).toBe(true);
		expect(createHubLoadingBar().progress).toBe(30);
		await page.unmount();
	});

	it('hands the pace over to the provider that replaces it, and back to the defaults when it goes', async () => {
		const app = (key: string, min: number) => (
			<HubLoadingBarProvider key={key} delay={0} min={min}>
				<span />
			</HubLoadingBarProvider>
		);
		const page = await mount(app('first', 30));
		await page.render(app('second', 40));
		createHubLoadingBar().start();
		expect(createHubLoadingBar().progress).toBe(40);

		await act(async () => createHubLoadingBar().reset());
		await page.unmount();
		createHubLoadingBar().start();

		expect(createHubLoadingBar().progress).toBe(8);
	});

	it('hands the same overlay methods on every render, so effects can depend on them', async () => {
		const seen = new Set<unknown>();
		function Probe() {
			seen.add(useHubLoading());
			return null;
		}
		const app = () => (
			<HubLoadingProvider variant="ring">
				<Probe />
			</HubLoadingProvider>
		);
		const page = await mount(app());

		await page.render(app());

		expect(seen.size).toBe(1);
		await page.unmount();
	});

	it('hydrates without a mismatch when something started loading before', async () => {
		vi.useFakeTimers();
		function State() {
			const loading = useHubLoading();
			const bar = useHubLoadingBar();
			return (
				<p>
					{String(loading.isLoading)} {String(bar.isActive)} {bar.progress}
					<HubLoadingBar />
				</p>
			);
		}
		const host = document.body.appendChild(document.createElement('div'));
		host.innerHTML = renderToString(<State />);
		createHubLoading().show();
		createHubLoadingBar().set(50);
		createHubLoadingBar().start();

		const errors: unknown[] = [];
		const root = await act(async () => hydrateRoot(host, <State />, { onRecoverableError: (e) => errors.push(e) }));

		expect(errors).toEqual([]);
		expect(host.querySelector('p')!.textContent).toMatch(/^true true /);
		expect(visible(host)).toBe(true);
		await act(async () => root.unmount());
		host.remove();
	});

	it('leaves a fullscreen indicator where it is written when appendTo is not a selector', async () => {
		const page = await mount(<HubLoading mode="fullscreen" appendTo="#1[" />);

		expect(page.host.querySelector('hub-loading')).not.toBeNull();
		await page.unmount();
	});
});

describe('what the loading library exports and where it paints', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
		vi.useRealTimers();
	});

	it('moves a fullscreen indicator to the element appendTo names', async () => {
		const target = document.body.appendChild(document.createElement('div'));
		target.id = 'overlay-root';
		const root = createRoot(document.createElement('div'));

		await act(async () => root.render(<HubLoading mode="fullscreen" appendTo="#overlay-root" />));

		expect(target.querySelector(':scope > hub-loading')).not.toBeNull();
		await act(async () => root.unmount());
		target.remove();
	});

	it('takes the defaults from the context, provided directly', async () => {
		const host = document.createElement('div');
		const root = createRoot(host);

		await act(async () =>
			root.render(
				<HUB_LOADING_CONFIG.Provider value={{ ...HUB_LOADING_DEFAULT_CONFIG, variant: 'ring' }}>
					<HubLoading />
				</HUB_LOADING_CONFIG.Provider>
			)
		);

		expect(host.querySelector('.hub-loading__indicator--ring')).not.toBeNull();
		await act(async () => root.unmount());
	});

	it('dresses the bar from its context, provided directly', async () => {
		const host = document.createElement('div');
		const root = createRoot(host);

		await act(async () =>
			root.render(
				<HUB_LOADING_BAR_CONFIG.Provider value={{ ...HUB_LOADING_BAR_DEFAULT_CONFIG, glow: false, ariaLabel: 'Page' }}>
					<HubLoadingBar />
				</HUB_LOADING_BAR_CONFIG.Provider>
			)
		);
		const bar = host.querySelector('hub-loading-bar')!;

		expect(bar.getAttribute('aria-label')).toBe('Page');
		expect(bar.classList.contains('hub-loading-bar--glow')).toBe(false);
		await act(async () => root.unmount());
	});

	it('exports the built-in defaults', () => {
		expect(HUB_LOADING_DEFAULT_CONFIG).toMatchObject({ variant: 'spinner', size: 'md', ariaLabel: 'Loading' });
		expect(HUB_LOADING_BAR_DEFAULT_CONFIG).toMatchObject({ min: 8, max: 99, delay: 100, completeDelay: 300 });
		expect(HUB_LOADING_BAR_DEFAULT_CONFIG.trickleFn).toBe(hubLoadingBarTrickle);
	});

	it('only counts on a server, with no overlay and no timers', () => {
		vi.useFakeTimers();
		vi.stubGlobal('document', undefined);
		const loading = createHubLoading();
		const bar = new LoadingBarState();

		loading.show();
		bar.engine.start();

		expect(loading.isLoading).toBe(true);
		expect(bar.isActive()).toBe(true);
		expect(vi.getTimerCount()).toBe(0);
		loading.hideAll();
	});
});
