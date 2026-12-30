import type { HubDateRange } from '../../interfaces/datepicker.interface';
import { addMonths, isSameDay } from './date-utils';
import {
	type DatepickerCell,
	type DatepickerSelection,
	type DatepickerSettings,
	type DatepickerState,
	dayCells,
	onDayOf,
	panelUnit,
	readTyped,
	selectionErrors,
	shownTimes,
	typedHint
} from './datepicker-view';
import { clampToBounds, compareInstant, parseFlexible, startOfUnit } from './time-utils';
import { serializeValue } from './value-format';

/** What a key press needs to have, so that the events of any framework fit. */
export interface GridKeyEvent {
	readonly key: string;
	readonly shiftKey: boolean;
	readonly currentTarget: EventTarget | null;
	preventDefault(): void;
}

/** What the field gives its engine, and what it wants to know. */
export interface DatepickerHost {
	settings(): DatepickerSettings;
	state(): DatepickerState;
	/** Takes the changes. The next `state()` already has them. */
	remember(changes: Partial<DatepickerState>): void;
	/** Puts the calendar on the page, and takes it away. */
	showPanel(): void;
	hidePanel(): void;
	/** Identifier of the calendar, to move the focus inside it. */
	panelId(): string;
	publish(value: unknown): void;
	touched(): void;
	opened(): void;
	closed(): void;
	cleared(): void;
	/** Receives the first day of the month that has come into view. */
	viewChanged(date: Date): void;
}

/** A field with nothing chosen, looking at this month. */
export function emptyDatepicker(): DatepickerState {
	const now = new Date();
	const midnight = startOfUnit(now, 'day');

	return {
		start: null,
		end: null,
		startDraft: midnight,
		endDraft: midnight,
		viewDate: now,
		focusedDate: now,
		previewTarget: null,
		open: false,
		navView: null,
		text: null,
		parseError: null,
		committed: { start: null, end: null },
		focused: false
	};
}

/**
 * Reads a value that comes from outside.
 *
 * `day-time-range` cannot hold a span that crosses midnight, so the end goes onto the day of the
 * start with the time it had. Nobody is told: reading a value never writes it back.
 */
export function readValue(settings: DatepickerSettings, value: unknown): Partial<DatepickerState> {
	const { granularity, parse } = settings;
	const cut = (date: Date | null) => (date ? startOfUnit(date, granularity) : null);
	const range = settings.emitsRange ? ((value ?? {}) as HubDateRange<unknown>) : { start: value, end: null };
	const start = parseFlexible(range.start ?? null, parse);
	const given = settings.emitsRange ? parseFlexible(range.end ?? null, parse) : null;
	const end = settings.isDayTimeRange && start && given ? onDayOf(start, given) : given;
	const selection = { start: cut(start), end: cut(end) };

	return { ...selection, committed: selection, text: null, parseError: null, ...anchoredAt(start ?? new Date()) };
}

/** Points the view and the keyboard focus at a date. */
const anchoredAt = (date: Date) => ({ viewDate: date, focusedDate: date });

const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

/**
 * Moves the DOM focus to the cell of a date once the grid has been painted again, because until then
 * it may not be there.
 */
export function focusCellOf(grid: EventTarget | null, date: Date): void {
	const time = date.getTime();

	setTimeout(() => (grid as HTMLElement | null)?.querySelector<HTMLElement>(`[data-time="${time}"]`)?.focus(), 0);
}

/**
 * Everything a date field does: opens and moves the calendar, picks, reads what is typed and
 * publishes. The state, the painting and the overlay stay with the framework.
 */
export class DatepickerEngine {
	constructor(private readonly _host: DatepickerHost) {}

	/** Takes a value that comes from outside. */
	load(value: unknown): void {
		this._host.remember(readValue(this._host.settings(), value));
	}

	/** What is wrong with what the field holds. */
	errors(): Record<string, any> | null {
		return selectionErrors(this._host.settings(), this._host.state());
	}

	/* ----------------------------------------------------------------- typing */

	/** A click on an input that takes text opens the calendar but never closes it: it may be placing the caret. */
	inputClicked(): void {
		if (!this._host.settings().canType) {
			this.toggle();
		} else if (!this._host.state().open) {
			this.open();
		}
	}

	/** Keeps the typed text, and lets the calendar follow it while it already reads as a date. */
	type(text: string): void {
		const start = readTyped(this._host.settings(), text.trim())?.start;

		this._host.remember({ text, ...(start ? anchoredAt(start) : {}) });
	}

	/** Commits what was typed, unless the focus only moved into the calendar of the field. */
	inputBlurred(next: EventTarget | null): void {
		this._host.remember({ focused: false });

		if (!(next instanceof Element && next.closest('.hub-datepicker__overlay'))) {
			this.commit();
		}
	}

	/** Enter commits the text there is instead of sending the form around the field. */
	inputEntered(event: { preventDefault(): void }): void {
		if (this._host.state().text === null) {
			return;
		}

		event.preventDefault();

		if (this.commit()) {
			this.close();
		}
	}

