/**
 * What each cell, header and open row of a sheet shows, worked out from the settings and the state.
 *
 * As in the layout functions, every argument names what the function may read, and a property read
 * conditionally is only read where it is needed.
 */
import {
	HubGridCoords,
	HubGridRange,
	addGridRange,
	clampGridRange,
	clampGridSelection,
	coversRange,
	gridCellTabIndex,
	gridRangeBetween,
	isCovered,
	isWithinGridRange,
	isWithinGridSelection,
	spanAt
} from 'ng-hub-ui-utils';
import { appendLabel, displayValue, isTruthy, parseForColumn } from '../../columns/cell-values';
import { numberText } from '../../clipboard/clipboard-table';
import { HubSpreadsheetControlConfig } from '../../editors/editor-adapter.shapes';
import { FORMULA_ERRORS, formulaErrorText } from '../../formulas/formula-errors';
import { HubFormulaNameTarget, HubFormulaNames, normalizeFormulaNames } from '../../formulas/formula-names';
import { isFormula } from '../../formulas/formula-parser';
import { evaluateSheet } from '../../formulas/formula-sheet';
import {
	HubSpreadsheetCell,
	HubSpreadsheetColumn,
	HubSpreadsheetExpansionContext,
	HubSpreadsheetOption,
	HubSpreadsheetValue
} from '../../models/spreadsheet.types';
import type { HubSpreadsheetCellContext, HubSpreadsheetEditorContext, HubSpreadsheetHeaderContext } from './sheet-contexts';
import { isFrozenEdge } from './frozen-panes';
import { SheetAppendPart, SheetColumnParts, SheetView } from './sheet-types';

/** How a cell is addressed in the `states` and `errors` maps. */
export function cellKeyOf<TRow>(view: Pick<SheetView<TRow>, 'keys' | 'columns'>, row: number, col: number): string {
	return `${view.keys[row]}\t${view.columns[col].key}`;
}

/**
 * Whether a column is pinned.
 *
 * Answered from the setting alone, never from the measurement. A cell is taken out of the flow
 * because the caller asked for it; the measured offset only decides where it lands. Gating
 * the two on the same value would leave the pane unpinned for the frame before the first
 * measurement, and permanently unpinned anywhere the measurement does not run.
 */
export function isFrozenColumnOf<TRow>(view: Pick<SheetView<TRow>, 'frozenColumns' | 'bounds'>, col: number): boolean {
	return col < Math.min(view.frozenColumns, view.bounds.cols);
}

/** Whether a row is pinned. Same reasoning as {@link isFrozenColumnOf}. */
export function isFrozenRowOf<TRow>(view: Pick<SheetView<TRow>, 'frozenRows' | 'bounds'>, row: number): boolean {
	return row < Math.min(view.frozenRows, view.bounds.rows);
}

/** Where a frozen column sits, once measured; null until then, and the stylesheet pins it at zero. */
export function columnOffsetOf<TRow>(
	view: Pick<SheetView<TRow>, 'frozenColumns' | 'bounds' | 'columnOffsets'>,
	col: number
): number | null {
	return isFrozenColumnOf(view, col) ? (view.columnOffsets[col] ?? null) : null;
}

/** Where a frozen row sits, once measured. */
export function rowOffsetOf<TRow>(
	view: Pick<SheetView<TRow>, 'frozenRows' | 'bounds' | 'rowOffsets'>,
	row: number
): number | null {
	return isFrozenRowOf(view, row) ? (view.rowOffsets[row] ?? null) : null;
}

export function isColumnEdgeOf<TRow>(view: Pick<SheetView<TRow>, 'frozenColumns' | 'bounds'>, col: number): boolean {
	return isFrozenEdge(col, Math.min(view.frozenColumns, view.bounds.cols));
}

export function isRowEdgeOf<TRow>(view: Pick<SheetView<TRow>, 'frozenRows' | 'bounds'>, row: number): boolean {
	return isFrozenEdge(row, Math.min(view.frozenRows, view.bounds.rows));
}

/** Whether a cell is swallowed by a merge, and therefore not rendered. */
export function isHiddenCellOf<TRow>(view: Pick<SheetView<TRow>, 'spanMap'>, row: number, col: number): boolean {
	return isCovered(view.spanMap, { row, col });
}

/** How many rows a cell occupies; null leaves the attribute off. */
export function rowSpanOf<TRow>(view: Pick<SheetView<TRow>, 'spanMap'>, row: number, col: number): number | null {
	const span = spanAt(view.spanMap, { row, col });

	return span && span.rowSpan > 1 ? span.rowSpan : null;
}

