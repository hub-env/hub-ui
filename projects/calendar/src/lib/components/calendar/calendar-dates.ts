/** The dates, grids and geometry of the calendar, with no framework in them. */
import type { CalendarDay, CalendarMonth, CalendarWeek } from '../../models/calendar-day';
import type { CalendarEvent, CalendarEventPlacement } from '../../models/calendar-event';
import { CalendarViewType, type CalendarConfig } from '../../models/calendar-view';

export type CalendarWeekStart = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Milliseconds in one hour, the unit the hour grid measures every band in. */
const MS_PER_HOUR = 60 * 60 * 1000;

/** Days from the start of a week to its middle one, which decides the year the week belongs to. */
const MIDWEEK = 3;

/**
 * Duration assumed for a timed event that declares no `end`.
 *
 * `end` is optional in `CalendarEvent`, and a band of zero height is not a band. One hour is what
 * FullCalendar assumes for the same case (`defaultTimedEventDuration`), and it is long enough to
 * stay readable at any sane row height.
 */
const DEFAULT_TIMED_EVENT_DURATION_MS = MS_PER_HOUR;

/** Whether two dates are the same day, whatever their time. */
export function isSameDay(d1: Date, d2: Date): boolean {
	return d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth() && d1.getDate() === d2.getDate();
}

/** The given day at 00:00:00.000. */
export function startOfDay(date: Date): Date {
	const d = new Date(date);
	d.setHours(0, 0, 0, 0);
	return d;
}

/** The given day at 23:59:59.999. */
function endOfDay(date: Date): Date {
	const d = new Date(date);
	d.setHours(23, 59, 59, 999);
	return d;
}

/** A new date offset by the given number of days, which may be negative. */
function addDays(date: Date, days: number): Date {
	const d = new Date(date);
	d.setDate(d.getDate() + days);
	return d;
}

/** The same day of another month, clamped to its last day: Jan 31 plus one month is Feb 28 or 29. */
function addMonths(date: Date, months: number): Date {
	const d = new Date(date);
	const day = d.getDate();
	d.setDate(1);
	d.setMonth(d.getMonth() + months);
	const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
	d.setDate(Math.min(day, lastDay));
	return d;
}

/** First day of the week that holds the date. */
function startOfWeek(date: Date, firstDay: CalendarWeekStart): Date {
	return addDays(date, -((date.getDay() - firstDay + 7) % 7));
}

/**
 * Week number of the week containing the date, generalized from ISO-8601: the week is numbered
 * within the year of its middle day (its start plus three), which for a Monday-start week is the
 * Thursday ISO-8601 anchors on. Deriving it from the first day of the week keeps the column from
 * disagreeing with the row it labels when a calendar starts on Sunday.
 */
function getWeekNumber(date: Date, firstDay: CalendarWeekStart): number {
	const anchor = startOfDay(addDays(startOfWeek(date, firstDay), MIDWEEK));
	const firstOfYear = startOfDay(new Date(anchor.getFullYear(), 0, 1));
	// Rounding absorbs the hour a daylight-saving shift adds to or removes from the span.
	const dayOfYear = Math.round((anchor.getTime() - firstOfYear.getTime()) / 86400000) + 1;
	return Math.floor((dayOfYear - 1) / 7) + 1;
}

/**
 * The events that happen on a date, single-day and multi-day. All-day events lead, as the `allDay`
 * contract promises, and each group keeps the caller's order.
 */
function getEventsForDate<T>(events: CalendarEvent<T>[], date: Date): CalendarEvent<T>[] {
	const onThatDate = events.filter((event) => {
		const eventStart = startOfDay(new Date(event.start));
		const eventEnd = event.end ? endOfDay(new Date(event.end)) : eventStart;
		const checkDate = startOfDay(new Date(date));
		return checkDate >= eventStart && checkDate <= eventEnd;
	});

	return [...onThatDate.filter((event) => event.allDay), ...onThatDate.filter((event) => !event.allDay)];
}

