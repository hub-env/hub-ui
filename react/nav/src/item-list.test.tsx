import { act, render } from '@testing-library/react';
import { createRef } from 'react';
import type { HubNavConfig } from '../../../projects/nav/src/models/nav-config.model';
import type { HubNavItem } from '../../../projects/nav/src/models/nav-item.model';
import { HubNavItemList } from './item-list';
import { createHubNavState, HubNavStateContext } from './state';

describe('HubNavItemListComponent travelling indicator', () => {
	const items: HubNavItem[] = [
		{ id: 'home', label: 'Home', type: 'link', route: '/home' },
		{ id: 'sep', label: '', type: 'separator' },
		{ id: 'about', label: 'About', type: 'link', route: '/about' }
	];

	/** The two scheduled animation frames, which is when measuring happens. */
	const settle = () =>
		act(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));

	function mount(config: Partial<HubNavConfig> = {}) {
		const state = createHubNavState();
		state.setConfig({ ...state.config, activeIndicator: true, ...config });
		const ref = createRef<never>();
		const tree = (url: string, replaced = false) => (
			<HubNavStateContext.Provider value={state}>
				<HubNavItemList ref={ref} items={items} url={url} urlReplaced={replaced} />
			</HubNavStateContext.Provider>
		);
		const view = render(tree('/'));
		const host = view.container.firstElementChild as HTMLElement;
		const wrappers = [...host.querySelectorAll('.hub-nav-item-wrapper')];
		/* Distinct boxes, or the zeroes of jsdom make every move look like no move. */
		wrappers.forEach((wrapper, index) =>
			Object.defineProperty(wrapper, 'offsetTop', { value: (index + 1) * 100, configurable: true })
		);
		const indicator = () => host.querySelector<HTMLElement>('.hub-nav-item-list__indicator');

		return {
			state,
			host,
			wrappers,
			indicator,
			snapped: () => host.classList.contains('hub-nav-item-list--indicator-snap'),
			goTo: (url: string, replaced = false) => view.rerender(tree(url, replaced))
		};
	}

	it('paints nothing extra by default', async () => {
		const { host, indicator } = mount({ activeIndicator: false });
		await settle();
		expect(indicator()).toBeNull();
		expect(host.classList).not.toContain('hub-nav-item-list--animated-indicator');
	});

	it('marks the list when the indicator is enabled', async () => {
		const { host } = mount();
		await settle();
		expect(host.classList).toContain('hub-nav-item-list--animated-indicator');
	});

	it('renders no mark while nothing in the list is active', async () => {
		const { goTo, indicator } = mount();
		goTo('/somewhere-else');
		await settle();
		expect(indicator()).toBeNull();
	});

	it('renders the mark once an item is active', async () => {
		const { goTo, indicator } = mount();
		goTo('/about');
		await settle();
		expect(indicator()!.getAttribute('aria-hidden')).toBe('true');
	});

	it('measures the wrapper of the active item, not the one at its item index', async () => {
		const { goTo, indicator, wrappers } = mount();
		/* The separator has no wrapper: `about` is item 2 and wrapper 1. */
		expect(wrappers.length).toBe(2);
		goTo('/about');
		await settle();
		expect(indicator()!.style.transform).toContain('200px');
	});

	it('travels for a pushed navigation and arrives for a replaced one', async () => {
		const { goTo, snapped } = mount();
		goTo('/about');
		await settle();
		expect(snapped()).toBe(false);

		goTo('/home', true);
		await settle();
		expect(snapped()).toBe(true);
	});

	it('ignores a replaced URL entirely when told not to follow one', async () => {
		const { goTo, snapped, indicator } = mount({ followReplacedUrls: false });
		goTo('/about');
		await settle();
		const chosen = indicator()!.style.transform;

		goTo('/home', true);
		await settle();
		expect(indicator()!.style.transform).toBe(chosen);
		expect(snapped()).toBe(false);
	});

	it('follows a stream of reports only once it goes quiet', async () => {
		const { goTo, snapped, indicator } = mount({ followReplacedUrls: 150 });
		goTo('/about');
		await settle();
		const before = indicator()!.style.transform;

		goTo('/home', true);
		await settle();
		expect(indicator()!.style.transform).toBe(before);

		await act(() => new Promise<void>((resolve) => setTimeout(resolve, 220)));
		await settle();
		expect(snapped()).toBe(true);
	});

	it('drops the mark when the indicator is turned off again', async () => {
		const { goTo, indicator, state } = mount();
		goTo('/about');
		await settle();
		expect(indicator()).not.toBeNull();

		act(() => state.setConfig({ ...state.config, activeIndicator: false }));
		await settle();
		expect(indicator()).toBeNull();
	});
});
