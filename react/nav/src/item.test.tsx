import { fireEvent, render } from '@testing-library/react';
import { pressNavItem } from '../../../projects/nav/src/components/nav-item/nav-item-logic';
import type { HubNavItem } from '../../../projects/nav/src/models/nav-item.model';
import { HubNavItemComponent, type HubNavItemComponentProps } from './item';
import { createHubNavState, HubNavStateContext, type HubNavStateStore } from './state';

describe('HubNavItemComponent', () => {
	const linkItem: HubNavItem = { id: 'home', label: 'Home', type: 'link', route: '/home', icon: 'bi bi-house' };
	const dropdownItem: HubNavItem = {
		id: 'services',
		label: 'Services',
		type: 'dropdown',
		children: [{ id: 'web', label: 'Web', type: 'link', route: '/services/web' }]
	};
	const routableDropdownItem: HubNavItem = {
		id: 'docs',
		label: 'Docs',
		type: 'dropdown',
		route: '/docs',
		children: [{ id: 'intro', label: 'Intro', type: 'link', route: '/docs/intro' }]
	};
	const disabledItem: HubNavItem = { id: 'disabled', label: 'Disabled', type: 'link', route: '/disabled', disabled: true };
	const headerItem: HubNavItem = { id: 'header', label: 'Section Header', type: 'header' };
	const separatorItem: HubNavItem = { id: 'sep', label: '', type: 'separator' };

	function mount(props: Partial<HubNavItemComponentProps> = {}, state: HubNavStateStore = createHubNavState()) {
		const view = render(
			<HubNavStateContext.Provider value={state}>
				<HubNavItemComponent item={linkItem} {...props} />
			</HubNavStateContext.Provider>
		);
		const host = view.container.firstElementChild as HTMLElement;
		return { host, find: (selector: string) => host.querySelector<HTMLElement>(selector) };
	}

	describe('computed properties', () => {
		it('should detect link type', () => {
			const { find } = mount();
			expect(find('a.hub-nav-item__link')).not.toBeNull();
			expect(find('.hub-nav-item__dropdown-toggle')).toBeNull();
		});

		it('should detect dropdown type', () => {
			const { host, find } = mount({ item: dropdownItem });
			expect(find('button.hub-nav-item__dropdown-toggle')).not.toBeNull();
			expect(host.classList).toContain('hub-nav-item--has-children');
		});

		it('should detect header type', () => {
			const { host, find } = mount({ item: headerItem });
			expect(host.classList).toContain('hub-nav-item--header');
			expect(find('.hub-nav-item__header')!.textContent).toBe('Section Header');
		});

		it('should detect no children for simple link', () => {
			expect(mount().host.classList).not.toContain('hub-nav-item--has-children');
		});

		it('should resolve string route to array', () => {
			expect(mount().find('a')!.getAttribute('href')).toBe('/home');
		});

		it('should pass through array route', () => {
			const { find } = mount({ item: { ...linkItem, route: ['/home', 'sub'] } });
			expect(find('a')!.getAttribute('href')).toBe('/home/sub');
		});

		it('should return null route for items without route', () => {
			expect(mount({ item: headerItem }).find('a')).toBeNull();
		});
	});

	describe('onItemClick()', () => {
		/** The event of a press on an entry that nothing on screen can press, as the component handles it. */
		function pressed(item: HubNavItem): boolean {
			const event = new MouseEvent('click', { cancelable: true });
			pressNavItem(item, event, { toggle: () => undefined, clicked: () => undefined });
			return event.defaultPrevented;
		}

		it('should emit clicked event for link item', () => {
			const onClicked = vi.fn();
			fireEvent.click(mount({ onClicked }).find('a')!);
			expect(onClicked).toHaveBeenCalledWith({ item: linkItem, event: expect.any(MouseEvent) });
		});

		it('should prevent default for disabled items', () => {
			const onClicked = vi.fn();
			const { find } = mount({ item: disabledItem, onClicked });
			expect(fireEvent.click(find('a')!)).toBe(false);
			expect(onClicked).not.toHaveBeenCalled();
		});

		it('should prevent default for header items', () => {
			expect(pressed(headerItem)).toBe(true);
		});

		it('should prevent default for separator items', () => {
			expect(pressed(separatorItem)).toBe(true);
		});

		it('should emit toggleDropdown for items with children', () => {
			const onToggleDropdown = vi.fn();
			fireEvent.click(mount({ item: dropdownItem, onToggleDropdown }).find('button')!);
			expect(onToggleDropdown).toHaveBeenCalledWith(dropdownItem);
		});

		it('should not toggle dropdown when clicking the route area of a routable dropdown', () => {
			const onToggleDropdown = vi.fn();
			const onClicked = vi.fn();
			fireEvent.click(mount({ item: routableDropdownItem, onToggleDropdown, onClicked }).find('a')!);
			expect(onClicked).toHaveBeenCalled();
			expect(onToggleDropdown).not.toHaveBeenCalled();
		});

		it('should only toggle dropdown when clicking the caret of a routable dropdown', () => {
			const onToggleDropdown = vi.fn();
			const onClicked = vi.fn();
			const { find } = mount({ item: routableDropdownItem, onToggleDropdown, onClicked });
			fireEvent.click(find('.hub-nav-item__caret-button')!);
			expect(onToggleDropdown).toHaveBeenCalledWith(routableDropdownItem);
			expect(onClicked).not.toHaveBeenCalled();
		});
	});

	describe('template context', () => {
		it('should provide correct template context', () => {
			const itemTemplate = vi.fn(() => null);
			mount({ isActive: true, isExpanded: false, depth: 2, itemTemplate });
			expect(itemTemplate).toHaveBeenLastCalledWith(
				expect.objectContaining({ $implicit: linkItem, active: true, expanded: false, depth: 2 })
			);
		});
	});

	describe('rail mode', () => {
		function railState(): HubNavStateStore {
			const state = createHubNavState();
			state.setConfig({ ...state.config, orientation: 'vertical', verticalExpandMode: 'accordion' });
			state.setRail(true);
			return state;
		}

		it('should hide the caret while rail is active', () => {
			expect(mount({ item: routableDropdownItem }, railState()).find('.hub-nav-item__caret-button')).toBeNull();
		});

		it('should expose aria-expanded on the caret-less routable trigger', () => {
			const link = mount({ item: routableDropdownItem, isExpanded: true }, railState()).find('.hub-nav-item__link')!;
			expect(link.getAttribute('aria-expanded')).toBe('true');
			expect(link.getAttribute('aria-haspopup')).toBe('true');
		});

		it('should expose the rail state in the custom template context', () => {
			const itemTemplate = vi.fn(() => null);
			mount({ itemTemplate }, railState());
			expect(itemTemplate).toHaveBeenLastCalledWith(expect.objectContaining({ rail: true }));
		});
	});

	describe('labels', () => {
		it('should build the caret toggle label from the configured section label', () => {
			const state = createHubNavState();
			state.setConfig({ ...state.config, labels: { toggleSection: 'Alternar {label}' } });
			const caret = mount({ item: routableDropdownItem }, state).find('.hub-nav-item__caret-button')!;
			expect(caret.getAttribute('aria-label')).toBe('Alternar Docs');
		});
	});
});
