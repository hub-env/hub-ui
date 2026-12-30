import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { HubLoadingBarRouterProvider } from './index';
import { LoadingBarContext, LoadingBarState } from './bar-service';

/* React depends on no router: the test is one that reports its events, as the provider asks for. */

(globalThis as Record<string, unknown>)['IS_REACT_ACT_ENVIRONMENT'] = true;

let root: Root;
let state: LoadingBarState;
let navigate: () => Promise<void>;
let starts: number;
let ends: number;

beforeEach(async () => {
	state = new LoadingBarState();
	starts = ends = 0;
	/* What the provider calls, counted. It is replaced before the provider takes hold of it. */
	const { start, complete } = state.engine;
	Object.assign(state.engine, {
		start: () => (starts++, start()),
		complete: () => (ends++, complete())
	});
	let events: [() => void, () => void];
	const subscribe = (started: () => void, settled: () => void) => {
		events = [started, settled];
		return () => undefined;
	};
	navigate = async () => {
		events[0]();
		await Promise.resolve();
		/* A cancelled navigation settles too, and a router may report it twice. */
		events[1]();
		events[1]();
	};
	root = createRoot(document.createElement('div'));
	await act(async () =>
		root.render(
			<LoadingBarContext.Provider value={state}>
				<HubLoadingBarRouterProvider subscribe={subscribe} />
			</LoadingBarContext.Provider>
		)
	);
});
afterEach(async () => {
	await act(async () => root.unmount());
	state.engine.reset();
});

describe('provideHubLoadingBarRouter', () => {
	it('runs the bar for exactly the length of a navigation', async () => {
		await navigate();

		expect(starts).toBe(1);
		expect(ends).toBe(1);
		expect(state.isActive()).toBe(false);
	});

	it('releases the bar when a guard rejects the navigation', async () => {
		await navigate();

		expect(starts).toBe(1);
		expect(ends).toBe(1);
		expect(state.isActive()).toBe(false);
	});

	it('pairs every navigation on its own rather than accumulating callers', async () => {
		await navigate();
		await navigate();
		await navigate();

		expect(starts).toBe(3);
		expect(ends).toBe(3);
		expect(state.isActive()).toBe(false);
	});
});

describe('the navigating prop of the router provider', () => {
	it('runs the bar while it is true and releases it when the provider goes', async () => {
		const own = new LoadingBarState();
		const page = createRoot(document.createElement('div'));
		const render = (navigating: boolean) =>
			act(async () =>
				page.render(
					<LoadingBarContext.Provider value={own}>
						<HubLoadingBarRouterProvider navigating={navigating} />
					</LoadingBarContext.Provider>
				)
			);

		await render(true);
		expect(own.isActive()).toBe(true);
		await render(false);
		expect(own.isActive()).toBe(false);
		await render(true);
		await act(async () => page.unmount());
		expect(own.isActive()).toBe(false);
		own.engine.reset();
	});
});
