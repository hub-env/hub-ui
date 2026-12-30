import type { HubDatepickerGranularity } from '../../interfaces/datepicker.interface';
import { focusCellOf, type GridKeyEvent } from './datepicker-engine';
import { decadeStart } from './datepicker-view';
import { compareAt, startOfUnit, unitOutOfBounds } from './time-utils';

/** A cell of the month / year grid, enriched with its selection and range state. */
export interface PeriodCell {
	/** First instant of the period this cell represents. */
	date: Date;
	/** Localized label (month name, or the year number). */
	label: string;
	/** Whether the period contains today. */
	current: boolean;
	/** Whether the year falls outside the decade being shown (the two padding cells). */
	outside: boolean;
	disabled: boolean;
	selected: boolean;
	rangeStart: boolean;
	rangeEnd: boolean;
	inRange: boolean;
	focused: boolean;
}

/** The unit of a period grid. */
export type PeriodUnit = Extract<HubDatepickerGranularity, 'year' | 'month'>;

/** What a period grid paints from. */
export interface PeriodGridView {
	readonly granularity: PeriodUnit;
	/** Any date of the year, or of the decade, on show. */
	readonly viewDate: Date;
	readonly focusedDate: Date;
	readonly selectionStart: Date | null;
	readonly selectionEnd: Date | null;
	readonly range: boolean;
	readonly locale: string;
	readonly min: Date | null;
	readonly max: Date | null;
}

/** Who wants to know about the keys of a period grid. */
export interface PeriodGridActions {
	pick(date: Date): void;
	focusMove(date: Date): void;
	dismiss(): void;
}

/**
 * Twelve months, or a decade with a padding year at each end. That fills the same 3×4 layout and
 * leaves the decades next to it one click away, as the day grid does with the months.
 */
const CELLS = 12;

/** First period of the page on show: January for months, the padding year for years. */
export function periodPageStart(granularity: PeriodUnit, viewDate: Date): Date {
	const year = viewDate.getFullYear();

	return granularity === 'month' ? new Date(year, 0, 1) : new Date(decadeStart(year) - 1, 0, 1);
}

/** The twelve cells of the page on show. */
export function periodCells(view: PeriodGridView): PeriodCell[] {
	const { granularity, selectionStart, selectionEnd, range, min, max } = view;
	const first = periodPageStart(granularity, view.viewDate).getFullYear();
	const decade = decadeStart(view.viewDate.getFullYear());
	const monthNames = new Intl.DateTimeFormat(view.locale, { month: 'short' });
	const against = (date: Date, other: Date | null) => (other ? compareAt(date, other, granularity) : NaN);
	const today = new Date();

	return Array.from({ length: CELLS }, (_, index) => {
		const date = granularity === 'month' ? new Date(first, index, 1) : new Date(first + index, 0, 1);
		const year = date.getFullYear();
		const isStart = against(date, selectionStart) === 0;

		return {
			date,
			label: granularity === 'month' ? monthNames.format(date) : `${year}`,
			current: against(date, today) === 0,
			outside: granularity === 'year' && (year < decade || year > decade + 9),
			disabled: unitOutOfBounds(date, min, max, granularity),
			selected: !range && isStart,
			rangeStart: range && isStart,
			rangeEnd: range && against(date, selectionEnd) === 0,
			inRange: range && against(date, selectionStart) > 0 && against(date, selectionEnd) < 0,
			focused: against(date, view.focusedDate) === 0
		};
	});
}

/** The keyboard of a period grid: the one of the days, with units in place of days and a row of three. */
export function periodGridKey(
	event: GridKeyEvent,
	{ granularity, focusedDate }: Pick<PeriodGridView, 'granularity' | 'focusedDate'>,
	cells: readonly PeriodCell[],
	actions: PeriodGridActions
): void {
	const focused = startOfUnit(focusedDate, granularity);
	// The column is the one of the cell on the page: a page of years starts on a padding year, so the
	// number of the year does not say it.
	const column =
		Math.max(
			0,
			cells.findIndex((cell) => cell.focused)
		) % 3;
	const page = granularity === 'month' ? 12 : 10;
	const steps: Record<string, number> = {
		ArrowLeft: -1,
		ArrowRight: 1,
		ArrowUp: -3,
		ArrowDown: 3,
		Home: -column,
		End: 2 - column,
		PageUp: -page,
		PageDown: page
	};

	if (event.key === 'Escape') {
		event.preventDefault();
		actions.dismiss();
	} else if (event.key === 'Enter' || event.key === ' ') {
		event.preventDefault();
		const cell = cells.find((one) => one.focused);
		if (cell && !cell.disabled) actions.pick(cell.date);
	} else if (Object.hasOwn(steps, event.key)) {
		const step = steps[event.key];
		const next =
			granularity === 'month'
				? new Date(focused.getFullYear(), focused.getMonth() + step, 1)
				: new Date(focused.getFullYear() + step, 0, 1);

		event.preventDefault();
		actions.focusMove(next);
		focusCellOf(event.currentTarget, next);
	}
}
