import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { createRef } from 'react';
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

const testItems: HubNavItem[] = [
	{ id: 'home', label: 'Home', type: 'link', route: '/home' },
	{ id: 'about', label: 'About', type: 'link', route: '/about' },
	{
		id: 'services',
		label: 'Services',
		type: 'dropdown',
		children: [
			{ id: 'web', label: 'Web', type: 'link', route: '/services/web' },
			{ id: 'design', label: 'Design', type: 'link', route: '/services/design' }
		]
	}
];

function mount(props: Partial<HubNavProps> = {}) {
	const ref = createRef<HubNavHandle>();
	const view = render(<HubNav ref={ref} items={testItems} {...props} />);
	const host = view.container.firstElementChild as HTMLElement;
	return {
		host,
		state: ref.current!.state,
		set: (next: Partial<HubNavProps>) =>
			view.rerender(<HubNav ref={ref} items={testItems} {...props} {...(props = { ...props, ...next })} />),
		find: (selector: string) => host.querySelector<HTMLElement>(selector),
		press: (id: string) => fireEvent.click(host.querySelector(`[data-item-id="${id}"] .hub-nav-item__link`)!)
	};
}

beforeEach(() => {
	mockMatchMedia();
	setWidth(1200);
});

describe('HubNavComponent', () => {
	it('numbers the class that ties an overlay dropdown to its nav', () => {
		const { press } = mount({ config: { dropdownRenderMode: 'overlay' } });
		press('services');
		expect(document.querySelector('.hub-nav-overlay-container')!.className).toMatch(/\bhub-nav-overlay-owner-\d+\b/);
	});

	it('stays closed after Escape when the pointer rested on the submenu', () => {
		const { find, state } = mount({ config: { dropdownTrigger: 'both' } });
		const entry = find('[data-item-id="services"]')!;
		const enter = (from: Element) => fireEvent.mouseOver(entry, { relatedTarget: from });

		enter(document.body);
		expect(state.isDropdownOpen('services')).toBe(true);

		const child = find('.hub-nav-dropdown .hub-nav-item__link')!;
		fireEvent.keyDown(child, { key: 'Escape' });
		expect(child.isConnected).toBe(false);
		enter(child);
		expect(state.isDropdownOpen('services')).toBe(false);

		enter(document.body);
		expect(state.isDropdownOpen('services')).toBe(true);
	});

	describe('resolved config', () => {
		it('should use default config when no overrides provided', () => {
			const { state } = mount();
			expect(state.config.orientation).toBe('horizontal');
			expect(state.config.dropdownTrigger).toBe('click');
			expect(state.config.collapseBreakpoint).toBe(992);
		});

		it('should merge config overrides with defaults', () => {
			const { state } = mount({ config: { orientation: 'vertical', dropdownTrigger: 'hover' } });
			expect(state.config.orientation).toBe('vertical');
			expect(state.config.dropdownTrigger).toBe('hover');
			expect(state.config.collapseBreakpoint).toBe(992);
		});
	});

	describe('ARIA', () => {
		it('should have default aria label', () => {
			expect(mount().find('nav')!.getAttribute('aria-label')).toBe('Navigation');
		});

		it('should update aria label from config', () => {
			const { find } = mount({ config: { labels: { navigation: 'Navegación' } } });
			expect(find('nav')!.getAttribute('aria-label')).toBe('Navegación');
		});

		it('should prefer an explicit ariaLabel over the labels', () => {
			const { find } = mount({ config: { ariaLabel: 'Main Navigation', labels: { navigation: 'Navegación' } } });
			expect(find('nav')!.getAttribute('aria-label')).toBe('Main Navigation');
		});
	});

	describe('outputs', () => {
		it('should emit itemClick when a link item is clicked', () => {
			const onItemClick = vi.fn();
			mount({ onItemClick }).press('home');
			expect(onItemClick).toHaveBeenCalledWith(testItems[0]);
		});

		it('should emit itemClick for a section item that carries no route', () => {
			const onItemClick = vi.fn();
			mount({ onItemClick }).press('services');
			expect(onItemClick).toHaveBeenCalledWith(testItems[2]);
		});

		it('should emit mobileToggle on mobile toggle', () => {
			setWidth(500);
			const onMobileToggle = vi.fn();
			fireEvent.click(mount({ onMobileToggle }).find('.hub-nav-toggler__button')!);
			expect(onMobileToggle).toHaveBeenCalledWith(true);
		});

		it('should emit mobileToggle false on panel close', () => {
			setWidth(500);
			const onMobileToggle = vi.fn();
			const { find } = mount({ onMobileToggle });
			fireEvent.click(find('.hub-nav-toggler__button')!);
			fireEvent.click(find('.hub-nav-mobile-panel__close')!);
			expect(onMobileToggle).toHaveBeenLastCalledWith(false);
		});
	});

	describe('accent (color) resolution', () => {
		it('should resolve a semantic name to the ds token with a raw fallback', () => {
			const { host } = mount({ color: 'primary' });
			expect(host.style.getPropertyValue('--hub-nav-accent')).toBe('var(--hub-sys-color-primary, primary)');
		});

		it('should pass a literal hex colour through unchanged', () => {
			expect(mount({ color: '#ff0000' }).host.style.getPropertyValue('--hub-nav-accent')).toBe('#ff0000');
		});
	});

	describe('collapsed state', () => {
		it('should start with mobile panel closed', () => {
			expect(mount().state.mobileOpen).toBe(false);
		});
	});

	describe('opening from the route in accordion mode', () => {
		const config = { orientation: 'vertical', verticalExpandMode: 'accordion' } as const;

		it('opens the section holding the active route', () => {
			const { state } = mount({ autoOpenFromRoute: true, config, url: '/services/web' });
			expect(state.isDropdownOpen('services')).toBe(true);
		});

		it('leaves the other sections shut', () => {
			const { state } = mount({ autoOpenFromRoute: true, config, url: '/home' });
			expect(state.isDropdownOpen('services')).toBe(false);
		});
	});

	describe('clicking an entry inside a route-driven accordion', () => {
		it('leaves its section open', () => {
			const config = { orientation: 'vertical', verticalExpandMode: 'accordion' } as const;
			const { state, press } = mount({ autoOpenFromRoute: true, config, url: '/' });
			act(() => state.openDropdown('services'));
			press('web');
			expect(state.isDropdownOpen('services')).toBe(true);
		});

		it('still dismisses a flyout, which is transient by design', () => {
			const config = { orientation: 'vertical', verticalExpandMode: 'flyout' } as const;
			const { state, press } = mount({ autoOpenFromRoute: true, config, url: '/' });
			act(() => state.openDropdown('services'));
			press('web');
			expect(state.isDropdownOpen('services')).toBe(false);
		});
	});

	describe('rail mode', () => {
		it('should expose the rail state to the start and end slot contexts', () => {
			const renderStart = vi.fn(() => null);
			const renderEnd = vi.fn(() => null);
			mount({ config: { orientation: 'vertical' }, rail: true, renderStart, renderEnd });
			expect(renderStart).toHaveBeenLastCalledWith(expect.objectContaining({ rail: true }));
			expect(renderEnd).toHaveBeenLastCalledWith(expect.objectContaining({ rail: true }));
		});

		it('should force the overlay dropdown render mode while rail is active', () => {
			const { state, set, find } = mount({ config: { orientation: 'vertical', verticalExpandMode: 'flyout' } });
			act(() => state.openDropdown('services'));
			expect(find('.hub-nav-dropdown')).not.toBeNull();

			set({ rail: true });
			act(() => state.openDropdown('services'));
			expect(find('.hub-nav-dropdown')).toBeNull();
			expect(document.querySelector('.hub-nav-overlay-container [data-item-id="web"]')).not.toBeNull();
		});
	});
});

