import type {
	HubDatepickerConfig,
	HubDatepickerGranularity,
	HubDatepickerLabels,
	HubDatepickerMode,
	HubDatepickerValueFormat
} from '../../interfaces/datepicker.interface';
import { buildCalendarGrid, isBeforeDay, isInRange, isSameDay } from './date-utils';
import {
	carriesTime,
	clampToBounds,
	compareAt,
	compareInstant,
	isPeriodUnit,
	resolveHour12,
	startOfUnit,
	unitOutOfBounds,
	withTime
} from './time-utils';
import { parseTypedDate, parseTypedTime, type TypedDateFormat, typedDateHint } from './typed-date';

/** A calendar cell enriched with its selection / range / disabled / focus state. */
export interface DatepickerCell {
	date: Date;
	day: number;
	currentMonth: boolean;
	today: boolean;
	disabled: boolean;
	selected: boolean;
	rangeStart: boolean;
	rangeEnd: boolean;
	inRange: boolean;
	/** Inside the band a half-open range would take if it closed on the previewed cell. */
	preview: boolean;
	/** The previewed cell itself — the end the range would take right now. */
	previewEnd: boolean;
	focused: boolean;
}

/** What a field is told, before the settings of the application fill in the rest. */
export interface DatepickerGiven {
	readonly mode: HubDatepickerMode;
	readonly granularity: HubDatepickerGranularity | undefined;
	readonly valueFormat: HubDatepickerValueFormat | undefined;
	readonly parse: ((raw: unknown) => Date | null) | null;
	readonly locale: string;
	readonly firstDayOfWeek: number | undefined;
	readonly weekdayFormat: 'short' | 'narrow' | 'long' | undefined;
	readonly monthFormat: 'short' | 'long';
	readonly displayFormat: Intl.DateTimeFormatOptions | string | ((date: Date) => string) | undefined;
	readonly timeDisplayFormat: Intl.DateTimeFormatOptions | undefined;
	readonly minuteStep: number | undefined;
	readonly secondStep: number | undefined;
	readonly hourFormat: '12' | '24' | undefined;
	readonly rangeSeparator: string | undefined;
	readonly min: Date | null;
	readonly max: Date | null;
	readonly disabledDates: ((date: Date) => boolean) | null;
	readonly closeOnSelect: boolean;
	readonly labels: Partial<HubDatepickerLabels>;
	/** Whether the calendar can be opened, which a disabled or read-only field does not allow. */
	readonly canOpen: boolean;
	/** Whether the input takes typed text. */
	readonly canType: boolean;
	/** Writes a date from a pattern such as `'dd/MM/yyyy'`. Each framework has its own. */
	readonly writePattern: (date: Date, pattern: string, locale: string) => string;
}

/** Everything a field goes by, with nothing left to decide. */
export interface DatepickerSettings extends DatepickerGiven {
	readonly granularity: HubDatepickerGranularity;
	readonly valueFormat: HubDatepickerValueFormat;
	readonly firstDayOfWeek: number;
	readonly weekdayFormat: 'short' | 'narrow' | 'long';
	readonly displayFormat: Intl.DateTimeFormatOptions | string | ((date: Date) => string);
	/** Display format of the application, which is always made of `Intl` options. */
	readonly plainFormat: Intl.DateTimeFormatOptions;
	readonly timeDisplayFormat: Intl.DateTimeFormatOptions;
	readonly minuteStep: number;
	readonly secondStep: number;
	readonly rangeSeparator: string;
	readonly labels: HubDatepickerLabels;
	readonly hour12: boolean;
	/** Whether the granularity carries a time, and so shows the time strip. */
	readonly hasTime: boolean;
	/** Whether the granularity is coarser than a day, and so uses the period grid. */
	readonly isPeriod: boolean;
	/** Whether the day grid picks two days. */
	readonly isRange: boolean;
	/** One date, two times within it. */
	readonly isDayTimeRange: boolean;
	/** Whether the value has two ends. */
	readonly emitsRange: boolean;
}

