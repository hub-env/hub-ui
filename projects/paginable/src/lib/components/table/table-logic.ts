import { TableBreakpoint } from '../../constants/breakpoints';

/**
 * What a table decides about its columns, order, pages and selection, whoever draws it.
 */
import { SelectionTypes } from '../../enums/selection-types';
import type { PaginableActionButtonShape } from '../../interfaces/paginable-action-button.shape';
import type { PaginableTableHeaderShape } from '../../interfaces/paginable-table-header.shape';
import type { PaginableTableOrdination } from '../../interfaces/paginable-table-ordination';
import type { TableRow } from '../../interfaces/table-row';
import { actionClasses } from '../../utils/action-classes';

/** A column, whatever types its texts and buttons have. */
type Header = PaginableTableHeaderShape<any, any, any, any>;
/** A button, whatever type its texts have. */
type Button = PaginableActionButtonShape<any, any>;

/** Turns the columns written as a name into definitions, and dresses the columns that only hold buttons. */
export function fixTableHeaders<H extends Header>(headers: ReadonlyArray<H | string>): H[] {
	const fixed = headers.map((header) => (typeof header === 'string' ? ({ title: header, property: header } as H) : header));
	for (const header of fixed) {
		if (header.constructor.name === 'Object' && header.buttons && !header.property) {
			Object.assign(header, { wrapping: 'nowrap', onlyButtons: true, align: 'end' }, header);
		}
	}
	return fixed;
}

/**
 * Whether a column is part of the count right now. One whose visibility arrives later is left out
 * until it is known.
 *
 * @param header The column.
 * @param isStream Tells a stream apart from a plain answer.
 */
export function isColumnCounted(header: Header, isStream: (value: unknown) => boolean): boolean {
	if (typeof header.hidden !== 'function') {
		return !header.hidden;
	}
	const result: unknown = header.hidden();
	return result instanceof Promise || isStream(result) ? false : !result;
}

/** Properties the search box scans: the ones that show a value. */
export function searchableKeys(headers: ReadonlyArray<Header>): string[] {
	return headers
		.filter((header) => header.property && !header.onlyButtons && !header.buttons)
		.map((header) => header.property);
}

/**
 * Total of pages. An empty collection is one empty page, and `null` is left for a total nobody
 * knows.
 *
 * @param perPage Rows per page.
 * @param rows Rows left after filtering, when the table holds them all.
 * @param totalItems Total the application declares.
 */
export function tablePages(perPage: number | null, rows: number | null, totalItems: number | null): number | null {
	if (!perPage) {
		return null;
	}
	if (rows !== null) {
		return Math.max(1, Math.ceil(rows / perPage));
	}
	return totalItems != null ? Math.max(1, Math.ceil(totalItems / perPage)) : null;
}

/** The rows of one page. */
export function pageRows<Row>(rows: Row[], perPage: number | null, page: number | null): Row[] {
	const size = perPage || rows.length || 1;
	const start = (Math.max(1, page ?? 1) - 1) * size;
	return rows.slice(start, start + size);
}

/**
 * Where the page has to go after a change: back to the first when the query changed, to the first
 * when there is none and to the last when it fell beyond it.
 *
 * @param previous Query of the last pass, `null` on the first one.
 * @param query Query of this pass.
 * @returns The page to set, or `null` to leave it.
 */
export function coherentPage(previous: string | null, query: string, page: number | null, pages: number | null): number | null {
	if (previous !== null && previous !== query) {
		return page !== 1 ? 1 : null;
	}
	if (page == null) {
		return 1;
	}
	return pages != null && pages >= 1 && page > pages ? pages : null;
}

/** The order after asking to sort by a column: ascending first, then the other way round. */
export function nextOrdination(current: PaginableTableOrdination | undefined, property: string): PaginableTableOrdination {
	if (!current || current.property !== property) {
		return { property, direction: 'ASC' };
	}
	return { property, direction: current.direction === 'ASC' ? 'DESC' : 'ASC' };
}

