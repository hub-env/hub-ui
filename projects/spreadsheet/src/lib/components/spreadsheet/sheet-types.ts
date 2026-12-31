import { HubGridCoords, HubGridRange, HubGridSpan, HubGridWindow, HubGridSpanMap } from 'ng-hub-ui-utils';
import { HubFormulaNames } from '../../formulas/formula-names';
import { HubFormulaSuggestion } from '../../formulas/formula-suggest';
import { HubOutlineGroup } from '../../models/outline-groups';
import { HubSpreadsheetFilters } from '../../models/row-filters';
import { HubSpreadsheetRowBand } from '../../models/row-grouping';
import { HubSpreadsheetMergeRequest } from '../../models/spreadsheet-spans';
import {
	HubSpreadsheetDeleteRequest,
	HubSpreadsheetInsertRequest,
	HubSpreadsheetStructureOptions
} from '../../models/spreadsheet-structure';
import {
	HubSpreadsheetCell,
	HubSpreadsheetCellRef,
	HubSpreadsheetCellState,
	HubSpreadsheetColumn,
	HubSpreadsheetCommit,
	HubSpreadsheetPaste,
	HubSpreadsheetValue
} from '../../models/spreadsheet.types';

/** What the owner of a sheet asked for, read one property at a time. */
export interface SheetSettings<TRow> {
	readonly rows: readonly TRow[];
	readonly columns: readonly HubSpreadsheetColumn<TRow>[];
	readonly rowKey: (row: TRow) => string;
	readonly states: Record<string, HubSpreadsheetCellState>;
	readonly errors: Record<string, string>;
	readonly invalidDrafts: Record<string, string>;
	readonly decimalMark: ',' | '.';
	readonly pageSize: number;
	readonly readonly: boolean;
	readonly frozenColumns: number;
	readonly frozenRows: number;
	readonly spans: readonly HubGridSpan[];
	readonly structure: HubSpreadsheetStructureOptions<TRow>;
	readonly retiredColumnKeys: readonly string[];
	readonly direction: 'auto' | 'ltr' | 'rtl';
	readonly disjointSelection: boolean;
	readonly fillHandle: boolean;
	readonly canUndo: boolean;
	readonly canRedo: boolean;
	readonly reorderableColumns: boolean;
	readonly reorderableRows: boolean;
	readonly columnWidths: Record<string, number>;
	readonly minColumnWidth: number;
	readonly contextMenu: boolean;
	readonly mergeable: boolean;
	readonly formulas: boolean;
	readonly names: HubFormulaNames;
	readonly virtual: boolean;
	readonly rowHeight: number;
	readonly editOn: 'click' | 'double-click';
	readonly expandedRow: string | null;
	readonly expandToggle: boolean;
	/** Whether the owner supplied something to draw inside an open row. */
	readonly hasExpansion: boolean;
	readonly collapsedColumns: readonly string[];
	readonly rowLevel: (row: TRow) => number | undefined;
	readonly collapsedRows: readonly string[];
	readonly filters: HubSpreadsheetFilters;
	readonly groupBy: string | null;
	/** Whether a richer control was registered to open a list with. */
	readonly hasControls: boolean;
}

/** What the sheet writes back through a binding that goes both ways. */
export type SheetBindings<TRow> = Pick<
	SheetSettings<TRow>,
	'invalidDrafts' | 'columnWidths' | 'expandedRow' | 'collapsedColumns' | 'collapsedRows' | 'filters'
>;

/** A row or column being dragged to another place. */
export interface SheetMoveState {
	readonly axis: 'row' | 'column';
	readonly from: number;
	readonly to: number;
	/** How big it is, which is the room the others make for it. */
	readonly size: number;
	/** How far it has travelled to reach the slot it would land in. */
	readonly travel: number;
}

/** A cell the owner asked the cursor onto. */
export interface SheetPendingFocus {
	readonly rowKey: string;
	readonly column?: string;
	readonly edit?: boolean;
}

/** Where the list of suggestions is anchored, in window coordinates. */
export interface SheetSuggestionsPlace {
	readonly x: number;
	readonly top: number | null;
	readonly bottom: number | null;
	readonly maxWidth: number;
}

/** A column's letter and alias over the table while a formula is written. */
export interface SheetCoordColumn {
	readonly start: number;
	readonly width: number;
	readonly letter: string;
	readonly alias: string;
}

/** A row's number beside the table while a formula is written. */
export interface SheetCoordRow {
	readonly top: number;
	readonly height: number;
	readonly number: number;
}

export interface SheetExpansionToggle {
	readonly top: number;
	readonly height: number;
	readonly key: string;
	readonly open: boolean;
}

export interface SheetRowHandle {
	readonly top: number;
	readonly height: number;
	readonly row: number;
}

