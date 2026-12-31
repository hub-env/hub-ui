import { act, render } from '@testing-library/react';
import { createRef, type Ref } from 'react';
import { renderToString } from 'react-dom/server';
import type { HubNavItem } from '../../../projects/nav/src/models/nav-item.model';
import { HubNav, type HubNavHandle, type HubNavProps } from './nav';

/** jsdom ships no `matchMedia`, and the nav listens to one for its breakpoint. */
function mockMatchMedia(): void {
	Object.defineProperty(window, 'matchMedia', {
		writable: true,
		value: vi.fn().mockImplementation((query: string) => ({
			matches: false,
			media: query,
			onchange: null,
			addListener: vi.fn(),
			removeListener: vi.fn(),
			addEventListener: vi.fn(),
			removeEventListener: vi.fn(),
			dispatchEvent: vi.fn()
		}))
	});
}

function setWidth(width: number): void {
	Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: width });
}

/** The nav of one test, which hears of a navigation through its `url`. */
function mount(items: HubNavItem[], props: Partial<HubNavProps> = {}) {
	const ref = createRef<HubNavHandle>();
	const view = render(<HubNav ref={ref} items={items} {...props} />);
	const host = view.container.firstElementChild as HTMLElement;
	const set = (next: Partial<HubNavProps>) => {
		props = { ...props, ...next };
		view.rerender(<HubNav ref={ref} items={items} {...props} />);
	};
	const state = ref.current!.state;
	return {
		host,
		state,
		set,
		goTo: (url: string) => set({ url }),
		openPanelRoots: () => state.panelStack.map((panel) => panel.parentItem.id),
		press: (id: string) => act(() => host.querySelector<HTMLElement>(`[data-item-id="${id}"] .hub-nav-item__link`)!.click())
	};
}

beforeEach(() => {
	mockMatchMedia();
	setWidth(1400);
});