/** How many columns a cell occupies; null leaves the attribute off. */
export function colSpanOf<TRow>(view: Pick<SheetView<TRow>, 'spanMap'>, row: number, col: number): number | null {
	const span = spanAt(view.spanMap, { row, col });

	return span && span.colSpan > 1 ? span.colSpan : null;
}

/**
 * Whether a cell reaches the trailing edge of the sheet, counting the columns it spans.
 *
 * Asked rather than guessed with `:last-child`. Once cells can be swallowed by a merge, the
 * last one drawn in a row is not the one in the last column — in a row where the rightmost
 * block is covered it is the cell before it, and that is the one that would lose its border.
 */
export function reachesEndOf<TRow>(view: Pick<SheetView<TRow>, 'spanMap' | 'bounds'>, row: number, col: number): boolean {
	const span = spanAt(view.spanMap, { row, col });

	return col + (span?.colSpan ?? 1) - 1 >= view.bounds.cols - 1;
}

/** Whether a row is the one open. */
export function isExpandedOf<TRow>(view: Pick<SheetView<TRow>, 'expandedRow' | 'keys'>, row: number): boolean {
	return view.expandedRow !== null && view.expandedRow === view.keys[row];
}

/**
 * Which bottom corner of the frame a cell sits in, if any.
 *
 * The frame is rounded, and a cell there is square: the cursor's outline and a selection's tint
 * stuck out past the curve. Such a cell takes the rounding itself. Only the last row that is drawn
 * and not followed by an open row reaches the bottom; the leading corner is the first column
 * drawn and the trailing one the column that reaches the end of the sheet.
 */
export function cornerOf<TRow>(
	view: Pick<SheetView<TRow>, 'spanMap' | 'lastDrawnRow' | 'expandedRow' | 'keys' | 'drawnColumns' | 'bounds'>,
	row: number,
	col: number
): 'start' | 'end' | 'both' | null {
	const span = spanAt(view.spanMap, { row, col });
	const last = view.lastDrawnRow;

	if (last < 0 || row + (span?.rowSpan ?? 1) - 1 !== last || isExpandedOf(view, last)) {
		return null;
	}

	const start = col === view.drawnColumns[0];
	const end = reachesEndOf(view, row, col);

	return start && end ? 'both' : start ? 'start' : end ? 'end' : null;
}

export function isActiveOf<TRow>(view: Pick<SheetView<TRow>, 'active'>, row: number, col: number): boolean {
	const active = view.active;

	return !!active && active.row === row && active.col === col;
}

export function isSelectedOf<TRow>(view: Pick<SheetView<TRow>, 'selection'>, row: number, col: number): boolean {
	return isWithinGridSelection({ row, col }, view.selection);
}

export function isPointedOf<TRow>(view: Pick<SheetView<TRow>, 'pointedRange'>, row: number, col: number): boolean {
	const range = view.pointedRange;

	return !!range && isWithinGridRange({ row, col }, range);
}

export function tabIndexOf<TRow>(
	view: Pick<SheetView<TRow>, 'filteredOut' | 'shownRows' | 'active'>,
	row: number,
	col: number
): number {
	// With no cursor the tab stop is the first cell, which a filter may have hidden.
	const fallback: HubGridCoords | null = view.filteredOut.size ? { row: view.shownRows[0] ?? 0, col: 0 } : null;

	return gridCellTabIndex({ row, col }, view.active ?? fallback, 'roving');
}

/**
 * What a cell shows: its own text when it gives one, otherwise whatever its column makes of
 * the value — an option's label, a mark for a yes, the value itself for everything else.
 */
export function displayOf<TRow>(cell: HubSpreadsheetCell, column: HubSpreadsheetColumn<TRow>): string {
	if (cell.text !== undefined && cell.text !== null) {
		return cell.text;
	}

	return displayValue(cell.value, column);
}

/**
 * Whether a cell is worked out from a formula rather than typed.
 *
 * Two ways to be one: the row holds the text of a formula, or the column declares one and every
 * cell of it answers with it. Only when the sheet reads formulas at all — with that off, a
 * leading `=` is just the character somebody typed, and marking it would be a lie.
 */
export function isFormulaCellOf<TRow>(
	view: Pick<SheetView<TRow>, 'formulas' | 'grid' | 'columns'>,
	row: number,
	col: number
): boolean {
	if (!view.formulas) {
		return false;
	}

	const cell = view.grid[row]?.[col];

	return !!cell && (isFormula(cell.value) || !!view.columns[col]?.formula);
}

