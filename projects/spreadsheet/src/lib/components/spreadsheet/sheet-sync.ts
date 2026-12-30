/**
 * Keeping the state honest as the rows and columns change underneath it, and what the owner asks
 * for from its own code. Each reaction says what it is called with, so it runs when that changes.
 */
import { SheetPart } from './sheet-part';
import { SheetPendingFocus } from './sheet-types';

export class SheetSync<TRow> extends SheetPart<TRow> {
	/** The row keys from before the sheet asked for new rows, to tell the new ones when they land. */
	private keysBeforeInsert: ReadonlySet<string> | null = null;

	/**
	 * Keeps rows on screen through the filters in force, by key; nothing to do while none is.
	 *
	 * To be called for the rows of every `commit`, `pasted`, `filled` and `cleared`, so a row never
	 * vanishes from under the cell the reader has just changed.
	 */
	keepRows(keys: readonly string[]): void {
		const kept = this.view.keptRows;

		if (this.view.filtering && keys.some((key) => !kept.has(key))) {
			this.host.remember({ keptRows: new Set([...kept, ...keys]) });
		}
	}

	/** To be called on every `insertRequested`, so the rows that answer it can be told apart. */
	noteInsertRequest(): void {
		if (this.view.filtering) {
			this.keysBeforeInsert = new Set(this.view.keys);
		}
	}

	/**
	 * Puts the cursor on a cell, and the keyboard in the sheet, once its row is there.
	 *
	 * @param rowKey The row, by the key `rowKey` gives it.
	 * @param column The column alias; the row's first cell the reader can type into when left out.
	 */
	focusCell(rowKey: string, column?: string): void {
		this.keepRows([rowKey]);
		this.host.remember({ pendingFocus: { rowKey, column } });
	}

	/** As {@link focusCell}, opening the cell's editor with its value kept, as `F2` does. */
	editCell(rowKey: string, column?: string): void {
		this.keepRows([rowKey]);
		this.host.remember({ pendingFocus: { rowKey, column, edit: true } });
	}

	/**
	 * Keeps the cursor where it was when the rows are replaced by a reload after a save, and drops
	 * it only once it points at nothing. Typing a value and pressing Enter has to land on the cell
	 * below even when the saved figures come back as fresh objects.
	 *
	 * Called when the number of rows or columns changes.
	 */
	reconcile(rows: number, cols: number): void {
		const active = this.view.active;

		if (active && (active.row >= rows || active.col >= cols)) {
			this.host.remember({ active: null, anchor: null, extraRanges: [], editing: false });
		}
	}

	/**
	 * Drops the unsaved text of a cell whose row or column has left the sheet.
	 *
	 * That cell can no longer be shown or corrected, and a draft kept for it would hold back, for
	 * good, a save that waits on the invalid drafts being empty.
	 *
	 * Called when the keys of the rows or the columns change.
	 */
	pruneDrafts(keys: readonly string[], columns: readonly { readonly key: string }[]): void {
		const entries = Object.entries(this.view.invalidDrafts);

		// The usual case, and the one a reload of ten thousand rows must not pay for.
		if (!entries.length) {
			return;
		}

		const rows = new Set(keys);
		const aliases = new Set(columns.map((column) => column.key));
		// Split at the last tab: an alias is an identifier, while a row key may be any text.
		const kept = entries.filter(([key]) => {
			const tab = key.lastIndexOf('\t');

			return rows.has(key.slice(0, tab)) && aliases.has(key.slice(tab + 1));
		});

		if (kept.length < entries.length) {
			this.host.publish({ invalidDrafts: Object.fromEntries(kept) });
		}
	}

	/**
	 * Keeps on screen the rows that arrive after the sheet asked for them — through its menu, or to
	 * fit a paste — so a new, empty row does not land straight behind the filter.
	 *
	 * Called when the keys of the rows change.
	 */
	keepInsertedRows(keys: readonly string[]): void {
		const before = this.keysBeforeInsert;
		const added = before ? keys.filter((key) => !before.has(key)) : [];

		if (added.length) {
			this.keysBeforeInsert = null;
			this.keepRows(added);
		}
	}

	/**
	 * Moves the cursor off a row a filter has just hidden, onto the next row still shown, or the last
	 * one when none follows. A cursor on a row that is not drawn would leave the sheet without a tab
	 * stop, and the next key would act on a cell the reader cannot see.
	 *
	 * Called when the rows the filters hide change.
	 */
	leaveFilteredRow(hidden: ReadonlySet<number>): void {
		const active = this.view.active;

		if (!active || !hidden.has(active.row)) {
			return;
		}

		const shown = this.view.shownRows;
		const row = shown.find((index) => index > active.row) ?? shown.at(-1);

		this.host.remember({
			editing: false,
			anchor: null,
			extraRanges: [],
			active: row === undefined ? null : { row, col: active.col }
		});
	}

	/**
	 * Carries out a {@link focusCell} once the row it names is in the sheet.
	 *
	 * The host usually asks right after adding the row, before its rows have reached the sheet, so
	 * the request waits for them rather than failing on a row that is about to exist.
	 *
	 * Called when a request or the keys of the rows change, with the row already found.
	 */
	applyFocus(pending: SheetPendingFocus, row: number): void {
		this.host.remember({ pendingFocus: null });

		const col =
			pending.column === undefined
				? this.view.grid[row].findIndex((cell) => cell.editable)
				: this.view.columns.findIndex((column) => column.key === pending.column);

		if (col >= 0) {
			this.sheet.editing.leaveEdit();
			this.sheet.cursor.moveTo({ row, col }, false);

			// A yes/no cell has no field: opening it would turn it over.
			if (pending.edit && this.view.columns[col].kind !== 'boolean') {
				this.sheet.editing.startEdit(undefined);
			}
		}
	}
}
