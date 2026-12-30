/**

 * @description Main calendar component supporting month, week, day, and year views.
 * Features native HTML5 drag-and-drop, custom templates, and i18n support.
 */

import { DatePipe, formatDate, NgTemplateOutlet } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import {
	afterNextRender,
	booleanAttribute,
	ChangeDetectionStrategy,
	Component,
	computed,
	contentChild,
	ElementRef,
	inject,
	Injector,
	input,
	model,
	output,
	signal,
	TemplateRef
} from '@angular/core';
import { HubOverflowTooltipDirective, HubTooltipDirective, HubTranslationService } from 'ng-hub-ui-utils';

import { HubCalendarDayCellTemplateDirective } from '../../directives/day-cell-template.directive';
import {
	HubCalendarEmptyStateContext,
	HubCalendarEmptyStateTemplateDirective
} from '../../directives/empty-state-template.directive';
import { HubCalendarEventTemplateDirective } from '../../directives/event-template.directive';
import { CALENDAR_I18N } from '../../i18n/calendar-i18n';
import { CalendarDay, CalendarMonth, CalendarWeek } from '../../models/calendar-day';
import { CalendarEvent, CalendarEventPlacement } from '../../models/calendar-event';
import { HubCalendarDateFormat, resolveCalendarHour12 } from '../../models/calendar-format';
import { CalendarConfig, CalendarViewType, DEFAULT_CALENDAR_CONFIG } from '../../models/calendar-view';
import {
	buildDay,
	buildMonthWeeks,
	buildWeekDays,
	buildYearMonthGrids,
	buildYearMonths,
	gridKeyTarget,
	isOutsideRange,
	isPeriodEmpty,
	placeTimedEvents,
	shiftPeriod,
	visibleRange,
	yearSpanOf
} from './calendar-dates';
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
} from './calendar-text';
import { HUB_CALENDAR_CONFIG, HubCalendarHeadingLevel } from '../../services/calendar-config';

/**
 * Main calendar component supporting month, week, day, and year views.
 *
 * Features:
 * - Multiple view types: month, week, day, year
 * - Native HTML5 drag-and-drop for event rescheduling (pointer-only)
 * - WAI-ARIA grid semantics and full keyboard navigation in month view
 *   (roving tabindex, arrows, Home/End, PageUp/PageDown, Enter/Space)
 * - Custom templates for events and day cells
 * - Internationalization support via HubTranslationService
 * - CSS variables for complete styling customization
 *
 * @example Basic usage
 * ```html
 * <hub-calendar
 *   [events]="events()"
 *   [view]="CalendarViewType.MONTH"
 *   (eventClick)="onEventClick($event)"
 *   (dayClick)="onDayClick($event)">
 * </hub-calendar>
 * ```
 *
 * @example With custom event template
 * ```html
 * <hub-calendar [events]="events()">
 *   <ng-template eventTpt let-event="event">
 *     <div class="custom-event">
 *       <span>{{ event.title }}</span>
 *     </div>
 *   </ng-template>
 * </hub-calendar>
 * ```
 */
@Component({
	selector: 'hub-calendar',
	standalone: true,
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [DatePipe, NgTemplateOutlet, HubOverflowTooltipDirective, HubTooltipDirective],
	templateUrl: './calendar.component.html',
	styleUrl: './calendar.component.scss',
	host: {
		class: 'hub-calendar',
		'[class.hub-calendar--compact]': 'compact()',
		'[attr.data-variant]': 'variant() ?? null',
		'[style.--hub-calendar-accent]': 'customAccent()',
		'[style.--hub-calendar-height]': 'resolvedHeight()'
	}
})
export class HubCalendarComponent<T = any> {
	/**
	 * The same limit the "+N more" chip and `getHiddenEvents()` agree on, reachable from the
	 * template.
	 */
	protected readonly monthCellEventLimit = MONTH_CELL_EVENT_LIMIT;

	/**
	 * Translation service injected for i18n support.
	 * Falls back to built-in translations if not available.
	 */
	private readonly translationSvc = inject(HubTranslationService, { optional: true });

	/** Tracks external dictionary emissions so direct calendar lookups refresh OnPush views. */
	private readonly translationSnapshot = this.translationSvc
		? toSignal(this.translationSvc.translationObserver, { initialValue: {} })
		: signal({});

	/**
	 * Host element reference. Used to scope DOM queries (drag-over cleanup,
	 * roving-tabindex focus restoration) to this calendar instance, which also
	 * keeps them SSR-safe (no global `document` access).
	 */
	private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

	/**
	 * Injector handed to `afterNextRender` when restoring keyboard focus after
	 * the month grid re-renders.
	 */
	private readonly injector = inject(Injector);

	/**
	 * Application-wide defaults. Every format axis resolves instance input → this → built-in,
	 * which is the order `<hub-datepicker>` resolves its own in.
	 */
	private readonly globalConfig = inject(HUB_CALENDAR_CONFIG);

	/** Writes every label of the calendar, reading each input when the label is asked for. */
	private readonly text = createCalendarText<T>({
		translate: (key) => this.getTranslation(key),
		compact: () => this.compact(),
		weekdayFormat: () => this._weekdayFormat(),
		monthFormat: () => this._monthFormat(),
		narrowWeekdayNames: () => this.narrowWeekdayNames(),
		slotLabelFormat: () => this._slotLabelFormat(),
		hourFormat: () => this._hourFormat(),
		eventTimeFormat: () => this._eventTimeFormat(),
		timeDisplayFormat: () => this._timeDisplayFormat(),
		shortClock: () => this.shortClock(),
		formatter: (format) => this.buildFormatter(format)
	});

	// =========================================================================
	// INPUTS
	// =========================================================================

	/**
	 * Semantic accent of the calendar: `'primary'` · `'secondary'` · `'success'` · `'danger'` ·
	 * `'warning'` · `'info'` · `'neutral'` · `'light'` · `'dark'`, or any custom string
	 * (read as `--hub-sys-color-<variant>`).
	 * Re-bases `--hub-calendar-accent`, which drives the today / selected day, the
	 * active view button and the event chips. Defaults to primary.
	 */
	readonly variant = input<string>();

	/**
	 * Inline accent for custom (non-built-in) variants — the nine canonical ones are
	 * resolved by the SCSS `@each` loop, so this returns `null` for them and leaves a
	 * consumer stylesheet free to re-point their accent.
	 */
	protected readonly customAccent = computed(() => customAccentOf(this.variant()));