/** Whether a cell is showing a formula that could not be worked out. */
export function hasFormulaErrorOf<TRow>(view: Pick<SheetView<TRow>, 'grid' | 'columns'>, row: number, col: number): boolean {
	const cell = view.grid[row]?.[col];

	const fromColumn = !!view.columns[col]?.formula;

	return !!cell && (isFormula(cell.value) || fromColumn) && FORMULA_ERRORS.includes(cell.text ?? '');
}

export function canEditOf<TRow>(
	view: Pick<SheetView<TRow>, 'formulas' | 'columns' | 'readonly' | 'grid'>,
	row: number,
	col: number
): boolean {
	// A column with a formula of its own has nothing to type into: the cell shows what the
	// column works out, and letting a reader replace it would lose the formula for that row
	// alone, which is the sort of thing nobody notices until the totals stop adding up.
	if (view.formulas && view.columns[col]?.formula) {
		return false;
	}

	return !view.readonly && !!view.grid[row]?.[col]?.editable;
}

/** Whether a column has something of the owner's to edit it with, asked by its alias. */
export function hasEditorOf<TRow>(view: Pick<SheetView<TRow>, 'columns'>, parts: SheetColumnParts<TRow>, col: number): boolean {
	return parts.hasEditor(view.columns[col]?.key);
}

/**
 * Whether a cell opens onto something rather than being typed into.
 *
 * A cell template says so — with a name for the whole column, or a function that answers per
 * row — and only the template does: the sheet draws nothing itself, but it has to know,
 * because it is what keeps `Enter` for the cell instead of opening an editor the cell has not
 * got.
 */
export function cellOpensOf<TRow>(
	view: Pick<SheetView<TRow>, 'columns' | 'rows'>,
	parts: SheetColumnParts<TRow>,
	row: number,
	col: number
): boolean {
	const action = parts.cellAction(view.columns[col]?.key);

	return typeof action === 'function' ? action(view.rows[row]) : !!action;
}

/**
 * What a cell should show to say it opens onto something, or null when it opens onto a field.
 *
 * Only drawn on the cell the reader is on. A caret down every row of a column would read as
 * content and make the sheet look like a form, and it is only ever the current cell that is
 * about to be opened.
 */
export function affordanceOf<TRow>(
	view: Pick<SheetView<TRow>, 'columns'>,
	parts: SheetColumnParts<TRow>,
	column: HubSpreadsheetColumn<TRow>,
	col: number
): 'list' | 'date' | null {
	if (column.kind === 'date') {
		return 'date';
	}

	// A column with a supplied editor counts as a list: that hook exists for pickers, and the
	// sheet cannot see inside the template to know which kind it is.
	return column.kind === 'select' || column.options?.length || hasEditorOf(view, parts, col) ? 'list' : null;
}

/**
 * Whether an end-aligned column keeps a lane for the caret of its list or date.
 *
 * The caret is drawn at the end of the cell, which is where an end-aligned value ends too, and
 * on hover it lay over the last characters ("19 %"). The cells and the header both stop short
 * of the lane, so the caret never covers a value and the column still reads in one line. Only
 * while the sheet can be edited, which is when the caret is drawn at all, and never for a
 * column whose every cell opens onto something, which has no caret to make room for.
 */
export function listedAtEndOf<TRow>(
	view: Pick<SheetView<TRow>, 'readonly' | 'columns'>,
	parts: SheetColumnParts<TRow>,
	column: HubSpreadsheetColumn<TRow>,
	col: number
): boolean {
	return (
		column.align === 'end' &&
		!view.readonly &&
		affordanceOf(view, parts, column, col) !== null &&
		typeof parts.cellAction(view.columns[col]?.key) !== 'string'
	);
}

/**
 * Whether the caret or calendar that opens a cell is drawn on it.
 *
 * Not on a cell that opens onto something instead: there the template draws the way in, and a
 * second target laid over it would open an editor the reader did not ask for. The keyboard and a
 * double click still open the editor.
 */
export function showsAffordanceOf<TRow>(
	view: Pick<SheetView<TRow>, 'formulas' | 'columns' | 'readonly' | 'grid' | 'rows'>,
	parts: SheetColumnParts<TRow>,
	row: number,
	col: number
): boolean {
	return (
		canEditOf(view, row, col) &&
		!cellOpensOf(view, parts, row, col) &&
		affordanceOf(view, parts, view.columns[col], col) !== null
	);
}

