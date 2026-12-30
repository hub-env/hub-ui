/** Character set accepted by the OTP field. */
export type HubOtpMode = 'numeric' | 'alphanumeric' | 'alpha';

const ACCEPTED: Record<HubOtpMode, RegExp> = {
	alpha: /[a-zA-Z]/,
	alphanumeric: /[a-zA-Z0-9]/,
	numeric: /[0-9]/
};

/** Keeps only the characters a mode accepts. */
export function sanitizeCode(value: string, mode: HubOtpMode): string {
	return [...value].filter((char) => (ACCEPTED[mode] ?? ACCEPTED.numeric).test(char)).join('');
}

/** The code a field of `length` cells can show for what it is given. */
export function toCode(value: unknown, mode: HubOtpMode, length: number): string {
	return sanitizeCode(value == null ? '' : String(value), mode).slice(0, length);
}

/** The character of each cell, empty where there is none. */
export const cellsOf = (code: string, length: number): string[] =>
	Array.from({ length: Math.max(1, length) }, (_, index) => code[index] ?? '');

/** What a change in the cells leaves: their characters, and the cell that takes the focus, if any. */
export interface OtpStep {
	chars: string[];
	focus?: number;
}

/** Writes a pasted code from a cell on, and goes to the next free one. */
export function distributeCode(chars: string[], index: number, code: string, length: number): OtpStep {
	const next = [...chars];
	let cursor = index;
	for (const char of code) {
		if (cursor >= length) {
			break;
		}
		next[cursor] = char;
		cursor++;
	}
	return { chars: next, focus: Math.min(cursor, length - 1) };
}

/**
 * What typing `text` in a cell does: keep its last valid character and go to the next cell.
 *
 * Cells have no maxlength: SMS autofill drops the whole code into one cell and would be truncated.
 * A filled cell legitimately holds two chars right after typing over it, so only more than that
 * (or more than one in an empty cell) is a pasted code.
 */
export function typeInCell(chars: string[], index: number, text: string, mode: HubOtpMode, length: number): OtpStep {
	const typed = sanitizeCode(text, mode);

	if (typed.length > (chars[index] ? 2 : 1)) {
		return distributeCode(chars, index, typed, length);
	}

	const next = [...chars];
	next[index] = typed.slice(-1);
	return next[index] ? { chars: next, focus: index + 1 } : { chars: next };
}

/** What a key does in a cell, or `null` when the cell leaves it to the browser. */
export function pressInCell(chars: string[], index: number, key: string, length: number): Partial<OtpStep> | null {
	if (key === 'Backspace') {
		const next = [...chars];
		if (next[index]) {
			next[index] = '';
			return { chars: next };
		}
		if (index > 0) {
			next[index - 1] = '';
			return { chars: next, focus: index - 1 };
		}
		return {};
	}
	if (key === 'ArrowLeft' && index > 0) {
		return { focus: index - 1 };
	}
	if (key === 'ArrowRight' && index < length - 1) {
		return { focus: index + 1 };
	}
	return null;
}

/** Name of a cell for a screen reader when the application gives none. */
export const cellPrefix = (mode: HubOtpMode): string => (mode === 'numeric' ? 'Digit' : 'Character');
