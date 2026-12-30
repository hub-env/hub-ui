import type { HubNavItem } from '../../models/nav-item.model';

/** What a press on an item can cause. */
export interface NavItemActions {
	toggle(item: HubNavItem): void;
	clicked(item: HubNavItem, event: Event): void;
}

/** A press on a whole item: it toggles its children, if any, and reports the click. */
export function pressNavItem(item: HubNavItem, event: Event, actions: NavItemActions): void {
	if (item.disabled || item.type === 'header' || item.type === 'separator') {
		event.preventDefault();
		return;
	}

	if (item.children?.length) {
		actions.toggle(item);
	}

	actions.clicked(item, event);
}

/**
 * A press on the label of a routable parent, which only navigates. Without a caret, as in panel
 * mode, it is also the way to open the children.
 */
export function pressNavRoute(item: HubNavItem, event: Event, caret: boolean, actions: NavItemActions): void {
	if (item.disabled) {
		event.preventDefault();
		return;
	}

	if (item.children?.length && !caret) {
		actions.toggle(item);
	}

	actions.clicked(item, event);
}

/** A press on the caret, which only toggles and never routes. */
export function pressNavCaret(item: HubNavItem, event: Event, actions: NavItemActions): void {
	event.preventDefault();
	event.stopPropagation();

	if (item.disabled || !item.children?.length) {
		return;
	}

	actions.toggle(item);
}