	/**
	 * Events to display on the calendar.
	 * Events are filtered and distributed to the appropriate day cells.
	 */
	readonly events = input<CalendarEvent<T>[]>([]);

	/**
	 * Current view type.
	 * Can be bound two-way using [(view)].
	 * @default CalendarViewType.MONTH
	 */
	readonly view = model<CalendarViewType>(CalendarViewType.MONTH);

	/**
	 * Currently selected/focused date.
	 * Controls which month/week/day is displayed.
	 * Can be bound two-way using [(selectedDate)].
	 */
	readonly selectedDate = model<Date>(new Date());

	/**
	 * Configuration options for the calendar.
	 * Merged with DEFAULT_CALENDAR_CONFIG.
	 */
	readonly config = input<CalendarConfig>({});

	/**
	 * CSS class(es) to apply to all events.
	 * Can be a static string or a function for dynamic classes.
	 */
	readonly eventClass = input<string | ((event: CalendarEvent<T>) => string)>();

	/**
	 * Day the week starts on (0 = Sunday, 1 = Monday, etc.).
	 * Overrides config.weekStartsOn if provided; left unset, the config decides.
	 * @default undefined (falls back to `config.weekStartsOn`, itself 0 = Sunday)
	 */
	readonly weekStartsOn = input<0 | 1 | 2 | 3 | 4 | 5 | 6 | undefined>(undefined);

	/**
	 * Language code for i18n.
	 * Falls back to 'en' if the language is not available.
	 * @default 'en'
	 */
	readonly locale = input<string>('en');

	/**
	 * Heading level announced for the calendar title; the day and month titles inside the views
	 * take the next one. Set it to one more than the heading the calendar sits under. It only
	 * changes what assistive technology reads, never how the titles look. The caption of a
	 * `compact` calendar is not a heading at any level.
	 * @default undefined (falls back to `provideHubCalendar()`, and then to the title's own `h2`)
	 */
	readonly headingLevel = input<HubCalendarHeadingLevel | undefined>(undefined);

	// ---- Formats -----------------------------------------------------------
	// The vocabulary is the datepicker's, deliberately: `ng-hub-ui-forms` already solved this
	// for `<hub-datepicker>`, and a consumer of both should not have to learn a second name for
	// the same idea. Every one of these is `undefined` by default and falls back to
	// `provideHubCalendar()` and then to what the calendar has always done.

	/**
	 * The header title — the month and year on show. `Intl` options, an Angular date pattern
	 * such as `'MMMM yyyy'`, or a function. Leaves the year view's title, which names a year,
	 * alone.
	 */
	readonly displayFormat = input<HubCalendarDateFormat | undefined>(undefined);

	/** The clock in the chip and day tooltips. `Intl` options, composed with `hourFormat`. */
	readonly timeDisplayFormat = input<Intl.DateTimeFormatOptions | undefined>(undefined);

	/**
	 * The hour a month-view chip prints. Unset, it keeps the abbreviation the narrow cell was
	 * given — `9 AM` for a whole hour, `9:30 AM` for a broken one.
	 */
	readonly eventTimeFormat = input<HubCalendarDateFormat | undefined>(undefined);

	/** The labels down the hour ruler of the week and day views. */
	readonly slotLabelFormat = input<HubCalendarDateFormat | undefined>(undefined);

	/** Force a 12- or 24-hour clock. `undefined` lets the locale decide, as in the datepicker. */
	readonly hourFormat = input<'12' | '24' | undefined>(undefined);

	/** Width of the weekday column headers. */
	readonly weekdayFormat = input<'short' | 'narrow' | 'long' | undefined>(undefined);

	/**
	 * What the year view draws. `'cards'` keeps the twelve month cards with an event count that
	 * open the month; `'days'` draws every month as a mini-month with its days and one dot per
	 * event, and a click on a day reports the day instead of leaving the view.
	 * @default 'cards'
	 */
	readonly yearLayout = input<'cards' | 'days'>('cards');

	/**
	 * First day of an active period, such as a school year. In the year view it also decides which
	 * months are drawn: the first one is the month holding this day, and the days of that month
	 * before it are disabled in the `'days'` layout. With only this bound the view shows twelve
	 * months from it; with neither bound it shows the calendar year of `selectedDate`.
	 */
	readonly rangeStart = input<Date | null>(null);

	/**
	 * Last day of an active period. The last month drawn is the one holding this day, and the days
	 * after it are disabled in the `'days'` layout. With only this bound the view shows the twelve
	 * months ending at it. A span longer than 24 months is cut to its first 24.
	 */
	readonly rangeEnd = input<Date | null>(null);

	/**
	 * Draws the previous / today / next buttons. A consumer that drives the date itself, such as a
	 * school-year picker over the `'days'` year layout, turns them off so the grid cannot drift away
	 * from the period it shows. The view switcher keeps its own rule (`availableViews`).
	 */
	readonly navigation = input(true, { transform: booleanAttribute });

	/**
	 * Extra classes for a day cell of the `'days'` year layout, e.g. to fill the days a group has
	 * class. The returned class can set `--hub-calendar-year-day-bg` and `--hub-calendar-year-day-fg`,
	 * which the cell reads, so a consumer stylesheet does not have to out-rank the library's rule.
	 */
	readonly yearDayClass = input<((day: CalendarDay<T>) => string | null | undefined) | undefined>(undefined);

	/** How the month is written in the header and on the year view's cards. */
	readonly monthFormat = input<'short' | 'long' | undefined>(undefined);

	/**
	 * How tall the calendar is.
	 *
	 * A bare number — or a numeric string, so `height="600"` works as an attribute — is read
	 * as CSS pixels; anything else is passed through as written, so `'auto'`, `'30rem'` and
	 * `'60vh'` all mean what they say. `'auto'` is the one worth naming: the calendar grows to
	 * its content and scrolls nothing, which is what FullCalendar's `height: 'auto'` does.
	 *
	 * Left unset the calendar fills its container, exactly as before this input existed.
	 *
	 * It exists because the CSS route is a trap. Sizing the calendar from a stylesheet needs an
	 * element selector on `hub-calendar`, a scoped one of those outranks the component's own
	 * `:host` rule, and the `display: block` that so naturally travels beside a height unstacks
	 * the flex column the internal scrolling is built on — the hour grid then grows to its full
	 * day instead of scrolling inside the calendar.
	 *
	 * @default undefined (fills the container)
	 */
	readonly height = input<number | string | undefined>(undefined);