	/**
	 * Turns the typed text into the selection and publishes it, as a pick does. Text that is not a date
	 * empties the value but stays on screen to be fixed, and is reported as an error: nothing is ever
	 * moved to another date.
	 *
	 * @returns `false` when the text cannot be read.
	 */
	commit(): boolean {
		const { text, start, end, parseError } = this._host.state();

		if (text === null) {
			return true;
		}

		if (!text.trim()) {
			this._host.remember({ start: null, end: null });

			if (start || end || parseError) {
				this._emit();
			}

			this._host.remember({ text: null });

			return true;
		}

		const settings = this._host.settings();
		const typed = readTyped(settings, text.trim());

		if (!typed) {
			const nothing = { start: null, end: null };

			this._host.remember({ ...nothing, committed: nothing, parseError: { text, format: typedHint(settings) } });
			this._host.publish(null);
			this._host.touched();

			return false;
		}

		this._host.remember({ ...typed, ...anchoredAt(typed.start ?? new Date()) });
		this._emit();

		return true;
	}

	/* ------------------------------------------------------------------ panel */

	open(): void {
		if (!this._host.settings().canOpen) {
			return;
		}

		this._host.remember({ ...anchoredAt(this._host.state().start ?? new Date()), navView: null, open: true });
		this._host.showPanel();
		this._host.opened();
	}

	/** Closes the calendar, which counts as having been in the field. */
	close(): void {
		if (!this._host.state().open) {
			return;
		}

		if (!this._host.state().focused) {
			this.commit();
		}

		this._dropHalfRange();
		this._host.remember({ open: false, navView: null });
		this._host.hidePanel();
		this._host.remember({ previewTarget: null });
		this._host.touched();
		this._host.closed();
	}

	toggle(): void {
		if (this._host.state().open) {
			this.close();
		} else {
			this.open();
		}
	}

	/** Moves the day grid by some months. */
	shiftMonth(months: number): void {
		const next = addMonths(this._host.state().viewDate, months);

		this._host.remember({ viewDate: next });
		this._tellView(next);
	}

	/** Moves the period grid by some pages: years for the months, decades for the years. */
	shiftPeriod(pages: number): void {
		const { viewDate, navView } = this._host.state();
		const years = panelUnit(this._host.settings(), navView) === 'month' ? pages : pages * 10;
		const next = new Date(viewDate.getFullYear() + years, viewDate.getMonth(), 1);

		this._host.remember({ viewDate: next });
		this._tellView(next);
	}

	/**
	 * Opens a grid of months or years from the title, to go far without paging there. The title that
	 * was clicked is gone then, so the focus goes to the grid instead of falling back to the page.
	 */
	showView(unit: 'month' | 'year'): void {
		this._host.remember({ navView: unit });
		this._focusPanelCell();
	}

	/**
	 * A pick in a period grid. When it is the grid of the panel it selects, and when it was opened to
	 * move around it goes down one level, towards the date that is being looked for.
	 */
	pickPeriod(date: Date): void {
		const { navView: browsing, focusedDate: focused } = this._host.state();
		const { min, max, isPeriod } = this._host.settings();

		if (!browsing) {
			this.selectPeriod(date);

			return;
		}

		const month = browsing === 'year' ? focused.getMonth() : date.getMonth();
		const daysInMonth = new Date(date.getFullYear(), month + 1, 0).getDate();
		const day = Math.min(focused.getDate(), daysInMonth);
		const target = clampToBounds(new Date(date.getFullYear(), month, day), min, max);

		this._host.remember(anchoredAt(target));
		this._tellView(target);
		// After a year there is still a month to choose, unless the panel is already one of months.
		this._host.remember({ navView: browsing === 'year' && !isPeriod ? 'month' : null });
		this._focusPanelCell();
	}

	/** Moves the view and the focus to today, without choosing it. */
	goToToday(): void {
		const today = new Date();

		this._host.remember({ navView: null, ...anchoredAt(today) });
		this._tellView(today);
	}

	clear(): void {
		this._host.remember({ start: null, end: null, previewTarget: null });
		this._emit();
		this._host.cleared();
	}

	/* -------------------------------------------------------------- selection */

	selectDay(cell: DatepickerCell): void {
		if (!cell.disabled) {
			this.selectPeriod(cell.date);
		}
	}

	selectPeriod(date: Date): void {
		this._host.remember({ focusedDate: date });
		this._select(date);
	}

	/**
	 * Measures a half-open range against the cell under the pointer. A disabled cell is skipped, so
	 * the band does not flicker while the pointer crosses one.
	 */
	preview(cell: DatepickerCell): void {
		if (!cell.disabled) {
			this._host.remember({ previewTarget: cell.date });
		}
	}

	clearPreview(): void {
		this._host.remember({ previewTarget: null });
	}

	/** Changes the time of an end. Nobody is told until there is a day for it. */
	changeTime(end: 'start' | 'end', next: Date): void {
		if (!this._host.state()[end]) {
			this._host.remember(end === 'start' ? { startDraft: next } : { endDraft: next });

			return;
		}

		this._host.remember({ [end]: next });
		this._putInOrder();
		this._emit();
	}