describe('HubNavComponent crossing between roots of a mixed nav', () => {
	/* The root on the language prefix matches every URL, so the most specific one has to win. */
	const items: HubNavItem[] = [
		{ id: 'home', label: 'Home', type: 'link', route: '/en/' },
		{
			id: 'docs',
			label: 'Docs',
			type: 'dropdown',
			route: '/en/docs/overview',
			children: [
				{ id: 'docs-overview', label: 'Overview', type: 'link', route: '/en/docs/overview' },
				{ id: 'docs-api', label: 'API', type: 'link', route: '/en/docs/api' }
			]
		},
		{
			id: 'guides',
			label: 'Guides',
			type: 'dropdown',
			expandMode: 'accordion',
			route: '/en/guides/intro',
			children: [
				{ id: 'guides-intro', label: 'Intro', type: 'link', route: '/en/guides/intro' },
				{ id: 'guides-advanced', label: 'Advanced', type: 'link', route: '/en/guides/advanced' }
			]
		},
		{ id: 'changelog', label: 'Changelog', type: 'dropdown', route: '/en/changelog', children: [] }
	];

	const config = {
		orientation: 'vertical',
		verticalExpandMode: 'panel',
		collapseBreakpoint: 992,
		panelMaxVisible: 2
	} as const;

	const arrange = (url: string) => mount(items, { autoOpenFromRoute: true, config, url });

	it('drops the panel of the section left behind when the route lands on an accordion root', () => {
		const { goTo, openPanelRoots, state } = arrange('/en/docs/api');
		expect(openPanelRoots()).toContain('docs');
		goTo('/en/guides/advanced');
		expect(state.isDropdownOpen('guides')).toBe(true);
		expect(openPanelRoots()).toEqual([]);
		expect(state.panelCount).toBe(0);
	});

	it('drops the accordion of the section left behind when the route lands on a panel root', () => {
		const { goTo, openPanelRoots, state } = arrange('/en/guides/advanced');
		expect(state.isDropdownOpen('guides')).toBe(true);
		goTo('/en/docs/api');
		expect(openPanelRoots()).toEqual(['docs']);
		expect(state.isDropdownOpen('guides')).toBe(false);
	});

	it('keeps the panel open while the route moves inside the same root', () => {
		const { goTo, openPanelRoots, host } = arrange('/en/docs/api');
		goTo('/en/docs/overview');
		expect(openPanelRoots()).toEqual(['docs']);
		expect(host.classList).toContain('hub-nav--has-panels');
	});

	it('keeps the accordion open while the route moves inside the same root', () => {
		const { goTo, openPanelRoots, state } = arrange('/en/guides/advanced');
		goTo('/en/guides/intro');
		expect(state.isDropdownOpen('guides')).toBe(true);
		expect(openPanelRoots()).toEqual([]);
	});

	it('follows the browser back button across the two roots', async () => {
		/* Without a `url` the nav reads the address of the page, and hears of its history. */
		const visit = (path: string) =>
			act(() => {
				window.history.pushState(null, '', path);
				window.dispatchEvent(new PopStateEvent('popstate'));
			});
		window.history.pushState(null, '', '/');
		const { openPanelRoots, state } = mount(items, { autoOpenFromRoute: true, config });
		visit('/en/docs/api');
		visit('/en/guides/advanced');
		expect(openPanelRoots()).toEqual([]);

		await act(async () => {
			const popped = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }));
			window.history.back();
			await popped;
		});

		expect(openPanelRoots()).toEqual(['docs']);
		expect(state.isDropdownOpen('guides')).toBe(false);
	});

	it('leaves nothing open when the route lands on a root without children', () => {
		const { goTo, openPanelRoots, state } = arrange('/en/guides/advanced');
		goTo('/en/changelog');
		expect(openPanelRoots()).toEqual([]);
		expect(state.isDropdownOpen('guides')).toBe(false);
	});

	it('leaves nothing open when the route is not in the nav at all', () => {
		const { goTo, openPanelRoots, state } = arrange('/en/guides/advanced');
		goTo('/en/settings/profile');
		expect(openPanelRoots()).toEqual([]);
		expect(state.isDropdownOpen('guides')).toBe(false);
	});
});

/** A library root shaped like a docs sidebar: overview route, tabs, examples with anchors. */
const forms: HubNavItem = {
	id: 'forms',
	label: 'Forms',
	type: 'dropdown',
	route: '/en/forms/overview',
	children: [
		{ id: 'forms-overview', label: 'Overview', type: 'link', route: '/en/forms/overview' },
		{ id: 'forms-api', label: 'API', type: 'link', route: '/en/forms/api' },
		{
			id: 'forms-examples',
			label: 'Examples',
			type: 'dropdown',
			route: '/en/forms/examples',
			children: [
				{ id: 'forms-example-a', label: 'First', type: 'link', route: '/en/forms/examples', fragment: 'basic' },
				{ id: 'forms-example-b', label: 'Second', type: 'link', route: '/en/forms/examples', fragment: 'addons' }
			]
		}
	]
};

const libraryItems: HubNavItem[] = [
	{ id: 'home', label: 'Home', type: 'link', route: '/en/' },
	forms,
	{ id: 'icons', label: 'Icons', type: 'dropdown', route: '/en/icons/overview', children: [] }
];

const panelConfig = { orientation: 'vertical', verticalExpandMode: 'panel', panelMaxVisible: 2 } as const;

