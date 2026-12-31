/** Whether the entry at a position may be reached. */
export type EnabledAt = (index: number) => boolean;

/** Next enabled index from `index` in `direction`, wrapping around; `index` itself when none is. */
export function stepEnabledIndex(count: number, enabled: EnabledAt, index: number, direction: 1 | -1): number {
	for (let step = 1; step <= count; step += 1) {
		const candidate = (((index + direction * step) % count) + count) % count;
		if (enabled(candidate)) {
			return candidate;
		}
	}
	return index;
}

/** Index of the first enabled entry, or `-1`. */
export function firstEnabledIndex(count: number, enabled: EnabledAt): number {
	for (let index = 0; index < count; index += 1) {
		if (enabled(index)) {
			return index;
		}
	}
	return -1;
}

/** Index of the last enabled entry; `count` when none is, which points at nothing. */
export function lastEnabledIndex(count: number, enabled: EnabledAt): number {
	for (let index = count - 1; index >= 0; index -= 1) {
		if (enabled(index)) {
			return index;
		}
	}
	return count;
}

/** Index of the enabled entry closest to `index`, looking backward first, or `-1`. */
export function closestEnabledIndex(count: number, enabled: EnabledAt, index: number): number {
	for (let step = 1; step <= count; step += 1) {
		if (index - step >= 0 && enabled(index - step)) {
			return index - step;
		}
		if (index + step < count && enabled(index + step)) {
			return index + step;
		}
	}
	return -1;
}

/**
 * Entry that takes the focus when the one at `index` is taken away: the next enabled one, and
 * before it when there is none after. `-1` when no other entry is enabled.
 */
export function neighbourIndex(count: number, enabled: EnabledAt, index: number): number {
	for (let after = index + 1; after < count; after += 1) {
		if (enabled(after)) {
			return after;
		}
	}
	for (let before = index - 1; before >= 0; before -= 1) {
		if (enabled(before)) {
			return before;
		}
	}
	return -1;
}

/**
 * Where a key moves to in a list of panel headers.
 *
 * @param along Which arrows walk the list: the horizontal pair, the vertical pair, or both.
 * @returns The index to focus, or `null` when the key moves nowhere.
 */
export function headerKeyTarget(
	key: string,
	index: number,
	count: number,
	enabled: EnabledAt,
	along: { horizontal: boolean; vertical: boolean }
): number | null {
	if ((along.horizontal && key === 'ArrowRight') || (along.vertical && key === 'ArrowDown')) {
		return stepEnabledIndex(count, enabled, index, 1);
	}
	if ((along.horizontal && key === 'ArrowLeft') || (along.vertical && key === 'ArrowUp')) {
		return stepEnabledIndex(count, enabled, index, -1);
	}
	if (key === 'Home') {
		return firstEnabledIndex(count, enabled);
	}
	return key === 'End' ? lastEnabledIndex(count, enabled) : null;
}
