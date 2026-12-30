/** Text of the character counter, such as `12 / 280`, or only `12` without a limit. */
export function counterText(value: string | null | undefined, max?: number): string {
	const length = (value ?? '').length;

	return max != null ? `${length} / ${max}` : `${length}`;
}
