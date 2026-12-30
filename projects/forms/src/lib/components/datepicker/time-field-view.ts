import { clampToBounds, compareInstant, meridiemLabels, stepValue, withTime } from './time-utils';

/** Each of the boxes of the time strip. */
export type TimeUnit = 'hour' | 'minute' | 'second';

/** What a time strip goes by. */
export interface TimeFieldSettings {
	readonly hour12: boolean;
	readonly minuteStep: number;
	readonly secondStep: number;
	readonly min: Date | null;
	readonly max: Date | null;
}

/** What a key press needs to have, so that the events of any framework fit. */
interface TimeKeyEvent {
	readonly key: string;
	preventDefault(): void;
	stopPropagation(): void;
}

const pad = (value: number) => `${value}`.padStart(2, '0');
const isPm = (date: Date) => date.getHours() >= 12;

/** What a box shows. */
export function timeText(date: Date, unit: TimeUnit, hour12: boolean): string {
	const hours = date.getHours();

	if (unit === 'hour') {
		return hour12 ? `${hours % 12 === 0 ? 12 : hours % 12}` : pad(hours);
	}

	return pad(unit === 'minute' ? date.getMinutes() : date.getSeconds());
}

/** AM or PM, in the words of a language. */
export function meridiemOf(date: Date, locale: string): string {
	return meridiemLabels(locale)[isPm(date) ? 1 : 0];
}

function setUnit(date: Date, unit: TimeUnit, raw: number): Date {
	const bounded = Math.max(0, Math.min(unit === 'hour' ? 23 : 59, raw));
	const at = (one: TimeUnit, current: number) => (one === unit ? bounded : current);

	return withTime(date, at('hour', date.getHours()), at('minute', date.getMinutes()), at('second', date.getSeconds()));
}

function valueOf(date: Date, unit: TimeUnit): number {
	return unit === 'hour' ? date.getHours() : unit === 'minute' ? date.getMinutes() : date.getSeconds();
}

function step(date: Date, unit: TimeUnit, direction: 1 | -1, { minuteStep, secondStep }: TimeFieldSettings): Date {
	const by = { hour: 1, minute: minuteStep, second: secondStep }[unit];

	return setUnit(date, unit, stepValue(valueOf(date, unit), by, direction, unit === 'hour' ? 24 : 60));
}

/** Half a day for the hours, and a whole turn for the rest. */
function jump(date: Date, unit: TimeUnit, direction: 1 | -1): Date {
	const [by, cycle] = unit === 'hour' ? [12, 24] : [60, 60];

	return setUnit(date, unit, (valueOf(date, unit) + direction * by + cycle) % cycle);
}

/**
 * Whether a time is inside the bounds. One that is not is refused instead of being moved to the
 * bound: with an arrow held down, that would look like a control that is stuck.
 */
export function timeFits(next: Date, { min, max }: TimeFieldSettings): boolean {
	return compareInstant(clampToBounds(next, min, max), next) === 0;
}

/** Moves to the other half of the day. */
export function otherMeridiem(date: Date): Date {
	return withTime(date, (date.getHours() + 12) % 24, date.getMinutes(), date.getSeconds());
}

/** The time that comes out of typing in a box, or `null` when it is not a number. */
export function typedUnit(date: Date, unit: TimeUnit, text: string, { hour12 }: TimeFieldSettings): Date | null {
	const typed = parseInt(text, 10);

	if (isNaN(typed)) {
		return null;
	}

	const isTwelve = unit === 'hour' && hour12;

	return setUnit(date, unit, isTwelve ? (typed % 12) + (isPm(date) ? 12 : 0) : typed);
}

/**
 * The keyboard of a box: the arrows step, the page keys jump, and Home and End go to the ends.
 *
 * @param change Receives the new time, whether it fits or not.
 * @param commit Called with Enter, which takes what has been typed.
 */
export function timeKey(
	event: TimeKeyEvent,
	date: Date,
	unit: TimeUnit,
	settings: TimeFieldSettings,
	change: (next: Date) => void,
	commit: () => void
): void {
	let next: Date;

	switch (event.key) {
		case 'ArrowUp':
			next = step(date, unit, 1, settings);
			break;
		case 'ArrowDown':
			next = step(date, unit, -1, settings);
			break;
		case 'PageUp':
			next = jump(date, unit, 1);
			break;
		case 'PageDown':
			next = jump(date, unit, -1);
			break;
		case 'Home':
			next = setUnit(date, unit, 0);
			break;
		case 'End':
			next = setUnit(date, unit, unit === 'hour' ? 23 : 59);
			break;
		case 'Enter':
			event.preventDefault();
			commit();
			return;
		default:
			return;
	}

	event.preventDefault();
	event.stopPropagation();
	change(next);
}