describe('HubNavComponent panel mode opening from the route', () => {
	const grouped: HubNavItem[] = [
		{ id: 'home', label: 'Home', type: 'link', route: '/en/' },
		{ id: 'group', label: 'Group', type: 'dropdown', children: [forms] }
	];

	const arrange = (url: string, items = libraryItems) => mount(items, { autoOpenFromRoute: true, config: panelConfig, url });

	it('opens a panel for the library holding the active route', () => {
		const { state } = arrange('/en/forms/api');
		expect(state.panelCount).toBeGreaterThan(0);
		expect(state.panelStack[0].parentItem.id).toBe('forms');
	});

	it('drills the panel down to the examples when that tab is the active route', () => {
		const { state } = arrange('/en/forms/examples');
		expect(state.panelCount).toBeGreaterThan(0);
		expect(state.panelStack.flatMap((panel) => panel.items.map((item) => item.id))).toContain('forms-example-a');
	});

	it('opens the panel when the active URL carries a trailing slash', () => {
		expect(arrange('/en/forms/examples/').state.panelCount).toBeGreaterThan(0);
	});

	it('opens the panel when the active URL carries a trailing slash and a fragment', () => {
		expect(arrange('/en/forms/examples/#basic').state.panelCount).toBeGreaterThan(0);
	});

	it('opens the panel when the route resolved before the component initialised', () => {
		window.history.pushState(null, '', '/en/forms/examples');
		const { state } = mount(libraryItems, { autoOpenFromRoute: true, config: panelConfig });
		expect(state.panelCount).toBeGreaterThan(0);
		window.history.pushState(null, '', '/');
	});

	it('keeps the open panel when the route moves between its own entries', () => {
		const { state, goTo } = arrange('/en/forms/overview');
		const opened = state.panelStack[0];
		goTo('/en/forms/api');
		expect(state.panelCount).toBe(1);
		expect(state.panelStack[0].id).toBe(opened.id);
	});

	it('keeps a drilled panel when the route moves inside the level it drilled into', () => {
		const { state, goTo } = arrange('/en/forms/overview', grouped);
		const opened = state.panelStack[0];
		goTo('/en/forms/api');
		const panel = state.panelStack[0];
		expect(state.panelCount).toBe(1);
		expect(panel.id).toBe(opened.id);
		expect(panel.isDrillDown).toBe(true);
		expect(panel.history.map((entry) => entry.parentItem.id)).toEqual(['group']);
		expect(panel.parentItem.id).toBe('forms');
	});

	it('keeps the panel when the route reaches a third level inside it', () => {
		const { state, goTo } = arrange('/en/forms/api', grouped);
		const opened = state.panelStack[0];
		goTo('/en/forms/examples');
		const panel = state.panelStack[0];
		expect(state.panelCount).toBe(1);
		expect(panel.id).toBe(opened.id);
		expect(panel.history.map((entry) => entry.parentItem.id)).toEqual(['group', 'forms']);
		expect(panel.parentItem.id).toBe('forms-examples');
	});

	it('steps the same panel back when the route climbs out of a drilled level', () => {
		const { state, goTo } = arrange('/en/forms/examples', grouped);
		const opened = state.panelStack[0];
		goTo('/en/forms/api');
		const panel = state.panelStack[0];
		expect(panel.id).toBe(opened.id);
		expect(panel.history.map((entry) => entry.parentItem.id)).toEqual(['group']);
		expect(panel.parentItem.id).toBe('forms');
	});

	it('shows a changed list of entries without mounting the panel again', () => {
		const { state, set } = arrange('/en/forms/overview');
		const opened = state.panelStack[0];
		const news: HubNavItem = { id: 'forms-news', label: 'News', type: 'link', route: '/en/forms/news' };
		set({
			url: '/en/forms/news',
			items: libraryItems.map((item) =>
				item.id === 'forms' ? { ...item, children: [...(item.children ?? []), news] } : item
			)
		});
		const panel = state.panelStack[0];
		expect(panel.id).toBe(opened.id);
		expect(panel.items.map((item) => item.id)).toContain('forms-news');
	});
});