/** The two ends of a selection. A single date is a start. */
export interface DatepickerSelection {
	readonly start: Date | null;
	readonly end: Date | null;
}

/** What a field holds, besides its options. */
export interface DatepickerState extends DatepickerSelection {
	/** Time of day of each end while there is no day to put it on. */
	readonly startDraft: Date;
	readonly endDraft: Date;
	/** Month, year or decade on show. */
	readonly viewDate: Date;
	/** Date with the keyboard focus inside the grid. */
	readonly focusedDate: Date;
	/** Cell a half-open range is being measured against. */
	readonly previewTarget: Date | null;
	readonly open: boolean;
	/** Grid the title has opened to move the view, on top of the one of the panel. */
	readonly navView: 'month' | 'year' | null;
	/** What has been typed and not committed, or could not be read. */
	readonly text: string | null;
	readonly parseError: { text: string; format: string } | null;
	/** Last selection that was published, for when the next one is left half done. */
	readonly committed: DatepickerSelection;
	/** Whether the input has the focus. */
	readonly focused: boolean;
}

/**
 * Fills in what a field is not told with the settings of the application.
 *
 * `day-time-range` raises anything coarser than an hour: it is a day plus two times within it, so a
 * granularity without a time contradicts it, and of the two the mode says more.
 */
export function datepickerSettings(given: DatepickerGiven, config: HubDatepickerConfig): DatepickerSettings {
	const { mode, locale } = given;
	const declared = given.granularity ?? config.granularity;
	const isDayTimeRange = mode === 'day-time-range';
	const isRange = mode === 'range';
	const granularity = isDayTimeRange && !carriesTime(declared) ? 'hour' : declared;
	const hourFormat = given.hourFormat ?? config.hourFormat;

	return {
		...given,
		granularity,
		valueFormat: given.valueFormat ?? config.valueFormat,
		firstDayOfWeek: given.firstDayOfWeek ?? config.firstDayOfWeek,
		weekdayFormat: given.weekdayFormat ?? config.weekdayFormat,
		displayFormat: given.displayFormat ?? config.displayFormat,
		plainFormat: config.displayFormat,
		timeDisplayFormat: given.timeDisplayFormat ?? config.timeDisplayFormat,
		minuteStep: given.minuteStep ?? config.minuteStep,
		secondStep: given.secondStep ?? config.secondStep,
		hourFormat,
		rangeSeparator: given.rangeSeparator ?? config.rangeSeparator,
		labels: { ...config.labels, ...given.labels },
		hour12: resolveHour12(locale, hourFormat),
		hasTime: carriesTime(granularity),
		isPeriod: isPeriodUnit(granularity),
		isRange,
		isDayTimeRange,
		emitsRange: isRange || isDayTimeRange
	};
}

/**
 * Fits `Intl` options to the granularity: the time parts are added once there is a time, and what is
 * finer than the picked unit goes. Without that, a month picker holding `2026-09` would show the
 * 1st, a day nobody chose.
 */
function fitOptions(settings: DatepickerSettings, format: Intl.DateTimeFormatOptions): Intl.DateTimeFormatOptions {
	const { granularity } = settings;

	if (granularity === 'year') {
		return { year: format.year ?? 'numeric' };
	}

	if (granularity === 'month') {
		return { year: format.year ?? 'numeric', month: format.month ?? '2-digit' };
	}

	return settings.hasTime ? { ...format, ...timeOptions(settings) } : format;
}

/** `hour12` travels with the time so the input cannot read `02:30 PM` while the panel reads `14:30`. */
function timeOptions({ granularity, timeDisplayFormat, hour12 }: DatepickerSettings): Intl.DateTimeFormatOptions {
	return { ...timeDisplayFormat, ...(granularity === 'second' ? { second: '2-digit' } : {}), hour12 };
}

/**
 * How the field writes a date. A pattern or a function is used as it is: whoever gave it said
 * exactly what they wanted.
 */
export function pointWriter(settings: DatepickerSettings): (date: Date) => string {
	const { displayFormat: format, locale } = settings;

	if (typeof format === 'function') {
		return format;
	}

	if (typeof format === 'string') {
		return (date) => settings.writePattern(date, format, locale);
	}

	const formatter = new Intl.DateTimeFormat(locale, fitOptions(settings, format));

	return (date) => formatter.format(date);
}

