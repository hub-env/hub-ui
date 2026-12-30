import { areEqual } from '../utils/common';

/** The error of two values that should be the same. An empty one is not compared yet. */
export function equalError(first: unknown, second: unknown): { equal: true } | null {
	return !first || !second || areEqual(first, second) ? null : { equal: true };
}