/** Class of the sort icon of a column. */
export function sortIconClass(
	ordination: PaginableTableOrdination | undefined,
	property: string
): 'hub-table__icon--sort' | 'hub-table__icon--sort-up' | 'hub-table__icon--sort-down' {
	if (ordination?.property !== property) {
		return 'hub-table__icon--sort';
	}
	return ordination!.direction.toUpperCase() === 'ASC' ? 'hub-table__icon--sort-up' : 'hub-table__icon--sort-down';
}

/** The `aria-sort` of a column, or `null` when it cannot be sorted. */
export function ariaSort(
	header: Header,
	ordination: PaginableTableOrdination | undefined
): 'ascending' | 'descending' | 'none' | null {
	if (!header.sortable) {
		return null;
	}
	if (ordination?.property !== header.property) {
		return 'none';
	}
	return ordination!.direction?.toUpperCase() === 'DESC' ? 'descending' : 'ascending';
}

/** Name of a column in the label of a control: its title when it is text, or else its property. */
export function headerName(header: Header, title: unknown): string {
	return typeof title === 'string' && title.length ? title : header.property;
}

/** The two ways to sort a column. The arrow is written first so it survives when the closed select is cut short. */
export const TABLE_SORT_DIRECTIONS = [
	{ value: 'ASC', arrow: '↑', label: 'ASCENDING' },
	{ value: 'DESC', arrow: '↓', label: 'DESCENDING' }
] as const;

/** The order in force as the sort select writes it, or `null` when it is not one the select offers. */
export function sortSelectValue(
	ordination: PaginableTableOrdination | undefined,
	headers: ReadonlyArray<Header>
): string | null {
	return ordination && headers.some(({ property }) => property === ordination.property)
		? `${ordination.property}:${ordination.direction?.toUpperCase() === 'DESC' ? 'DESC' : 'ASC'}`
		: null;
}

/** Reads `property:direction`. Split at the last colon because a property may hold one. */
export function sortSelectOrdination(value: string): PaginableTableOrdination | null {
	const colon = value.lastIndexOf(':');
	return colon > 0 ? { property: value.slice(0, colon), direction: value.slice(colon + 1) } : null;
}

/** A record as the table keeps it: folded and not selected. */
export function tableRow<T>(data: T): TableRow<T> {
	return { selected: false, collapsed: true, data };
}

/** What `selectable` says: `true` is one row. */
export function tableSelection(value: SelectionTypes | boolean | null | undefined): SelectionTypes | null {
	if (value === true) {
		return SelectionTypes.Single;
	}
	return value === false || value == null ? null : value;
}

/** The selection a form value holds: a list, or a single item. */
export function selectionValues(value: unknown): any[] {
	if (!value) {
		return [];
	}
	return Array.isArray(value) ? [...value] : [value];
}

/** What a row contributes to the selection: its data, or one property of it. */
export function selectionNeedle(row: TableRow<any>, bindValue: string | undefined): any {
	return bindValue ? (row.data as Record<string, any>)[bindValue] : row.data;
}

/** Decides whether two selection values are the same record. */
type Compare = ((a: any, b: any) => boolean) | undefined;

/**
 * Tells whether a selection holds each value it is asked about. Objects are compared by what they
 * hold. The selection is read once for all the questions, which is what keeps a long table quick:
 * going through all of it for every row makes a million comparisons out of a thousand rows.
 */
export function selectionReader(items: ReadonlyArray<any>, compare: Compare): (needle: unknown) => boolean {
	if (compare) {
		return (needle) => items.some((item) => compare(item, needle));
	}
	const held = new Set<unknown>(items);
	let contents: Set<string | undefined> | undefined;
	return (needle) => {
		if (held.has(needle)) return true;
		if (typeof needle !== 'object' || needle === null) return false;
		contents ??= new Set(items.map((item) => JSON.stringify(item)));
		return contents.has(JSON.stringify(needle));
	};
}

/** Position of a value in the selection. Without a comparator, objects are compared by reference. */
export function selectionIndex(items: ReadonlyArray<any>, needle: unknown, compare: Compare): number {
	return compare ? items.findIndex((item) => compare(item, needle)) : items.indexOf(needle);
}

