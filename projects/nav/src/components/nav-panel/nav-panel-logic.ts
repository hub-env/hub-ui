import type { HubNavItem } from '../../models/nav-item.model';
import type { HubNavPanelState } from '../../models/nav-panel-state.model';
import type { HubNavPanelHeaderContext } from '../../models/nav-template-context.model';
import { isTooltipUnderPointer } from '../nav-item-list/nav-list-logic';

/** Whether the focused element belongs to the panel's own list and not to a submenu of it. */
function inDirectList(panel: Element, target: HTMLElement): boolean {
	const owner = target.closest('hub-nav-item-list');

	return !!owner && owner === panel.querySelector(':scope > .hub-nav-panel__body > hub-nav-item-list');
}

/**
 * Keyboard of a side panel: Escape closes it, and ArrowLeft goes back or closes it when focus is
 * in its own list.
 */
export function onNavPanelKey(
	event: KeyboardEvent,
	host: Element,
	drillDown: boolean,
	actions: { close(): void; back(): void }
): void {
	const escape = event.key === 'Escape';
	if (!escape && !(event.key === 'ArrowLeft' && inDirectList(host, event.target as HTMLElement))) {
		return;
	}

	event.preventDefault();
	event.stopPropagation();
	// The tooltip under the pointer is the top layer, and the key has just dismissed it.
	if (escape && isTooltipUnderPointer(host.ownerDocument)) {
		return;
	}

	if (!escape && drillDown) {
		actions.back();
	} else {
		actions.close();
	}
}

/**
 * One header context per panel. The ancestors of a panel are the parents of the panels before it
 * plus the levels it drilled through, so both ways of going deeper count the same.
 */
export function navPanelHeaderContexts(panels: HubNavPanelState[]): HubNavPanelHeaderContext[] {
	const above: HubNavItem[] = [];

	return panels.map((panel) => {
		above.push(...panel.history.map((entry) => entry.parentItem));
		const context = { $implicit: panel.parentItem, level: above.length + 1, ancestors: [...above] };
		above.push(panel.parentItem);
		return context;
	});
}
