/**
 * Selection strategy of a `hub-chip-set`.
 * - `single`: at most one chip selected; the set value is that chip's value.
 * - `multiple`: any number selected; the set value is the array of chip values.
 */
export type HubChipSelectionMode = 'single' | 'multiple';

/**
 * Minimal contract a `hub-chip-set` exposes to the chips it wraps, so a chip can
 * report its toggles without importing the set component (avoids a cyclic
 * dependency). Provided through `HUB_CHIP_SET`.
 */
export interface HubChipSetApi {
	/** Notifies the set that `value` was toggled to the given `selected` state. */
	notifyToggle(value: unknown, selected: boolean): void;
}

/** Whether a chip value counts as selected for the given set value and mode. */
export function isChipSelected(chipValue: unknown, setValue: unknown, mode: HubChipSelectionMode): boolean {
	if (mode === 'single') {
		return setValue !== undefined && chipValue === setValue;
	}
	return Array.isArray(setValue) && setValue.includes(chipValue);
}

/**
 * The set value after a chip was toggled. In `single` mode it is the chip's value, or `undefined`
 * when it was deselected; in `multiple` mode the value is added to or removed from the array.
 */
export function toggledSetValue(setValue: unknown, mode: HubChipSelectionMode, value: unknown, selected: boolean): unknown {
	if (mode === 'single') {
		return selected ? value : undefined;
	}

	const current = Array.isArray(setValue) ? [...setValue] : [];
	const index = current.indexOf(value);
	if (selected && index === -1) {
		current.push(value);
	} else if (!selected && index !== -1) {
		current.splice(index, 1);
	}
	return current;
}