/** How a selection is changed. */
export interface SelectionRules {
	/** Property of a record that is its value. */
	bindValue: string | undefined;
	/** Comparator of two values. */
	compare: Compare;
}

/** Ticks or unticks every row on screen, and gives the new selection. */
export function selectionWithRows(
	value: ReadonlyArray<any>,
	rows: ReadonlyArray<TableRow<any>>,
	selected: boolean,
	{ bindValue, compare }: SelectionRules
): any[] {
	const next = [...value];
	for (const row of rows) {
		const needle = selectionNeedle(row, bindValue);
		const index = selectionIndex(next, needle, compare);
		if (index > -1 && !selected) {
			next.splice(index, 1);
		} else if (index === -1 && selected) {
			next.push(needle);
		}
		row.selected = selected;
	}
	return next;
}

/** Ticks or unticks one row, and gives the new selection. In single mode the others are released. */
export function selectionToggled(
	value: ReadonlyArray<any>,
	rows: ReadonlyArray<TableRow<any>>,
	row: TableRow<any>,
	multiple: boolean,
	{ bindValue, compare }: SelectionRules
): any[] {
	const needle = selectionNeedle(row, bindValue);
	const index = selectionIndex(value, needle, compare);
	let next = [...value];
	if (index > -1) {
		next.splice(index, 1);
		row.selected = false;
	} else {
		next.push(needle);
		row.selected = true;
	}
	if (!multiple) {
		next = row.selected ? [needle] : [];
		rows.forEach((each) => (each.selected = selectionIndex(next, selectionNeedle(each, bindValue), compare) > -1));
	}
	return next;
}

/** Name of the form control of a column filter. */
export function filterName(header: Header): string {
	return header.filter?.key || header.property;
}

/** Whether a filter holds a value that narrows the collection. A range nobody set does not. */
export function isFilterSet(value: unknown): boolean {
	const isSet = (slot: unknown) => slot !== null && slot !== undefined && slot !== '';
	return Array.isArray(value) ? value.some(isSet) : isSet(value);
}

/** The batch actions, with the looks a menu has when it says none. */
export function withDropdownDefaults<A>(actions: ReadonlyArray<A>): A[] {
	return actions.map((item) =>
		(item as { buttons?: unknown }).buttons ? { fill: null, position: 'start', color: 'light', ...item } : item
	);
}

/** Classes of a batch action, with the default one when it declares no variant of the table. */
export function batchActionClasses(button: Button): string[] {
	return actionClasses(button.classlist, 'hub-table__', 'hub-table__batch-actions-btn--default');
}

/** Classes of a row action: its variant and whatever it declares. */
export function rowActionClasses(button: Button): string[] {
	const classes = [`hub-table__cell-btn--${button.variant ?? 'default'}`];
	if (button.classlist) {
		classes.push(...(Array.isArray(button.classlist) ? button.classlist : [button.classlist]));
	}
	return classes;
}

/** The colour word an action paints with, or `null` for the plain bordered button. */
export function actionColor(button: Button): string | null {
	return (button.variant ?? 'default') === 'default' ? null : (button.color ?? 'neutral');
}

/**
 * The class that makes the table scroll sideways inside its box under a breakpoint. `xs` has no
 * width under it, so it adds none.
 */
export function responsiveClassName(breakpoint: string | null | undefined): string | null {
	const known = Object.values(TableBreakpoint) as string[];
	return breakpoint && breakpoint !== TableBreakpoint.ExtraSmall && known.includes(breakpoint)
		? `hub-table__responsive-${breakpoint}`
		: null;
}

/** The value and text of one option of a dropdown filter. A plain value is both. */
export function filterOption(
	option: any,
	{ bindValue, bindLabel }: { bindValue?: string; bindLabel?: string }
): { value: any; label: any } {
	return option !== null && typeof option === 'object'
		? { value: option[bindValue || 'id'], label: option[bindLabel || 'name'] }
		: { value: option, label: option };
}