	/**
	 * The `height` input as a CSS length, written to `--hub-calendar-height` on the host.
	 *
	 * Returning `null` when nothing was asked for leaves the token unset, so the stylesheet's
	 * own fallback (`100%`) applies and an application-wide `--hub-calendar-height` keeps
	 * working — the input is the per-instance override, not a permanent occupier of the slot.
	 */
	protected readonly resolvedHeight = computed(() => cssHeightOf(this.height()));

	/**
	 * Draws the calendar as a mini-month: the dense, chrome-less shape a dashboard card wants.
	 *
	 * It is a **variant**, not a replacement — an unset `compact` leaves every pixel of the
	 * calendar exactly where it was. Switched on, three things change together, because a
	 * mini-month is all three or none of them:
	 *
	 * - the toolbar goes. The "today" shortcut, the previous/next arrows and the view switcher
	 *   were spending half the height of a 260px card on controls a caption-sized month has no
	 *   room for. The title stays: the one thing a month grid cannot be read without is which
	 *   month it is. Navigation is still available to the consumer — `previous()`, `next()` and
	 *   `goToToday()` are public, so `<hub-calendar #cal compact>` reaches them from its own
	 *   chrome, and `[(selectedDate)]` drives them from the outside;
	 * - the grid loses its floors. A day cell demands 80px and a week row 100px in the full
	 *   calendar, which is six hundred-odd pixels before anything is drawn — that is why a
	 *   260px calendar showed one week and scrolled the rest. Compact drops both to a row
	 *   height that puts the whole month, headers included, in about 250px;
	 * - the cells stop drawing chips and mark instead. There is no room for a title at this
	 *   size, so a day that holds events carries a dot and says how many in its accessible
	 *   name.
	 *
	 * The weekday headers narrow to the locale's own single letters unless `weekdayFormat` says
	 * otherwise — see `_weekdayFormat`.
	 *
	 * @default false
	 */
	readonly compact = input(false, { transform: booleanAttribute });

	/**
	 * Whether the header draws its two button clusters.
	 *
	 * Compact is the only thing that takes them away, and it takes both: leaving the arrows
	 * behind a hidden switcher would keep the row of buttons this mode exists to remove.
	 */
	protected readonly showToolbar = computed(() => !this.compact() && this.navigation());

	/**
	 * Whether the view switcher is drawn at all.
	 *
	 * A switcher offering one choice is not a switcher. With `availableViews` narrowed to a
	 * single view the button could never do anything but repaint its own pressed state, and it
	 * was still taking a button's worth of the header — which is the height a short calendar
	 * has least of. Two views or more and it comes back untouched.
	 */
	protected readonly showViewSwitcher = computed(() => this.showToolbar() && this.mergedConfig().availableViews.length > 1);

	// =========================================================================
	// OUTPUTS
	// =========================================================================

	/**
	 * Emitted when an event is clicked.
	 * Provides the full event object.
	 */
	readonly eventClick = output<CalendarEvent<T>>();

	/**
	 * Emitted when a day cell is clicked.
	 * Provides the day object with date and events.
	 */
	readonly dayClick = output<CalendarDay<T>>();

	/**
	 * A day of the `'days'` year layout was activated (click, Enter or Space). Unlike `dayClick`
	 * it carries the clicked cell, so a consumer can anchor its own menu to it.
	 */
	readonly dayActivate = output<{ day: CalendarDay<T>; element: HTMLElement }>();

	/**
	 * Emitted when an event is dropped on a different day (drag and drop).
	 * Provides the event, new date, and previous date.
	 */
	readonly eventDrop = output<{ event: CalendarEvent<T>; newDate: Date; previousDate: Date }>();

	/**
	 * Emitted when navigation changes the displayed date.
	 */
	readonly dateChange = output<Date>();

	// =========================================================================
	// TEMPLATE REFERENCES
	// =========================================================================

	/**
	 * Custom template for rendering events.
	 * Use with [eventTpt] directive.
	 */
	readonly eventTemplate = contentChild(HubCalendarEventTemplateDirective, { read: TemplateRef });

	/**
	 * Custom template for rendering day cells.
	 * Use with [dayCellTpt] directive.
	 */
	readonly dayCellTemplate = contentChild(HubCalendarDayCellTemplateDirective, { read: TemplateRef });

	/**
	 * Custom template drawn over the view when the visible period holds no events.
	 * Use with [emptyStateTpt] directive.
	 */
	readonly emptyStateTemplate = contentChild(HubCalendarEmptyStateTemplateDirective, { read: TemplateRef });

	// =========================================================================
	// STATE
	// =========================================================================

	/**
	 * Current date (today) for highlighting.
	 */
	readonly today = signal(new Date());

	/**
	 * Currently dragged event during drag operation.
	 * @internal
	 */
	private draggedEvent: CalendarEvent<T> | null = null;

	// =========================================================================
	// COMPUTED PROPERTIES
	// =========================================================================

	/**
	 * Merged configuration with defaults.
	 * User config overrides default values.
	 */
	readonly mergedConfig = computed(() => ({
		...DEFAULT_CALENDAR_CONFIG,
		...this.config()
	}));

	/**
	 * First day of the week every grid is built from. Resolving the input-over-config
	 * precedence once keeps the two sources from drifting apart as views are added.
	 */
	protected readonly firstDayOfWeek = computed<0 | 1 | 2 | 3 | 4 | 5 | 6>(
		() => this.weekStartsOn() ?? this.mergedConfig().weekStartsOn
	);

	/** `aria-level` of the title, or `null` to leave the native level alone. */
	protected readonly _titleLevel = computed(() => this.headingLevel() ?? this.globalConfig.headingLevel ?? null);

	/** `aria-level` of the titles inside the views, one below the calendar title. */
	protected readonly _viewTitleLevel = computed(() => {
		const level = this._titleLevel();
		return level === null ? null : Math.min(level + 1, 6);
	});

	// ---- Resolved formats --------------------------------------------------
	// Instance input, else the application-wide config, else the built-in default — the same
	// three-step fallback `<hub-datepicker>` uses, so the two behave alike when both are
	// configured from one `provide…` call.

