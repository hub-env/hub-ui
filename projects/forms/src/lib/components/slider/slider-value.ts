/** Value of `<hub-slider>`: a number in single mode, a `[lower, upper]` tuple in range mode. */
export type HubSliderValue = number | [number, number];

/** Where a value falls between two bounds, as a percentage that never leaves the track. */
export function percentBetween(value: number, min: number, max: number): number {
	const span = max - min;
	const ratio = span === 0 ? 0 : ((value - min) / span) * 100;

	return Math.min(100, Math.max(0, ratio));
}

/** The value a slider can show for what it is given. A range without one covers the whole track. */
export function toSliderValue(
	value: HubSliderValue | null | undefined,
	range: boolean,
	min: number,
	max: number
): HubSliderValue {
	if (range) {
		const [lower, upper] = Array.isArray(value) ? value : [min, max];
		return [+lower, +upper];
	}

	return +((value as number) ?? 0);
}

/** The range after moving its lower thumb, which stops at the upper one. */
export const withLower = (value: string | number, upper: number): [number, number] => [Math.min(+value, upper), upper];

/** The range after moving its upper thumb, which stops at the lower one. */
export const withUpper = (value: string | number, lower: number): [number, number] => [lower, Math.max(+value, lower)];
