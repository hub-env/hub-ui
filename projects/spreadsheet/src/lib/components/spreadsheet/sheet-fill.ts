/** Writing many cells from a few: the fill handle, `Ctrl+D` and the box that ticks a whole column. */
import { gridRangeCells } from 'ng-hub-ui-utils';
import { appendColumn } from '../../columns/cell-values';
import { fillValues } from '../../fill/fill-series';
import { HubSpreadsheetCommit, HubSpreadsheetValue } from '../../models/spreadsheet.types';
import { appendOf, checkAllStateOf } from './sheet-cell-view';
import { SheetPart } from './sheet-part';
import { SheetPointerEvent } from './sheet-types';

export class SheetFill<TRow> extends SheetPart<TRow> {
	onFillHandleDown(event: Pick<SheetPointerEvent, 'button' | 'preventDefault' | 'stopPropagation'>): void {
		if (event.button !== 0) {
			return;
		}

		// Stops the cell underneath from treating this as the start of a new selection.
		event.preventDefault();
		event.stopPropagation();

		const range = this.view.range;

		if (range) {
			this.host.remember({ fillSource: range, fillTarget: range });
		}
	}

	/** Grows the preview towards wherever the pointer went, on one axis only. */
	trackFill(row: number, col: number): void {
		const source = this.view.fillSource;

		if (!source) {
			return;
		}

		const down = Math.max(0, row - source.bottom);
		const right = Math.max(0, col - source.right);

		// One axis at a time, as a spreadsheet does: a diagonal drag would have to invent a rule
		// for the corner it opens up, and any rule there surprises somebody.
		this.host.remember({
			fillTarget:
				down >= right
					? { ...source, bottom: Math.max(source.bottom, row) }
					: { ...source, right: Math.max(source.right, col) }
		});
	}

	/** Works out what the finished drag writes, reports it, and leaves the selection covering it. */
	commitFill(): void {
		const source = this.view.fillSource;
		const target = this.view.fillTarget;

		this.host.remember({ fillSource: null, fillTarget: null });

		if (!source || !target) {
			return;
		}

		const grid = this.view.grid;
		const cells: HubSpreadsheetCommit<TRow>[] = [];
		let skipped = 0;

		const down = target.bottom - source.bottom;
		const across = target.right - source.right;

		const write = (row: number, col: number, value: HubSpreadsheetValue, appended?: HubSpreadsheetValue) => {
			skipped += this.collectFill(cells, row, col, value, appended) ? 0 : 1;
		};

		// The appended value is not a series: a unit or a kind of discount is repeated, cycling
		// through the source the way a copied block is tiled.
		const appendedAt = (row: number, col: number) => appendOf(this.view, row, col)?.value;

		if (down > 0) {
			// Counted in rows on screen, so a filter's hidden rows neither seed the series nor take it.
			const seedRows = this.sheet.cursor.shownBetween(source.top, source.bottom);
			const targetRows = this.sheet.cursor.shownBetween(source.bottom + 1, target.bottom);

			for (let col = source.left; col <= source.right; col++) {
				const seed = seedRows.map((row) => grid[row][col].value);

				fillValues(seed, targetRows.length).forEach((value, offset) =>
					write(targetRows[offset], col, value, appendedAt(seedRows[offset % seedRows.length], col))
				);
			}
		} else if (across > 0) {
			for (const row of this.sheet.cursor.shownBetween(source.top, source.bottom)) {
				const seed: HubSpreadsheetValue[] = [];
				const size = source.right - source.left + 1;

				for (let col = source.left; col <= source.right; col++) {
					seed.push(grid[row][col].value);
				}

				fillValues(seed, across).forEach((value, offset) =>
					write(row, source.right + 1 + offset, value, appendedAt(row, source.left + (offset % size)))
				);
			}
		} else {
			return;
		}

		this.host.remember({
			anchor: { row: target.top, col: target.left },
			active: { row: target.bottom, col: target.right }
		});
		this.sheet.cursor.forgetDrafts(this.sheet.cursor.onShownRows(gridRangeCells(target)));
		this.host.emit.filled.emit({ cells, range: target, skipped, rejected: 0 });
		this.sheet.cursor.announceSelection();
	}

	/**
	 * Copies the top row of the selection into the rows below it, as `Ctrl+D` does in a spreadsheet.
	 * A selection one row tall takes the row above it instead. Reported as one `filled`, like a drag
	 * of the handle, so an owner keeping a history makes it one step.
	 */
	fillDown(): void {
		const range = this.view.range;

		if (!range) {
			return;
		}

		// The source is the first row on screen, or the one shown above a selection one row tall; the
		// rows a filter hides between are neither read nor written.
		const shown = this.sheet.cursor.shownBetween(range.top, range.bottom);
		const single = shown.length === 1;
		const source = single ? (this.sheet.cursor.shownBetween(0, range.top - 1).at(-1) ?? -1) : shown[0];

		if (source === undefined || source < 0) {
			return;
		}

		const grid = this.view.grid;
		const cells: HubSpreadsheetCommit<TRow>[] = [];
		let skipped = 0;

		for (let col = range.left; col <= range.right; col++) {
			for (const row of single ? shown : shown.slice(1)) {
				skipped += this.collectFill(cells, row, col, grid[source][col].value, appendOf(this.view, source, col)?.value)
					? 0
					: 1;
			}
		}

		this.sheet.cursor.forgetDrafts(this.sheet.cursor.onShownRows(gridRangeCells(range)));
		this.host.emit.filled.emit({ cells, range, skipped, rejected: 0 });
	}

	/** Ticks every row of a yes/no column, or clears them all when every row is ticked already. */
	checkAll(col: number): void {
		if (this.view.readonly) {
			return;
		}

		const value = checkAllStateOf(this.view, col) === 'on' ? 0 : 1;
		const cells: HubSpreadsheetCommit<TRow>[] = [];
		const rows = this.view.grid.length;
		let skipped = 0;

		for (const row of this.sheet.cursor.shownBetween(0, rows - 1)) {
			skipped += this.collectFill(cells, row, col, value) ? 0 : 1;
		}

		this.host.emit.filled.emit({ cells, range: { top: 0, bottom: rows - 1, left: col, right: col }, skipped, rejected: 0 });
	}

	/** Adds a change to the appended value of a cell, keyed by the append's own key. */
	collectAppend(cells: HubSpreadsheetCommit<TRow>[], row: number, col: number, value: HubSpreadsheetValue): void {
		const part = appendOf(this.view, row, col)!;

		cells.push({
			coords: { row, col },
			row: this.view.rows[row],
			column: appendColumn(this.view.columns[col]),
			cell: { value: part.value, editable: part.editable },
			value
		});
	}

	/**
	 * Adds one cell a fill writes to `cells`, leaving out a value it already holds.
	 *
	 * @returns false when the cell cannot be written, for the fill to count as skipped.
	 */
	private collectFill(
		cells: HubSpreadsheetCommit<TRow>[],
		row: number,
		col: number,
		value: HubSpreadsheetValue,
		appended?: HubSpreadsheetValue
	): boolean {
		const cell = this.view.grid[row]?.[col];
		const part = appended === undefined ? null : appendOf(this.view, row, col);
		const writesPart = !!part?.editable;

		if (!cell?.editable && !writesPart) {
			return false;
		}

		if (cell?.editable && value !== cell.value) {
			cells.push({ coords: { row, col }, row: this.view.rows[row], column: this.view.columns[col], cell, value });
		}

		if (writesPart && appended !== part!.value) {
			this.collectAppend(cells, row, col, appended!);
		}

		return true;
	}
}
