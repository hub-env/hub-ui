import {
	forwardRef,
	useContext,
	useRef,
	useState,
	type CSSProperties,
	type DragEvent,
	type HTMLAttributes,
	type KeyboardEvent,
	type MouseEvent,
	type ReactElement,
	type ReactNode,
	type RefAttributes
} from 'react';
import {
	HubHost,
	hubClassNames,
	useHubControlled,
	useHubHandle,
	useHubLayoutEffect,
	useHubTranslation
} from 'react-hub-ui-utils';
import { CALENDAR_I18N } from '../../../projects/calendar/src/lib/i18n/calendar-i18n';
import {
	buildDay,
	buildMonthWeeks,
	buildWeekDays,
	buildYearMonthGrids,
	buildYearMonths,
	type CalendarWeekStart,
	gridKeyTarget,
	isOutsideRange,
	isPeriodEmpty,
	placeTimedEvents,
	shiftPeriod,
	visibleRange,
	yearSpanOf
} from '../../../projects/calendar/src/lib/components/calendar/calendar-dates';
import {
	calendarFormatter,
	calendarTranslation,
	createCalendarText,
	cssHeightOf,
	customAccentOf,
	eventClassOf,
	intlFormatter,
	MONTH_CELL_EVENT_LIMIT,
	narrowWeekdayNamesOf,
	rotate,
	shortClockOf
} from '../../../projects/calendar/src/lib/components/calendar/calendar-text';
import type { HubCalendarHeadingLevel } from '../../../projects/calendar/src/lib/models/calendar-config';
import type { CalendarDay, CalendarMonth, CalendarWeek } from '../../../projects/calendar/src/lib/models/calendar-day';
import type { HubCalendarEmptyStateContext } from '../../../projects/calendar/src/lib/models/calendar-empty-state';
import type { CalendarEvent, CalendarEventPlacement } from '../../../projects/calendar/src/lib/models/calendar-event';
import { resolveCalendarHour12, type HubCalendarDateFormat } from '../../../projects/calendar/src/lib/models/calendar-format';
import {
	CalendarViewType,
	DEFAULT_CALENDAR_CONFIG,
	type CalendarConfig
} from '../../../projects/calendar/src/lib/models/calendar-view';
import { HUB_CALENDAR_CONFIG } from './config';
import { writeDatePattern } from './date-pattern';
import { DayCell } from './day-cell';
import { EventChip, MoreChip, type EventActions } from './event-chip';