/** The selection as the field shows it, or an empty text. */
export function selectionText(settings: DatepickerSettings, { start, end }: DatepickerSelection): string {
	const { rangeSeparator, isDayTimeRange, displayFormat, locale } = settings;
	const write = pointWriter(settings);

	if (!settings.emitsRange || (isDayTimeRange && !end)) {
		return start ? write(start) : '';
	}

	// One day and two times: naming the day twice would be noise. A pattern or a function describes
	// a whole point, so there the end is written whole as well.
	if (isDayTimeRange && end) {
		const writeEnd =
			typeof displayFormat === 'object' ? new Intl.DateTimeFormat(locale, timeOptions(settings)).format : write;

		return start ? `${write(start)}${rangeSeparator}${writeEnd(end)}` : '';
	}

	return start || end ? `${start ? write(start) : ''}${rangeSeparator}${end ? write(end) : ''}` : '';
}

/** The grid the panel shows: the one opened to move around, or its own. */
export function panelUnit(settings: DatepickerSettings, navView: 'month' | 'year' | null): 'day' | 'month' | 'year' {
	return navView ?? (settings.isPeriod ? (settings.granularity as 'month' | 'year') : 'day');
}

/** First year of the decade containing `year`. */
export function decadeStart(year: number): number {
	return Math.floor(year / 10) * 10;
}

/** Title of the day grid. */
export function monthTitle({ locale, monthFormat }: DatepickerSettings, viewDate: Date): string {
	return new Intl.DateTimeFormat(locale, { month: monthFormat, year: 'numeric' }).format(viewDate);
}

/** Title of a period grid: the year for months, the decade for years, without the padding years around it. */
export function periodTitle(unit: 'day' | 'month' | 'year', viewDate: Date): string {
	const year = viewDate.getFullYear();
	const start = decadeStart(year);

	return unit === 'month' ? `${year}` : `${start} – ${start + 9}`;
}

/**
 * Time shown for each end: the one of the selection, or the draft while there is none.
 *
 * The draft is brought inside the bounds first. It starts at midnight, which `min="now"` leaves out,
 * and since a step out of bounds is refused, every arrow would look dead until a day was picked.
 */
export function shownTimes(settings: DatepickerSettings, state: DatepickerState): { start: Date; end: Date } {
	const { min, max } = settings;

	return {
		start: state.start ?? clampToBounds(state.startDraft, min, max),
		end: state.end ?? clampToBounds(state.endDraft, min, max)
	};
}

/**
 * The band a half-open range would take if it closed right now, from low to high, because a range
 * can be drawn backwards. There is one only between the first pick and the second.
 */
export function previewBand(settings: DatepickerSettings, state: DatepickerState): { from: Date; to: Date } | null {
	const { start: anchor, end, previewTarget: target } = state;

	if (!settings.isRange || !anchor || end || !target) {
		return null;
	}

	return isBeforeDay(target, anchor) ? { from: target, to: anchor } : { from: anchor, to: target };
}

/** The six weeks of the month on show, each day with its state. */
export function dayCells(settings: DatepickerSettings, state: DatepickerState): DatepickerCell[] {
	const { min, max, disabledDates, isRange } = settings;
	const { start, focusedDate } = state;
	const end = isRange ? state.end : null;
	const preview = previewBand(settings, state);

	return buildCalendarGrid(state.viewDate, settings.firstDayOfWeek).map((cell) => ({
		...cell,
		disabled: unitOutOfBounds(cell.date, min, max, 'day') || (disabledDates ? disabledDates(cell.date) : false),
		selected: !isRange && isSameDay(cell.date, start),
		rangeStart: isRange && isSameDay(cell.date, start),
		rangeEnd: isRange && isSameDay(cell.date, end),
		inRange: isRange && isInRange(cell.date, start, end),
		// The first day already paints as `rangeStart`, so the band starts after it, like `inRange`.
		preview: !!preview && isInRange(cell.date, preview.from, preview.to),
		previewEnd:
			!!preview &&
			!isSameDay(cell.date, start) &&
			(isSameDay(cell.date, preview.from) || isSameDay(cell.date, preview.to)),
		focused: isSameDay(cell.date, focusedDate)
	}));
}

