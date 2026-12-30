import type { HubMeterBand, HubMeterResolved } from './meter.types';

/** The raw bounds of a meter, before clamping. */
export interface MeterBounds {
	value: number;
	min: number;
	max: number;
	low: number | undefined;
	high: number | undefined;
	optimum: number | undefined;
}

/** Clamps every bound into the range and fills in the ones left out. */
export function resolveMeter(bounds: MeterBounds): HubMeterResolved {
	const min = bounds.min;
	const max = Math.max(min, bounds.max);
	const clamp = (candidate: number): number => Math.min(max, Math.max(min, candidate));

	const value = clamp(bounds.value);
	const low = bounds.low === undefined ? min : clamp(bounds.low);
	const high = bounds.high === undefined ? max : Math.max(low, clamp(bounds.high));
	const optimum = bounds.optimum === undefined ? (min + max) / 2 : clamp(bounds.optimum);
	const span = max - min;
	const percent = span <= 0 ? 0 : ((value - min) / span) * 100;

	return { min, max, value, low, high, optimum, percent };
}

/** `optimum` inside the `[low, high]` plateau, otherwise the side of `optimum` the value sits on. */
export function meterBand({ value, low, high, optimum }: HubMeterResolved): HubMeterBand {
	if (value >= low && value <= high) {
		return 'optimum';
	}
	return value < optimum ? 'low' : 'high';
}

/** The `aria-valuetext` of a meter: rounded percentage plus band. */
export function meterValueText(percent: number, band: HubMeterBand): string {
	return `${Math.round(percent)}% (${band})`;
}
