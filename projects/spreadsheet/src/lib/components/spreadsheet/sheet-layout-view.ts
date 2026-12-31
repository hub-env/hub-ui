/**
 * Which rows and columns a sheet draws: the outline folds, the filters, the bands of a grouping and
 * the window of a virtualised sheet.
 *
 * Every function names what it reads in its argument and reads nothing else, so a value is only
 * worked out again when one of those changes. A property that is read conditionally is read where
 * it is needed, never up front.
 */
import { HubGridWindow, gridWindow, growWindowToSpans } from 'ng-hub-ui-utils';
import { collapsedMembers, HubOutlineGroup, outlineGroups } from '../../models/outline-groups';
import { filteredOutRows, isFilterActive } from '../../models/row-filters';
import { HubSpreadsheetRowBand, rowBands } from '../../models/row-grouping';
import { SheetView } from './sheet-types';

/**
 * The height a row is assumed to have on the very first frame of a virtualised sheet, in pixels.
 *
 * Only ever used once: there is nothing to measure until something is drawn, and what is drawn
 * depends on the height. A rough number breaks that circle, and the measurement that follows
 * replaces it on the next frame. Being wrong costs a few rows too many or too few for one frame;
 * waiting for certainty costs drawing every row there is.
 */
const FIRST_PASS_ROW_HEIGHT = 32;

export function keysOf<TRow>(view: Pick<SheetView<TRow>, 'rowKey' | 'rows'>): string[] {
	const keyOf = view.rowKey;

	return view.rows.map((row) => keyOf(row));
}

/**
 * What each column is called on screen: its header, or the text it names when the column asks for it
 * to be translated. A key nobody has a text for is shown as it is, so the gap can be seen.
 */
export function headersOf<TRow>(view: Pick<SheetView<TRow>, 'columns'>, textOf: (key: string) => unknown): string[] {
	return view.columns.map(({ header, translate }) => {
		const text = translate ? textOf(header) : header;

		return typeof text === 'string' && text ? text : header;
	});
}

export function boundsOf<TRow>(view: Pick<SheetView<TRow>, 'rows' | 'columns'>): { rows: number; cols: number } {
	return { rows: view.rows.length, cols: view.columns.length };
}

/** The rows to draw: the frozen ones, then the window, or all of them when not virtualising. */
export function rowWindowOf<TRow>(
	view: Pick<
		SheetView<TRow>,
		| 'rows'
		| 'frozenRows'
		| 'virtual'
		| 'hiddenRows'
		| 'groupColumn'
		| 'rowHeight'
		| 'measuredRowHeight'
		| 'scrollTop'
		| 'viewportHeight'
		| 'spans'
	>
): HubGridWindow {
	const total = view.rows.length;
	const frozen = Math.min(view.frozenRows, total);

	if (!view.virtual || view.hiddenRows.size || view.groupColumn >= 0) {
		return { start: frozen, end: total - 1, before: 0, after: 0 };
	}

	// Nothing measured and nothing declared, which is only ever the first frame: a rough height
	// rather than the whole sheet. Drawing it whole once is exactly the cost virtualising is
	// here to avoid — ten thousand rows took a minute and a half of it — and the measurement
	// that follows lands on the real height before anybody sees the difference.
	const size = view.rowHeight || view.measuredRowHeight || FIRST_PASS_ROW_HEIGHT;

	const window = gridWindow({
		offset: view.scrollTop,
		viewport: view.viewportHeight,
		sizes: size,
		count: total,
		pinned: frozen
	});

	return growWindowToSpans(window, view.spans, 'row', size, { count: total, pinned: frozen });
}

/**
 * The columns to draw, the same way as the rows.
 *
 * Their widths are measured rather than declared, so the first render draws them all — there
 * is nothing to measure otherwise — and every render after that windows them with what the
 * first one learnt. A column the sheet has never drawn has no width, and one unknown width is
 * enough to fall back to drawing the lot: a window is only as honest as the sizes it is built
 * from.
 */