	protected readonly _displayFormat = computed(() => this.displayFormat() ?? this.globalConfig.formats.displayFormat);
	protected readonly _timeDisplayFormat = computed(
		() => this.timeDisplayFormat() ?? this.globalConfig.formats.timeDisplayFormat
	);
	protected readonly _eventTimeFormat = computed(() => this.eventTimeFormat() ?? this.globalConfig.formats.eventTimeFormat);
	protected readonly _slotLabelFormat = computed(() => this.slotLabelFormat() ?? this.globalConfig.formats.slotLabelFormat);
	protected readonly _hourFormat = computed(() => this.hourFormat() ?? this.globalConfig.formats.hourFormat);
	/**
	 * Compact moves the default to `narrow` rather than the usual `short`: a column two
	 * characters wide is the whole width a mini-month cell has, and `Mié` in it is clipped
	 * type where `X` is a heading. An explicit `weekdayFormat` still wins, in compact as
	 * everywhere else — the narrowing is a default, not an override.
	 */
	protected readonly _weekdayFormat = computed<'short' | 'narrow' | 'long'>(
		() => this.weekdayFormat() ?? (this.compact() ? 'narrow' : this.globalConfig.formats.weekdayFormat)
	);
	protected readonly _monthFormat = computed(() => this.monthFormat() ?? this.globalConfig.formats.monthFormat);

	/** Whether every clock this calendar prints is a 12-hour one. */
	protected readonly hour12 = computed(() => resolveCalendarHour12(this.locale(), this._hourFormat()));

	/** Turns a stated format into a function that writes a date; a string is an Angular date pattern. */
	private buildFormatter(format: HubCalendarDateFormat): (date: Date) => string {
		return calendarFormatter(format, this.locale(), () => this.hour12(), formatDate);
	}

	/**
	 * Weekday labels based on the resolved first day of the week.
	 * Rotated to start from the configured first day.
	 *
	 * `short` and `long` come from the calendar's own dictionary, so an application dictionary
	 * still reaches them; `narrow` has no entry there and is derived from the locale, which is
	 * where the datepicker takes every weekday name from.
	 */
	readonly weekdayLabels = computed<any[]>(() => rotate(this.text.weekdayNames(), this.firstDayOfWeek()));

	/**
	 * Single-letter weekday names for `weekdayFormat: 'narrow'`, read from the locale rather than
	 * from the dictionary.
	 */
	private readonly narrowWeekdayNames = computed(() => narrowWeekdayNamesOf(this.locale()));

	/** Single-letter weekday headings of the mini-months, rotated to the first day of the week. */
	protected readonly weekdayInitials = computed(() => rotate(this.narrowWeekdayNames(), this.firstDayOfWeek()));

	/**
	 * Full weekday names for accessible column-header labels.
	 * Rotated to the configured first day of the week, mirroring `weekdayLabels`.
	 */
	readonly weekdayFullLabels = computed<any[]>(() =>
		rotate(this.getTranslation('weekdaysFull') || CALENDAR_I18N['en']['weekdaysFull'], this.firstDayOfWeek())
	);

	/**
	 * Current month name for header display.
	 * Localized based on locale setting.
	 */
	readonly currentMonthName = computed(() => this.text.monthName(this.selectedDate().getMonth(), this._monthFormat()));

	/**
	 * Current year for header display.
	 */
	readonly currentYear = computed(() => this.selectedDate().getFullYear());

	/**
	 * The header's title.
	 *
	 * `displayFormat` writes it when one is given; otherwise it is the built-in composition of
	 * the dictionary's month name and the year, which is what the header has always shown. The
	 * year view is left out of it on purpose: its title names a year, and handing a day- or
	 * month-shaped format to it would print a month nobody chose — the same narrowing the
	 * datepicker does against its granularity.
	 */
	readonly headerTitle = computed(() => {
		if (this.view() === CalendarViewType.YEAR) {
			const { start, count } = this.yearSpan();
			const first = start.getFullYear();
			const last = new Date(first, start.getMonth() + count - 1, 1).getFullYear();
			return first === last ? `${first}` : `${first}\u2013${last}`;
		}

		const format = this._displayFormat();
		return format === undefined
			? `${this.currentMonthName()} ${this.currentYear()}`
			: this.buildFormatter(format)(this.selectedDate());
	});

	/**
	 * Accessible name of the month-view grid: the visible month and year
	 * (e.g. "July 2026"), localized like the header title.
	 */
	// The spelled-out month whatever `monthFormat` says: an abbreviation is a way of saving
	// room on screen, and an accessible name has none to save.
	readonly monthGridLabel = computed(
		() => `${this.text.monthName(this.selectedDate().getMonth(), 'long')} ${this.currentYear()}`
	);

	/**
	 * Localized labels for the icon-only previous/next navigation buttons.
	 */
	readonly navLabels = computed(() => ({
		previous: this.text.label('previous'),
		next: this.text.label('next')
	}));

	/**
	 * Visible text of the "today" shortcut in the header.
	 */
	readonly todayLabel = computed(() => this.text.label('today'));

	/**
	 * Visible text in the left margin of the all-day strip, on the same track as the hours.
	 * It is the whole explanation the strip needs: an event drawn in the row this labels is
	 * an all-day event, so the chips themselves carry no badge and no tooltip saying so.
	 */
	readonly allDayLabel = computed(() => this.text.label('allDay'));

	/** The clock of the month grid, written short. */
	private readonly shortClock = computed(() => shortClockOf(this.locale(), this.hour12()));

	/**
	 * Visible text of each view-switcher button, keyed by the view it selects.
	 *
	 * The dictionary already carries `month` / `week` / `day` / `year` under exactly the enum's
	 * own values, so the switcher reads from the same source as the weekday and month names.
	 * Title-casing the enum instead is what made one calendar render its days in Spanish and its
	 * buttons in English, with nothing a consumer could pass to reconcile them.
	 */
	readonly viewLabels = computed<Record<string, string>>(() =>
		Object.fromEntries(this.mergedConfig().availableViews.map((view) => [view, this.text.label(view)]))
	);

	/**
	 * Whether the month grid renders its leading week-number column.
	 */
	protected readonly showWeekNumbers = computed(() => this.mergedConfig().showWeekNumbers);

	/**
	 * Header of the week-number column. Abbreviated because it shares the weekday
	 * header row, where a full word would widen the column past the numbers it labels;
	 * the full word reaches assistive technology through `weekColumnLabel`.
	 */
	protected readonly weekNumberHeader = computed(() => this.text.label('weekAbbr'));

