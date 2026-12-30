import type { HubRingBand, HubRingThresholds } from './ring.types';

/** Total normalized path length of the SVG circle (see `pathLength`). */
export const RING_PATH_LENGTH = 100;

/** Completion ratio in `[0, 1]`; `0` when `max` is not positive. */
export function ringFraction(value: number, max: number): number {
	if (max <= 0) {
		return 0;
	}
	return Math.min(1, Math.max(0, value / max));
}

/** Colour band of the value against the optional thresholds: `low` is exclusive, `high` inclusive. */
export function ringBand(value: number, thresholds: HubRingThresholds | undefined): HubRingBand {
	if (!thresholds) {
		return 'default';
	}
	if (thresholds.low !== undefined && value < thresholds.low) {
		return 'low';
	}
	if (thresholds.high !== undefined && value >= thresholds.high) {
		return 'high';
	}
	return 'default';
}

/**
 * A number or a string as a CSS length. `null` when unset, so the inline binding is dropped and the
 * stylesheet token wins the cascade instead of being shadowed.
 */
export function ringLength(dimension: number | string | undefined): string | null {
	if (dimension === undefined) {
		return null;
	}
	return typeof dimension === 'number' ? `${dimension}px` : dimension;
}
