import { getValue } from 'ng-hub-ui-utils';
import type { ListClickEvent } from '../../interfaces/item-click-event';
import { SelectionTypes } from '../../enums/selection-types';
import type { PaginableTableOptions } from '../../interfaces/paginable-table-options';

/** The options every list starts from, folded back in on every `options` assignment. */
export const DEFAULT_LIST_OPTIONS: PaginableTableOptions = {
	display: 'list',
	rtl: false,
	cursor: 'default',
	hoverableRows: false,
	striped: null,
	variant: null,
	searchable: false,
	collapsed: true
};

/** The selection mode a `selectable` value asks for: `true` is single and `false` is none. */
export function selectionMode(value: SelectionTypes | boolean | null | undefined): SelectionTypes | null {
	if (value === true) {
		return SelectionTypes.Single;
	}
	return value === false || value == null ? null : value;
}

/** How the rows of a list are read and ticked, whatever holds their state. */
export interface ListRows<Row> {
	/** The item behind a row. */
	data(row: Row): any;
	/** Whether the row is ticked. */
	selected(row: Row): boolean;
	/** Ticks or unticks the row, without telling anybody. */
	select(row: Row, selected: boolean): void;
	/** The rows nested under this one. */
	children(row: Row): ReadonlyArray<Row>;
}

/** Tick or untick every row under this one, however deep. */
export function setSubtree<Row>(rows: ListRows<Row>, list: ReadonlyArray<Row>, selected: boolean): void {
	for (const row of list) {
		rows.select(row, selected);
		setSubtree(rows, rows.children(row), selected);
	}
}

/**
 * Whether the rows were built from exactly these items, the same objects in the same order at every
 * level. A new array that holds them says nothing new, so the rows can stay as the person left them.
 */
export function holdsItems<Row>(
	rows: ListRows<Row>,
	list: ReadonlyArray<Row>,
	items: ReadonlyArray<any>,
	bindChildren: string
): boolean {
	return (
		list.length === items.length &&
		list.every((row, index) => {
			const item = items[index];
			/* A row is built from the item's own `data` when it has one. */
			const data = typeof item === 'object' && item !== null && 'data' in item ? item.data : item;
			return rows.data(row) === data && holdsItems(rows, rows.children(row), item?.[bindChildren] ?? [], bindChildren);
		})
	);
}

/** Every row under these that has no children of its own. */
function leavesOf<Row>(rows: ListRows<Row>, list: ReadonlyArray<Row>): Row[] {
	return list.flatMap((row) => {
		const children = rows.children(row);
		return children.length ? leavesOf(rows, children) : [row];
	});
}

/**
 * Whether a group holds some of its children but not all.
 *
 * The third state a checkbox has and a boolean does not. Without it, a building with one
 * room chosen looks exactly like a building with none.
 */
export function isPartiallySelectedRow<Row>(rows: ListRows<Row>, group: Row): boolean {
	const leaves = leavesOf(rows, rows.children(group));
	const chosen = leaves.filter((leaf) => rows.selected(leaf)).length;

	return chosen > 0 && chosen < leaves.length;
}

/** The value a row stands for: the item, or what `bindValue` reads from it. */
export function resolveRowValue(data: any, bindValue: string | undefined): any {
	return bindValue ? getValue(data, bindValue) : data;
}

/** The values of the ticked rows that have no children. */
export function collectSelectedValues<Row>(
	rows: ListRows<Row>,
	list: ReadonlyArray<Row>,
	bindValue: string | undefined
): Array<any> {
	return list.flatMap((row) => {
		const children = rows.children(row);

		// A group's own tick is the state of its children, not a value of its own: a
		// building is a heading and nobody books it. Only leaves travel.
		if (children.length) {
			return collectSelectedValues(rows, children, bindValue);
		}
		return rows.selected(row) ? [resolveRowValue(rows.data(row), bindValue)] : [];
	});
}

/** Whether two values are the same selection: identical, or objects with the same content. */
function isSameValue(a: any, b: any): boolean {
	if (a === b) {
		return true;
	}
	if (typeof a === 'object' && typeof b === 'object' && a !== null && b !== null) {
		return JSON.stringify(a) === JSON.stringify(b);
	}
	return false;
}