/**
 * Whether a cell the host draws keeps a lane at its end for the caret.
 *
 * The caret's hit area sits on top of whatever the template drew, so a button or a link at the
 * end of the cell was half under it and the other half opened the editor. The lane keeps the
 * template's content clear of it instead of leaving each host to guess how wide it is. Left to
 * the end-aligned case where the sheet draws the value itself, which already has one.
 */
export function leavesCaretLaneOf<TRow>(
	view: Pick<SheetView<TRow>, 'formulas' | 'columns' | 'readonly' | 'grid' | 'rows'>,
	parts: SheetColumnParts<TRow>,
	row: number,
	col: number
): boolean {
	return parts.hasCell(view.columns[col]?.key) && showsAffordanceOf(view, parts, row, col);
}

/**
 * Whether Alt and the down arrow open the appended list on this column: a text, number or
 * currency column the sheet draws itself. A date or a list keeps the key for its own picker, as
 * the key opens one thing per cell, and a column drawn by a template shows no append to open.
 */
export function opensAppendListOf<TRow>(
	view: Pick<SheetView<TRow>, 'columns'>,
	parts: SheetColumnParts<TRow>,
	col: number
): boolean {
	const column = view.columns[col];
	const kind = column?.kind ?? 'text';

	return (
		!!column?.append &&
		(kind === 'text' || kind === 'number' || kind === 'currency') &&
		!column.options?.length &&
		!hasEditorOf(view, parts, col) &&
		!parts.hasCell(view.columns[col]?.key)
	);
}

/** The appended value of a cell, or null when its column has none. */
export function appendOf<TRow>(view: Pick<SheetView<TRow>, 'appendGrid'>, row: number, col: number): SheetAppendPart | null {
	return view.appendGrid[row]?.[col] ?? null;
}

/**
 * The keys a cell answers beyond the usual ones, for `aria-keyshortcuts`: `Alt+Enter` on a cell
 * that is typed into and also opens onto something, `Alt+ArrowDown` where it opens an append.
 */
export function keyShortcutsOf<TRow>(
	view: Pick<SheetView<TRow>, 'formulas' | 'columns' | 'readonly' | 'grid' | 'rows' | 'appendGrid'>,
	parts: SheetColumnParts<TRow>,
	row: number,
	col: number
): string | null {
	const keys = [
		canEditOf(view, row, col) && cellOpensOf(view, parts, row, col) ? 'Alt+Enter' : '',
		opensAppendListOf(view, parts, col) && appendOf(view, row, col)?.editable ? 'Alt+ArrowDown' : ''
	].filter(Boolean);

	return keys.length ? keys.join(' ') : null;
}

/** Whether the fill handle belongs on this cell: the far corner of the selection. */
export function hasFillHandleOf<TRow>(
	view: Pick<SheetView<TRow>, 'range' | 'fillHandle' | 'readonly' | 'disjoint'>,
	row: number,
	col: number
): boolean {
	const range = view.range;

	// Never on a disjoint selection: a fill continues one rectangle, and which of several it
	// would continue is a question with no answer. A spreadsheet drops the handle too.
	return view.fillHandle && !view.readonly && !view.disjoint && !!range && row === range.bottom && col === range.right;
}

/** Whether a cell is inside the area a released fill would write to. */
export function isFillPreviewOf<TRow>(view: Pick<SheetView<TRow>, 'fillTarget' | 'range'>, row: number, col: number): boolean {
	const target = view.fillTarget;

	return !!target && isWithinGridRange({ row, col }, target) && !isWithinGridRange({ row, col }, view.range);
}

/**
 * What a hosted control should be for this cell, or null when there is nothing to host.
 *
 * Null covers three cases and they are all deliberate: no adapter registered, a column that is
 * not a list, and a column whose host supplied its own editor — which is read first and wins,
 * because a template written for one column is a more specific answer than a rule for all of
 * them.
 */