export function columnWindowOf<TRow>(
	view: Pick<
		SheetView<TRow>,
		| 'columns'
		| 'frozenColumns'
		| 'virtual'
		| 'hiddenColumns'
		| 'measuredColumnWidths'
		| 'scrollLeft'
		| 'viewportWidth'
		| 'spans'
	>
): HubGridWindow {
	const total = view.columns.length;
	const frozen = Math.min(view.frozenColumns, total);
	const everything: HubGridWindow = { start: frozen, end: total - 1, before: 0, after: 0 };

	if (!view.virtual || view.hiddenColumns.size) {
		return everything;
	}

	const widths = view.measuredColumnWidths;

	if (widths.length !== total || widths.some((width) => !(width > 0))) {
		return everything;
	}

	const window = gridWindow({
		offset: view.scrollLeft,
		viewport: view.viewportWidth,
		sizes: widths,
		pinned: frozen
	});

	return growWindowToSpans(window, view.spans, 'col', widths, { pinned: frozen });
}

/** The outline the columns' levels make: one group per run, at each level. */
export function columnGroupsOf<TRow>(view: Pick<SheetView<TRow>, 'columns'>): readonly HubOutlineGroup[] {
	return outlineGroups(
		view.columns.map((column) => column.level ?? 0),
		(index) => view.columns[index]?.key ?? String(index)
	);
}

/** The columns a folded group takes out, by index. */
export function hiddenColumnsOf<TRow>(
	view: Pick<SheetView<TRow>, 'columns' | 'columnGroups' | 'collapsedColumns'>
): ReadonlySet<number> {
	return new Set(
		collapsedMembers(
			view.columns.map((column) => column.level ?? 0),
			view.columnGroups,
			view.collapsedColumns
		)
	);
}

/** The outline the rows' levels make: one group per run, at each level. */
export function rowGroupsOf<TRow>(view: Pick<SheetView<TRow>, 'rows' | 'rowLevel' | 'keys'>): readonly HubOutlineGroup[] {
	return outlineGroups(
		view.rows.map((row) => view.rowLevel(row) ?? 0),
		(index) => view.keys[index]
	);
}

/** The rows a folded group or a filter takes out, by index. */
export function hiddenRowsOf<TRow>(
	view: Pick<SheetView<TRow>, 'rows' | 'rowLevel' | 'rowGroups' | 'collapsedRows' | 'filteredOut'>
): ReadonlySet<number> {
	const folded = collapsedMembers(
		view.rows.map((row) => view.rowLevel(row) ?? 0),
		view.rowGroups,
		view.collapsedRows
	);
	const filtered = view.filteredOut;

	return new Set(filtered.size ? [...folded, ...filtered] : folded);
}

/** The index of the column the rows are grouped by, or -1 when there is none or the key names no column. */
export function groupColumnOf<TRow>(view: Pick<SheetView<TRow>, 'groupBy' | 'columns'>): number {
	const key = view.groupBy;

	return key === null ? -1 : view.columns.findIndex((column) => column.key === key);
}

/** The figure columns a band sums, in order, leaving out the one the rows are grouped by. */
export function summedColumnsOf<TRow>(
	view: Pick<SheetView<TRow>, 'groupColumn' | 'hiddenColumns' | 'columns'>
): readonly number[] {
	const grouped = view.groupColumn;
	const hidden = view.hiddenColumns;

	return view.columns
		.map((column, index) => ({ column, index }))
		.filter(
			({ column, index }) =>
				(column.kind === 'number' || column.kind === 'currency') && index !== grouped && !hidden.has(index)
		)
		.map(({ index }) => index);
}

/** The bands to draw, keyed by the row each one sits above. */
export function bandsByRowOf<TRow>(
	view: Pick<SheetView<TRow>, 'groupColumn' | 'hiddenRows' | 'keys' | 'frozenRows' | 'rows' | 'grid' | 'summedColumns'>
): ReadonlyMap<number, HubSpreadsheetRowBand> {
	const groupCol = view.groupColumn;

	if (groupCol < 0) {
		return new Map();
	}

	const hidden = view.hiddenRows;
	const shown = view.keys.map((_, index) => index).filter((index) => !hidden.has(index));
	const frozen = Math.min(view.frozenRows, view.rows.length);

	return new Map(
		rowBands(shown, view.grid, groupCol, view.summedColumns)
			.filter((band) => band.first >= frozen)
			.map((band) => [band.first, band])
	);
}

