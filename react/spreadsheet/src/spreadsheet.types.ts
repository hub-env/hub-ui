import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import type { HubGridCoords, HubGridRange, HubGridSpan } from 'react-hub-ui-utils';
import type {
	HubSpreadsheetCellContext as CellContext,
	HubSpreadsheetEditorContext as EditorContext,
	HubSpreadsheetHeaderContext as HeaderContext
} from '../../../projects/spreadsheet/src/lib/components/spreadsheet/sheet-contexts';
import type { HubFormulaNames } from '../../../projects/spreadsheet/src/lib/formulas/formula-names';
import type { HubSpreadsheetFilters } from '../../../projects/spreadsheet/src/lib/models/row-filters';
import type { HubSpreadsheetMergeRequest } from '../../../projects/spreadsheet/src/lib/models/spreadsheet-spans';
import type {
	HubSpreadsheetDeleteRequest,
	HubSpreadsheetInsertRequest,
	HubSpreadsheetStructureOptions
} from '../../../projects/spreadsheet/src/lib/models/spreadsheet-structure';
import type {
	HubSpreadsheetCellRef,
	HubSpreadsheetCellState,
	HubSpreadsheetColumn,
	HubSpreadsheetCommit,
	HubSpreadsheetExpansionContext,
	HubSpreadsheetPaste
} from '../../../projects/spreadsheet/src/lib/models/spreadsheet.types';

/** What `renderCell` draws a cell with. */
export interface HubSpreadsheetCellContext<TRow> extends CellContext<TRow> {
	/** What the cell holds. */
	readonly value: CellContext<TRow>['$implicit'];
}

/** What `renderEditor` draws an editor with. */
export interface HubSpreadsheetEditorContext<TRow> extends EditorContext<TRow> {
	/** The value the cell holds, ready to be edited. */
	readonly value: EditorContext<TRow>['$implicit'];
}

/** What `renderHeader` draws the title of a header with. */
export interface HubSpreadsheetHeaderContext<TRow> extends HeaderContext<TRow> {
	/** The column the header belongs to. */
	readonly column: HeaderContext<TRow>['$implicit'];
}

/** A move of a row or a column, with the order it leaves. */
export interface HubSpreadsheetMove {
	/** Where it was. */
	from: number;
	/** Where it was dropped. */
	to: number;
	/** Its key. */
	key: string;
	/** Every key in the new order. */
	keys: string[];
}

/** What `HubSpreadsheet` accepts. */
export interface HubSpreadsheetProps<TRow = unknown> extends Omit<
	HTMLAttributes<HTMLElement>,
	'children' | 'contextMenu' | 'style'