	/** The keyboard of the day grid. */
	gridKey(event: GridKeyEvent): void {
		const settings = this._host.settings();
		const state = this._host.state();
		const { focusedDate: focused, viewDate } = state;
		const weekday = (focused.getDay() - settings.firstDayOfWeek + 7) % 7;
		let next: Date;

		switch (event.key) {
			case 'ArrowLeft':
				next = addDays(focused, -1);
				break;
			case 'ArrowRight':
				next = addDays(focused, 1);
				break;
			case 'ArrowUp':
				next = addDays(focused, -7);
				break;
			case 'ArrowDown':
				next = addDays(focused, 7);
				break;
			case 'Home':
				next = addDays(focused, -weekday);
				break;
			case 'End':
				next = addDays(focused, 6 - weekday);
				break;
			case 'PageUp':
				next = addMonths(focused, event.shiftKey ? -12 : -1);
				break;
			case 'PageDown':
				next = addMonths(focused, event.shiftKey ? 12 : 1);
				break;
			case 'Enter':
			case ' ': {
				event.preventDefault();
				const cell = dayCells(settings, state).find((one) => isSameDay(one.date, focused));
				if (cell) this.selectDay(cell);
				return;
			}
			case 'Escape':
				event.preventDefault();
				this.close();
				return;
			default:
				return;
		}

		event.preventDefault();
		// The keyboard measures a half-open range too, so the arrows show the same band as the pointer.
		this._host.remember({ focusedDate: next, previewTarget: next });

		if (next.getMonth() !== viewDate.getMonth() || next.getFullYear() !== viewDate.getFullYear()) {
			this._host.remember({ viewDate: next });
			this._tellView(next);
		}

		focusCellOf(event.currentTarget, next);
	}

	/** Moves the focus of a period grid without choosing. */
	movePeriodFocus(date: Date): void {
		this._host.remember({ focusedDate: date });

		if (date.getFullYear() !== this._host.state().viewDate.getFullYear()) {
			this._host.remember({ viewDate: date });
			this._tellView(date);
		}
	}

	/* -------------------------------------------------------------- internals */

	/**
	 * Puts a picked day or period in the selection, with the time on screen. The two ends are ordered
	 * by instant, so 21:00 and 09:00 of the same day change places instead of staying as picked.
	 */
	private _select(picked: Date): void {
		const settings = this._host.settings();
		const { min, max, granularity, hasTime, closeOnSelect } = settings;
		const { start, end } = this._host.state();
		const times = shownTimes(settings, this._host.state());
		const compose = (time: Date): Date =>
			startOfUnit(clampToBounds(hasTime ? onDayOf(picked, time) : picked, min, max), granularity);

		// The two times are already on screen, so the day settles both ends. It never closes by itself,
		// because the times are the rest of the answer.
		if (settings.isDayTimeRange) {
			this._host.remember({ start: compose(times.start), end: compose(times.end) });
			this._putInOrder();
			this._emit();

			return;
		}

		if (!settings.isRange) {
			this._host.remember({ start: compose(times.start) });
			this._emit();

			if (closeOnSelect && !hasTime) {
				this.close();
			}

			return;
		}

		if (!start || end) {
			this._host.remember({ start: compose(times.start), end: null });
			this._emit();

			return;
		}

		this._host.remember({ end: compose(times.end) });
		this._putInOrder();
		this._emit();

		if (!hasTime) {
			this.close();
		}
	}

	/**
	 * Goes back to the last published range when the calendar closes with only one end picked. That
	 * pick was never published, so leaving it would show something the form does not have.
	 */
	private _dropHalfRange(): void {
		const { start, end, committed } = this._host.state();

		if (this._host.settings().emitsRange && start && !end) {
			this._host.remember(committed);
		}
	}

	private _putInOrder(): void {
		const { start, end } = this._host.state();

		if (start && end && compareInstant(start, end) > 0) {
			this._host.remember({ start: end, end: start });
		}
	}

	private _tellView(date: Date): void {
		this._host.viewChanged(new Date(date.getFullYear(), date.getMonth(), 1));
	}

	/** Focuses the current cell of the grid on show, once it has been painted. */
	private _focusPanelCell(): void {
		setTimeout(() => {
			document
				.getElementById(this._host.panelId())
				?.querySelector<HTMLElement>('.hub-datepicker__period-cell[tabindex="0"], .hub-datepicker__cell[tabindex="0"]')
				?.focus();
		}, 0);
	}

	/**
	 * Publishes the selection. A range with one end is not an answer yet, so the form keeps what it had
	 * until the other one is picked: telling it would wipe a complete value with the first click.
	 */
	private _emit(): void {
		this._host.remember({ text: null, parseError: null });

		const { emitsRange, granularity, valueFormat } = this._host.settings();
		const { start, end } = this._host.state();
		const written = (date: Date | null) => serializeValue(date, granularity, valueFormat);

		if (!emitsRange) {
			this._host.publish(written(start));

			return;
		}

		if (start && !end) {
			return;
		}

		const committed: DatepickerSelection = { start, end };

		this._host.remember({ committed });
		this._host.publish(start || end ? { start: written(start), end: written(end) } : null);
	}
}