/**
 * How many drawn columns a band's label takes: everything before the first figure column, so the
 * value has room to read and the sums land under the columns they add up.
 */
export function bandLabelSpanOf<TRow>(view: Pick<SheetView<TRow>, 'summedColumns' | 'drawnColumns'>): number {
	const sums = new Set(view.summedColumns);
	const first = view.drawnColumns.findIndex((index) => sums.has(index));

	return first > 0 ? first : 1;
}

/** Whether any filterable column has a filter that asks for something. */
export function filteringOf<TRow>(view: Pick<SheetView<TRow>, 'columns' | 'filters'>): boolean {
	return view.columns.some((column) => column.filterable && isFilterActive(view.filters[column.key]));
}

/** The rows the filters take off the screen, by their place in the data. */
export function filteredOutOf<TRow>(
	view: Pick<SheetView<TRow>, 'filtering' | 'keptRows' | 'keys' | 'grid' | 'columns' | 'filters'>
): ReadonlySet<number> {
	if (!view.filtering) {
		return new Set<number>();
	}

	const kept = view.keptRows;
	const keys = view.keys;

	return new Set(filteredOutRows(view.grid, view.columns, view.filters, (row) => kept.has(keys[row])));
}

/**
 * The rows a filter leaves on screen, in order.
 *
 * The space the keyboard, a paste and a fill count in while a filter is on: the row below is the
 * next one shown, never one the reader cannot see.
 */
export function shownRowsOf<TRow>(view: Pick<SheetView<TRow>, 'filteredOut' | 'keys'>): readonly number[] {
	const hidden = view.filteredOut;

	return view.keys.map((_, index) => index).filter((index) => !hidden.has(index));
}

/** Every index that falls inside one of the groups, so the run can be tinted while it is out. */
export function groupedOf(groups: readonly HubOutlineGroup[]): ReadonlySet<number> {
	const grouped = new Set<number>();

	for (const group of groups) {
		for (let index = group.start; index <= group.end; index++) {
			grouped.add(index);
		}
	}

	return grouped;
}

/** The last row of the sheet that is not folded away, or -1 when there is none. */
export function lastDrawnRowOf<TRow>(view: Pick<SheetView<TRow>, 'hiddenRows' | 'rows'>): number {
	const hidden = view.hiddenRows;

	for (let row = view.rows.length - 1; row >= 0; row--) {
		if (!hidden.has(row)) {
			return row;
		}
	}

	return -1;
}

/** The indices in the document along one axis: the frozen ones, then the window, the hidden ones out. */
function drawnOf(frozen: number, window: HubGridWindow, hidden: ReadonlySet<number>): number[] {
	const drawn: number[] = [];

	for (let index = 0; index < frozen; index++) {
		if (!hidden.has(index)) {
			drawn.push(index);
		}
	}

	for (let index = window.start; index <= window.end; index++) {
		if (!hidden.has(index)) {
			drawn.push(index);
		}
	}

	return drawn;
}

/** The column indices in the document: frozen ones first, folded ones out. */
export function drawnColumnsOf<TRow>(
	view: Pick<SheetView<TRow>, 'columns' | 'frozenColumns' | 'columnWindow' | 'hiddenColumns'>
): number[] {
	return drawnOf(Math.min(view.frozenColumns, view.columns.length), view.columnWindow, view.hiddenColumns);
}

/** The row indices in the document: frozen ones first, folded ones out. */
export function drawnRowsOf<TRow>(view: Pick<SheetView<TRow>, 'rows' | 'frozenRows' | 'rowWindow' | 'hiddenRows'>): number[] {
	return drawnOf(Math.min(view.frozenRows, view.rows.length), view.rowWindow, view.hiddenRows);
}

/**
 * How many cells a row of the sheet actually holds, spacers included.
 *
 * What a spacer row has to span. The number of columns of the sheet would be wrong whenever they
 * are windowed — it counts the columns the sheet has, not the ones in the document — and a colspan
 * that overshoots stretches the table wider than its own header.
 */
export function drawnCellCountOf<TRow>(view: Pick<SheetView<TRow>, 'columnWindow' | 'drawnColumns'>): number {
	const window = view.columnWindow;

	return view.drawnColumns.length + (window.before > 0 ? 1 : 0) + (window.after > 0 ? 1 : 0);
}