const sales: HubNavItem[] = [
	{
		id: 'sales',
		label: 'Sales',
		type: 'dropdown',
		icon: 'fa-solid fa-cart-shopping',
		children: [
			{ id: 'quotes', label: 'Quotes', type: 'link', route: '/quotes' },
			{
				id: 'billing',
				label: 'Billing',
				type: 'dropdown',
				children: [{ id: 'invoices', label: 'Invoices', type: 'link', route: '/invoices' }]
			}
		]
	}
];

describe('HubNavComponent panel header template', () => {
	function arrange(config: HubNavProps['config'] = {}) {
		const onPanelChange = vi.fn();
		const nav = mount({
			items: sales,
			config: { orientation: 'vertical', verticalExpandMode: 'panel', collapseBreakpoint: 0, ...config },
			onPanelChange,
			renderPanelHeader: ({ $implicit, level, ancestors }) => (
				<span className="probe">
					{level}:{ancestors.map((entry) => entry.id).join('/')}&gt;{$implicit.id}
				</span>
			)
		});
		const probes = () => [...nav.host.querySelectorAll('.probe')].map((one) => one.textContent);
		return { ...nav, probes, onPanelChange };
	}

	it('draws the header of the first panel, which has no built-in header', () => {
		const { press, probes, find } = arrange();
		press('sales');
		expect(probes()).toEqual(['1:>sales']);
		expect(find('.hub-nav-panel__title')).toBeNull();
	});

	it('tells a nested panel its level and the entries above it', () => {
		const { press, probes } = arrange();
		press('sales');
		press('billing');
		expect(probes()).toEqual(['1:>sales', '2:sales>billing']);
	});

	it('counts the levels a panel drilled through as ancestors', () => {
		const { press, probes } = arrange({ panelMaxVisible: 1 });
		press('sales');
		press('billing');
		expect(probes()).toEqual(['2:sales>billing']);
	});

	it('keeps the panel open and silent on a second press when panelCloseOnReclick is false', () => {
		const { press, probes, onPanelChange } = arrange({ panelCloseOnReclick: false });
		press('sales');
		press('sales');
		expect(probes()).toEqual(['1:>sales']);
		expect(onPanelChange.mock.calls.map(([event]) => event.action)).toEqual(['open']);
	});

	it('closes a panel a step after Escape and gives the focus back to its entry', async () => {
		const { press, probes, find, onPanelChange } = arrange();
		press('sales');
		const inside = find('hub-nav-panel .hub-nav-item__link')!;
		expect(document.activeElement).toBe(inside);

		fireEvent.keyDown(inside, { key: 'Escape' });
		expect(probes()).toEqual(['1:>sales']);
		await act(() => new Promise((resolve) => setTimeout(resolve)));
		expect(probes()).toEqual([]);
		expect(onPanelChange).toHaveBeenLastCalledWith(expect.objectContaining({ action: 'close', panelIndex: 0 }));
		expect(document.activeElement).toBe(find('[data-item-id="sales"] .hub-nav-item__link'));
	});

	it('says nothing when the nav goes away before the panel closes', async () => {
		const { press, host, onPanelChange } = arrange();
		press('sales');
		fireEvent.keyDown(host.querySelector('hub-nav-panel .hub-nav-item__link')!, { key: 'Escape' });
		cleanup();
		await new Promise((resolve) => setTimeout(resolve));
		expect(onPanelChange).toHaveBeenCalledTimes(1);
	});
});