	/**
	 * Accessible name of the week-number column header.
	 */
	protected readonly weekColumnLabel = computed(() => this.text.label('week'));

	/**
	 * Weeks array for month view.
	 * Each week contains 7 day objects.
	 */
	readonly weeks = computed<CalendarWeek<T>[]>(() =>
		buildMonthWeeks(this.events(), this.selectedDate(), this.firstDayOfWeek(), this.today())
	);

	/**
	 * Days array for week view.
	 * Contains 7 day objects for the current week.
	 */
	readonly weekDays = computed<CalendarDay<T>[]>(() =>
		buildWeekDays(this.events(), this.selectedDate(), this.firstDayOfWeek(), this.today())
	);

	/**
	 * Current day object for day view.
	 */
	readonly currentDay = computed<CalendarDay<T>>(() => buildDay(this.events(), this.selectedDate(), this.today()));

	/**
	 * Context of the empty-state template: the dates on screen and the view they belong to.
	 * The month grid reports its padding days too, because an event on one of them is visible
	 * and so means the period is not empty.
	 */
	protected readonly emptyStateContext = computed<HubCalendarEmptyStateContext>(() => {
		const view = this.view();
		return { range: visibleRange(view, this.weeks, this.weekDays, this.currentDay, this.months), view };
	});

	/**
	 * Whether the empty-state template is on screen: one was provided, the calendar is not the
	 * compact mini-month, and nothing in the visible period has an event. The year view counts
	 * the same events its month cards do.
	 */
	protected readonly showEmptyState = computed(
		() =>
			!!this.emptyStateTemplate() &&
			!this.compact() &&
			isPeriodEmpty(this.view(), this.weeks, this.weekDays, this.currentDay, this.months)
	);

