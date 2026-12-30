/** What the pointer does on the cells and around them, short of dragging a row or a column away. */
import { addGridRange } from 'ng-hub-ui-utils';
import { resolveColumnWidth } from '../../columns/column-sizing';
import { isActiveOf, isSelectedOf } from './sheet-cell-view';
import { SheetPart } from './sheet-part';
import { SheetPointerEvent } from './sheet-types';

export class SheetPointer<TRow> extends SheetPart<TRow> {
	private dragging = false;
	/** Whether the pointer visited another cell during this press, which makes it a drag. */
	private dragMoved = false;
	/** The column being widened, with where the pointer started and how wide it then was. */
	private resizing: { col: number; startX: number; startWidth: number } | null = null;

	onMouseDown(event: SheetPointerEvent, row: number, col: number): void {
		if (event.button !== 0) {
			return;
		}

		// While a formula is being written, a press on another cell points at it instead of
		// committing the text: that is how a reference gets into a formula without typing its
		// address. The press is swallowed so the field keeps the focus and the caret it was about
		// to lose — which is also what lets the reader drag out a rectangle.
		if (this.view.editing && this.view.writingFormula && !isActiveOf(this.view, row, col)) {
			event.preventDefault();
			this.sheet.formula.beginPointing(row, col);

			return;
		}

		if (this.view.editing && isActiveOf(this.view, row, col)) {
			return;
		}

		this.sheet.editing.leaveEdit();

		this.dragging = true;
		this.dragMoved = false;

		// `Ctrl` (or `Cmd`) puts the rectangle that was being drawn away and starts another, so the
		// reader can pick blocks that have nothing to do with each other. Shift still extends the
		// live one, and holding both extends it without losing the rest.
		const adding = this.view.disjointSelection && (event.ctrlKey || event.metaKey);

		if (adding && !event.shiftKey) {
			const live = this.view.range;

			if (live) {
				this.host.remember({ extraRanges: addGridRange(this.view.extraRanges, live) });
			}
		}

		this.sheet.cursor.moveTo({ row, col }, event.shiftKey, adding);
	}

	/**
	 * Opens the editor on release, not on press.
	 *
	 * Pressing would settle the question too early: a press that turns into a drag is a range
	 * selection, and one that does not is a request to type. Waiting for the release is what lets
	 * both gestures start the same way.
	 */
	onMouseUp(event: SheetPointerEvent, row: number, col: number): void {
		if (
			event.button !== 0 ||
			event.shiftKey ||
			this.dragMoved ||
			this.view.editing ||
			this.view.editOn !== 'click' ||
			!isActiveOf(this.view, row, col)
		) {
			return;
		}

		this.sheet.editing.startEdit(undefined);
	}

	onMouseEnter(row: number, col: number): void {
		this.host.remember({ hoveredRow: row, hoveredColumn: col });

		// Pointing grows its own rectangle, and the reader's selection is left exactly where it was.
		if (this.view.pointing) {
			this.host.remember({ pointTarget: { row, col } });

			return;
		}

		if (this.dragging && !isActiveOf(this.view, row, col)) {
			this.dragMoved = true;
		}

		if (this.view.fillSource) {
			this.sheet.fill.trackFill(row, col);
			return;
		}

		if (this.dragging && !isActiveOf(this.view, row, col)) {
			this.sheet.cursor.moveTo({ row, col }, true);
		}
	}

	/** Forgets which row and column were under the pointer once it leaves the sheet. */
	clearHover(): void {
		this.host.remember({ hoveredRow: null, hoveredColumn: null });
	}

	onResizeStart(event: SheetPointerEvent, col: number): void {
		if (event.button !== 0) {
			return;
		}

		// The grip lives inside the header; without this the header would also start a reorder.
		event.preventDefault();
		event.stopPropagation();

		const header = this.host.element().querySelector<HTMLElement>(`[data-header="${col}"]`);

		this.resizing = {
			col,
			startX: event.clientX,
			startWidth: header?.getBoundingClientRect().width ?? Number.NaN
		};
	}

	/** Runs for every pointer move while something is being dragged, and only then. */
	onPointerMove(event: { readonly clientX: number }): void {
		const resizing = this.resizing;

		if (!resizing) {
			return;
		}

		const width = resolveColumnWidth(resizing.startWidth, event.clientX - resizing.startX, this.view.minColumnWidth);

		if (width === null) {
			return;
		}

		const key = this.view.columns[resizing.col]?.key;

		if (key) {
			this.host.publish({ columnWidths: { ...this.view.columnWidths, [key]: width } });
		}
	}

	endDrag(): void {
		const pointing = this.view.pointing;

		this.dragging = false;
		this.resizing = null;

		// A pointing gesture is not a drag: releasing it writes the reference rather than finishing
		// a column move or a fill, neither of which was ever started.
		if (pointing) {
			this.sheet.formula.commitPointing();

			return;
		}

		if (this.view.fillSource) {
			this.sheet.fill.commitFill();
		}
	}

	onContextMenu(event: SheetPointerEvent, row: number, col: number): void {
		if (!this.view.contextMenu) {
			return;
		}

		// A right-click on a cell outside the selection moves the cursor there first, as a
		// spreadsheet does: acting on cells the reader cannot see selected is how rows get
		// deleted that should not have been.
		if (!isSelectedOf(this.view, row, col)) {
			this.sheet.cursor.moveTo({ row, col }, false);
		}

		if (!this.view.menuEntries.length) {
			return;
		}

		event.preventDefault();

		const host = this.host.element().getBoundingClientRect();

		// Placed by its inline start, so measured from the edge the sheet starts at.
		const x = this.view.rtl ? host.right - event.clientX : event.clientX - host.left;

		this.host.remember({ menuAt: { x, y: event.clientY - host.top } });
	}

	/** Opens the row the toggle belongs to, or closes it when it was already the open one. */
	toggleByKey(key: string): void {
		this.host.publish({ expandedRow: this.view.expandedRow === key ? null : key });
	}

	/** Folds a column group away, or brings it back when it was folded. */
	toggleColumnGroup(id: string): void {
		this.animateFold(() => this.host.publish({ collapsedColumns: toggled(this.view.collapsedColumns, id) }));
	}

	/** Folds a row group away, or brings it back when it was folded. */
	toggleRowGroup(id: string): void {
		this.animateFold(() => this.host.publish({ collapsedRows: toggled(this.view.collapsedRows, id) }));
	}

	/**
	 * Runs a fold with the browser's own transition around it.
	 *
	 * The sheet draws one state or the other and nothing between: a folded group is simply not in
	 * the document, so there is no width to animate. What it asks the browser for instead is a cross
	 * -fade between the two states, through the View Transition API where it exists — and does the
	 * fold with no transition where it does not, rather than leaving it undone.
	 */
	private animateFold(update: () => void): void {
		const doc = document as Document & { startViewTransition?: (callback: () => void) => unknown };

		if (typeof doc.startViewTransition === 'function') {
			doc.startViewTransition(update);
		} else {
			update();
		}
	}
}

/** The list with an id added, or taken out when it was there. */
function toggled(list: readonly string[], id: string): string[] {
	return list.includes(id) ? list.filter((one) => one !== id) : [...list, id];
}
