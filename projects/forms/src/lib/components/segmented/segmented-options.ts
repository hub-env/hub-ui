/** A single choice rendered by a segmented control. */
export interface HubSegmentedOption {
	/** Value written to the form control when this option is selected. */
	value: unknown;
	/** Visible label for the segment. */
	label: string;
	/** When `true`, the segment is rendered but cannot be selected. */
	disabled?: boolean;
}

/** Density of the segmented control. */
export type HubSegmentedSize = 'sm' | 'md' | 'lg';

/** Whether an option is chosen: the value itself, or one of the values when several may be. */
export function isOptionSelected(option: HubSegmentedOption, value: unknown, multiple: boolean): boolean {
	return multiple
		? Array.isArray(value) && value.some((entry) => Object.is(entry, option.value))
		: Object.is(option.value, value);
}

/** The values after adding an option, or taking it out when it was in. */
export function toggleOption(option: HubSegmentedOption, value: unknown): unknown[] {
	const current = Array.isArray(value) ? value : [];

	return isOptionSelected(option, current, true)
		? current.filter((entry) => !Object.is(entry, option.value))
		: [...current, option.value];
}

/**
 * Index of the option that owns the group's tab stop (roving tabindex): the first selected
 * option, or the first enabled option when nothing is selected yet.
 */
export function rovingOption(options: HubSegmentedOption[], value: unknown, multiple: boolean): number {
	const selected = options.findIndex((option) => isOptionSelected(option, value, multiple));

	return selected >= 0 ? selected : options.findIndex((option) => !option.disabled);
}

/** Finds the next enabled option from one, wrapping around the ends. `null` when there is none. */
function nextEnabled(options: HubSegmentedOption[], from: number, step: number): number | null {
	const count = options.length;
	for (let offset = 1; offset <= count; offset++) {
		const index = (((from + step * offset) % count) + count) % count;
		if (!options[index].disabled) return index;
	}
	return null;
}

/** The option a key goes to, or `null` when it goes nowhere. */
export function optionForKey(options: HubSegmentedOption[], current: number, key: string): number | null {
	switch (key) {
		case 'ArrowRight':
		case 'ArrowDown':
			return nextEnabled(options, current, 1);
		case 'ArrowLeft':
		case 'ArrowUp':
			return nextEnabled(options, current, -1);
		case 'Home':
			return nextEnabled(options, -1, 1);
		case 'End':
			return nextEnabled(options, options.length, -1);
		default:
			return null;
	}
}