/** One day with its events, as every view but the month grid and the day view draws it. */
function dayOf<T>(events: CalendarEvent<T>[], date: Date, today: Date): CalendarDay<T> {
	return {
		date,
		events: getEventsForDate(events, date),
		isToday: isSameDay(date, today),
		isCurrentMonth: true,
		isWeekend: date.getDay() === 0 || date.getDay() === 6
	};
}

/** The six weeks of the month view, with the days of the neighbouring months that pad them. */
export function buildMonthWeeks<T>(
	events: CalendarEvent<T>[],
	selected: Date,
	firstDay: CalendarWeekStart,
	today: Date
): CalendarWeek<T>[] {
	const month = selected.getMonth();
	const start = startOfWeek(new Date(selected.getFullYear(), month, 1), firstDay);

	return Array.from({ length: 6 }, (_, week) => {
		const days = Array.from({ length: 7 }, (_, index) => {
			const date = addDays(start, week * 7 + index);
			return {
				...dayOf(events, date, today),
				isCurrentMonth: date.getMonth() === month,
				isSelected: isSameDay(date, selected)
			};
		});
		return { days, weekNumber: getWeekNumber(days[0].date, firstDay) };
	});
}

/** The seven days of the week view. */
export function buildWeekDays<T>(
	events: CalendarEvent<T>[],
	selected: Date,
	firstDay: CalendarWeekStart,
	today: Date
): CalendarDay<T>[] {
	const start = startOfWeek(selected, firstDay);
	return Array.from({ length: 7 }, (_, index) => {
		const date = addDays(start, index);
		return { ...dayOf(events, date, today), isSelected: isSameDay(date, selected) };
	});
}

/** The day of the day view. */
export function buildDay<T>(events: CalendarEvent<T>[], selected: Date, today: Date): CalendarDay<T> {
	return { ...dayOf(events, selected, today), isSelected: true };
}

/**
 * First month and number of months the year view draws. One bound gives a twelve-month window
 * anchored on it, and none gives the calendar year of the selected date.
 */
export function yearSpanOf(from: Date | null, to: Date | null, selected: Date): { start: Date; count: number } {
	const monthIndex = (d: Date) => d.getFullYear() * 12 + d.getMonth();
	let first: number;
	let count = 12;

	if (from && to) {
		first = monthIndex(from);
		count = Math.min(24, Math.max(1, monthIndex(to) - first + 1));
	} else if (from) {
		first = monthIndex(from);
	} else if (to) {
		first = monthIndex(to) - 11;
	} else {
		first = selected.getFullYear() * 12;
	}

	return { start: new Date(Math.floor(first / 12), first % 12, 1), count };
}

/**
 * The months of the year view with their event counts. Every field of the public type is filled,
 * `shortName` included, because callers read the months to build their own year layouts.
 */
export function buildYearMonths<T>(
	events: CalendarEvent<T>[],
	{ start, count }: { start: Date; count: number },
	names: string[],
	shortNames: string[]
): CalendarMonth[] {
	return Array.from({ length: count }, (_, i) => {
		const date = new Date(start.getFullYear(), start.getMonth() + i, 1);
		const month = date.getMonth();
		const monthEnd = new Date(date.getFullYear(), month + 1, 0);
		const eventCount = events.filter((e) => {
			const eventDate = new Date(e.start);
			return eventDate >= date && eventDate <= monthEnd;
		}).length;

		return { date, name: names[month], shortName: shortNames[month], eventCount };
	});
}

/**
 * Mini-months of the `'days'` year layout. `cells` is a flat list for a 7-column grid: `null` pads
 * the days before the 1st, and nothing pads the end, so neighbouring months never show.
 */