export interface HubCalendarProps<T = any>
	extends Omit<HTMLAttributes<HTMLElement>, 'children'>, Pick<RefAttributes<HubCalendarHandle<T>>, 'ref'> {
	/**
	 * Accent of the calendar: one of the nine names of the design system, or any other string, read
	 * as `--hub-sys-color-<variant>`. Primary when it is not given.
	 */
	variant?: string;
	/** Events to show. @default [] */
	events?: CalendarEvent<T>[];
	/** View on screen, when you hold it yourself. */
	view?: CalendarViewType;
	/** View to start with. @default CalendarViewType.MONTH */
	defaultView?: CalendarViewType;
	/** The view changes. */
	onViewChange?: (view: CalendarViewType) => void;
	/** Date that decides the month, week or day on screen, when you hold it yourself. */
	selectedDate?: Date;
	/** Date to start on. Today when it is not given. */
	defaultSelectedDate?: Date;
	/** The selected date changes. */
	onSelectedDateChange?: (date: Date) => void;
	/** Behaviour of this calendar, over `DEFAULT_CALENDAR_CONFIG`. @default {} */
	config?: CalendarConfig;
	/** Classes of every event, as text or per event. */
	eventClass?: string | ((event: CalendarEvent<T>) => string);
	/** First day of the week, from 0 (Sunday). Without it `config.weekStartsOn` decides. */
	weekStartsOn?: CalendarWeekStart;
	/** Language of the names and the clock. @default 'en' */
	locale?: string;
	/** Heading level announced for the title; the titles inside the views take the next one. */
	headingLevel?: HubCalendarHeadingLevel;
	/** The header title: `Intl` options, a date pattern or a function. */
	displayFormat?: HubCalendarDateFormat;
	/** The clock in the tooltips. */
	timeDisplayFormat?: Intl.DateTimeFormatOptions;
	/** The hour a month chip prints. */
	eventTimeFormat?: HubCalendarDateFormat;
	/** The labels of the hour ruler of the week and day views. */
	slotLabelFormat?: HubCalendarDateFormat;
	/** Forces a 12 or 24 hour clock. Without it the language decides. */
	hourFormat?: '12' | '24';
	/** Width of the weekday headers. */
	weekdayFormat?: 'short' | 'narrow' | 'long';
	/**
	 * What the year view draws: a card per month with its event count, or every month with its days.
	 *
	 * @default 'cards'
	 */
	yearLayout?: 'cards' | 'days';
	/** First day of an active period. In the year view it also decides the months drawn. @default null */
	rangeStart?: Date | null;
	/** Last day of an active period. @default null */
	rangeEnd?: Date | null;
	/** Whether the previous, today and next buttons are drawn. @default true */
	navigation?: boolean;
	/** Extra classes for a day of the `'days'` year layout. */
	yearDayClass?: (day: CalendarDay<T>) => string | null | undefined;
	/** How the month is written in the header and on the year cards. */
	monthFormat?: 'short' | 'long';
	/**
	 * Height of the calendar. A number or a numeric string is pixels, anything else is a CSS length.
	 * Without it the calendar fills its container.
	 */
	height?: number | string;
	/** Draws a small month without toolbar, with a dot on the days that have events. @default false */
	compact?: boolean;
	/** Draws the inside of an event. */
	renderEvent?: (context: { event: CalendarEvent<T> }) => ReactNode;
	/** Draws the inside of a day of the month view. */
	renderDayCell?: (context: { day: CalendarDay<T> }) => ReactNode;
	/** Draws what is shown over a period without events. */
	renderEmptyState?: (context: HubCalendarEmptyStateContext) => ReactNode;
	/** An event is clicked or activated with the keyboard. */
	onEventClick?: (event: CalendarEvent<T>) => void;
	/** A day is clicked or activated with the keyboard. */
	onDayClick?: (day: CalendarDay<T>) => void;
	/** A day of the `'days'` year layout is activated, with its button. */
	onDayActivate?: (activation: { day: CalendarDay<T>; element: HTMLElement }) => void;
	/** An event is dropped on a day. */
	onEventDrop?: (drop: { event: CalendarEvent<T>; newDate: Date; previousDate: Date }) => void;
	/** Navigation changes the date on screen. */
	onDateChange?: (date: Date) => void;
}

/**
 * A key for each event of a list. An id may be repeated, as the occurrences of a series often are, or
 * be the same number as the position of an event that has none.
 */
function keysOf(events: CalendarEvent[]): string[] {
	const seen = new Map<string, number>();
	return events.map((event, index) => {
		const name = event.id ? `id:${event.id}` : `at:${index}`;
		const before = seen.get(name) ?? 0;
		seen.set(name, before + 1);
		return `${before}:${name}`;
	});
}

/** Whether an event started on the element itself or inside it, and not in a portal of its content. */
function startedInside(e: { currentTarget: Element; target: EventTarget }): boolean {
	return e.currentTarget.contains(e.target as Node);
}

/** What the `ref` of a calendar holds. */
export interface HubCalendarHandle<T = any> {
	/** Root element. */
	readonly element: HTMLElement;
	/** Goes to today. */
	goToToday(): void;
	/** Goes one period back in the current view. */
	previous(): void;
	/** Goes one period forward in the current view. */
	next(): void;
	/** Shows another view. */
	setView(view: CalendarViewType): void;
	/** Does what a click on an event does. */
	onEventClick(event: CalendarEvent<T>, e: { stopPropagation(): void }): void;
	/** Does what a click on a day does. */
	onDayClick(day: CalendarDay<T>): void;
	/** Where the timed events of a day go on the hour ruler. */
	getTimedEventPlacements(day: CalendarDay<T>): CalendarEventPlacement<T>[];
	/** The weeks of the month view. */
	readonly weeks: CalendarWeek<T>[];
	/** The months of the year view. */
	readonly months: CalendarMonth[];
	/** The hour a month chip prints for an event on a day. */
	getEventTime(event: CalendarEvent<T>, date: Date): string;
	/** The events of a day, one per line. */
	getDayEventsTooltip(day: CalendarDay<T>): string;
}

