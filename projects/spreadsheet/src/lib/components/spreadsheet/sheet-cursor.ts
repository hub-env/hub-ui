/** Where the cursor is and goes: moving, selecting, keeping it on screen and telling the owner. */
import { HubGridCoords, HubGridRange, anchorOf, gridSelectionCells, moveGridFocus } from 'ng-hub-ui-utils';
import { HubSpreadsheetCellRef } from '../../models/spreadsheet.types';
import { canEditOf, cellKeyOf, shownBetweenOf } from './sheet-cell-view';
import { SheetSentenceKey, sheetSentence } from './sheet-panel-view';
import { SheetPart } from './sheet-part';

export class SheetCursor<TRow> extends SheetPart<TRow> {
	/**
	 * One of the sheet's own sentences, in the reader's language when the project registered the
	 * dictionaries, and in English when it did not — a key read out by a screen reader says nothing.
	 */
	say(key: SheetSentenceKey, params: Record<string, unknown>): string {
		return sheetSentence(key, params, this.host.translate(`HUBUI.SPREADSHEET.${key}`));
	}

	/** Puts a sentence in the live region, nudged when it repeats so it is read out again. */
	announce(message: string): void {
		const said = this.view.announcement;

		this.host.remember({ announcement: said === message ? `${message}\u00a0` : message });
	}

	moveTo(rawTarget: HubGridCoords, extend: boolean, keepExtras = false): void {
		// Arithmetic runs on plain coordinates; landing on a covered cell then resolves to the
		// block that owns it, so the cursor is never on something that is not drawn.
		const target = anchorOf(this.view.spanMap, rawTarget);

		this.host.remember({ anchor: extend ? (this.view.anchor ?? this.view.active) : null });

		// Any ordinary move starts the selection again, which is what every spreadsheet does: the
		// rectangles held with `Ctrl` last until the reader clicks or walks somewhere plainly.
		if (!keepExtras) {
			this.host.remember({ extraRanges: [] });
		}

		this.host.remember({ active: target });
		this.announceSelection();
		this.focusActive();
	}

	selectRange(range: HubGridRange): void {
		this.host.remember({
			extraRanges: [],
			anchor: { row: range.top, col: range.left },
			active: { row: range.bottom, col: range.right }
		});
		this.announceSelection();
		this.focusActive();
	}

	/** Where a keyboard step lands, counted in the rows a filter leaves on screen. */
	stepFrom(from: HubGridCoords, delta: { row: number; col: number }): HubGridCoords {
		return this.inShownRows(from, (at, bounds) => moveGridFocus(at, delta, bounds, { horizontal: 'continuous' }));
	}

	/**
	 * Runs a move of the grid's own arithmetic over the shown rows rather than the data.
	 *
	 * With a filter on, the move is worked out on the list of rows on screen and the row it lands on
	 * is turned back into its place in the data, so `Down`, `Page Down` and `Ctrl+End` count what the
	 * reader sees. With nothing filtered it is the plain move, untouched.
	 */
	inShownRows(
		from: HubGridCoords,
		move: (at: HubGridCoords, bounds: { rows: number; cols: number }) => HubGridCoords
	): HubGridCoords {
		if (!this.view.filteredOut.size) {
			return move(from, this.view.bounds);
		}

		const shown = this.view.shownRows;

		if (!shown.length) {
			return from;
		}

		const position = shown.findIndex((row) => row >= from.row);
		const landed = move(
			{ row: position === -1 ? shown.length - 1 : position, col: from.col },
			{ rows: shown.length, cols: this.view.bounds.cols }
		);

		return { row: shown[landed.row], col: landed.col };
	}

	/** Leaves out the rows a filter hides; a range may run across them, an action may not. */
	onShownRows<T extends { readonly row: number }>(cells: readonly T[]): T[] {
		const hidden = this.view.filteredOut;

		return hidden.size ? cells.filter((cell) => !hidden.has(cell.row)) : [...cells];
	}

	/** The rows from `top` to `bottom` a filter leaves on screen. */
	shownBetween(top: number, bottom: number): number[] {
		return shownBetweenOf(this.view.filteredOut, top, bottom);
	}

	focusActive(): void {
		// While virtualising, the cell the cursor has just moved to may not be in the document at
		// all — that is the whole point of virtualising — so the scroller is moved first and the
		// focus follows on the render that puts the row there.
		this.scrollRowIntoView();

		this.host.afterRender(() => {
			const active = this.view.active;

			// An editor opened since this was asked for has the keyboard now. The clicks of a double
			// click each ask, and taking the focus back from the editor they opened would close it.
			if (active && !this.view.editing) {
				this.host
					.element()
					.querySelector<HTMLElement>(`[data-cell="${active.row}-${active.col}"]`)
					?.focus({ preventScroll: false });
			}
		});
	}

	/** Hands focus to the off-screen field so the browser will dispatch a paste at all. */
	focusSink(): void {
		this.host.element().querySelector<HTMLTextAreaElement>('.hub-spreadsheet__sink')?.focus({
			preventScroll: true
		});
	}