export interface SheetColumnHandle {
	readonly start: number;
	readonly width: number;
	readonly col: number;
}

/** The button of a fold, and where it sits from the sheet's corner. */
export interface SheetGroupToggle {
	readonly id: string;
	readonly toggle: number;
	readonly open: boolean;
}

/** An entry of the structural menu. */
export interface SheetMenuEntry {
	id: string;
	label: string;
	count: number;
}

/** What the sheet itself remembers between one event and the next. */
export interface SheetState {
	/** The cell the cursor is on. */
	readonly active: HubGridCoords | null;
	/** The other corner of the selection; null when only the active cell is selected. */
	readonly anchor: HubGridCoords | null;
	/** The rectangles picked before the one being drawn. */
	readonly extraRanges: readonly HubGridRange[];
	readonly pointAnchor: HubGridCoords | null;
	readonly pointTarget: HubGridCoords | null;
	readonly editing: boolean;
	readonly draft: string;
	/** The character that opened the cell, when typing opened it. */
	readonly seed: string | undefined;
	/** The editor holds text that does not read as a value. */
	readonly invalid: boolean;
	/** What the live region last said. */
	readonly announcement: string;
	/** The selection a fill drag started from. */
	readonly fillSource: HubGridRange | null;
	/** What the fill would cover if released now. */
	readonly fillTarget: HubGridRange | null;
	readonly move: SheetMoveState | null;
	readonly hoveredRow: number | null;
	readonly hoveredColumn: number | null;
	readonly menuAt: { x: number; y: number } | null;
	readonly filterOpen: { readonly col: number; readonly x: number; readonly y: number } | null;
	readonly columnOffsets: readonly number[];
	readonly rowOffsets: readonly number[];
	/** Which way the sheet actually runs, once the page has had its say. */
	readonly resolvedDirection: 'ltr' | 'rtl';
	/** The cell whose appended list is open. */
	readonly appendOpen: HubGridCoords | null;
	/** Which suggestion the keyboard is on, or -1 when the reader has not moved into the list. */
	readonly suggestionAt: number;
	readonly suggestionsAt: SheetSuggestionsPlace | null;
	readonly coordColumns: readonly SheetCoordColumn[];
	readonly coordRows: readonly SheetCoordRow[];
	readonly expansionToggles: readonly SheetExpansionToggle[];
	readonly rowHandles: readonly SheetRowHandle[];
	readonly columnHandles: readonly SheetColumnHandle[];
	readonly columnToggles: readonly SheetGroupToggle[];
	readonly rowGroupToggles: readonly SheetGroupToggle[];
	readonly scrollTop: number;
	readonly viewportHeight: number;
	/** The height of a row, measured off the first one drawn. */
	readonly measuredRowHeight: number;
	readonly scrollLeft: number;
	readonly viewportWidth: number;
	/** The width of every column, by index, as last measured. */
	readonly measuredColumnWidths: number[];
	/** Rows a filter leaves on screen although they no longer match. Empties whenever the filters change. */
	readonly keptRows: ReadonlySet<string>;
	readonly pendingFocus: SheetPendingFocus | null;
}

/** What is worked out from the settings and the state; each one comes from a function of the view files. */
export interface SheetDerived<TRow> {
	readonly keys: readonly string[];
	/** What each column is called on screen, in the order of the columns. */
	readonly headers: readonly string[];
	readonly bounds: { readonly rows: number; readonly cols: number };
	readonly spanMap: HubGridSpanMap;
	readonly grid: HubSpreadsheetCell[][];
	readonly appendGrid: (SheetAppendPart | null)[][];
	readonly range: HubGridRange | null;
	readonly selection: readonly HubGridRange[];
	readonly disjoint: boolean;
	readonly filtering: boolean;
	readonly filteredOut: ReadonlySet<number>;
	readonly shownRows: readonly number[];
	readonly columnGroups: readonly HubOutlineGroup[];
	readonly rowGroups: readonly HubOutlineGroup[];
	readonly hiddenColumns: ReadonlySet<number>;
	readonly hiddenRows: ReadonlySet<number>;
	readonly groupColumn: number;
	readonly summedColumns: readonly number[];
	readonly bandsByRow: ReadonlyMap<number, HubSpreadsheetRowBand>;
	readonly rowWindow: HubGridWindow;
	readonly columnWindow: HubGridWindow;
	readonly drawnRows: number[];
	readonly drawnColumns: number[];
	readonly lastDrawnRow: number;
	readonly canMoveRows: boolean;
	readonly menuEntries: SheetMenuEntry[];
	readonly editingField: boolean;
	readonly suggestions: readonly HubFormulaSuggestion[];
	readonly suggesting: boolean;
	readonly suggestionIndex: number;
	readonly writingFormula: boolean;
	readonly pointing: boolean;
	readonly pointedRange: HubGridRange | null;
	readonly rtl: boolean;
}