export function buildYearMonthGrids<T>(
	events: CalendarEvent<T>[],
	months: CalendarMonth[],
	firstDay: CalendarWeekStart,
	today: Date
): { month: CalendarMonth; cells: (CalendarDay<T> | null)[] }[] {
	return months.map((month) => {
		const year = month.date.getFullYear();
		const m = month.date.getMonth();
		const lead = (month.date.getDay() - firstDay + 7) % 7;
		const total = new Date(year, m + 1, 0).getDate();
		const cells: (CalendarDay<T> | null)[] = Array.from({ length: lead }, () => null);
		for (let d = 1; d <= total; d++) {
			cells.push({ ...dayOf(events, new Date(year, m, d), today), isSelected: false });
		}
		return { month, cells };
	});
}

/** Whether a day lies outside the optional window, which disables its cell. */
export function isOutsideRange(date: Date, start: Date | null, end: Date | null): boolean {
	return (!!start && date < startOfDay(start)) || (!!end && date > startOfDay(end));
}

/** The date one period before (`-1`) or after (`1`) the given one, in the unit of the view. */
export function shiftPeriod(view: CalendarViewType, date: Date, step: 1 | -1): Date {
	const next = new Date(date);

	switch (view) {
		case CalendarViewType.MONTH:
			next.setMonth(next.getMonth() + step);
			break;
		case CalendarViewType.WEEK:
			next.setDate(next.getDate() + step * 7);
			break;
		case CalendarViewType.DAY:
			next.setDate(next.getDate() + step);
			break;
		case CalendarViewType.YEAR:
			next.setFullYear(next.getFullYear() + step);
			break;
	}

	return next;
}

/** The day a key of the month grid leads to, or `null` when the key is not one of its moves. */
export function gridKeyTarget(key: string, date: Date, firstDay: CalendarWeekStart): Date | null {
	switch (key) {
		case 'ArrowLeft':
			return addDays(date, -1);
		case 'ArrowRight':
			return addDays(date, 1);
		case 'ArrowUp':
			return addDays(date, -7);
		case 'ArrowDown':
			return addDays(date, 7);
		case 'Home':
			return startOfWeek(date, firstDay);
		case 'End':
			return addDays(startOfWeek(date, firstDay), 6);
		case 'PageUp':
			return addMonths(date, -1);
		case 'PageDown':
			return addMonths(date, 1);
		default:
			return null;
	}
}

/** Dates on screen in a view. The month grid reports its padding days too, as they show events. */
export function visibleRange(
	view: CalendarViewType,
	weeks: () => CalendarWeek<any>[],
	weekDays: () => CalendarDay<any>[],
	day: () => CalendarDay<any>,
	months: () => CalendarMonth[]
): { start: Date; end: Date } {
	switch (view) {
		case CalendarViewType.WEEK: {
			const days = weekDays();
			return { start: days[0].date, end: days[days.length - 1].date };
		}
		case CalendarViewType.DAY:
			return { start: day().date, end: day().date };
		case CalendarViewType.YEAR: {
			const all = months();
			const last = all[all.length - 1].date;
			return { start: all[0].date, end: new Date(last.getFullYear(), last.getMonth() + 1, 0) };
		}
		default: {
			const all = weeks();
			return { start: all[0].days[0].date, end: all[all.length - 1].days[6].date };
		}
	}
}

/** Whether nothing on screen has an event. The year view counts what its month cards count. */
export function isPeriodEmpty(
	view: CalendarViewType,
	weeks: () => CalendarWeek<any>[],
	weekDays: () => CalendarDay<any>[],
	day: () => CalendarDay<any>,
	months: () => CalendarMonth[]
): boolean {
	switch (view) {
		case CalendarViewType.WEEK:
			return weekDays().every((one) => one.events.length === 0);
		case CalendarViewType.DAY:
			return day().events.length === 0;
		case CalendarViewType.YEAR:
			return months().every((month) => month.eventCount === 0);
		default:
			return weeks().every((week) => week.days.every((one) => one.events.length === 0));
	}
}

/**
 * Cuts an event down to the slice of it the ruler can show.
 *
 * An event that started yesterday begins its band at the top of the ruler, and the same clipping at
 * the bottom keeps a multi-day event from painting over the rows below. An event landing entirely
 * outside `dayStartHour`–`dayEndHour` has no band at all.
 */
