import { areEqual, get } from '../utils/common';

/** How the formats that show every option at once (buttons, checkboxes and radios) read and change the value. */
export interface InlineSelection {
	/** Property with the value of an item. Without it, the value is the item itself. */
	bindValue?: string;
	/** Whether several can be picked. */
	multiple: boolean;
	/** Whether pressing the only one picked leaves the field empty. */
	clearable: boolean;
}

/**
 * Reads a property of an item.
 *
 * @param item - The item.
 * @param property - Name of the property, or its path with dots. Without it, the answer is the item.
 */
export function boundOf(item: any, property: string | undefined): any {
	return property ? get(item, property) : item;
}

/**
 * Whether an item is part of the value.
 *
 * @param item - The item.
 * @param value - Value of the field.
 * @param selection - How the value is read.
 */
export function isItemSelected(item: any, value: any, { bindValue, multiple }: InlineSelection): boolean {
	const own = boundOf(item, bindValue);
	return multiple ? Array.isArray(value) && value.some((one) => areEqual(one, own)) : areEqual(value, own);
}

/**
 * The value after pressing an item.
 *
 * @param item - The item.
 * @param value - Value of the field before.
 * @param selection - How the value is read.
 */
export function valueAfterToggle(item: any, value: any, selection: InlineSelection): any {
	const own = boundOf(item, selection.bindValue);
	if (!selection.multiple) {
		return selection.clearable && isItemSelected(item, value, selection) ? null : own;
	}
	const picked: any[] = Array.isArray(value) ? value : [];
	const index = picked.findIndex((one) => areEqual(one, own));
	return index >= 0 ? picked.filter((_, at) => at !== index) : [...picked, own];
}

/**
 * What the open list lines up with instead of the control: the whole group, when the stylesheet
 * says so with `--hub-select-dropdown-anchor: group`.
 *
 * @param host - Root element of the field.
 * @param group - Element that holds the control and what is attached to it.
 * @returns The group, or `null` for the control.
 */
export function dropdownAnchorOf(host: HTMLElement, group: HTMLElement | null): HTMLElement | null {
	const wanted = getComputedStyle(host).getPropertyValue('--hub-select-dropdown-anchor').trim();
	return wanted === 'group' ? group : null;
}