/**
 * What the field writes, as the parser needs it. A display function cannot be read backwards, so
 * then the order of the parts comes from the options of the application.
 */
function typedFormat(settings: DatepickerSettings): TypedDateFormat {
	const { locale, granularity, displayFormat: format, plainFormat } = settings;

	return {
		locale,
		granularity,
		format: typeof format === 'string' ? format : fitOptions(settings, typeof format === 'function' ? plainFormat : format)
	};
}

/** The text the field expects, for the message of one it cannot read. */
export function typedHint(settings: DatepickerSettings): string {
	const point = typedDateHint(typedFormat(settings));

	return settings.emitsRange ? `${point}${settings.rangeSeparator}${point}` : point;
}

/**
 * Reads typed text as a point, or as two for the ranges. The second end of a `day-time-range` may be
 * a bare time, as the field shows it. Several separators are tried, so a pasted range with a plain
 * hyphen still reads.
 */
export function readTyped(settings: DatepickerSettings, text: string): DatepickerSelection | null {
	const format = typedFormat(settings);
	const { rangeSeparator: separator, isDayTimeRange, granularity } = settings;

	if (!settings.emitsRange) {
		const start = parseTypedDate(text, format);

		return start ? { start, end: null } : null;
	}

	for (const candidate of new Set([separator, separator.trim(), '–', '—', ' - ', ' to '])) {
		const parts = candidate ? text.split(candidate) : [];
		const start = parts.length === 2 ? parseTypedDate(parts[0], format) : null;

		if (!start) continue;

		let end = isDayTimeRange
			? (parseTypedTime(parts[1], format, start) ?? parseTypedDate(parts[1], format))
			: parseTypedDate(parts[1], format);

		if (!end) continue;

		if (isDayTimeRange) {
			end = startOfUnit(onDayOf(start, end), granularity);
		}

		return compareInstant(end, start) < 0 ? null : { start, end };
	}

	return null;
}

/** The time of one date on the day of another. */
export function onDayOf(day: Date, time: Date): Date {
	return withTime(day, time.getHours(), time.getMinutes(), time.getSeconds());
}

/**
 * What is wrong with what the field holds. It looks at the selection and not at the published value,
 * so a typed date and one set by code meet the same bounds. They are compared at the granularity: a
 * `min` of 14:00 does not refuse that same day.
 */
export function selectionErrors(
	settings: DatepickerSettings,
	{ start, end, parseError }: Pick<DatepickerState, 'start' | 'end' | 'parseError'>
): Record<string, any> | null {
	const errors: Record<string, any> = {};
	const { min, max, disabledDates, granularity } = settings;

	if (parseError) {
		errors['hubDatepickerParse'] = parseError;
	}

	// The bound goes already written the way the field writes dates, so the message matches the input.
	const write = pointWriter(settings);
	for (const actual of [start, end]) {
		if (!actual) continue;
		if (min && compareAt(actual, min, granularity) < 0) errors['hubDatepickerMin'] ??= { min, actual, minText: write(min) };
		if (max && compareAt(actual, max, granularity) > 0) errors['hubDatepickerMax'] ??= { max, actual, maxText: write(max) };
		if (disabledDates?.(actual)) errors['hubDatepickerDisabled'] ??= { actual };
	}

	return Object.keys(errors).length ? errors : null;
}

/**
 * The errors to show. Text that is not a date leaves the value empty, which breaks `required` too,
 * and saying "required" to someone who has just typed would be wrong.
 */
export function shownErrors<Errors extends Record<string, any>>(errors: Errors | null): Errors | null {
	if (!errors?.['hubDatepickerParse'] || !errors['required']) {
		return errors;
	}

	const { required: _required, ...rest } = errors;

	return rest as Errors;
}