function clipToRuler<T>(
	event: CalendarEvent<T>,
	rulerStart: number,
	rulerEnd: number
): { event: CalendarEvent<T>; start: number; end: number } | null {
	const start = new Date(event.start).getTime();
	if (!Number.isFinite(start)) {
		return null;
	}

	// A missing, unparsable or backwards `end` all mean the same thing here: the event
	// states no duration, so it gets the default one instead of a band of zero height.
	const declaredEnd = event.end ? new Date(event.end).getTime() : Number.NaN;
	const end = Number.isFinite(declaredEnd) && declaredEnd > start ? declaredEnd : start + DEFAULT_TIMED_EVENT_DURATION_MS;

	const from = Math.max(start, rulerStart);
	const to = Math.min(end, rulerEnd);

	return to > from ? { event, start: from, end: to } : null;
}

/**
 * Places the timed events of a day against the hour ruler of the week and day views.
 *
 * Vertically each event owns the band its own clock says it owns. Horizontally the events that
 * overlap in time share the width of the column, with the greedy column packing FullCalendar,
 * Google Calendar and Outlook Web build on:
 *
 * 1. events are cut to the part of them that falls inside the ruler and sorted by start, longest
 *    first on a tie, so the long event takes the leftmost column;
 * 2. they are grouped into clusters of events transitively connected by overlap, so a pair at 09:00
 *    never narrows an unrelated event at 17:00;
 * 3. inside a cluster each event takes the first column already free at its start time, opening a
 *    new one only when every existing column is still busy;
 * 4. every event of the cluster is then `1 / columns` wide, at `column / columns` from the left.
 *
 * Letting an event grow into free columns, or offsetting the bands so they overlap, is left out on
 * purpose: both would only move `left` and `right` if they were ever added.
 */
export function placeTimedEvents<T>(day: CalendarDay<T>, config: Required<CalendarConfig>): CalendarEventPlacement<T>[] {
	// Hours are counted as fixed-width offsets from local midnight, which is the same
	// assumption the ruler beside them already makes by drawing one row per hour: on a
	// day with a clock change the two are wrong together rather than out of step.
	const midnight = new Date(day.date.getFullYear(), day.date.getMonth(), day.date.getDate()).getTime();
	const rulerStart = midnight + config.dayStartHour * MS_PER_HOUR;
	const rulerEnd = midnight + config.dayEndHour * MS_PER_HOUR;

	const bands = day.events
		.filter((event) => !event.allDay)
		.map((event) => clipToRuler(event, rulerStart, rulerEnd))
		.filter((band): band is { event: CalendarEvent<T>; start: number; end: number } => band !== null)
		.sort((a, b) => a.start - b.start || b.end - a.end);

	const placements: CalendarEventPlacement<T>[] = [];
	let cluster: { band: (typeof bands)[number]; column: number }[] = [];
	let columnEnds: number[] = [];

	/** Turns the closed cluster into placements, now that its column count is known. */
	const close = (): void => {
		const columns = columnEnds.length;
		for (const { band, column } of cluster) {
			placements.push({
				event: band.event,
				offset: (band.start - rulerStart) / MS_PER_HOUR,
				span: (band.end - band.start) / MS_PER_HOUR,
				left: (column / columns) * 100,
				right: ((columns - column - 1) / columns) * 100
			});
		}
		cluster = [];
		columnEnds = [];
	};

	for (const band of bands) {
		// A band starting after every open column has ended shares its width with none
		// of them: the cluster is finished and its width can be divided.
		if (columnEnds.length && band.start >= Math.max(...columnEnds)) {
			close();
		}

		let column = columnEnds.findIndex((end) => end <= band.start);
		if (column === -1) {
			column = columnEnds.length;
			columnEnds.push(band.end);
		} else {
			columnEnds[column] = Math.max(columnEnds[column], band.end);
		}
		cluster.push({ band, column });
	}
	close();

	return placements;
}
