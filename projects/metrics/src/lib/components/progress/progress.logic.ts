import type { HubProgressSize } from './progress.types';

/** The value inside `[0, max]`; `0` when `max` is not positive. */
export function clampProgress(value: number, max: number): number {
	if (max <= 0) {
		return 0;
	}
	return Math.min(max, Math.max(0, value));
}

/** Completion as a `0..100` percentage; `0` while indeterminate. */
export function progressPercent(value: number, max: number, indeterminate: boolean): number {
	if (indeterminate || max <= 0) {
		return 0;
	}
	return (clampProgress(value, max) / max) * 100;
}

/** Classes of the host element. */
export function progressClasses(size: HubProgressSize, indeterminate: boolean): string {
	return ['hub-progress', `hub-progress--${size}`, indeterminate ? 'hub-progress--indeterminate' : '']
		.filter(Boolean)
		.join(' ');
}