	/**
	 * Writes a whole date the way the reader's language writes one.
	 *
	 * It follows the `locale` input rather than the application `LOCALE_ID`, like every other
	 * label here, and an unusable language tag falls back to the runtime default instead of
	 * throwing mid-render.
	 */
	private readonly fullDateFormatter = computed(() =>
		intlFormatter(this.locale(), { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
	);

	/**
	 * Heading of the day view.
	 *
	 * It used to be assembled here — weekday, comma, month, day, comma, year — which is English
	 * word order and nothing else's: in Spanish it came out as "miércoles, julio 15, 2026", a
	 * sentence no Spanish calendar has ever printed. Joining the pieces by hand cannot be got
	 * right, because the order is a property of the language and not of the date, so they are
	 * not joined here at all: `Intl` knows where every locale puts them. English is unchanged
	 * down to the comma.
	 */
	readonly currentDayLabel = computed(() => this.fullDateFormatter().format(this.currentDay().date));

	/**
	 * Months array for year view.
	 * Contains 12 month objects with event counts.
	 */
	readonly months = computed<CalendarMonth[]>(() =>
		buildYearMonths(
			this.events(),
			this.yearSpan(),
			this.getTranslation('months') || CALENDAR_I18N['en']['months'],
			this.getTranslation('monthsShort') || CALENDAR_I18N['en']['monthsShort']
		)
	);

	/**
	 * First month and number of months the year view draws, read from `rangeStart` / `rangeEnd`.
	 * One bound gives a twelve-month window anchored on it, and none gives the calendar year of
	 * `selectedDate`, so the view needs no setting to behave as a plain year.
	 */
	protected readonly yearSpan = computed(() => yearSpanOf(this.rangeStart(), this.rangeEnd(), this.selectedDate()));

	/**
	 * Mini-months of the `'days'` year layout. `cells` is a flat list for a 7-column grid:
	 * `null` pads the days before the 1st, and nothing pads the end, so neighbouring months
	 * never show.
	 */
	readonly yearMonthGrids = computed(() =>
		buildYearMonthGrids(this.events(), this.months(), this.firstDayOfWeek(), this.today())
	);

	/**
	 * Hours array for day/week time slots.
	 * Based on dayStartHour and dayEndHour config.
	 */
	readonly hours = computed(() => {
		const config = this.mergedConfig();
		const hours: number[] = [];
		for (let h = config.dayStartHour; h < config.dayEndHour; h++) {
			hours.push(h);
		}
		return hours;
	});

	// =========================================================================
	// PUBLIC METHODS - NAVIGATION
	// =========================================================================

	/**
	 * Navigates the calendar to today's date.
	 * Resets the selectedDate to the current date.
	 */
	goToToday(): void {
		this.selectedDate.set(new Date());
		this.dateChange.emit(this.selectedDate());
	}

	/**
	 * Navigates to the previous period based on current view.
	 * - Month: Goes to previous month
	 * - Week: Goes to previous week
	 * - Day: Goes to previous day
	 * - Year: Goes to previous year
	 */
	previous(): void {
		this.shift(-1);
	}

	/**
	 * Navigates to the next period based on current view.
	 * - Month: Goes to next month
	 * - Week: Goes to next week
	 * - Day: Goes to next day
	 * - Year: Goes to next year
	 */
	next(): void {
		this.shift(1);
	}

	/** Moves one period of the current view and reports the new date. */
	private shift(step: 1 | -1): void {
		const newDate = shiftPeriod(this.view(), this.selectedDate(), step);
		this.selectedDate.set(newDate);
		this.dateChange.emit(newDate);
	}

	/**
	 * Changes the current calendar view.
	 * @param view - The view type to switch to
	 */
	setView(view: CalendarViewType): void {
		this.view.set(view);
	}

	// =========================================================================
	// PUBLIC METHODS - EVENT HANDLERS
	// =========================================================================

	/**
	 * Handles click on an event element.
	 * Stops propagation to prevent triggering day click.
	 * @param event - The clicked event
	 * @param e - The mouse event
	 */
	onEventClick(event: CalendarEvent<T>, e: MouseEvent): void {
		e.stopPropagation();
		this.eventClick.emit(event);
	}

	/**
	 * Handles click on a day cell.
	 * Updates selectedDate and emits dayClick event.
	 * @param day - The clicked day object
	 */
	onDayClick(day: CalendarDay<T>): void {
		this.selectedDate.set(day.date);
		this.dayClick.emit(day);
	}

	/**
	 * Activates a day of the `'days'` year layout. It does not touch `selectedDate`: with a
	 * range longer than a year that would shift the visible range under the user's finger.
	 * @param day - The activated day
	 * @param element - The clicked cell, for consumers anchoring a menu to it
	 */
	onYearDayActivate(day: CalendarDay<T>, element: HTMLElement): void {
		this.dayClick.emit(day);
		this.dayActivate.emit({ day, element });
	}

	/**
	 * Accessible name of a `'days'` year cell: the full date, then the event count and titles.
	 * @param day - The day the cell stands for
	 */
	protected getYearDayLabel(day: CalendarDay<T>): string {
		return this.text.getYearDayLabel(day);
	}

	/** Event titles of a day, joined for the native tooltip. */
	protected getYearDayTitles(day: CalendarDay<T>): string {
		return this.text.getYearDayTitles(day);
	}

	/** Whether a day lies outside the optional `rangeStart`/`rangeEnd` window, which disables its cell. */
	protected isOutsideRange(date: Date): boolean {
		return isOutsideRange(date, this.rangeStart(), this.rangeEnd());
	}

	/**
	 * Handles click on a month card in year view.
	 * Navigates to that month in month view.
	 * @param monthDate - The date of the clicked month
	 */
	onMonthClick(monthDate: Date): void {
		this.selectedDate.set(monthDate);
		this.setView(CalendarViewType.MONTH);
	}

	// =========================================================================
	// PUBLIC METHODS - ACCESSIBILITY
	// =========================================================================

	/**
	 * Builds the accessible full-date label of a day cell,
	 * e.g. "Wednesday, July 15, 2026", localized via the calendar i18n.
	 * @param day - The day to describe
	 * @returns Localized full-date string
	 */
	getDayAriaLabel(day: CalendarDay<T>): string {
		return this.text.getDayAriaLabel(day);
	}

	/**
	 * Accessible name of a month-view day cell.
	 *
	 * The full date, and in compact the day's event count after it. A compact cell draws a dot
	 * where the full one draws chips, and a dot is `aria-hidden` — so the name is the only
	 * route a screen-reader user has to "this day has something on it". The count is the
	 * dictionary's existing `eventCount`, the same string the year-view cards announce.
	 *
	 * @param day - The day the cell stands for
	 * @returns Localized full date, with the event count appended in compact
	 */
	protected getDayCellLabel(day: CalendarDay<T>): string {
		return this.text.getDayCellLabel(day);
	}

	/**
	 * Builds the accessible label of a year-view month card, appending the
	 * event count when the month has events (mirrors the visible card text).
	 * @param month - The month summary to describe
	 * @returns Month label (e.g. "January 2026, 3 events")
	 */
	getMonthAriaLabel(month: Pick<CalendarMonth, 'date' | 'name' | 'eventCount'>): string {
		return this.text.getMonthAriaLabel(month);
	}

	/**
	 * Short weekday name of a date, taken from the same dictionary the month-view headers use.
	 * The week view read it off `DatePipe` instead, which answers to `LOCALE_ID` and ignores
	 * the `locale` input.
	 * @param date - The date whose weekday is being labelled
	 * @returns Localized short weekday name (e.g. "Wed")
	 */
	getWeekdayLabel(date: Date): string {
		return this.text.getWeekdayLabel(date);
	}

	/**
	 * A label down the hour ruler of the week and day views.
	 *
	 * Unset, it stays the bare `9:00` the ruler has always printed: a plain number and a literal
	 * `:00`, which is neither a clock nor localized, and which no existing calendar may lose.
	 * Asking for a `hourFormat` is enough to turn it into a real clock, because a consumer who
	 * has said "this calendar runs on a 12-hour clock" has said it about the ruler too.
	 *
	 * @param hour - Hour of the day, 0-23
	 * @returns The label for that row of the ruler
	 */
	getSlotLabel(hour: number): string {
		return this.text.getSlotLabel(hour);
	}

	/**
	 * The name a year-view month card prints, at the width `monthFormat` asks for.
	 * @param month - The month summary being drawn
	 * @returns The localized month name
	 */
	getMonthCardLabel(month: CalendarMonth): string {
		return this.text.getMonthCardLabel(month);
	}

	/**
	 * Accessible name of an event chip. An all-day event appends the localized
	 * "all day" label, which is the only way the distinction reaches a screen
	 * reader: sighted readers get it from the strip the chip sits in, or from the
	 * absence of an hour in front of it, and neither survives linearization.
	 * @param event - The event represented by the chip
	 * @returns Localized accessible name
	 */
	getEventAriaLabel(event: CalendarEvent<T>): string {
		return this.text.getEventAriaLabel(event);
	}

	/**
	 * Accessible name of a week-number cell, e.g. "Week 29" — the bare number the
	 * column shows would be read out with no indication of what it counts.
	 * @param week - The week the cell heads
	 * @returns Localized week label
	 */
	getWeekNumberLabel(week: CalendarWeek<T>): string {
		return this.text.getWeekNumberLabel(week);
	}

	/**
	 * Localized "+N more" chip shown when a day cell holds more events than it can render.
	 * @param count - How many events are hidden
	 * @returns Localized overflow label
	 */
	getMoreEventsLabel(count: number): string {
		return this.text.getMoreEventsLabel(count);
	}

	/**
	 * Localized event count of a year-view month card, used both as visible text and inside
	 * the card's accessible name.
	 * @param count - How many events the month holds
	 * @returns Localized count label
	 */
	getEventCountLabel(count: number): string {
		return this.text.getEventCountLabel(count);
	}

	/**
	 * Events a month cell holds but does not draw — the ones the "+N more" chip stands for.
	 * @param day - The day whose cell overflowed
	 * @returns The events past the third, in the caller's own order
	 */
	getHiddenEvents(day: CalendarDay<T>): CalendarEvent<T>[] {
		return this.text.getHiddenEvents(day);
	}

	/**
	 * One event as one line: its title and, when it has one, its hour — the same two pieces
	 * the chip shows, in the order it shows them.
	 *
	 * This is what the overflow tooltip announces. Where the truncation is *measured* and
	 * what is *shown* are two different questions: the measurement stays on the title,
	 * because that is the only box that clips, but the answer has to be the whole row —
	 * the hour is exactly what a narrow cell squeezes away from the title beside it. An
	 * all-day event has no hour, so its line is the title alone and no separator is left
	 * dangling behind it.
	 *
	 * The week and day views get the same line even though their chips print no hour: the
	 * ruler states the time by position, but the tooltip is read on its own and two events
	 * that share a title are told apart by nothing else.
	 *
	 * @param event - The event the chip stands for
	 * @param date - The day the chip is drawn in, which decides whether the hour is this day's
	 * @returns The event's row as one line
	 */
	getEventTooltip(event: CalendarEvent<T>, date: Date): string {
		return this.text.getEventTooltip(event, date);
	}

	/**
	 * The whole day, one event per line, as the "+N more" chip's hover text.
	 *
	 * The chip said how many events were missing and never which, so the only way to find out
	 * was to open the day. Google Calendar answers the same question with a popover listing
	 * the rest; a tooltip is the modest version of that — it tells the reader what is behind
	 * the chip without inventing an overlay, a focus trap and a dismissal contract this
	 * component does not otherwise have.
	 *
	 * It lists **every** event of the day, not only the hidden ones: reading a list of the
	 * leftovers means adding it to the three chips above by eye to know what the day holds,
	 * and the point of hovering the chip is to see the day at a glance. The three already on
	 * screen cost one line each and keep the caller's own order.
	 *
	 * It is a plain `[hubTooltip]`, not the overflow one: the chip is a short label that
	 * always fits, so a tooltip that speaks only while its host is truncated would never
	 * speak at all. The line breaks survive because the chip asks for a pre-line white space,
	 * which the directive forwards onto the bubble.
	 *
	 * @param day - The day whose cell overflowed
	 * @returns One line per event of the day
	 */
	getDayEventsTooltip(day: CalendarDay<T>): string {
		return this.text.getDayEventsTooltip(day);
	}

	/**
	 * Accessible name of the "+N more" chip: the count it shows plus the same day the tooltip
	 * lists, because a tooltip is a pointer affordance and the chip is not focusable. The
	 * lines are joined with a comma rather than a newline — an accessible name is read as one
	 * string, and a stray line break in it is announced as nothing at all.
	 * @param day - The day whose cell overflowed
	 * @returns Localized count followed by the day's events
	 */
	getDayEventsLabel(day: CalendarDay<T>): string {
		return this.text.getDayEventsLabel(day);
	}

	// =========================================================================
	// PUBLIC METHODS - EVENT PLACEMENT
	// =========================================================================

	/**
	 * All-day events of a day. The week and day views draw these in the strip above the
	 * hour grid instead of beside the ruler: an event without hours cannot be placed
	 * against one, and its position in that row is what says so — which is why the chip
	 * needs no badge, no icon and no tooltip of its own.
	 * @param day - The day whose events are being placed
	 * @returns The day's all-day events, in the caller's own order
	 */
	getAllDayEvents(day: CalendarDay<T>): CalendarEvent<T>[] {
		return day.events.filter((event) => !!event.allDay);
	}

	/**
	 * Timed events of a day — the complement of `getAllDayEvents`, and what the hour
	 * grid of the week and day views renders.
	 * @param day - The day whose events are being placed
	 * @returns The day's timed events, in the caller's own order
	 */
	getTimedEvents(day: CalendarDay<T>): CalendarEvent<T>[] {
		return day.events.filter((event) => !event.allDay);
	}

	/**
	 * Places the timed events of a day against the hour ruler of the week and day views.
	 *
	 * Vertically each event owns the band its own clock says it owns: the top follows the
	 * start, the height follows the duration. Horizontally the events that overlap in time
	 * share the width of the column, which is the only part of this that needs an algorithm.
	 *
	 * The one used here is the greedy column packing FullCalendar, Google Calendar and
	 * Outlook Web all build on:
	 *
	 * 1. events are cut to the part of them that falls inside the ruler and sorted by start,
	 *    longest first on a tie, so the long event takes the leftmost column and the short
	 *    ones stack to its right rather than the other way round;
	 * 2. they are grouped into clusters of events transitively connected by overlap, so a
	 *    pair at 09:00 never narrows an unrelated event at 17:00;
	 * 3. inside a cluster each event takes the first column already free at its start time,
	 *    opening a new one only when every existing column is still busy;
	 * 4. every event of the cluster is then `1 / columns` wide, at `column / columns` from
	 *    the left.
	 *
	 * Two refinements those calendars add are deliberately left out. FullCalendar lets an
	 * event grow rightwards into columns nothing occupies while it runs, which buys width at
	 * the price of neighbours of unequal width for no reason a reader can see. And it offsets
	 * the bands so each one shows through the next (`slotEventOverlap`), a hint that pays off
	 * only once the columns are too narrow to read; without it every band keeps a whole edge
	 * of its own, which is the more honest of the two pictures. Both stay available later
	 * without changing this contract, since they only move `left`/`right`.
	 *
	 * @param day - The day whose events are being placed
	 * @returns One placement per drawable event, in start order
	 */
	getTimedEventPlacements(day: CalendarDay<T>): CalendarEventPlacement<T>[] {
		return placeTimedEvents(day, this.mergedConfig());
	}

	/**
	 * Start time printed in front of a timed event in the month grid, where there is no
	 * room for an all-day strip and the contrast has to be made the other way round: the
	 * timed event states its hour, the all-day one has none to state.
	 *
	 * Empty for an all-day event, and for a day a multi-day event merely spans — printing
	 * the start time there would name an hour of a different day.
	 * @param event - The event being drawn
	 * @param date - The day cell drawing it
	 * @returns The localized start time, or an empty string when there is none to show
	 */
	getEventTime(event: CalendarEvent<T>, date: Date): string {
		return this.text.getEventTime(event, date);
	}

	// =========================================================================
	// PUBLIC METHODS - KEYBOARD NAVIGATION
	// =========================================================================

	/**
	 * Keyboard handler for month-view day cells, implementing the WAI-ARIA grid
	 * navigation model with a roving tabindex. The selected day is the single
	 * tabbable cell, so selection follows keyboard focus (matching the existing
	 * header navigation, where previous/next also move `selectedDate`):
	 * - Arrow keys move by one day (left/right) or one week (up/down)
	 * - Home/End jump to the start/end of the focused week
	 * - PageUp/PageDown move to the same day in the previous/next month
	 * - Enter/Space activate the day (same behavior as clicking it)
	 *
	 * Crossing a month boundary re-renders the grid on the new month, emits
	 * `dateChange` (mirroring the header previous/next buttons) and restores
	 * DOM focus on the target cell after the re-render.
	 * @param e - The keyboard event
	 * @param day - The day cell that received the key
	 */
	onGridKeydown(e: KeyboardEvent, day: CalendarDay<T>): void {
		// Ignore keys bubbling up from interactive children (e.g. event chips).
		if (e.target !== e.currentTarget) {
			return;
		}

		if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			this.onDayClick(day);
			return;
		}

		const target = gridKeyTarget(e.key, day.date, this.firstDayOfWeek());
		if (target) {
			e.preventDefault();
			this.moveFocusTo(target);
		}
	}

	/**
	 * Keyboard handler for event chips: Enter/Space emit `eventClick`,
	 * mirroring the chip's click behavior. Propagation stops so the
	 * containing day cell is not activated as well.
	 * @param event - The calendar event represented by the chip
	 * @param e - The keyboard event
	 */
	onEventKeydown(event: CalendarEvent<T>, e: KeyboardEvent): void {
		if (e.key !== 'Enter' && e.key !== ' ') {
			return;
		}

		e.preventDefault();
		e.stopPropagation();
		this.eventClick.emit(event);
	}

	/**
	 * Keyboard handler for year-view month cards: Enter/Space open the month
	 * in month view, mirroring the card's click behavior.
	 * @param monthDate - The first day of the represented month
	 * @param e - The keyboard event
	 */
	onMonthKeydown(monthDate: Date, e: KeyboardEvent): void {
		if (e.key !== 'Enter' && e.key !== ' ') {
			return;
		}

		e.preventDefault();
		this.onMonthClick(monthDate);
	}

	// =========================================================================
	// PUBLIC METHODS - DRAG AND DROP (Native HTML5)
	// =========================================================================

	/**
	 * Handles the dragstart event when an event starts being dragged.
	 * @param event - The calendar event being dragged
	 * @param e - The drag event
	 */
	onDragStart(event: CalendarEvent<T>, e: DragEvent): void {
		if (!this.mergedConfig().dragAndDropEnabled) {
			e.preventDefault();
			return;
		}

		this.draggedEvent = event;

		if (e.dataTransfer) {
			e.dataTransfer.effectAllowed = 'move';
			e.dataTransfer.setData('text/plain', JSON.stringify(event));
		}
	}

	/**
	 * Handles the dragover event on a day cell.
	 * Must call preventDefault to allow dropping.
	 * @param e - The drag event
	 */
	onDragOver(e: DragEvent): void {
		if (this.draggedEvent) {
			e.preventDefault();
			if (e.dataTransfer) {
				e.dataTransfer.dropEffect = 'move';
			}
		}
	}

	/**
	 * Handles the dragenter event on a day cell.
	 * Adds visual feedback for the drop target.
	 * @param e - The drag event
	 */
	onDragEnter(e: DragEvent): void {
		if (this.draggedEvent) {
			const target = e.currentTarget as HTMLElement;
			target.classList.add('hub-calendar__day--drag-over');
		}
	}

	/**
	 * Handles the dragleave event on a day cell.
	 * Removes visual feedback when leaving the drop target.
	 * @param e - The drag event
	 */
	onDragLeave(e: DragEvent): void {
		const target = e.currentTarget as HTMLElement;
		target.classList.remove('hub-calendar__day--drag-over');
	}

	/**
	 * Handles the drop event when an event is dropped on a day.
	 * Emits the eventDrop event with the event and new date.
	 * @param day - The day where the event was dropped
	 * @param e - The drag event
	 */
	onDrop(day: CalendarDay<T>, e: DragEvent): void {
		e.preventDefault();

		const target = e.currentTarget as HTMLElement;
		target.classList.remove('hub-calendar__day--drag-over');

		if (this.draggedEvent) {
			const previousDate = new Date(this.draggedEvent.start);
			const newDate = new Date(day.date);

			this.eventDrop.emit({
				event: this.draggedEvent,
				newDate,
				previousDate
			});

			this.draggedEvent = null;
		}
	}

	/**
	 * Handles the dragend event when dragging ends.
	 * Cleans up the dragged event state.
	 * @param e - The drag event
	 */
	onDragEnd(e: DragEvent): void {
		this.draggedEvent = null;

		// Remove any lingering drag-over classes. Scoped to this calendar's host
		// element (instead of the global `document`) so it is SSR-safe and never
		// touches other calendar instances on the page.
		const dropZones = this.elementRef.nativeElement.querySelectorAll('.hub-calendar__day--drag-over');
		dropZones.forEach((zone) => zone.classList.remove('hub-calendar__day--drag-over'));
	}

	// =========================================================================
	// PUBLIC METHODS - STYLING
	// =========================================================================

	/**
	 * Gets the CSS class(es) for an event.
	 * Resolves both eventClass input and event-specific cssClass.
	 * @param event - The event to get classes for
	 * @returns Space-separated class string
	 */
	getEventClass(event: CalendarEvent<T>): string {
		return eventClassOf(event, this.eventClass());
	}

	// =========================================================================
	// PRIVATE METHODS - TRANSLATION
	// =========================================================================

	/**
	 * Gets a translation for the given key.
	 * Uses HubTranslationService if available, falls back to CALENDAR_I18N.
	 * @param key - The translation key (e.g., 'weekdays', 'months')
	 * @returns The translated value
	 */
	private getTranslation(key: string): any {
		this.translationSnapshot();
		return calendarTranslation(this.translationSvc, this.locale(), key);
	}

	// =========================================================================
	// PRIVATE METHODS - UTILITIES
	// =========================================================================

	/**
	 * Moves the keyboard focus — and the selection, which follows it — to the
	 * given date. Emits `dateChange` when the visible month changes (mirroring
	 * the header previous/next buttons) and restores DOM focus on the target
	 * cell after the grid re-renders.
	 * @param target - The date to focus
	 */
	private moveFocusTo(target: Date): void {
		const current = this.selectedDate();
		const monthChanged = target.getMonth() !== current.getMonth() || target.getFullYear() !== current.getFullYear();

		this.selectedDate.set(target);

		if (monthChanged) {
			this.dateChange.emit(target);
		}

		this.focusSelectedDayCell();
	}

	/**
	 * Focuses the single tabbable day cell (the roving-tabindex stop) after the
	 * next render, so keyboard focus survives grid re-renders and month changes.
	 * `afterNextRender` never runs on the server, keeping this SSR-safe.
	 */
	private focusSelectedDayCell(): void {
		afterNextRender(
			() => {
				this.elementRef.nativeElement.querySelector<HTMLElement>('.hub-calendar__day[tabindex="0"]')?.focus();
			},
			{ injector: this.injector }
		);
	}
}
