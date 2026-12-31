/**
 * Where a menu panel opens relative to its trigger.
 *
 * Spelled out here rather than imported so this file keeps its zero dependencies; the
 * vocabulary matches what the button library's dropdown accepts, and an adapter for a
 * different library maps it onto whatever that one calls the same idea.
 */
export type HubPaginableMenuPlacement =
	'top-start' | 'top' | 'top-end' | 'start' | 'end' | 'bottom-start' | 'bottom' | 'bottom-end';

/**
 * One thing a person can do to a row, already resolved for *this* row.
 *
 * `hidden` never reaches an adapter: an action that does not exist on this row is not in
 * the list at all. `disabled` does, because a refused action still has to be drawn — that
 * is the difference between «not for this row» and «not right now», and an absence cannot
 * say the second one.
 */
export interface HubPaginableActionItem {
	/** Icon class or name, exactly as the consumer declared it. */
	icon?: string;
	/** Visible text. A row button usually has none; a menu item always should. */
	label?: string;
	/** Hover text. */
	tooltip?: string;
	/** Appearance, from the vocabulary the consumer already writes in its headers. */
	variant?: string;
	/** Accent, likewise. */
	color?: string;
	/** Whether it is drawn and refused. Resolved: never a predicate. */
	disabled: boolean;
	/** Runs the consumer's handler against the row this cell belongs to. */
	onSelect: () => void;
}

/** A single action drawn directly in the cell. */
export interface HubPaginableButtonAction extends HubPaginableActionItem {
	kind: 'button';
	/**
	 * Asks for a press and hold before `onSelect` runs, for actions such as deleting. Optional, so an
	 * adapter written before it existed ignores it and the action runs on a plain click.
	 */
	holdToConfirm?: boolean;
	/** Instruction announced with a hold-to-confirm button, already translated. */
	holdLabel?: string;
}

/** A trigger that opens a panel of actions. */
export interface HubPaginableMenuAction extends Omit<HubPaginableActionItem, 'onSelect'> {
	kind: 'menu';
	placement?: HubPaginableMenuPlacement;
	items: ReadonlyArray<HubPaginableActionItem>;
}

/** One action of a row or a bar: a button, or a trigger that opens a panel of them. */
export type HubPaginableAction = HubPaginableButtonAction | HubPaginableMenuAction;

/** Everything one row's action cell holds, in the order it was declared. */
export interface HubPaginableActionsConfig {
	actions: ReadonlyArray<HubPaginableAction>;
	/**
	 * The table is narrow and asks for the row's actions behind a single «more» trigger, the way a
	 * phone list shows one ⋮ per row. Optional, so an adapter written before it existed keeps
	 * drawing every action, which is the old look rather than a broken one.
	 */
	collapsed?: boolean;
	/** Accessible name and tooltip of that trigger, already translated. */
	moreLabel?: string;
	/**
	 * Where the folded menu opens. A trigger that sits at the start of a bar cannot open towards
	 * the start, and a viewport check does not know about a navigation panel drawn over the page, so
	 * the host says which side has room. Optional: an adapter that ignores it keeps its own default.
	 */
	placement?: HubPaginableMenuPlacement;
}

/** Live handle to the actions rendered by a {@link HubPaginableActionsAdapter}. */
export interface HubPaginableActionsHandle {
	/**
	 * Pushes a new description in.
	 *
	 * Needed where the form-controls adapter needs only `setValue`: what a row action
	 * offers depends on the row, so a page change or an edit rewrites the whole cell, and
	 * tearing every action down and building it again would close any open menu with it.
	 */
	update(config: HubPaginableActionsConfig): void;
	/** Destroys everything created and releases its resources. */
	destroy(): void;
}
