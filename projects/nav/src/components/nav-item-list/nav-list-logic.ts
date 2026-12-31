import type { HubNavDropdownRenderMode, HubNavDropdownTrigger, HubNavVerticalExpandMode } from '../../models/nav-config.model';
import type { HubNavItem } from '../../models/nav-item.model';

/** Where an overlay dropdown hangs from: below a root entry, or beside any other. */
export type HubNavOverlayPlacement = 'root-dropdown' | 'flyout';

/** Positions to try, by placement, the first that fits winning. */
export const NAV_OVERLAY_POSITIONS = {
	'root-dropdown': [
		{ originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
		{ originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 4 },
		{ originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 }
	],
	flyout: [
		{ originX: 'end', originY: 'top', overlayX: 'start', overlayY: 'top', offsetX: 4 },
		{ originX: 'start', originY: 'top', overlayX: 'end', overlayY: 'top', offsetX: -4 },
		{ originX: 'end', originY: 'bottom', overlayX: 'start', overlayY: 'bottom', offsetX: 4 }
	]
} as const;

/** Whether an entry has entries of its own. */
export const hasNavChildren = (item: HubNavItem): boolean => !!item.children && item.children.length > 0;

/** Ids of the entries of a level that can be open, which an accordion closes when one opens. */
export const navSiblingIds = (items: HubNavItem[]): string[] =>
	items.filter((item) => item.type === 'dropdown' || hasNavChildren(item)).map((item) => item.id);

/**
 * Whether a submenu renders in an overlay. Only click-triggered menus do, because hover needs a
 * pointer hand-off between separate DOM trees.
 */
export function isOverlayDropdown(
	forceAccordion: boolean,
	renderMode: HubNavDropdownRenderMode,
	trigger: HubNavDropdownTrigger,
	expandMode: HubNavVerticalExpandMode
): boolean {
	return !forceAccordion && renderMode === 'overlay' && trigger === 'click' && expandMode === 'flyout';
}

/** What the keys of a list act on. */
export interface NavListKeys {
	/** Root element of the list. */
	host: HTMLElement;
	items: HubNavItem[];
	depth: number;
	/** Whether the arrows that move along the list are the horizontal ones. */
	horizontalRoot: boolean;
	state: {
		hasOpenDropdowns(): boolean;
		isDropdownOpen(id: string): boolean;
		openDropdown(id: string, siblings?: string[]): void;
		closeDropdown(id: string): void;
		closeAllDropdowns(): void;
	};
}

/** The entries of this list, not those below it, that can take focus. */
function focusableItems(host: HTMLElement): HTMLElement[] {
	const selectors =
		':scope > .hub-nav-item-wrapper > hub-nav-item .hub-nav-item__link,' +
		':scope > .hub-nav-item-wrapper > hub-nav-item .hub-nav-item__dropdown-toggle';

	return Array.from(host.querySelectorAll<HTMLElement>(selectors)).filter(
		(element) => element.getAttribute('aria-disabled') !== 'true' && element.tabIndex !== -1
	);
}

/** Moves focus to the entry at an index, going round at both ends. */
function focusAt(items: HTMLElement[], index: number): void {
	if (items.length === 0) {
		return;
	}
	items[((index % items.length) + items.length) % items.length]?.focus();
}

/** The wrapper and item id of a focused control. */
function ownerOf(control: HTMLElement | undefined): { wrapper: Element | null; itemId: string | null | undefined } {
	const wrapper = control?.closest('.hub-nav-item-wrapper') ?? null;

	return { wrapper, itemId: wrapper?.querySelector('hub-nav-item')?.getAttribute('data-item-id') };
}

/** An overlay submenu is in the body and has to be found by the id of its owner. */
function findSubmenu(itemId: string, wrapper: Element | null): HTMLElement | null {
	const inline = wrapper?.querySelector<HTMLElement>('.hub-nav-dropdown, .hub-nav-accordion');
	if (inline) {
		return inline;
	}

	return document.querySelector<HTMLElement>(
		`.hub-nav-overlay-container [data-hub-nav-overlay-parent-id="${CSS.escape(itemId)}"]`
	);
}

/**
 * Whether the pointer rests on a tooltip. A tooltip hides itself on Escape and lets the key through,
 * so whoever lies under it has to leave that press alone. Its `:hover` still holds at that moment.
 */
export function isTooltipUnderPointer(document: Document): boolean {
	return Array.from(document.querySelectorAll('.hub-tooltip')).some((tooltip) => tooltip.matches(':hover'));
}

/** The control that opened the submenu a list lives in. */
function parentTrigger(host: HTMLElement): HTMLElement | null {
	const parentWrapper = host.closest('.hub-nav-item-wrapper');
	if (parentWrapper) {
		return parentWrapper.querySelector<HTMLElement>(
			':scope > hub-nav-item .hub-nav-item__dropdown-toggle, :scope > hub-nav-item .hub-nav-item__link'
		);
	}

	const parentId = host.closest<HTMLElement>('[data-hub-nav-overlay-parent-id]')?.dataset['hubNavOverlayParentId'];
	if (!parentId) {
		return null;
	}

	const owner = `hub-nav-item[data-item-id="${CSS.escape(parentId)}"]`;

	return document.querySelector<HTMLElement>(`${owner} .hub-nav-item__dropdown-toggle, ${owner} .hub-nav-item__link`);
}

/** Keyboard of a list, after the menubar and menu patterns of WAI-ARIA. */
export function onNavListKey(event: KeyboardEvent, list: NavListKeys): void {
	const { host, state } = list;
	const controls = focusableItems(host);
	const current = controls.indexOf(document.activeElement as HTMLElement);
	const [next, previous, enter, leave] = list.horizontalRoot
		? ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp']
		: ['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'];

	switch (event.key) {
		case next:
			focusAt(controls, current + 1);
			break;

		case previous:
			focusAt(controls, current - 1);
			break;

		case enter: {
			const { wrapper, itemId } = ownerOf(controls[current]);
			if (itemId) {
				state.openDropdown(itemId, navSiblingIds(list.items));
				requestAnimationFrame(() => {
					findSubmenu(itemId, wrapper)
						?.querySelector<HTMLElement>('.hub-nav-item__link, .hub-nav-item__dropdown-toggle')
						?.focus();
				});
			}
			break;
		}

		case leave: {
			const { itemId } = ownerOf(controls[current]);
			if (itemId && state.isDropdownOpen(itemId)) {
				state.closeDropdown(itemId);
			}
			break;
		}

		case 'Home':
			focusAt(controls, 0);
			break;

		case 'End':
			focusAt(controls, controls.length - 1);
			break;

		case 'Escape':
			// The tooltip under the pointer is the top layer, and the key has just dismissed it.
			if (isTooltipUnderPointer(host.ownerDocument)) {
				break;
			}

			// Inside a side panel with nothing left to collapse, the key is the panel's.
			if (!state.hasOpenDropdowns() && host.closest('.hub-nav-panel')) {
				return;
			}
			state.closeAllDropdowns();
			if (list.depth > 0) {
				parentTrigger(host)?.focus();
			}
			break;

		default:
			return;
	}

	event.preventDefault();
	event.stopPropagation();
}
