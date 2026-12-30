import type { HubLabelType } from '../interfaces/common.interface';

/** A `{ value, label }` option for select-kind controls. */
export interface HubFormControlOption {
	value: unknown;
	label: string;
}

/**
 * Framework-neutral description of a primitive control to render dynamically.
 *
 * The shape mirrors (structurally) the contract other ng-hub-ui libraries expose
 * for optional control hosting (e.g. `ng-hub-ui-paginable`'s table), so this
 * adapter can be wired into them without either package importing the other.
 */
export interface HubFormControlConfig {
	kind: 'input' | 'select';
	value: unknown;
	type?: string;
	placeholder?: string;
	/** The control's name. Rendered as a real `<label for>`, hidden or shown per {@link labelType}. */
	label?: string;
	/** Where that label goes. Defaults to `visually-hidden`, which is why a host usually omits it. */
	labelType?: HubLabelType;
	/**
	 * The name to fall back on when the host has no `label` to give.
	 *
	 * Kept for the hosts that only ever had this one, and no longer dropped — it used to be read by
	 * nobody at all, so a table's search box and its rows-per-page select reached a screen reader as
	 * "edit text" and "combo box". A `label` is the better answer where a host can give one: it also
	 * answers to voice control and survives a page translation, neither of which an `aria-label` does.
	 */
	ariaLabel?: string;
	cssClass?: string;
	options?: ReadonlyArray<HubFormControlOption>;
	/**
	 * Whether a select offers a search box. Off unless asked for.
	 *
	 * A control built into somebody else's chrome is usually a short list in a tight space — a
	 * table's rows-per-page, a filter — where a search box is noise. A cell of a spreadsheet is
	 * the other case, and a long list there is the whole reason for wiring an adapter at all.
	 */
	searchable?: boolean;
	/** Whether it offers to clear itself. On unless the host says otherwise, as the field does. */
	clearable?: boolean;
	/**
	 * Whether a select opens as it appears, and on what term.
	 *
	 * For a control that something else has already opened for the reader: a cell that becomes an
	 * editor, a row that becomes a form. Their gesture has been spent by the time the control
	 * exists, and the character they typed belongs in its search box.
	 */
	autoOpen?: boolean;
	searchTerm?: string;
	onValueChange: (value: unknown) => void;
}

/** Live handle to a control created by {@link hubFormControlAdapter}. */
export interface HubFormControlHandle {
	/** Pushes a new value into the control (external updates). */
	setValue(value: unknown): void;
	/** Destroys the control and releases its resources. */
	destroy(): void;
}

/**
 * Names the control, out of whichever of the two the host supplied.
 *
 * A control built into somebody else's chrome — a table's toolbar, a paginator's row — has no room
 * for a label, so `visually-hidden` is the default: that is the case an adapter exists for, and a
 * host that wants the label drawn says so.
 *
 * @param config - What the host asked for.
 * @returns The label and its place, or `null` when the host gave no name to put.
 */
export function controlLabelOf(config: HubFormControlConfig): { label: string; labelType: HubLabelType } | null {
	const label = config.label ?? config.ariaLabel;

	return label ? { label, labelType: config.labelType ?? 'visually-hidden' } : null;
}