describe('HubNavComponent panels across a breakpoint round trip', () => {
	const resize = (width: number) =>
		act(() => {
			setWidth(width);
			window.dispatchEvent(new Event('resize'));
		});

	const arrange = (url: string, autoOpenFromRoute = true) =>
		mount(libraryItems, { autoOpenFromRoute, config: { ...panelConfig, collapseBreakpoint: 992 }, url });

	it('brings the panel of the active route back when the viewport widens again', () => {
		const { state, host } = arrange('/en/forms/api');
		expect(state.panelCount).toBe(1);
		resize(700);
		expect(state.collapsed).toBe(true);
		resize(1070);
		expect(state.collapsed).toBe(false);
		expect(state.panelCount).toBe(1);
		expect(state.panelStack[0].parentItem.id).toBe('forms');
		expect(host.querySelector('hub-nav-panel')).not.toBeNull();
		expect(host.classList).toContain('hub-nav--has-panels');
	});

	it('derives the panels from the route reached while collapsed, not from the one left behind', () => {
		const { state, goTo } = arrange('/en/forms/api');
		resize(700);
		goTo('/en/forms/examples');
		resize(1070);
		const ids = state.panelStack.flatMap((panel) => panel.items.map((item) => item.id));
		expect(state.panelCount).toBe(1);
		expect(ids).toContain('forms-example-a');
		expect(ids).not.toContain('forms-api');
	});

	it('keeps a hand-opened panel across the round trip when the route does not drive panels', () => {
		const { state, press } = arrange('/en/', false);
		press('forms');
		expect(state.panelCount).toBe(1);
		resize(700);
		resize(1070);
		expect(state.panelCount).toBe(1);
		expect(state.panelStack[0].parentItem.id).toBe('forms');
	});
});

describe('HubNav in an application that paints again', () => {
	const build = (): HubNavItem[] => [
		{ id: 'a', label: 'A', type: 'dropdown', children: [{ id: 'a1', label: 'A1', type: 'link', route: '/a/1' }] },
		{ id: 'b', label: 'B', type: 'dropdown', children: [{ id: 'b1', label: 'B1', type: 'link', route: '/b/1' }] }
	];
	const nav = (ref: Ref<HubNavHandle>, mode: 'accordion' | 'panel') => (
		<HubNav
			ref={ref}
			items={build()}
			url="/a/1"
			autoOpenFromRoute
			config={{ orientation: 'vertical', verticalExpandMode: mode }}
		/>
	);

	it('keeps what the reader opened when the same entries come in a new array', () => {
		const ref = createRef<HubNavHandle>();
		const view = render(nav(ref, 'accordion'));
		act(() => view.container.querySelector<HTMLElement>('[data-item-id="b"] button')!.click());
		view.rerender(nav(ref, 'accordion'));
		expect(ref.current!.state.isDropdownOpen('b')).toBe(true);
		expect(ref.current!.state.isDropdownOpen('a')).toBe(false);
	});

	it('leaves a closed panel closed when the same entries come in a new array', async () => {
		const ref = createRef<HubNavHandle>();
		const view = render(nav(ref, 'panel'));
		const link = view.container.querySelector('hub-nav-panel .hub-nav-item__link')!;
		await act(async () => {
			link.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
			await new Promise((done) => setTimeout(done, 10));
		});
		view.rerender(nav(ref, 'panel'));
		expect(ref.current!.state.panelCount).toBe(0);
	});

	it('paints the section of its url already open on the server', () => {
		expect(renderToString(nav(null, 'accordion'))).toContain('A1');
		expect(renderToString(nav(null, 'panel'))).toContain('hub-nav-panel__body');
	});

	it('drops the panel painted for a wide screen when the screen is narrow', () => {
		setWidth(500);
		const ref = createRef<HubNavHandle>();
		render(nav(ref, 'panel'));
		expect(ref.current!.state.collapsed).toBe(true);
		expect(ref.current!.state.panelCount).toBe(0);
	});

	it('writes a question mark or a hash of a route segment as part of the path', () => {
		const view = render(<HubNav items={[{ id: 'c', label: 'C', type: 'link', route: ['docs', 'c#?'] }]} />);
		expect(view.container.querySelector('a')!.getAttribute('href')).toBe('/docs/c%23%3F');
	});
});
