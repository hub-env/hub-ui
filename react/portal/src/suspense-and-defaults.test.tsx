import { act, lazy, memo, Suspense, useState, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { HubOutletProvider } from 'react-hub-ui-utils';
import {
	HubPortalConfigProvider,
	useHubPortal,
	useHubPortalConfig,
	type HubPortal,
	type HubPortalConfig,
	type HubPortalConfigProviderProps,
	type HubPortalContext
} from './index';

(globalThis as Record<string, unknown>)['IS_REACT_ACT_ENVIRONMENT'] = true;

let portal: HubPortal;
let config: HubPortalConfig;
let root: Root;
let host: HTMLElement;

function Opener() {
	portal = useHubPortal();
	config = useHubPortalConfig();
	return null;
}
const run = (work: () => unknown) =>
	act(async () => {
		work();
		await new Promise((done) => setTimeout(done, 10));
	});
const render = (node: ReactNode) => run(() => root.render(node));
const texts = () => [...document.querySelectorAll('.portal-content')].map((one) => one.textContent);

beforeEach(() => {
	host = document.body.appendChild(document.createElement('div'));
	root = createRoot(host);
});
afterEach(async () => {
	await run(() => portal.dismissAll());
	await run(() => root.unmount());
	host.remove();
});

describe('portals and Suspense', () => {
	it('stays open while a boundary above the outlet shows its fallback', async () => {
		let load!: () => void;
		const pending = new Promise<void>((done) => (load = done));
		let loaded = false;
		let suspend!: () => void;
		/* Throwing the promise is how React 18 suspends too, which has no `use`. */
		function Elsewhere() {
			const [suspended, setSuspended] = useState(false);
			suspend = () => setSuspended(true);
			if (suspended && !loaded) throw pending;
			return null;
		}
		await render(
			<Suspense fallback={<b>loading</b>}>
				<HubOutletProvider>
					<Opener />
					<Elsewhere />
				</HubOutletProvider>
			</Suspense>
		);
		let dismissed = false;
		await run(() => portal.open('kept', { animation: false }).result.catch(() => (dismissed = true)));
		await run(() => suspend());
		expect(host.textContent).toBe('loading');
		expect(dismissed).toBe(false);
		loaded = true;
		await run(() => load());
		expect(texts()).toEqual(['kept']);
		expect(portal.hasOpenPortals()).toBe(true);
	});

	it('waits for a lazy content, and then binds its triggers', async () => {
		const Lazy = lazy(async () => ({
			default: (_: HubPortalContext) => (
				<button type="button" data-close="portal">
					lazy
				</button>
			)
		}));
		await render(
			<HubOutletProvider>
				<Opener />
			</HubOutletProvider>
		);
		let closed = false;
		await run(() => portal.open(Lazy, { animation: false }).closed.subscribe(() => (closed = true)));
		await run(() => undefined);
		expect(texts()).toEqual(['lazy']);
		await run(() => document.querySelector<HTMLElement>('[data-close="portal"]')!.click());
		expect(closed).toBe(true);
	});

	it('gives no ref to a memoised function component where React would warn', async () => {
		const errors = vi.spyOn(console, 'error');
		const Memo = memo(function Plain() {
			return <p>memo</p>;
		});
		await render(
			<HubOutletProvider>
				<Opener />
			</HubOutletProvider>
		);
		await run(() => portal.open(Memo, { animation: false }));
		expect(texts()).toEqual(['memo']);
		expect(errors).not.toHaveBeenCalled();
		errors.mockRestore();
	});
});

describe('the defaults of a provider', () => {
	const app = (props: Omit<HubPortalConfigProviderProps, 'children'>) => (
		<HubPortalConfigProvider {...props}>
			<Opener />
		</HubPortalConfigProvider>
	);

	it('keep the default of the library for a prop left undefined', async () => {
		await render(app({ dismissSelector: undefined, keyboard: undefined }));
		expect(config.dismissSelector).toBe('[data-dismiss="portal"]');
		expect(config.keyboard).toBe(true);
	});

	it('forget a prop that is no longer given', async () => {
		await render(app({ windowClass: 'wide', keyboard: false }));
		expect([config.windowClass, config.keyboard]).toEqual(['wide', false]);
		await render(app({}));
		expect([config.windowClass, config.keyboard]).toEqual([undefined, true]);
	});

	it('leave what was changed by hand when the provider renders again', async () => {
		await render(app({}));
		config.keyboard = false;
		await render(app({ windowClass: 'wide' }));
		expect(config.keyboard).toBe(false);
	});
});
