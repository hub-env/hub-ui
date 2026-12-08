import { displayValue, isTruthy } from '../columns/cell-values';
import { HubSpreadsheetCell, HubSpreadsheetColumn, HubSpreadsheetValue } from './spreadsheet.types';

/**
 * Which rows a set of column filters leaves on screen, worked out apart from the sheet so the rule
 * can be read and tested without one.
 *
 * A filter is a view: it never changes the rows the host passed, only which of them are drawn. The
 * sheet keeps talking about every row by its place in the host's data, so these functions answer in
 * those places too.
 */

/**
 * What a reader asked one column to show.
 *
 * Plain data, so a host can store it, put it in a URL or restore it, and each part is optional:
 * every part that is set has to hold for a row to stay.
 */
export interface HubSpreadsheetFilter {
	/**
	 * The values kept, for a column with a closed list or a yes/no one. `null` keeps the empty cells.
	 * An empty list keeps nothing; leaving it out keeps everything.
	 */
	readonly values?: readonly HubSpreadsheetValue[];
	/** Text the cell has to show somewhere, compared without regard to case. */
	readonly contains?: string;
	/** The lowest figure kept, inclusive. A cell with no figure fails a bound. */
	readonly min?: number | null;
	/** The highest figure kept, inclusive. */
	readonly max?: number | null;
}

/** The filters of a sheet, keyed by column `key`. */
export type HubSpreadsheetFilters = Readonly<Record<string, HubSpreadsheetFilter>>;

/** Whether a filter asks for anything; an empty one is the same as none. */
export function isFilterActive(filter: HubSpreadsheetFilter | null | undefined): boolean {
	return (
		!!filter &&
		(filter.values !== undefined ||
			!!filter.contains?.trim() ||
			typeof filter.min === 'number' ||
			typeof filter.max === 'number')
	);
}

/**
 * Whether a cell passes its column's filter.
 *
 * Text is matched against what the cell shows rather than what it stores: the reader types what
 * they read, and a list column storing codes shows labels. A yes/no cell is compared as `1` or `0`,
 * so an empty one counts as not ticked, the way its box draws it.
 */
export function cellMatchesFilter<TRow>(
	cell: HubSpreadsheetCell,
	column: HubSpreadsheetColumn<TRow>,
	filter: HubSpreadsheetFilter
): boolean {
	const shown = cell.text ?? displayValue(cell.value, column);

	if (filter.values !== undefined) {
		const value = column.kind === 'boolean' ? (isTruthy(cell.value) ? 1 : 0) : cell.value === '' ? null : cell.value;

		if (!filter.values.includes(value)) {
			return false;
		}
	}

	const needle = filter.contains?.trim().toLocaleLowerCase();

	if (needle && !shown.toLocaleLowerCase().includes(needle)) {
		return false;
	}

	if (typeof filter.min === 'number' || typeof filter.max === 'number') {
		// A formula cell stores its text and shows its figure, so the figure is read off what it shows.
		const figure = typeof cell.value === 'number' ? cell.value : shown.trim() === '' ? Number.NaN : Number(shown);

		if (!Number.isFinite(figure)) {
			return false;
		}

		if (
			(typeof filter.min === 'number' && figure < filter.min) ||
			(typeof filter.max === 'number' && figure > filter.max)
		) {
			return false;
		}
	}

	return true;
}

/**
 * The rows the filters take off the screen, by their place in the data.
 *
 * Only columns that declare `filterable` are read: a filter the reader has no header to see or
 * clear would hide rows for no reason they could find.
 *
 * @param cells Every cell, row by row, as the sheet works them out.
 * @param columns The sheet's columns, in the order of the cells.
 * @param filters The filters, keyed by column key.
 * @param kept Rows to show whatever the filters say, such as one the reader has just added.
 * @returns The hidden rows, in order.
 */
export function filteredOutRows<TRow>(
	cells: readonly (readonly HubSpreadsheetCell[])[],
	columns: readonly HubSpreadsheetColumn<TRow>[],
	filters: HubSpreadsheetFilters,
	kept: (row: number) => boolean = () => false
): number[] {
	const applied = columns
		.map((column, col) => ({ column, col, filter: filters[column.key] }))
		.filter(({ column, filter }) => column.filterable && isFilterActive(filter));

	if (!applied.length) {
		return [];
	}

	const hidden: number[] = [];

	cells.forEach((line, row) => {
		if (!kept(row) && !applied.every(({ column, col, filter }) => cellMatchesFilter(line[col], column, filter))) {
			hidden.push(row);
		}
	});

	return hidden;
}

/**
 * The filters with one column's replaced, or removed when the new one asks for nothing.
 *
 * Empty parts are dropped so the object a host reads back holds only what is in force, and a
 * filter that ends up empty takes its key with it.
 */
export function withFilter(
	filters: HubSpreadsheetFilters,
	key: string,
	filter: HubSpreadsheetFilter | null
): HubSpreadsheetFilters {
	const { [key]: _previous, ...rest } = filters;
	const clean: { -readonly [K in keyof HubSpreadsheetFilter]: HubSpreadsheetFilter[K] } = {};

	if (filter?.values !== undefined) {
		clean.values = filter.values;
	}

	if (filter?.contains?.trim()) {
		clean.contains = filter.contains;
	}

	if (typeof filter?.min === 'number') {
		clean.min = filter.min;
	}

	if (typeof filter?.max === 'number') {
		clean.max = filter.max;
	}

	return isFilterActive(clean) ? { ...rest, [key]: clean } : rest;
}

/**
 * A value list with one value ticked or unticked.
 *
 * Starts from every value when nothing was kept yet, which is how the list looks before the first
 * click, and goes back to no list at all once every value is ticked again.
 *
 * @param current The values the filter keeps now; undefined keeps all of them.
 * @param all Every value the column offers.
 * @param value The one the reader turned over.
 */
export function toggleFilterValue(
	current: readonly HubSpreadsheetValue[] | undefined,
	all: readonly HubSpreadsheetValue[],
	value: HubSpreadsheetValue
): readonly HubSpreadsheetValue[] | undefined {
	const base = current ?? all;
	const next = base.includes(value) ? base.filter((one) => one !== value) : [...base, value];

	return all.every((one) => next.includes(one)) ? undefined : all.filter((one) => next.includes(one));
}
