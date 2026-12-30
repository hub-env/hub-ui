import { parseColor, readableOn, toHex } from 'ng-hub-ui-utils';
import type { HubColorSwatchInput } from '../../interfaces/input.interface';

/** A swatch as it is drawn: normalized once, so painting never derives it again. */
export interface HubResolvedSwatch {
	/** The colour written to the control, verbatim. */
	value: string;
	/** Accessible name: the given label, or the value. */
	label: string;
	/** Comparison key, so `#7C3AED`, `#7c3aed` and `rgb(124 58 237)` count as the same colour. */
	key: string;
	/** Colour of the selection mark on this swatch (`#000000` or `#ffffff`). */
	ink: string;
}

/** Hex colour as a person types it: optional `#`, then 3 or 6 digits, any case. */
const HEX_TEXT = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

/**
 * Normalises typed hex to lowercase `#rrggbb`, the only notation `<input type="color">` accepts,
 * so what the text field writes to the form is also what the picker can open on.
 *
 * @param text - Text from the hex field.
 * @returns The normalised colour, or `null` when the text is not a hex colour (yet).
 */
export function normalizeHexText(text: string): string | null {
	const digits = HEX_TEXT.exec(text.trim())?.[1];

	if (!digits) {
		return null;
	}

	const full = digits.length === 3 ? [...digits].map((digit) => digit + digit).join('') : digits;
	return `#${full.toLowerCase()}`;
}

/**
 * The value of a colour field as lowercase `#rrggbb`; empty when the value is not a colour. Values
 * in other notations (`rgb(…)`, a keyword) are converted, since the native picker only speaks hex.
 */
export function hexOf(value: unknown): string {
	if (typeof value !== 'string' || !value) {
		return '';
	}

	return normalizeHexText(value) ?? toHex(value)?.slice(0, 7).toLowerCase() ?? '';
}

/**
 * Comparison key of a colour, so `#7C3AED`, `#7c3aed` and `rgb(124 58 237)` are the same swatch:
 * its hex form, or the trimmed lowercase text for the one kind of value the parser cannot read — a
 * form value that is not a colour (swatches themselves are validated before they get here).
 *
 * @param value - A CSS colour string.
 * @returns The key to compare swatches with.
 */
const colorKey = (value: string): string => toHex(value) ?? value.trim().toLowerCase();

/**
 * Prepares a palette to be drawn. Entries the colour parser cannot read are dropped here: a swatch
 * has to be a colour the form can store and the mark's ink can be worked out for, and a
 * `var(--brand)` is neither once it leaves the page that defined it.
 *
 * @param swatches - The palette, as the field or the application gives it.
 * @param reject - Called with each entry that is not a colour.
 */
export function resolveSwatches(
	swatches: ReadonlyArray<HubColorSwatchInput>,
	reject: (entry: unknown) => void
): HubResolvedSwatch[] {
	const resolved: HubResolvedSwatch[] = [];

	for (const swatch of swatches) {
		const value = typeof swatch === 'string' ? swatch : swatch?.value;

		if (typeof value !== 'string' || !parseColor(value)) {
			reject(value ?? swatch);
			continue;
		}

		const label = (typeof swatch === 'string' ? '' : swatch.label) || value;
		resolved.push({ value, label, key: colorKey(value), ink: readableOn(value) });
	}

	return resolved;
}

/**
 * Index of the checked cell: a preset, the custom cell (`swatches.length`) when the value is any
 * other colour and custom colours are allowed, or `-1` when nothing is checked — which includes a
 * value that is not a colour at all, since no cell could honestly show it.
 */
export function checkedCell(value: unknown, swatches: ReadonlyArray<HubResolvedSwatch>, allowCustom: boolean): number {
	if (typeof value !== 'string' || !parseColor(value)) {
		return -1;
	}

	const key = colorKey(value);
	const index = swatches.findIndex((swatch) => swatch.key === key);

	if (index >= 0) {
		return index;
	}

	return allowCustom ? swatches.length : -1;
}

/** The native picker only speaks `#rrggbb`; anything it cannot show opens it on black. */
export const pickerHex = (value: string): string => (toHex(value) ?? '#000000').slice(0, 7);

/**
 * The cell a key moves to in a radio group of colours, or `null` for a key that does not move.
 * Left and Right follow the reading direction, so under RTL Left is the next cell.
 *
 * @param key - The pressed key.
 * @param index - Index of the focused cell.
 * @param count - How many cells there are, the custom one included.
 * @param rtl - Whether the text runs from right to left.
 */
export function nextCell(key: string, index: number, count: number, rtl: boolean): number | null {
	let target: number;

	switch (key) {
		case 'ArrowDown':
			target = index + 1;
			break;
		case 'ArrowUp':
			target = index - 1;
			break;
		case 'ArrowRight':
			target = rtl ? index - 1 : index + 1;
			break;
		case 'ArrowLeft':
			target = rtl ? index + 1 : index - 1;
			break;
		case 'Home':
			target = 0;
			break;
		case 'End':
			target = count - 1;
			break;
		default:
			return null;
	}

	return (target + count) % count;
}

/**
 * Opens a native colour picker from the element standing in for it. `showPicker()` is what lets a
 * press on another element open it; `click()` covers browsers without it, or refusing it here.
 *
 * @param native - The hidden `<input type="color">` to open, if rendered.
 */
export function openColorPicker(native: HTMLInputElement | null | undefined): void {
	if (!native) {
		return;
	}

	try {
		if (typeof native.showPicker === 'function') {
			native.showPicker();
			return;
		}
	} catch {
		// Refused (a cross-origin frame, say): the click below still opens it.
	}

	native.click();
}

/** The swatch cells in DOM order, the custom cell last. */
export const swatchCells = (list: HTMLElement | null | undefined): HTMLElement[] =>
	Array.from(list?.querySelectorAll<HTMLElement>('.hub-input__swatch') ?? []);

/** Watches whether the swatches take more than one row, which drops the field box around them. */
export class SwatchWrapWatch {
	/** Created lazily, only in a browser that has one. */
	#observer: ResizeObserver | null = null;

	/** The list element currently observed, so a re-rendered list is swapped in rather than piled up. */
	#list: HTMLElement | null = null;

	/** @param told - Called with the answer after each measure. */
	constructor(private readonly told: (wrapped: boolean) => void) {}

	/**
	 * Points the observer at the current list (none when the grid is not rendered) and measures.
	 *
	 * @param list - The rendered swatch list, or `null`.
	 */
	watch(list: HTMLElement | null): void {
		if (list !== this.#list) {
			this.#observer?.disconnect();
			this.#list = list;

			if (list && typeof ResizeObserver !== 'undefined') {
				this.#observer ??= new ResizeObserver(() => this.#measure());
				this.#observer.observe(list);
			}
		}

		this.#measure();
	}

	/** Stops watching. A later `watch()` starts again. */
	stop(): void {
		this.#observer?.disconnect();
		this.#list = null;
	}

	/**
	 * Wrapped when the last cell starts lower than the first. It answers the same question as comparing
	 * the content height with one row, without computing a row height that zoom and sub-pixel rounding
	 * would blur. The box keeps its border width in both states, so dropping the chrome never gives the
	 * cells more room and cannot flip the answer back on the next observation.
	 */
	#measure(): void {
		const cells = swatchCells(this.#list);
		this.told(cells.length > 1 && cells[cells.length - 1].offsetTop > cells[0].offsetTop);
	}
}
