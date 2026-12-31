import type { HubInputFormat, HubPasswordStrengthScore } from '../../interfaces/input.interface';
import { applyMask, isMaskActive } from '../../utils/mask';
import { scorePasswordStrength } from '../../utils/password-strength';

/** Value held by a text field across its supported formats. */
export type HubInputValue = number | string | boolean | File | FileList | null;

/** Whether a format is a box that is on or off. */
export const isCheckable = (type: HubInputFormat): boolean => type === 'checkbox' || type === 'switch';

/** Whether a format holds a number. */
export const isNumeric = (type: HubInputFormat): boolean => type === 'number' || type === 'counter';

/** Whether somebody types text in a format, which is what a search listens to. */
export const isTextLike = (type: HubInputFormat): boolean =>
	!isCheckable(type) && type !== 'counter' && type !== 'color' && type !== 'file';

/** Whether a format has a box its label can float in. The others draw it as a stacked one. */
export const canFloatLabel = (type: HubInputFormat): boolean => type !== 'counter' && type !== 'file' && type !== 'color';

/** What the field shows for the value a form gives it. */
export function shownValue(value: HubInputValue | undefined, type: HubInputFormat, mask: string): HubInputValue {
	if (isCheckable(type)) return !!value;
	// Display masked values formatted, regardless of whether the form stores the
	// masked or unmasked representation.
	if (isMaskActive(mask) && value != null && typeof value === 'string') return applyMask(value, mask).masked;
	return value ?? '';
}

/** What is written in a numeric field, as a number, or `null` when it is not one. */
export const numberOrNull = (raw: unknown): number | null =>
	raw === null || raw === undefined || raw === '' || isNaN(Number(raw)) ? null : Number(raw);

/**
 * Applies the pattern mask to what somebody has written: the field shows the formatted text while
 * the form receives that or only the typed characters.
 *
 * @returns `null` when there is nothing to format.
 */
export function maskedValue(value: HubInputValue, mask: string, unmask: boolean): { shown: string; value: string } | null {
	if (!isMaskActive(mask) || typeof value !== 'string') return null;
	const { masked, unmasked } = applyMask(value, mask);
	return { shown: masked, value: unmask ? unmasked : masked };
}

/** The next value of a counter, which stops at `max`. */
export const stepUp = (current: number, step: number, max?: number): number => Math.min(current + step, max ?? Infinity);

/** The previous value of a counter, which stops at `min`. */
export const stepDown = (current: number, step: number, min?: number): number => Math.max(current - step, min ?? -Infinity);

/**
 * The native `type` for a text-like format. Readonly must not auto-expose a password by falling
 * through to `type="text"`; an explicit toggle click may still reveal it.
 */
export function nativeType(type: HubInputFormat, revealed: boolean, readonly: boolean): string {
	if (type === 'password') return revealed ? 'text' : 'password';
	if (readonly) return 'text';
	return type === 'counter' ? 'number' : type;
}

/**
 * Strength of a password. Clamped to `[0, 4]` here, at the source, so a misconfigured scorer that
 * returns an out-of-range number cannot corrupt the label lookup or the segments that are painted.
 */
export function strengthOf(
	value: HubInputValue,
	score: (value: string) => number = scorePasswordStrength
): HubPasswordStrengthScore {
	if (typeof value !== 'string' || !value) return 0;
	return Math.min(Math.max(score(value), 0), 4) as HubPasswordStrengthScore;
}

/** Name of the chosen file, or how many there are. */
export function fileNames(value: HubInputValue): string {
	if (typeof File !== 'undefined' && value instanceof File) return value.name;
	if (typeof FileList !== 'undefined' && value instanceof FileList) {
		return value.length === 1 ? value[0].name : `${value.length} files`;
	}
	return '';
}
