import { HubSpreadsheetCell, HubSpreadsheetColumn, HubSpreadsheetValue } from '../../models/spreadsheet.types';

/** What a cell template is handed while the cell is sitting still. */
export interface HubSpreadsheetCellContext<TRow> {
	/** What the cell holds. */
	readonly $implicit: HubSpreadsheetValue;
	/** The cell as its column reported it. */
	readonly cell: HubSpreadsheetCell;
	/** The row it belongs to. */
	readonly row: TRow;
	/** The column it belongs to. */
	readonly column: HubSpreadsheetColumn<TRow>;
	/** Whether this is the cell the reader is on. */
	readonly active: boolean;
	/** Reports that the reader asked to open what this cell points at. */
	readonly open: () => void;
}

/** What an editor template is handed when it opens. */
export interface HubSpreadsheetEditorContext<TRow> {
	/** The value the cell holds, ready to be edited. */
	readonly $implicit: HubSpreadsheetValue;
	/** The cell as its column reported it. */
	readonly cell: HubSpreadsheetCell;
	/**
	 * The character that opened the cell, when it was opened by typing into it.
	 *
	 * That keystroke is the reader's first, and an editor that ignores it makes them type it
	 * again. A picker should put it in its search box; a field, in its value.
	 */
	readonly seed: string | undefined;
	/** The row it belongs to. */
	readonly row: TRow;
	/** The column it belongs to. */
	readonly column: HubSpreadsheetColumn<TRow>;
	/** Accepts a new value and closes the editor, moving the cursor down as Enter would. */
	readonly commit: (value: HubSpreadsheetValue) => void;
	/** Closes the editor and keeps what the cell held. */
	readonly cancel: () => void;
	/**
	 * Holds a value without closing the editor.
	 *
	 * For an editor with something to confirm rather than something to pick: `Tab` and leaving the
	 * cell commit the last value held, and `Escape` throws it away. A picker that commits the moment
	 * the reader chooses has no use for it.
	 */
	readonly draft: (value: HubSpreadsheetValue) => void;
}

/** What a header template is handed. */
export interface HubSpreadsheetHeaderContext<TRow> {
	/** The column the header belongs to. */
	readonly $implicit: HubSpreadsheetColumn<TRow>;
	/** The column's position among the columns the sheet was given. */
	readonly index: number;
	/** The column's alias, so a handler can say which column it was asked on. */
	readonly key: string;
	/** The plain title the sheet would have drawn, for a template that only decorates it. */
	readonly header: string;
}