/** Dates on a calendar: month, week, day and year views, keyboard navigation and drag and drop. */
export const HubCalendar = forwardRef(function HubCalendar<T>(
	{
		variant,
		events = [],
		view: controlledView,
		defaultView = CalendarViewType.MONTH,
		onViewChange,
		selectedDate: controlledDate,
		defaultSelectedDate,
		onSelectedDateChange,
		config = {},
		eventClass,
		weekStartsOn,
		locale = 'en',
		headingLevel,
		displayFormat,
		timeDisplayFormat,
		eventTimeFormat,
		slotLabelFormat,
		hourFormat,
		weekdayFormat,
		yearLayout = 'cards',
		rangeStart = null,
		rangeEnd = null,
		navigation = true,
		yearDayClass,
		monthFormat,
		height,
		compact = false,
		renderEvent,
		renderDayCell,
		renderEmptyState,
		onEventClick,
		onDayClick,
		onDayActivate,
		onEventDrop,
		onDateChange,
		className,
		style,
		...rest
	}: HubCalendarProps<T>,
	ref: React.ForwardedRef<HubCalendarHandle<T>>
) {
	const global = useContext(HUB_CALENDAR_CONFIG);
	const translation = useHubTranslation();
	const [view, setView] = useHubControlled(controlledView, defaultView, onViewChange);
	const [selected, changeSelected] = useHubControlled(
		controlledDate,
		() => defaultSelectedDate ?? new Date(),
		onSelectedDateChange
	);
	const [today] = useState(() => new Date());
	const element = useRef<HTMLElement>(null);
	const dragged = useRef<CalendarEvent<T> | null>(null);
	/*
	 * Two moves in a row, before anything is painted, start from where the first one ended. Each move
	 * paints again, so one that a parent did not take is forgotten.
	 */
	const latest = useRef({ view, selected });
	const [, setMoves] = useState(0);
	/* Cleared once it is done: React runs effects again when a suspended tree comes back. */
	const focusWanted = useRef(false);
	useHubLayoutEffect(() => {
		latest.current = { view, selected };
		if (!focusWanted.current) return;
		focusWanted.current = false;
		element.current?.querySelector<HTMLElement>('.hub-calendar__day[tabindex="0"]')?.focus();
	});

	const merged = { ...DEFAULT_CALENDAR_CONFIG, ...config };
	const firstDay = weekStartsOn ?? merged.weekStartsOn;
	const formats = global.formats;
	const resolvedHourFormat = hourFormat ?? formats.hourFormat;
	const resolvedWeekdayFormat = weekdayFormat ?? (compact ? 'narrow' : formats.weekdayFormat);
	const resolvedMonthFormat = monthFormat ?? formats.monthFormat;
	const hour12 = () => resolveCalendarHour12(locale, resolvedHourFormat);
	const formatter = (format: HubCalendarDateFormat) => calendarFormatter(format, locale, hour12, writeDatePattern);
	const translate = (key: string): any => calendarTranslation(translation, locale, key);
	const narrowNames = narrowWeekdayNamesOf(locale);
	const text = createCalendarText<T>({
		translate,
		compact: () => compact,
		weekdayFormat: () => resolvedWeekdayFormat,
		monthFormat: () => resolvedMonthFormat,
		narrowWeekdayNames: () => narrowNames,
		slotLabelFormat: () => slotLabelFormat ?? formats.slotLabelFormat,
		hourFormat: () => resolvedHourFormat,
		eventTimeFormat: () => eventTimeFormat ?? formats.eventTimeFormat,
		timeDisplayFormat: () => timeDisplayFormat ?? formats.timeDisplayFormat,
		shortClock: () => shortClockOf(locale, hour12()),
		formatter
	});

	const weeks = buildMonthWeeks(events, selected, firstDay, today);
	const weekDays = buildWeekDays(events, selected, firstDay, today);
	const currentDay = buildDay(events, selected, today);
	const span = yearSpanOf(rangeStart, rangeEnd, selected);
	const months = buildYearMonths(
		events,
		span,
		translate('months') || CALENDAR_I18N['en']['months'],
		translate('monthsShort') || CALENDAR_I18N['en']['monthsShort']
	);
	const hours = Array.from(
		{ length: Math.max(0, merged.dayEndHour - merged.dayStartHour) },
		(_, index) => merged.dayStartHour + index
	);

	const select = (date: Date) => {
		latest.current.selected = date;
		changeSelected(date);
		setMoves((count) => count + 1);
	};
	const showView = (next: CalendarViewType) => {
		if (next === latest.current.view) return;
		latest.current.view = next;
		setView(next);
		setMoves((count) => count + 1);
	};
	const goTo = (date: Date) => {
		select(date);
		onDateChange?.(date);
	};
	const goToToday = () => goTo(new Date());
	const shift = (step: 1 | -1) => goTo(shiftPeriod(latest.current.view, latest.current.selected, step));
	const previous = () => shift(-1);
	const next = () => shift(1);

	const clickDay = (day: CalendarDay<T>) => {
		select(day.date);
		onDayClick?.(day);
	};
	const clickEvent = (event: CalendarEvent<T>, e: { stopPropagation(): void }) => {
		e.stopPropagation();
		onEventClick?.(event);
	};
	const openMonth = (date: Date) => {
		select(date);
		showView(CalendarViewType.MONTH);
	};

	const gridKeyDown = (e: KeyboardEvent<HTMLElement>, day: CalendarDay<T>) => {
		/* Keys from the chips inside the cell are theirs. */
		if (e.target !== e.currentTarget) return;
		if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			clickDay(day);
			return;
		}
		const target = gridKeyTarget(e.key, day.date, firstDay);
		if (!target) return;
		e.preventDefault();
		const current = latest.current.selected;
		const leaves = target.getMonth() !== current.getMonth() || target.getFullYear() !== current.getFullYear();
		if (leaves) goTo(target);
		else select(target);
		focusWanted.current = true;
	};

	const actions: EventActions<T> = {
		draggable: merged.dragAndDropEnabled,
		click: (event, e: MouseEvent) => {
			if (startedInside(e)) clickEvent(event, e);
		},
		keyDown: (event, e) => {
			if ((e.key !== 'Enter' && e.key !== ' ') || !startedInside(e)) return;
			e.preventDefault();
			e.stopPropagation();
			onEventClick?.(event);
		},
		dragStart: (event, e) => {
			if (!merged.dragAndDropEnabled) {
				e.preventDefault();
				return;
			}
			dragged.current = event;
			if (e.dataTransfer) {
				e.dataTransfer.effectAllowed = 'move';
				e.dataTransfer.setData('text/plain', JSON.stringify(event));
			}
		},
		dragEnd: () => {
			dragged.current = null;
			element.current
				?.querySelectorAll('.hub-calendar__day--drag-over')
				.forEach((zone) => zone.classList.remove('hub-calendar__day--drag-over'));
		}
	};

	/** The handlers of an element events can be dropped on. */
	const dropZone = (day: CalendarDay<T>) => ({
		onDragOver: (e: DragEvent<HTMLElement>) => {
			if (!dragged.current) return;
			e.preventDefault();
			if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
		},
		onDragEnter: (e: DragEvent<HTMLElement>) => {
			if (dragged.current) e.currentTarget.classList.add('hub-calendar__day--drag-over');
		},
		onDragLeave: (e: DragEvent<HTMLElement>) => e.currentTarget.classList.remove('hub-calendar__day--drag-over'),
		onDrop: (e: DragEvent<HTMLElement>) => {
			e.preventDefault();
			e.currentTarget.classList.remove('hub-calendar__day--drag-over');
			const event = dragged.current;
			if (!event) return;
			onEventDrop?.({ event, newDate: new Date(day.date), previousDate: new Date(event.start) });
			dragged.current = null;
		}
	});

	useHubHandle(ref, {
		get element() {
			return element.current!;
		},
		goToToday,
		previous,
		next,
		setView: showView,
		onEventClick: clickEvent,
		onDayClick: clickDay,
		getTimedEventPlacements: (day) => placeTimedEvents(day, merged),
		weeks,
		months,
		getEventTime: text.getEventTime,
		getDayEventsTooltip: text.getDayEventsTooltip
	});

	const yearTitle = () => {
		const first = span.start.getFullYear();
		const last = new Date(first, span.start.getMonth() + span.count - 1, 1).getFullYear();
		return first === last ? `${first}` : `${first}\u2013${last}`;
	};
	const stated = displayFormat ?? formats.displayFormat;
	const headerTitle =
		view === CalendarViewType.YEAR
			? yearTitle()
			: stated === undefined
				? `${text.monthName(selected.getMonth(), resolvedMonthFormat)} ${selected.getFullYear()}`
				: formatter(stated)(selected);
	const titleLevel = headingLevel ?? global.headingLevel ?? undefined;
	const viewTitleLevel = titleLevel === undefined ? undefined : Math.min(titleLevel + 1, 6);
	const toolbar = !compact && navigation;
	const eventClasses = (event: CalendarEvent<T>) => eventClassOf(event, eventClass);

	const empty = renderEmptyState &&
		!compact &&
		isPeriodEmpty(
			view,
			() => weeks,
			() => weekDays,
			() => currentDay,
			() => months
		) && (
			<div className="hub-calendar__empty-state">
				<div className="hub-calendar__empty-state-content">
					{renderEmptyState({
						range: visibleRange(
							view,
							() => weeks,
							() => weekDays,
							() => currentDay,
							() => months
						),
						view
					})}
				</div>
			</div>
		);

	const allDayChip = (event: CalendarEvent<T>, key: string, date: Date, content: ReactNode) => (
		<EventChip
			key={key}
			event={event}
			actions={actions}
			className={hubClassNames('hub-calendar__event', 'hub-calendar__event--all-day', eventClasses(event))}
			label={text.getEventAriaLabel(event)}
			tooltip={text.getEventTooltip(event, date)}
		>
			{renderEvent ? renderEvent({ event }) : content}
		</EventChip>
	);

	const allDayChips = (day: CalendarDay<T>, content: (event: CalendarEvent<T>) => ReactNode) => {
		const events = day.events.filter((event) => event.allDay);
		const keys = keysOf(events);
		return events.map((event, index) => allDayChip(event, keys[index], day.date, content(event)));
	};

	const placedChips = (day: CalendarDay<T>, content: (event: CalendarEvent<T>) => ReactNode) => {
		const placements = placeTimedEvents(day, merged);
		const keys = keysOf(placements.map((placement) => placement.event));
		return (
			<div className="hub-calendar__day-events">
				{placements.map((placement, index) => (
					<EventChip
						key={keys[index]}
						event={placement.event}
						actions={actions}
						className={hubClassNames('hub-calendar__event', eventClasses(placement.event))}
						style={
							{
								'--hub-calendar-event-offset': placement.offset,
								'--hub-calendar-event-span': placement.span,
								left: `${placement.left}%`,
								right: `${placement.right}%`
							} as CSSProperties
						}
						label={text.getEventAriaLabel(placement.event)}
						tooltip={text.getEventTooltip(placement.event, day.date)}
					>
						{renderEvent ? renderEvent({ event: placement.event }) : content(placement.event)}
					</EventChip>
				))}
			</div>
		);
	};

	const timeColumn = (
		<div className="hub-calendar__time-column">
			{hours.map((hour) => (
				<div key={hour} className="hub-calendar__time-slot">
					{text.getSlotLabel(hour)}
				</div>
			))}
		</div>
	);
	const gridHours = { '--hub-calendar-grid-hours': hours.length } as CSSProperties;

	const detailed = (event: CalendarEvent<T>) => (
		<div className="hub-calendar__event-content">
			<span className="hub-calendar__event-title">{event.title}</span>
			{event.description && <span className="hub-calendar__event-desc">{event.description}</span>}
		</div>
	);
	const titled = (event: CalendarEvent<T>) => <span className="hub-calendar__event-title">{event.title}</span>;

	const accent = customAccentOf(variant);
	const cssHeight = cssHeightOf(height);

	return (
		<HubHost
			{...rest}
			as="hub-calendar"
			ref={element}
			className={hubClassNames('hub-calendar', compact && 'hub-calendar--compact', className)}
			data-variant={variant}
			style={
				{
					...(accent ? { '--hub-calendar-accent': accent } : null),
					...(cssHeight ? { '--hub-calendar-height': cssHeight } : null),
					...style
				} as CSSProperties
			}
		>
			<div className="hub-calendar__header">
				{toolbar && (
					<div className="hub-calendar__nav hub-calendar__btn-group">
						<button
							type="button"
							className="hub-calendar__btn hub-calendar__btn--nav"
							aria-label={text.label('previous')}
							onClick={previous}
						>
							<span className="hub-calendar__icon" aria-hidden="true">
								◀
							</span>
						</button>
						<button type="button" className="hub-calendar__btn hub-calendar__btn--today" onClick={goToToday}>
							{text.label('today')}
						</button>
						<button
							type="button"
							className="hub-calendar__btn hub-calendar__btn--nav"
							aria-label={text.label('next')}
							onClick={next}
						>
							<span className="hub-calendar__icon" aria-hidden="true">
								▶
							</span>
						</button>
					</div>
				)}
				{/* A compact calendar is captioned, not headed. */}
				<h2
					className="hub-calendar__title"
					role={compact ? 'presentation' : undefined}
					aria-level={compact ? undefined : titleLevel}
				>
					<span aria-live="polite">{headerTitle}</span>
				</h2>
				{toolbar && merged.availableViews.length > 1 && (
					<div className="hub-calendar__views hub-calendar__btn-group">
						{merged.availableViews.map((one) => (
							<button
								key={one}
								type="button"
								className={hubClassNames('hub-calendar__btn', view === one && 'hub-calendar__btn--active')}
								aria-pressed={view === one}
								onClick={() => showView(one)}
							>
								{text.label(one)}
							</button>
						))}
					</div>
				)}
			</div>

			{view === 'month' && (
				<div
					className="hub-calendar__month"
					role="grid"
					aria-label={`${text.monthName(selected.getMonth(), 'long')} ${selected.getFullYear()}`}
				>
					<div
						className={hubClassNames(
							'hub-calendar__weekdays',
							merged.showWeekNumbers && 'hub-calendar__weekdays--with-week-numbers'
						)}
						role="row"
					>
						{merged.showWeekNumbers && (
							<div
								className="hub-calendar__weekday hub-calendar__weekday--week-number"
								role="columnheader"
								aria-label={text.label('week')}
							>
								{text.label('weekAbbr')}
							</div>
						)}
						{rotate(text.weekdayNames(), firstDay).map((name, index) => (
							<div
								key={index}
								className="hub-calendar__weekday"
								role="columnheader"
								aria-label={
									rotate<string>(translate('weekdaysFull') || CALENDAR_I18N['en']['weekdaysFull'], firstDay)[
										index
									]
								}
							>
								{name}
							</div>
						))}
					</div>
					<div className="hub-calendar__weeks" role="rowgroup">
						{weeks.map((week, weekIndex) => (
							<div
								key={weekIndex}
								className={hubClassNames(
									'hub-calendar__week',
									merged.showWeekNumbers && 'hub-calendar__week--with-week-numbers'
								)}
								role="row"
							>
								{merged.showWeekNumbers && (
									<div
										className="hub-calendar__week-number"
										role="rowheader"
										aria-label={text.getWeekNumberLabel(week)}
									>
										{week.weekNumber}
									</div>
								)}
								{week.days.map((day) => {
									const shown = day.events.slice(0, MONTH_CELL_EVENT_LIMIT);
									const keys = keysOf(shown);
									return (
										<DayCell
											key={day.date.getTime()}
											className={hubClassNames(
												'hub-calendar__day',
												day.isToday && 'hub-calendar__day--today',
												!day.isCurrentMonth && 'hub-calendar__day--other-month',
												day.isWeekend && 'hub-calendar__day--weekend',
												day.isSelected && 'hub-calendar__day--selected'
											)}
											role="gridcell"
											tabIndex={day.isSelected ? 0 : -1}
											aria-selected={day.isSelected}
											aria-current={day.isToday ? 'date' : undefined}
											aria-label={text.getDayCellLabel(day)}
											tooltip={compact && day.events.length > 0 ? text.getDayEventsTooltip(day) : ''}
											onClick={(e) => {
												if (startedInside(e)) clickDay(day);
											}}
											onKeyDown={(e) => gridKeyDown(e, day)}
											{...dropZone(day)}
										>
											{renderDayCell ? (
												renderDayCell({ day })
											) : compact ? (
												<>
													<span className="hub-calendar__day-number">{day.date.getDate()}</span>
													{day.events.length > 0 && (
														<span className="hub-calendar__day-marker" aria-hidden="true" />
													)}
												</>
											) : (
												<>
													<span className="hub-calendar__day-number">{day.date.getDate()}</span>
													<div className="hub-calendar__events">
														{shown.map((event, index) => {
															const time = text.getEventTime(event, day.date);
															return (
																<EventChip
																	key={keys[index]}
																	event={event}
																	actions={actions}
																	className={hubClassNames(
																		'hub-calendar__event',
																		eventClasses(event),
																		event.allDay
																			? 'hub-calendar__event--all-day'
																			: 'hub-calendar__event--timed'
																	)}
																	label={text.getEventAriaLabel(event)}
																	tooltip={text.getEventTooltip(event, day.date)}
																>
																	{renderEvent ? (
																		renderEvent({ event })
																	) : (
																		<>
																			{!event.allDay && (
																				<span
																					className="hub-calendar__event-dot"
																					aria-hidden="true"
																				/>
																			)}
																			{titled(event)}
																			{time && (
																				<span className="hub-calendar__event-time">
																					{time}
																				</span>
																			)}
																		</>
																	)}
																</EventChip>
															);
														})}
														{day.events.length > MONTH_CELL_EVENT_LIMIT && (
															<MoreChip
																label={text.getDayEventsLabel(day)}
																tooltip={text.getDayEventsTooltip(day)}
															>
																{text.getMoreEventsLabel(
																	day.events.length - MONTH_CELL_EVENT_LIMIT
																)}
															</MoreChip>
														)}
													</div>
												</>
											)}
										</DayCell>
									);
								})}
							</div>
						))}
					</div>
					{empty}
				</div>
			)}

			{view === 'week' && (
				<div className="hub-calendar__week-view">
					<div className="hub-calendar__week-header">
						<div className="hub-calendar__time-gutter" aria-hidden="true" />
						{weekDays.map((day) => (
							<div
								key={day.date.getTime()}
								className={hubClassNames(
									'hub-calendar__day-header',
									day.isToday && 'hub-calendar__day-header--today'
								)}
							>
								<span className="hub-calendar__day-name">{text.getWeekdayLabel(day.date)}</span>
								<span className="hub-calendar__day-number">{day.date.getDate()}</span>
							</div>
						))}
					</div>
					<div className="hub-calendar__all-day">
						<div className="hub-calendar__all-day-label">{text.label('allDay')}</div>
						{weekDays.map((day) => (
							<div key={day.date.getTime()} className="hub-calendar__all-day-cell" {...dropZone(day)}>
								{allDayChips(day, titled)}
							</div>
						))}
					</div>
					<div className="hub-calendar__time-grid" style={gridHours}>
						{timeColumn}
						{weekDays.map((day) => (
							<div
								key={day.date.getTime()}
								className={hubClassNames(
									'hub-calendar__day-column',
									day.isToday && 'hub-calendar__day-column--today',
									day.isWeekend && 'hub-calendar__day-column--weekend'
								)}
								{...dropZone(day)}
							>
								{placedChips(day, titled)}
							</div>
						))}
					</div>
					{empty}
				</div>
			)}

			{view === 'day' && (
				<div className="hub-calendar__day-view">
					<div className="hub-calendar__day-view-header">
						<h3 aria-level={viewTitleLevel}>
							{intlFormatter(locale, {
								weekday: 'long',
								year: 'numeric',
								month: 'long',
								day: 'numeric'
							}).format(currentDay.date)}
						</h3>
					</div>
					<div className="hub-calendar__all-day">
						<div className="hub-calendar__all-day-label">{text.label('allDay')}</div>
						<div className="hub-calendar__all-day-cell" {...dropZone(currentDay)}>
							{allDayChips(currentDay, detailed)}
						</div>
					</div>
					<div className="hub-calendar__time-grid" style={gridHours}>
						{timeColumn}
						<div className="hub-calendar__day-column hub-calendar__day-column--full" {...dropZone(currentDay)}>
							{placedChips(currentDay, detailed)}
						</div>
					</div>
					{empty}
				</div>
			)}

			{view === 'year' && (
				<div className="hub-calendar__year-view">
					{yearLayout === 'days' ? (
						<div className="hub-calendar__year-days">
							{buildYearMonthGrids(events, months, firstDay, today).map(({ month, cells }) => (
								<section
									key={month.date.getTime()}
									className="hub-calendar__year-month"
									aria-label={`${month.name} ${month.date.getFullYear()}`}
								>
									<h3 className="hub-calendar__year-month-title" aria-level={viewTitleLevel}>
										{text.getMonthCardLabel(month)}
									</h3>
									<div className="hub-calendar__year-weekdays" aria-hidden="true">
										{rotate(narrowNames, firstDay).map((name, index) => (
											<span key={index}>{name}</span>
										))}
									</div>
									<div className="hub-calendar__year-grid">
										{cells.map((cell, index) => {
											if (!cell) return <span key={index} />;
											const outside = isOutsideRange(cell.date, rangeStart, rangeEnd);
											return (
												<button
													key={index}
													type="button"
													className={hubClassNames(
														'hub-calendar__year-day',
														yearDayClass?.(cell),
														cell.isWeekend && 'hub-calendar__year-day--weekend',
														cell.isToday && 'hub-calendar__year-day--today',
														outside && 'hub-calendar__year-day--outside'
													)}
													disabled={outside}
													aria-label={text.getYearDayLabel(cell)}
													aria-current={cell.isToday ? 'date' : undefined}
													title={cell.events.length ? text.getYearDayTitles(cell) : undefined}
													onClick={(e) => {
														onDayClick?.(cell);
														onDayActivate?.({ day: cell, element: e.currentTarget });
													}}
												>
													<span className="hub-calendar__year-day-number">{cell.date.getDate()}</span>
													<span className="hub-calendar__year-dots" aria-hidden="true">
														{cell.events.slice(0, 3).map((event, dot) => (
															<span
																key={dot}
																className={hubClassNames(
																	'hub-calendar__year-dot',
																	eventClasses(event)
																)}
															/>
														))}
													</span>
												</button>
											);
										})}
									</div>
								</section>
							))}
						</div>
					) : (
						<div className="hub-calendar__months-grid">
							{months.map((month) => (
								<div
									key={month.date.getTime()}
									className="hub-calendar__month-card"
									role="button"
									tabIndex={0}
									aria-label={text.getMonthAriaLabel(month)}
									onClick={() => openMonth(month.date)}
									onKeyDown={(e) => {
										if (e.key !== 'Enter' && e.key !== ' ') return;
										e.preventDefault();
										openMonth(month.date);
									}}
								>
									<span className="hub-calendar__month-name">{text.getMonthCardLabel(month)}</span>
									{month.eventCount > 0 && (
										<span className="hub-calendar__month-events">
											{text.getEventCountLabel(month.eventCount)}
										</span>
									)}
								</div>
							))}
						</div>
					)}
					{empty}
				</div>
			)}
		</HubHost>
	);
}) as <T = any>(props: HubCalendarProps<T>) => ReactElement;
