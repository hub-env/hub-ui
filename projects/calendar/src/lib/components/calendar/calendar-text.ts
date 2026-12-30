/** Everything the calendar writes: labels, clocks, accessible names and classes. No framework here. */
import { CALENDAR_I18N } from '../../i18n/calendar-i18n';
import type { CalendarDay, CalendarMonth, CalendarWeek } from '../../models/calendar-day';
import type { CalendarEvent } from '../../models/calendar-event';
import type { HubCalendarDateFormat, HubCalendarFormats } from '../../models/calendar-format';
import { isSameDay } from './calendar-dates';

/** Events a month cell draws before it folds the rest into the "+N more" chip. */
export const MONTH_CELL_EVENT_LIMIT = 3;

/** Variants with exact design-system token coverage via the SCSS `@each` loop. */
const CALENDAR_BUILT_IN_VARIANTS = new Set<string>([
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

/**
 * Inline accent for a custom variant. The built-in ones are resolved by the stylesheet, so they
 * give `null` and leave a consumer stylesheet free to re-point their accent.
 */
export function customAccentOf(variant: string | undefined): string | null {
	return variant && !CALENDAR_BUILT_IN_VARIANTS.has(variant) ? `var(--hub-sys-color-${variant})` : null;
}

/** The `height` value as a CSS length, or `null` to leave the stylesheet's own height. */
export function cssHeightOf(height: number | string | undefined): string | null {
	if (height === undefined || height === null || height === '') {
		return null;
	}
	if (typeof height === 'number') {
		return Number.isFinite(height) ? `${height}px` : null;
	}
	const trimmed = height.trim();
	return /^-?\d+(\.\d+)?$/.test(trimmed) ? `${trimmed}px` : trimmed;
}

/** A list that starts at the given index and goes round, such as the weekdays from Monday. */
export function rotate<T>(list: T[], start: number): T[] {
	return [...list.slice(start), ...list.slice(0, start)];
}

/** `Intl.DateTimeFormat` for a language tag, falling back to the runtime default for an unusable one. */
export function intlFormatter(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
	try {
		return new Intl.DateTimeFormat(locale, options);
	} catch {
		return new Intl.DateTimeFormat(undefined, options);
	}
}

/** Single-letter weekday names, Sunday first like every other weekday array here. */
export function narrowWeekdayNamesOf(locale: string): string[] {
	const formatter = intlFormatter(locale, { weekday: 'narrow' });
	// 2026-02-01 is a Sunday, so the seven days that follow it are Sunday through Saturday.
	return Array.from({ length: 7 }, (_, index) => formatter.format(new Date(2026, 1, 1 + index)));
}

/**
 * The clock of the month grid: the minutes are dropped when they are zero (`9 AM`) because a month
 * cell is narrow, and they come back on the half hour.
 */
export function shortClockOf(locale: string, hour12: boolean): (date: Date) => string {
	const sharp = intlFormatter(locale, { hour: 'numeric', hour12 });
	const split = intlFormatter(locale, { hour: 'numeric', minute: '2-digit', hour12 });
	return (date) => (date.getMinutes() === 0 ? sharp : split).format(date);
}

/**
 * Turns a stated format into a function that writes a date.
 *
 * A function is used as it is, a string is a date pattern written by `writePattern`, and `Intl`
 * options are composed with the resolved clock, only when they name an hour. A pattern and a
 * function are never composed with anything: the caller said exactly what they wanted.
 */
export function calendarFormatter(
	format: HubCalendarDateFormat,
	locale: string,
	hour12: () => boolean,
	writePattern: (date: Date, pattern: string, locale: string) => string
): (date: Date) => string {
	if (typeof format === 'function') {
		return format;
	}

	if (typeof format === 'string') {
		return (date: Date) => {
			try {
				return writePattern(date, format, locale);
			} catch {
				return writePattern(date, format, 'en-US');
			}
		};
	}

	const formatter = intlFormatter(locale, format.hour !== undefined ? { ...format, hour12: hour12() } : format);
	return (date: Date) => formatter.format(date);
}

/**
 * One entry of the calendar's labels: what the application translates, else the built-in
 * dictionary of the locale, else English.
 */
export function calendarTranslation(source: { getTranslation(key: string): any } | null, locale: string, key: string): any {
	if (source) {
		const translated = source.getTranslation(`HUBUI.CALENDAR.${key}`) ?? source.getTranslation(`calendar.${key}`);
		// Check if translation exists (not just the key returned back)
		if (translated !== undefined && translated !== `calendar.${key}`) {
			return translated;
		}
	}

	const translations = CALENDAR_I18N[locale] || CALENDAR_I18N['en'];
	return translations[key];
}

/** What the texts read from a calendar. Each one is asked for when a text is written. */
export interface CalendarTextSource {
	translate(key: string): any;
	compact(): boolean;
	weekdayFormat(): HubCalendarFormats['weekdayFormat'];
	monthFormat(): HubCalendarFormats['monthFormat'];
	narrowWeekdayNames(): string[];
	slotLabelFormat(): HubCalendarDateFormat | undefined;
	hourFormat(): '12' | '24' | undefined;
	eventTimeFormat(): HubCalendarDateFormat | undefined;
	timeDisplayFormat(): Intl.DateTimeFormatOptions;
	shortClock(): (date: Date) => string;
	formatter(format: HubCalendarDateFormat): (date: Date) => string;
}

/** The texts of one calendar. */
export function createCalendarText<T = any>(source: CalendarTextSource) {
	/** A list of the dictionary, in English when the application left it out. */
	const names = (key: string): any => source.translate(key) || CALENDAR_I18N['en'][key];

	/**
	 * One localized string. A locale registered with only some keys resolves the rest to
	 * `undefined`, and a header button is better in English than blank.
	 */
	const label = (key: string): string => (source.translate(key) as string) || (CALENDAR_I18N['en'][key] as string);

	/** A label with a `{count}` placeholder, so a locale can move the number. */
	const countLabel = (key: string, count: number): string => label(key).replace(/\{count\}/g, String(count));

	const monthName = (month: number, format: HubCalendarFormats['monthFormat']): string =>
		names(format === 'short' ? 'monthsShort' : 'months')[month];

	const weekdayNames = (): string[] => {
		const format = source.weekdayFormat();
		if (format === 'narrow') return source.narrowWeekdayNames();
		return names(format === 'long' ? 'weekdaysFull' : 'weekdays');
	};

	const getDayAriaLabel = (day: CalendarDay<T>): string => {
		const date = day.date;
		return `${names('weekdaysFull')[date.getDay()]}, ${names('months')[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
	};

	const getEventCountLabel = (count: number): string => countLabel('eventCount', count);
	const getMoreEventsLabel = (count: number): string => countLabel('moreEvents', count);
	const getHiddenEvents = (day: CalendarDay<T>): CalendarEvent<T>[] => day.events.slice(MONTH_CELL_EVENT_LIMIT);

	const getEventTime = (event: CalendarEvent<T>, date: Date): string => {
		if (event.allDay) {
			return '';
		}

		const start = new Date(event.start);
		if (!isSameDay(start, date)) {
			return '';
		}
		const format = source.eventTimeFormat();
		return format !== undefined ? source.formatter(format)(start) : source.shortClock()(start);
	};

	/**
	 * The day as one line per event. An all-day event has no hour, so its line is named instead; a
	 * timed one goes under the bullet, its clock time and a colon.
	 */
	const dayEventLines = (day: CalendarDay<T>, bullet: string): string[] =>
		day.events.map((event) =>
			event.allDay
				? `${label('allDay')}: ${event.title}`
				: `${bullet}${source.formatter(source.timeDisplayFormat())(new Date(event.start))}: ${event.title}`
		);

	const getYearDayTitles = (day: CalendarDay<T>): string => day.events.map((event) => event.title).join(', ');

	return {
		label,
		monthName,
		weekdayNames,
		getDayAriaLabel,
		getEventCountLabel,
		getMoreEventsLabel,
		getHiddenEvents,
		getEventTime,
		getYearDayTitles,

		getDayCellLabel(day: CalendarDay<T>): string {
			const base = getDayAriaLabel(day);
			return source.compact() && day.events.length > 0 ? `${base}, ${getEventCountLabel(day.events.length)}` : base;
		},

		getYearDayLabel(day: CalendarDay<T>): string {
			const base = getDayAriaLabel(day);
			return day.events.length ? `${base}, ${getEventCountLabel(day.events.length)}: ${getYearDayTitles(day)}` : base;
		},

		getMonthAriaLabel(month: Pick<CalendarMonth, 'date' | 'name' | 'eventCount'>): string {
			const base = `${month.name} ${month.date.getFullYear()}`;
			return month.eventCount > 0 ? `${base}, ${getEventCountLabel(month.eventCount)}` : base;
		},

		getWeekdayLabel(date: Date): string {
			return weekdayNames()[date.getDay()];
		},

		/** Unset, the bare `9:00` the ruler has always printed; a stated `hourFormat` makes it a clock. */
		getSlotLabel(hour: number): string {
			// Any date will do: only the hour is read out of it.
			const slot = new Date(2026, 0, 1, hour);
			const format = source.slotLabelFormat();

			if (format !== undefined) {
				return source.formatter(format)(slot);
			}

			if (source.hourFormat() !== undefined) {
				return source.formatter({ hour: 'numeric' })(slot);
			}

			return `${hour}:00`;
		},

		getMonthCardLabel(month: CalendarMonth): string {
			return source.monthFormat() === 'short' ? month.shortName : month.name;
		},

		getEventAriaLabel(event: CalendarEvent<T>): string {
			return event.allDay ? `${event.title}, ${label('allDay')}` : event.title;
		},

		getWeekNumberLabel(week: CalendarWeek<T>): string {
			return countLabel('weekNumberLabel', week.weekNumber ?? 0);
		},

		getEventTooltip(event: CalendarEvent<T>, date: Date): string {
			const time = getEventTime(event, date);
			return time ? `${event.title} · ${time}` : event.title;
		},

		getDayEventsTooltip(day: CalendarDay<T>): string {
			return dayEventLines(day, '- ').join('\n');
		},

		getDayEventsLabel(day: CalendarDay<T>): string {
			// The same lines without the bullet, which a screen reader spells out or drops.
			return `${getMoreEventsLabel(getHiddenEvents(day).length)}: ${dayEventLines(day, '').join(', ')}`;
		}
	};
}

/** The classes of an event: the ones asked for all events, then its own. */
export function eventClassOf<T>(
	event: CalendarEvent<T>,
	eventClass: string | ((event: CalendarEvent<T>) => string) | undefined
): string {
	return [eventClass, event.cssClass]
		.map((one) => (typeof one === 'function' ? one(event) : one))
		.filter(Boolean)
		.join(' ');
}