export function hostedControlOf<TRow>(
	view: Pick<SheetView<TRow>, 'columns' | 'headers' | 'hasControls' | 'grid' | 'seed'>,
	parts: SheetColumnParts<TRow>,
	row: number,
	col: number,
	commit: (value: HubSpreadsheetValue) => void
): HubSpreadsheetControlConfig | null {
	const column = view.columns[col];

	if (!view.hasControls || hasEditorOf(view, parts, col) || !(column.kind === 'select' || column.options?.length)) {
		return null;
	}

	return {
		kind: 'select',
		value: view.grid[row][col].value,
		options: column.options?.map((option) => ({ ...option })),
		label: view.headers[col],
		labelType: 'visually-hidden',
		ariaLabel: view.headers[col],
		placeholder: column.placeholder,
		// A cell is a search box's whole reason for being wired, it empties with `Delete`, and
		// the gesture that opened it has been spent by the time it exists.
		searchable: true,
		clearable: false,
		autoOpen: true,
		searchTerm: view.seed,
		onValueChange: (value) => commit(value as HubSpreadsheetValue)
	};
}

/**
 * Which answer a list shows while it is open.
 *
 * Read off the draft rather than off the cell, so a list opened by typing shows the answer that
 * keystroke reached. The draft holds the stored value until a keystroke moves it, so an
 * ordinary open still shows what the cell holds.
 */
export function isChosenOf<TRow>(
	view: Pick<SheetView<TRow>, 'draft' | 'decimalMark'>,
	option: HubSpreadsheetOption,
	column: HubSpreadsheetColumn<TRow>
): boolean {
	return parseForColumn(view.draft, column, view.decimalMark) === option.value;
}

/** Whether a boolean cell is on, which is what draws its checkbox. */
export function isOnOf(cell: HubSpreadsheetCell): boolean {
	return isTruthy(cell.value);
}

/** A value as it goes into the editor: numbers in this reader's own convention. */
export function editableTextOf(cell: HubSpreadsheetCell, decimalMark: ',' | '.'): string {
	if (cell.value === null) {
		return '';
	}

	return typeof cell.value === 'number' ? numberText(cell.value).replace('.', decimalMark) : String(cell.value);
}

/** The rows from `top` to `bottom` a filter leaves on screen, every one of them when none hides any. */
export function shownBetweenOf(hidden: ReadonlySet<number>, top: number, bottom: number): number[] {
	const rows: number[] = [];

	for (let row = top; row <= bottom; row++) {
		if (!hidden.has(row)) {
			rows.push(row);
		}
	}

	return rows;
}

/** How a yes/no column's header box stands: every row ticked, none of them, or a mix. */
export function checkAllStateOf<TRow>(
	view: Pick<SheetView<TRow>, 'grid' | 'filteredOut'>,
	col: number
): 'on' | 'off' | 'mixed' {
	// Under a filter the box speaks for the rows on screen, which are the ones it would turn over.
	const grid = view.grid;
	const rows = shownBetweenOf(view.filteredOut, 0, grid.length - 1);
	const on = rows.filter((row) => isTruthy(grid[row][col]?.value)).length;

	return on === 0 ? 'off' : on === rows.length ? 'on' : 'mixed';
}

/** The context a header template is rendered with. */
export function headerContextOf<TRow>(
	view: Pick<SheetView<TRow>, 'columns' | 'headers'>,
	col: number
): HubSpreadsheetHeaderContext<TRow> {
	const column = view.columns[col];

	return { $implicit: column, index: col, key: column.key, header: view.headers[col] };
}

/** The context a cell template is rendered with. */
export function cellContextOf<TRow>(
	view: Pick<SheetView<TRow>, 'grid' | 'rows' | 'columns' | 'active'>,
	row: number,
	col: number,
	open: () => void
): HubSpreadsheetCellContext<TRow> {
	const cell = view.grid[row][col];

	return {
		$implicit: cell.value,
		cell,
		row: view.rows[row],
		column: view.columns[col],
		active: isActiveOf(view, row, col),
		open
	};
}

/** The context a custom editor template is rendered with. */
export function editorContextOf<TRow>(
	view: Pick<SheetView<TRow>, 'grid' | 'seed' | 'rows' | 'columns'>,
	row: number,
	col: number,
	actions: Pick<HubSpreadsheetEditorContext<TRow>, 'commit' | 'cancel' | 'draft'>
): HubSpreadsheetEditorContext<TRow> {
	const cell = view.grid[row][col];

	return {
		$implicit: cell.value,
		seed: view.seed,
		cell,
		row: view.rows[row],
		column: view.columns[col],
		...actions
	};
}

/** The context a row's expansion template is rendered with. */
export function expansionContextOf<TRow>(
	view: Pick<SheetView<TRow>, 'rows' | 'keys'>,
	row: number,
	close: () => void
): HubSpreadsheetExpansionContext<TRow> {
	return {
		$implicit: view.rows[row],
		row: view.rows[row],
		index: row,
		key: view.keys[row],
		close
	};
}
