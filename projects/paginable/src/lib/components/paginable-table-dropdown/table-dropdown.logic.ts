/**
 * The options of a row dropdown with its defaults folded in, so `position` answers even when the
 * consumer only passed `buttons`.
 */
export function tableDropdownOptions<Options>(value: Options) {
	return {
		position: 'end' as const,
		fill: 'clear' as const,
		// `neutral` and not `muted`: the design system has no `--hub-sys-color-muted`, so that
		// name resolved to an invalid declaration the browser dropped, leaving the trigger to
		// inherit the table's ink. `neutral` is the same grey and it is what the row actions use.
		color: 'neutral',
		...value
	};
}