	announceSelection(): void {
		this.host.emit.selectionChange.emit(this.view.range);
		this.host.emit.selectionRangesChange.emit(this.view.selection);
	}

	announceCleared(): void {
		const ranges = this.view.selection;

		if (!ranges.length || this.view.readonly) {
			return;
		}

		const covered = this.onShownRows(gridSelectionCells(ranges));
		const cells = covered
			.filter(({ row, col }) => canEditOf(this.view, row, col) && this.view.grid[row][col].value !== null)
			.map((coords) => this.refAt(coords));

		this.forgetDrafts(covered);

		if (cells.length) {
			this.host.emit.cleared.emit(cells);
		}
	}

	/** Reports that the reader asked to open what a cell points at. */
	openCell(row: number, col: number): void {
		this.host.emit.opened.emit(this.refAt({ row, col }));
	}

	/** Drops the invalid drafts of cells that have just been written or given up. */
	forgetDrafts(cells: Iterable<HubGridCoords>): void {
		const drafts = this.view.invalidDrafts;

		// The usual case, and the one a paste over ten thousand cells must not pay for.
		if (!Object.keys(drafts).length) {
			return;
		}

		const next = { ...drafts };

		for (const { row, col } of cells) {
			delete next[cellKeyOf(this.view, row, col)];
		}

		if (Object.keys(next).length !== Object.keys(drafts).length) {
			this.host.publish({ invalidDrafts: next });
		}
	}

	private refAt(coords: HubGridCoords): HubSpreadsheetCellRef<TRow> {
		return {
			coords,
			row: this.view.rows[coords.row],
			column: this.view.columns[coords.col],
			cell: this.view.grid[coords.row][coords.col]
		};
	}

	/**
	 * Brings the row the cursor is on inside the viewport, when the sheet is the thing that
	 * scrolls and the row might not be drawn.
	 *
	 * Only the arithmetic the browser cannot do for us: `scrollIntoView` needs an element, and a
	 * row that is not in the document has none. The offset is worked out from the row height,
	 * which virtualising already depends on, and the scroller is nudged by the least that brings
	 * the row in — jumping it to the middle would move the sheet under a reader who only pressed
	 * the down arrow.
	 */
	private scrollRowIntoView(): void {
		const active = this.view.active;
		const viewport = this.host.viewport();
		const size = this.view.rowHeight || this.view.measuredRowHeight;

		if (!active || !viewport || !this.view.virtual || size <= 0) {
			return;
		}

		const frozen = Math.min(this.view.frozenRows, this.view.rows.length);

		// A frozen row is pinned, so it is on screen wherever the reader has got to — but landing
		// on one means going back to the top of the sheet, and leaving the view where it was makes
		// the cursor look lost.
		if (active.row < frozen) {
			viewport.scrollTop = 0;
			this.scrollColumnIntoView(viewport, active.col);

			return;
		}

		const top = (active.row - frozen) * size;
		const bottom = top + size;
		const visibleTop = viewport.scrollTop;
		const visibleBottom = visibleTop + viewport.clientHeight;

		if (top < visibleTop) {
			viewport.scrollTop = top;
		} else if (bottom > visibleBottom) {
			viewport.scrollTop = bottom - viewport.clientHeight;
		}

		this.scrollColumnIntoView(viewport, active.col);
	}

	/**
	 * The same for the column the cursor is on, which may be out of the document sideways.
	 *
	 * Measured widths rather than a single size: columns are rarely alike, and adding up the ones
	 * before the cursor is the only way to know where it starts. Nothing to do when a width is
	 * missing, which is also when the sheet is drawing every column anyway.
	 */
	private scrollColumnIntoView(viewport: HTMLElement, col: number): void {
		// Right to left, the scroll offset runs the other way and the arithmetic below would nudge
		// the sheet in the wrong direction. The browser's own focus scroll brings the drawn cell
		// into view; reaching a column that is not drawn yet is left alone rather than guessed at.
		if (this.view.rtl) {
			return;
		}

		const widths = this.view.measuredColumnWidths;
		const frozen = Math.min(this.view.frozenColumns, this.view.columns.length);

		if (widths.length !== this.view.columns.length || widths.some((width) => !(width > 0))) {
			return;
		}

		// Same for a frozen column: pinned, so visible, but `Home` means the beginning of the row
		// and the sheet has to come back with the cursor.
		if (col < frozen) {
			viewport.scrollLeft = 0;

			return;
		}

		let start = 0;

		for (let index = frozen; index < col; index++) {
			start += widths[index];
		}

		const end = start + widths[col];
		const visibleStart = viewport.scrollLeft;
		const visibleEnd = visibleStart + viewport.clientWidth;

		if (start < visibleStart) {
			viewport.scrollLeft = start;
		} else if (end > visibleEnd) {
			viewport.scrollLeft = end - viewport.clientWidth;
		}
	}
}