/** The appended value of a cell. */
export interface SheetAppendPart {
	value: HubSpreadsheetValue;
	label: string;
	editable: boolean;
}

/** Everything a function of the view files may read; each one names the part it does. */
export type SheetView<TRow> = SheetSettings<TRow> & SheetState & SheetDerived<TRow>;

/** What the owner supplied to draw or edit a column, asked by its alias. */
export interface SheetColumnParts<TRow> {
	hasEditor(key: string | undefined): boolean;
	hasCell(key: string | undefined): boolean;
	/** Whether the cells of a column open onto something, as its cell template says it. */
	cellAction(key: string | undefined): string | ((row: TRow) => boolean) | undefined;
}

interface SheetEmitter<T> {
	emit(value: T): void;
}

/** What the sheet tells its owner. */
export interface SheetOutputs<TRow> {
	readonly commit: SheetEmitter<HubSpreadsheetCommit<TRow>>;
	readonly pasted: SheetEmitter<HubSpreadsheetPaste<TRow>>;
	readonly opened: SheetEmitter<HubSpreadsheetCellRef<TRow>>;
	readonly cleared: SheetEmitter<HubSpreadsheetCellRef<TRow>[]>;
	readonly selectionChange: SheetEmitter<HubGridRange | null>;
	readonly insertRequested: SheetEmitter<HubSpreadsheetInsertRequest>;
	readonly deleteRequested: SheetEmitter<HubSpreadsheetDeleteRequest>;
	readonly filled: SheetEmitter<HubSpreadsheetPaste<TRow>>;
	readonly undoRequested: SheetEmitter<void>;
	readonly redoRequested: SheetEmitter<void>;
	readonly columnMoved: SheetEmitter<{ from: number; to: number; key: string; keys: string[] }>;
	readonly rowMoved: SheetEmitter<{ from: number; to: number; key: string; keys: string[] }>;
	readonly mergeRequested: SheetEmitter<HubSpreadsheetMergeRequest>;
	readonly selectionRangesChange: SheetEmitter<readonly HubGridRange[]>;
	readonly unmergeRequested: SheetEmitter<readonly HubGridCoords[]>;
}

/** What a sheet gives the classes that run it, and what they need from it. */
export interface SheetHost<TRow> {
	/**
	 * The settings, the state and what is worked out from them, as one object. A property read right
	 * after `remember` or `publish` already shows what was written, derived values included.
	 */
	view(): SheetView<TRow>;
	/** Takes changes to the state. */
	remember(changes: Partial<SheetState>): void;
	/** Writes a value that goes both ways and tells the owner. */
	publish(changes: Partial<SheetBindings<TRow>>): void;
	readonly emit: SheetOutputs<TRow>;
	readonly parts: SheetColumnParts<TRow>;
	/** The root element of the sheet. */
	element(): HTMLElement;
	/** The scroll area, or null before it is drawn. */
	viewport(): HTMLElement | null;
	/** The coloured copy of the draft behind the editor, when there is one. */
	tokens(): HTMLElement | null;
	/** Runs once the changes made so far are on the page. */
	afterRender(callback: () => void): void;
	/** The sentence registered for a key of the dictionary, if the project registered any. */
	translate(key: string): unknown;
}

/** Where an event landed, and the element listening to it. */
export interface SheetPointedEvent {
	readonly target: EventTarget | null;
	readonly currentTarget: EventTarget | null;
}

/** What a key press needs to have, so that the events of any framework fit. */
export interface SheetKeyEvent extends SheetPointedEvent {
	readonly key: string;
	readonly keyCode: number;
	readonly isComposing?: boolean;
	/** A wrapped event carries the composing flag on the event it wraps. */
	readonly nativeEvent?: { readonly isComposing?: boolean };
	readonly altKey: boolean;
	readonly ctrlKey: boolean;
	readonly metaKey: boolean;
	readonly shiftKey: boolean;
	readonly defaultPrevented: boolean;
	preventDefault(): void;
	stopPropagation(): void;
}

/** What a press or a move of the pointer needs to have. */
export interface SheetPointerEvent {
	readonly button: number;
	readonly clientX: number;
	readonly clientY: number;
	readonly ctrlKey: boolean;
	readonly metaKey: boolean;
	readonly shiftKey: boolean;
	readonly currentTarget: EventTarget | null;
	preventDefault(): void;
	stopPropagation(): void;
}

/** What a copy, a cut or a paste needs to have. */
export interface SheetClipboardEvent extends SheetPointedEvent {
	readonly clipboardData: Pick<DataTransfer, 'getData' | 'setData'> | null;
	preventDefault(): void;
}