describe('HubNavComponent panel items follow the input', () => {
	function buildItems(reportLabels: string[]): HubNavItem[] {
		return [
			{
				id: 'reports',
				label: 'Reports',
				type: 'dropdown',
				children: reportLabels.map((label) => ({
					id: label.toLowerCase(),
					label,
					type: 'link' as const,
					route: `/reports/${label.toLowerCase()}`
				}))
			},
			{ id: 'settings', label: 'Settings', type: 'link', route: '/settings' }
		];
	}

	const config = { orientation: 'vertical', verticalExpandMode: 'panel', collapseBreakpoint: 0 } as const;

	function arrange() {
		const nav = mount({ items: buildItems(['Sales', 'Stock']), config });
		nav.press('reports');
		const labels = () =>
			[...nav.host.querySelectorAll('hub-nav-panel .hub-nav-item__label')].map((one) => one.textContent!.trim());
		return { ...nav, labels };
	}

	it('should paint an entry added to the open panel', () => {
		const { set, labels } = arrange();
		expect(labels()).toEqual(['Sales', 'Stock']);
		set({ items: buildItems(['Sales', 'Stock', 'Margins']) });
		expect(labels()).toEqual(['Sales', 'Stock', 'Margins']);
	});

	it('should drop an entry removed from the open panel', () => {
		const { set, labels } = arrange();
		set({ items: buildItems(['Stock']) });
		expect(labels()).toEqual(['Stock']);
	});

	it('should keep the panel id so the open panel is not mounted again', () => {
		const { set, state } = arrange();
		const before = state.panelStack[0].id;
		set({ items: buildItems(['Sales', 'Stock', 'Margins']) });
		expect(state.panelStack[0].id).toBe(before);
	});

	it('should close a panel whose owning entry has left the menu', () => {
		const { set, state } = arrange();
		expect(state.panelCount).toBe(1);
		set({ items: [{ id: 'settings', label: 'Settings', type: 'link', route: '/settings' }] });
		expect(state.panelCount).toBe(0);
	});

	it('should follow the input inside a panel the reader drilled into', () => {
		const tree = (leaves: string[]): HubNavItem[] => [
			{
				id: 'reports',
				label: 'Reports',
				type: 'dropdown',
				children: [
					{
						id: 'sales',
						label: 'Sales',
						type: 'dropdown',
						children: leaves.map((label) => ({ id: label, label, type: 'link', route: `/reports/sales/${label}` }))
					}
				]
			}
		];
		const { press, set, host } = mount({ items: tree(['Q1']), config: { ...config, panelMaxVisible: 2 } });
		const labels = () =>
			[...host.querySelectorAll('hub-nav-panel .hub-nav-item__label')].map((one) => one.textContent!.trim());
		press('reports');
		press('sales');
		expect(labels()).toEqual(['Q1']);

		set({ items: tree(['Q1', 'Q2']) });
		expect(labels()).toEqual(['Q1', 'Q2']);
	});
});
