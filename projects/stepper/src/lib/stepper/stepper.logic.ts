import { resolveHubAccent } from 'ng-hub-ui-utils';

/** Variants with exact design-system token coverage via the SCSS `@each` loop. */
const STEPPER_BUILT_IN_VARIANTS = new Set<string>([
	'primary',
	'secondary',
	'success',
	'danger',
	'warning',
	'info',
	'neutral',
	'light',
	'dark'
]);

/** What the navigation rules need to know about a step. */
export interface StepFlags {
	/** The step cannot be activated. */
	disabled: boolean;
	/** The step is done and sound. */
	inOrder: boolean;
}

/**
 * Inline accent of a custom variant. The built-in ones are resolved by the stylesheet, so they give
 * `null`, as an empty one does.
 */
export function stepperAccent(variant: string | null | undefined): string | null {
	const name = variant?.trim();
	if (!name) {
		return null;
	}
	return STEPPER_BUILT_IN_VARIANTS.has(name) ? null : resolveHubAccent(name);
}

/**
 * Whether a forward jump is allowed: backwards always, forwards only once every step from the
 * current one up to the one before the target is in order.
 */
export function isPathInOrder(current: number, target: number, isInOrder: (index: number) => boolean): boolean {
	for (let i = current; i < target; i += 1) {
		if (!isInOrder(i)) {
			return false;
		}
	}
	return true;
}

/** The next enabled step from `index` towards `direction`, wrapping around; `-1` without steps. */
function neighbour(steps: readonly Pick<StepFlags, 'disabled'>[], index: number, direction: 1 | -1): number {
	const count = steps.length;
	if (!count) {
		return -1;
	}
	for (let step = 1; step <= count; step += 1) {
		const candidate = (((index + direction * step) % count) + count) % count;
		if (!steps[candidate].disabled) {
			return candidate;
		}
	}
	return index;
}

/** The last enabled step, or `-1` when every step is disabled. */
function lastEnabled(steps: readonly Pick<StepFlags, 'disabled'>[]): number {
	for (let i = steps.length - 1; i >= 0; i -= 1) {
		if (!steps[i].disabled) {
			return i;
		}
	}
	return -1;
}

/**
 * Tab of the rail that a key moves the focus to (WAI-ARIA tabs with manual activation).
 *
 * @returns The index, `-1` when there is no tab to go to, or `null` for a key that does not move.
 */
export function railTarget(steps: readonly Pick<StepFlags, 'disabled'>[], key: string, index: number): number | null {
	switch (key) {
		case 'ArrowRight':
		case 'ArrowDown':
			return neighbour(steps, index, 1);
		case 'ArrowLeft':
		case 'ArrowUp':
			return neighbour(steps, index, -1);
		case 'Home':
			return steps.findIndex((step) => !step.disabled);
		case 'End':
			return lastEnabled(steps);
		default:
			return null;
	}
}