> {
	/** Styles of the root element. */
	style?: CSSProperties;
	/** The rows, as you hold them. The sheet never writes to them: it reports what changed. */
	rows: readonly TRow[];
	/** What each column shows and allows. Keep the array between renders, or every cell is read again. */
	columns: readonly HubSpreadsheetColumn<TRow>[];
	/** A stable name per row, so a save state follows its row across a reload. */
	rowKey: (row: TRow) => string;
	/** The save state of each cell, keyed by `rowKey` and column alias joined by a tab. */
	states?: Record<string, HubSpreadsheetCellState>;
	/** A validation message per cell, keyed as `states`. The cell is ringed and says it in a tooltip. */
	errors?: Record<string, string>;
	/**
	 * Text left in a cell without it being a value the column can store, keyed as `errors`. Written by
	 * the sheet, so a save can wait until it is empty.
	 */
	invalidDrafts?: Record<string, string>;
	/** Invalid drafts to start with, when you do not control them. */
	defaultInvalidDrafts?: Record<string, string>;
	/** Called when the invalid drafts change. */
	onInvalidDraftsChange?: (drafts: Record<string, string>) => void;
	/** The character this reader types decimals with. @default ',' */
	decimalMark?: ',' | '.';
	/** What an empty sheet says. @default '' */
	emptyText?: string;
	/** How many rows Page Up and Page Down travel. @default 10 */
	pageSize?: number;
	/** Turns off every editor, whatever the cells say. @default false */
	readonly?: boolean;
	/** How many columns stay pinned at the start while the sheet scrolls sideways. @default 0 */
	frozenColumns?: number;
	/** How many rows stay pinned below the header while the sheet scrolls down. @default 0 */
	frozenRows?: number;
	/** Cells merged into blocks, each named by its top-left corner. You keep them. */
	spans?: readonly HubGridSpan[];
	/** Which structural changes the reader may ask for. All refused by default. */
	structure?: HubSpreadsheetStructureOptions<TRow>;
	/** Aliases retired by earlier deletions, so a new column never reuses one. */
	retiredColumnKeys?: readonly string[];
	/** Which way the sheet runs. `'auto'` follows the page. @default 'auto' */
	direction?: 'auto' | 'ltr' | 'rtl';
	/** Whether Ctrl or Cmd click adds a second rectangle to the selection. @default true */
	disjointSelection?: boolean;
	/** Whether the selection has a fill handle, which also brings `Ctrl+D`. @default false */
	fillHandle?: boolean;
	/** Whether undo is available. The sheet only asks; you keep the history. @default false */
	canUndo?: boolean;
	/** Whether redo is available. @default false */
	canRedo?: boolean;
	/** Whether a column's trailing edge can be dragged to size it. @default false */
	resizableColumns?: boolean;
	/** Whether a header can be dragged to move its column. @default false */
	reorderableColumns?: boolean;
	/** Whether a row can be dragged, or moved with `Alt+Shift` and the arrows. @default false */
	reorderableRows?: boolean;
	/** The accessible name of a row's drag handle. @default '' */
	rowHandleLabel?: string;
	/** The width of each column in pixels, keyed by alias. Written as the reader drags. */
	columnWidths?: Record<string, number>;
	/** Column widths to start with, when you do not control them. */
	defaultColumnWidths?: Record<string, number>;
	/** Called when a column is sized. */
	onColumnWidthsChange?: (widths: Record<string, number>) => void;
	/** The narrowest a column may be dragged. @default 48 */
	minColumnWidth?: number;
	/** Whether a right click offers the structural changes. Each still has to pass `structure`. @default false */
	contextMenu?: boolean;
	/** Whether the reader may merge cells and take blocks apart. Needs `contextMenu`. @default false */
	mergeable?: boolean;
	/** Whether a value that starts with `=` is a formula. @default false */
	formulas?: boolean;
	/** Named values a formula can use, such as `{ Price: 12.5, Costs: 'B2:B9' }`. */
	names?: HubFormulaNames;
	/** Whether to draw only the rows and columns in view. The rows have to be of one height. @default false */
	virtual?: boolean;
	/** Row height in pixels for `virtual`. Nought measures the first row drawn. @default 0 */
	rowHeight?: number;
	/** What opens the editor with the pointer. @default 'double-click' */
	editOn?: 'click' | 'double-click';
	/** Draws what a row holds, under the row, while it is open. */
	expansion?: ((context: HubSpreadsheetExpansionContext<TRow>) => ReactNode) | null;
	/** The key of the open row, or null. One row is open at a time. */
	expandedRow?: string | null;
	/** Row open at first, when you do not control it. */
	defaultExpandedRow?: string | null;
	/** Called when a row is opened or closed. */
	onExpandedRowChange?: (key: string | null) => void;
	/** Draws a floating button per row that opens and closes its `expansion`. @default false */
	expandToggle?: boolean;
	/** The accessible name of that button. @default '' */
	expandToggleLabel?: string;
	/** The folded column groups, by group id. The groups come from the `level` of the columns. */
	collapsedColumns?: readonly string[];
	/** Column groups folded at first, when you do not control them. */
	defaultCollapsedColumns?: readonly string[];
	/** Called when a column group is folded or unfolded. */
	onCollapsedColumnsChange?: (ids: readonly string[]) => void;
	/** The accessible name of a column group's button. @default '' */
	columnToggleLabel?: string;
	/** How deep a row sits in an outline; `0` or nothing is outside every fold. */
	rowLevel?: (row: TRow) => number | undefined;
	/** The folded row groups, by group id. */
	collapsedRows?: readonly string[];
	/** Row groups folded at first, when you do not control them. */
	defaultCollapsedRows?: readonly string[];
	/** Called when a row group is folded or unfolded. */
	onCollapsedRowsChange?: (ids: readonly string[]) => void;
	/** The accessible name of a row group's button. @default '' */
	rowToggleLabel?: string;
	/** The filters in force, by column key. They hide rows and never change them. */
	filters?: HubSpreadsheetFilters;
	/** Filters to start with, when you do not control them. */
	defaultFilters?: HubSpreadsheetFilters;
	/** Called when a filter changes. */
	onFiltersChange?: (filters: HubSpreadsheetFilters) => void;
	/** The key of a column to group neighbouring rows by, with a band of sums above each group. @default null */
	groupBy?: string | null;

	/** Draws the cells of a column, keyed by alias. The clipboard still carries the value. */
	renderCell?: Readonly<Record<string, (context: HubSpreadsheetCellContext<TRow>) => ReactNode>>;
	/**
	 * The columns in `renderCell` whose cells open onto something, keyed by alias: the accessible name
	 * of the way in, or a function that answers per row.
	 */
	cellAction?: Readonly<Record<string, string | ((row: TRow) => boolean)>>;
	/** Draws the title of a column's header, keyed by alias, in place of its title and subheader. */
	renderHeader?: Readonly<Record<string, (context: HubSpreadsheetHeaderContext<TRow>) => ReactNode>>;
	/** Draws the editor of a column, keyed by alias, in place of the built-in one. */
	renderEditor?: Readonly<Record<string, (context: HubSpreadsheetEditorContext<TRow>) => ReactNode>>;

	/** A cell took a new value. */
	onCommit?: (change: HubSpreadsheetCommit<TRow>) => void;
	/** A block was pasted. One that needed more rows arrives once they are drawn. */
	onPasted?: (paste: HubSpreadsheetPaste<TRow>) => void;
	/** The reader asked to open what a cell points at. */
	onOpened?: (cell: HubSpreadsheetCellRef<TRow>) => void;
	/** Delete or Backspace over several cells, or over a list or a yes/no cell. */
	onCleared?: (cells: HubSpreadsheetCellRef<TRow>[]) => void;
	/** The selected rectangle changed; null when nothing is selected. */
	onSelectionChange?: (range: HubGridRange | null) => void;
	/** The reader asked for new rows or columns, from the menu or by pasting past the end. */
	onInsertRequested?: (request: HubSpreadsheetInsertRequest) => void;
	/** The reader asked to remove rows or columns. */
	onDeleteRequested?: (request: HubSpreadsheetDeleteRequest) => void;
	/** A fill finished, reported whole so it can be one undo step. */
	onFilled?: (fill: HubSpreadsheetPaste<TRow>) => void;
	/** The reader asked to undo. */
	onUndoRequested?: () => void;
	/** The reader asked to redo. */
	onRedoRequested?: () => void;
	/** A column was dropped elsewhere. You keep the columns, so apply it yourself. */
	onColumnMoved?: (move: HubSpreadsheetMove) => void;
	/** A row was dropped elsewhere. You keep the rows, so apply it yourself. */
	onRowMoved?: (move: HubSpreadsheetMove) => void;
	/** The reader asked to merge the selection. `applySpanMerge()` does it. */
	onMergeRequested?: (request: HubSpreadsheetMergeRequest) => void;
	/** Every rectangle of the selection, whenever it changes. */
	onSelectionRangesChange?: (ranges: readonly HubGridRange[]) => void;
	/** The reader asked to take apart the blocks the selection touches, named by their anchors. */
	onUnmergeRequested?: (anchors: readonly HubGridCoords[]) => void;
}

/** What the `ref` of a sheet gives. */
export interface HubSpreadsheetHandle {
	/** The root element of the sheet. */
	element: HTMLElement;
	/** Puts the cursor on a cell, waiting for its row if it is not there yet. */
	focusCell(rowKey: string, column?: string): void;
	/** As `focusCell`, opening the editor with the value kept, as `F2` does. */
	editCell(rowKey: string, column?: string): void;
}
