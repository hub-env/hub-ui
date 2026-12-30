import { rowFlag } from '../utils/row-flag';
import type { PaginableTableDropdownShape } from '../interfaces/paginable-table-dropdown.shape';
import type { PaginableActionButtonShape } from '../interfaces/paginable-action-button.shape';
import type {
	HubPaginableAction,
	HubPaginableActionItem,
	HubPaginableActionsConfig,
	HubPaginableMenuPlacement
} from './actions.model';

/** One action as a header or a batch bar declares it, whatever carries its texts. */
export type DeclaredActionButton = PaginableActionButtonShape<any, any>;

/** A menu of actions as a header declares it. */
export type DeclaredActionMenu = PaginableTableDropdownShape<any, DeclaredActionButton>;

/** What a cell needs besides its declarations to describe them. */
export interface ActionContext {
	/** The row the actions act on. */
	row: unknown;
	/** Runs an action instead of calling its handler with the row. */
	invoke: ((action: any) => void) | null | undefined;
	/** Refuses every action at once. */
	disabled: boolean;
}

/** The answers one action waits for, in the order {@link describeButton} takes them. */
export function buttonSources(action: DeclaredActionButton, row: unknown): unknown[] {
	return [rowFlag(action.hidden, row), rowFlag(action.disabled, row), action.label, action.title, action.tooltip];
}

/** The answers a menu waits for before its entries. */
export function menuSources(menu: DeclaredActionMenu, row: unknown): unknown[] {
	return [rowFlag(menu.hidden, row), rowFlag(menu.disabled, row), menu.title, menu.tooltip];
}

/** The entries of a menu, or an empty list for a single action. */
export function menuItems(action: DeclaredActionButton | DeclaredActionMenu): ReadonlyArray<DeclaredActionButton> {
	return (action as DeclaredActionMenu).buttons ?? [];
}

/** One action, resolved, or `null` when this row does not offer it. */
export function describeButton(
	action: DeclaredActionButton,
	[hidden, ownDisabled, label, title, tooltip]: any[],
	{ row, invoke, disabled: refused }: ActionContext
): HubPaginableActionItem | null {
	if (hidden) {
		return null;
	}
	const disabled = ownDisabled || refused;
	return {
		icon: typeof action.icon === 'string' ? action.icon : undefined,
		label: label ?? title,
		tooltip: tooltip ?? title ?? label,
		variant: action.variant,
		color: action.color,
		disabled,
		onSelect: () => {
			if (disabled) {
				return;
			}
			if (invoke) {
				invoke(action);
				return;
			}
			if (row) {
				(action.handler as ((event: unknown) => void) | undefined)?.(row);
			}
		}
	};
}

/** A single action drawn in the cell, or `null` when this row does not offer it. */
export function describeButtonAction(
	action: DeclaredActionButton,
	item: HubPaginableActionItem | null,
	holdLabel: string | undefined
): HubPaginableAction | null {
	return item ? { kind: 'button', ...item, holdToConfirm: action.holdToConfirm, holdLabel } : null;
}

/** A menu with its entries, or `null` when it is hidden on this row. */
export function describeMenu(
	menu: DeclaredActionMenu,
	[hidden, ownDisabled, label, tooltip]: any[],
	items: ReadonlyArray<HubPaginableActionItem | null>,
	refused: boolean
): HubPaginableAction | null {
	if (hidden) {
		return null;
	}
	return {
		kind: 'menu',
		icon: menu.icon,
		label,
		tooltip: tooltip ?? label,
		color: menu.color,
		placement: opensTowards(menu.position),
		disabled: ownDisabled || refused,
		items: items.filter(isDrawn)
	};
}

/** Everything a cell holds, as the adapter receives it. */
export function actionsConfig(
	described: ReadonlyArray<HubPaginableAction | null>,
	{
		collapsed,
		moreLabel,
		placement
	}: { collapsed: boolean; moreLabel: string | undefined; placement: HubPaginableMenuPlacement | undefined }
): HubPaginableActionsConfig {
	const actions = described.filter(isDrawn);
	// One action has nothing to fold into: a ⋮ that opens a single entry only adds a click.
	return { actions, collapsed: collapsed && actions.length > 1, moreLabel, placement };
}

/** Narrows away the actions this row does not offer. */
function isDrawn<TAction>(action: TAction | null): action is TAction {
	return action !== null;
}

/**
 * The table says which edge a menu hangs from; the adapter vocabulary says which corner.
 *
 * Both spellings of each side are accepted because both have been in the public type
 * since before this, and a consumer writing `left` did not write a bug.
 */
function opensTowards(position: DeclaredActionMenu['position']): 'bottom-start' | 'bottom-end' {
	return position === 'start' || position === 'left' ? 'bottom-start' : 'bottom-end';
}