/** Ticks the rows whose value is among the selected ones, and unticks the rest. */
export function applySelection<Row>(
	rows: ListRows<Row>,
	list: ReadonlyArray<Row>,
	selectedValues: ReadonlyArray<any>,
	bindValue: string | undefined
): void {
	for (const row of list) {
		const value = resolveRowValue(rows.data(row), bindValue);
		rows.select(
			row,
			selectedValues.some((selected) => isSameValue(selected, value))
		);
		applySelection(rows, rows.children(row), selectedValues, bindValue);
	}
}

/** The selection as a list, whichever shape the mode publishes it in. */
export function asSelectionList(value: any): Array<any> {
	return Array.isArray(value) ? value : value == null ? [] : [value];
}

/** What a search needs to know to match an item. */
export interface ListSearch {
	/** The text typed. */
	term: string | null | undefined;
	/** Whether `options.searchable` is on. */
	searchable: boolean | undefined;
	/** The consumer's own predicate, which receives the term trimmed and lowercased. */
	searchFn: ((item: any, term: string) => boolean) | null | undefined;
	/** Property the default match reads. */
	bindLabel: string | undefined;
	/** Property that holds the children. */
	bindChildren: string;
}

/**
 * Whether an item survives the current search.
 *
 * A group survives when any of its descendants does: hiding a building because its name
 * does not contain the term would hide the room that does.
 */
export function matchesListSearch(item: any, search: ListSearch): boolean {
	const term = (search.term ?? '').trim().toLowerCase();

	if (!term || !search.searchable) {
		return true;
	}

	const inChildren = () => (item?.[search.bindChildren] ?? []).some((child: any) => matchesListSearch(child, search));

	if (search.searchFn) {
		return search.searchFn(item, term) || inChildren();
	}

	const label = search.bindLabel ? getValue(item, search.bindLabel) : item;
	const haystack = (label ?? item) == null ? '' : String(label ?? JSON.stringify(item));

	return haystack.toLowerCase().includes(term) || inChildren();
}

/** The positions of the current page within a collection of `total` rows. */
export function sliceRange(total: number, page: number, perPage: number): { start: number; end: number } {
	const size = Math.max(1, perPage || total || 1);
	const start = (Math.max(1, page || 1) - 1) * size;
	return { start, end: start + size };
}

/** How many pages a collection takes. */
export function pageCount(totalItems: number, perPage: number): number {
	return perPage && totalItems ? Math.ceil(totalItems / perPage) : 1;
}

/**
 * The steps the rows-per-page picker offers, with the page size in use always among them, or the
 * browser would draw a select with nothing chosen.
 */
export function perPageSteps(current: number, offered: ReadonlyArray<number>): number[] {
	if (!current || offered.includes(current)) return [...offered];
	return [...offered, current].sort((a, b) => a - b);
}

/** A stable key for a row: its bound value, its `id`, or else its position. */
export function listTrackKey(item: any, index: number, bindValue: string | undefined): string | number {
	if (!item) {
		return index;
	}

	if (bindValue) {
		const resolved = getValue(item, bindValue);
		if (resolved != null) {
			return resolved;
		}
	}

	if (item.id != null) {
		return item.id;
	}

	return index;
}

/**
 * Whether a row draws its nested collection. A row with children always does. A sortable row
 * whose children property is an empty array does too, so a dragged row can still be dropped
 * into it; a row with no children array at all is a leaf and never does.
 */
export function drawsNestedRows(children: unknown, sortable: boolean): boolean {
	return Array.isArray(children) && (children.length > 0 || sortable);
}

/** The name a screen reader gives to the control of a row, or `null` when the row has no label. */
export function selectionLabel(data: any, bindLabel: string): string | null {
	const label = getValue(data, bindLabel);
	return label == null ? null : String(label);
}

/** The class a consumer gives to a row. */
export function listRowClass<T>(rowClass: string | ((item: T) => string) | undefined, item: T): string {
	if (typeof rowClass === 'function') {
		return rowClass(item);
	}
	return typeof rowClass === 'string' ? rowClass : '';
}

/** What `clickFn` receives. */
export function listClickEvent<T>(
	row: { data: any; selected: any; collapsed: any; children: ReadonlyArray<any> },
	place: { depth: number; index: number; mouseEvent: MouseEvent },
	bindLabel: string
): ListClickEvent<T> {
	return {
		depth: place.depth,
		index: place.index,
		selected: row.selected,
		collapsed: row.collapsed,
		value: bindLabel ? getValue(row.data, bindLabel) : row.data,
		item: row.data as T,
		children: row.children.map((child) => child?.data),
		mouseEvent: place.mouseEvent
	};
}
