/** Copying, cutting and pasting blocks of cells. */
import { HubGridCoords, clampGridRange, gridRangeCells, gridSelectionTable } from 'ng-hub-ui-utils';
import { HubClipboardCell, numberText, parseClipboardTable, serialiseClipboardTable } from '../../clipboard/clipboard-table';
import { splitAppend } from '../../columns/cell-values';
import { isFormula } from '../../formulas/formula-parser';
import { isStructureAllowed } from '../../models/spreadsheet-structure';
import { HubSpreadsheetCommit, HubSpreadsheetValue } from '../../models/spreadsheet.types';
import { appendOf } from './sheet-cell-view';
import { eventOwner } from './sheet-owner';
import { seedForOf } from './sheet-panel-view';
import { SheetPart } from './sheet-part';
import { readCellOf } from './sheet-read';
import { SheetClipboardEvent } from './sheet-types';

export class SheetClipboard<TRow> extends SheetPart<TRow> {
	onCopy(event: SheetClipboardEvent, cut: boolean): void {
		// Several rectangles only make a table when they line up — all on the same columns, or all
		// on the same rows. Anything else has no honest shape to write, so nothing is written and
		// the clipboard keeps what it had, which is what Excel does when it refuses the command.
		const table = gridSelectionTable(this.view.selection);

		if (!table || this.view.editing || !event.clipboardData) {
			return;
		}

		// Text picked in an open row, or in a field the host drew in a cell, is what the reader is
		// copying there: the browser writes it, and cutting it must not empty the selected cells.
		if (eventOwner(event) !== 'grid') {
			return;
		}

		const grid = this.view.grid;
		const values = [];
		const hidden = this.view.filteredOut;

		// A filtered range copies what is on screen, as Excel does, not the rows between.
		for (const row of table.rows.filter((one) => !hidden.has(one))) {
			const line: HubSpreadsheetValue[] = [];

			for (const col of table.cols) {
				line.push(this.copiedValue(row, col, grid[row][col].value));
			}

			values.push(line);
		}

		const { text, html } = serialiseClipboardTable(values);

		event.clipboardData.setData('text/plain', text);
		event.clipboardData.setData('text/html', html);
		event.preventDefault();

		if (cut) {
			this.sheet.cursor.announceCleared();
		}
	}

	onPaste(event: SheetClipboardEvent): void {
		const active = this.view.active;

		if (!active || this.view.editing || !event.clipboardData) {
			return;
		}

		event.preventDefault();

		const block = parseClipboardTable({
			text: event.clipboardData.getData('text/plain'),
			html: event.clipboardData.getData('text/html')
		});

		this.sheet.cursor.focusActive();

		if (!block.length) {
			return;
		}

		// A block that runs past the last row asks for the rows it needs, where the sheet may grow,
		// and is pasted whole once they arrive. An owner that adds none, or adds them later than the
		// next render, gets what fits, with the rest counted as skipped.
		const rows = this.view.rows;
		const missing = block.length - this.sheet.cursor.shownBetween(active.row, rows.length - 1).length;

		if (
			missing > 0 &&
			!this.view.readonly &&
			isStructureAllowed(this.view.structure.insertRows, rows[active.row] ?? null, active.row)
		) {
			this.host.emit.insertRequested.emit({
				axis: 'row',
				at: rows.length,
				count: missing,
				...seedForOf(this.view, null)
			});
			this.host.afterRender(() => this.applyPaste(active, block));

			return;
		}

		this.applyPaste(active, block);
	}

	/**
	 * What a copied cell carries: its value, followed by the appended label when there is one
	 * ("2 h"). Written the way the reader types figures, so the same sheet reads it back.
	 */
	private copiedValue(row: number, col: number, value: HubSpreadsheetValue): HubSpreadsheetValue {
		const label = appendOf(this.view, row, col)?.label;

		if (!label || value === null) {
			return value;
		}

		const main = typeof value === 'number' ? numberText(value).replace('.', this.view.decimalMark) : value;

		return `${main} ${label}`;
	}

	/** Writes a pasted block into the sheet and reports what fitted and what did not. */
	private applyPaste(at: HubGridCoords, block: HubClipboardCell[][]): void {
		const rows = this.view.rows;
		const columns = this.view.columns;
		const grid = this.view.grid;
		const cells: HubSpreadsheetCommit<TRow>[] = [];
		let skipped = 0;
		let rejected = 0;
		// The block's lines go onto the rows on screen, one after another: a filter hides rows, and a
		// paste that wrote into them would change data the reader never saw.
		const targets = this.sheet.cursor.shownBetween(at.row, rows.length - 1);

		block.forEach((line, rowOffset) =>
			line.forEach((incoming, colOffset) => {
				const row = targets[rowOffset] ?? rows.length;
				const col = at.col + colOffset;
				const cell = grid[row]?.[col];

				const column = columns[col];
				const part = appendOf(this.view, row, col);
				const split = part && !isFormula(incoming.text) ? splitAppend(incoming.text, column.append!.options) : null;
				const mainEditable = !!cell?.editable && !this.view.readonly;

				if (!mainEditable && !(split && part?.editable)) {
					skipped++;
					return;
				}

				if (mainEditable) {
					// Read the figure the reader saw: the raw number Excel sends is the whole cell, so
					// a pasted 10 % travels as 0.1 underneath.
					const text = split ? { text: split.main } : incoming;
					const value = readCellOf(this.view, text, column, !!part && !split);

					if (value === undefined) {
						rejected++;
						return;
					}

					if (value !== cell.value) {
						cells.push({ coords: { row, col }, row: rows[row], column, cell, value });
					}
				}

				if (split && part?.editable && split.value !== part.value) {
					this.sheet.fill.collectAppend(cells, row, col, split.value);
				}
			})
		);

		const bottom = targets[Math.min(block.length, targets.length) - 1] ?? at.row;
		const width = Math.max(...block.map((line) => line.length));
		const range = clampGridRange({ top: at.row, bottom, left: at.col, right: at.col + width - 1 }, this.view.bounds);

		this.host.remember({ anchor: at });
		this.host.remember({
			active: {
				row: Math.min(this.view.bounds.rows - 1, bottom),
				col: Math.min(this.view.bounds.cols - 1, at.col + width - 1)
			}
		});

		const covered = range ?? { top: at.row, bottom: at.row, left: at.col, right: at.col };

		this.sheet.cursor.forgetDrafts(this.sheet.cursor.onShownRows(gridRangeCells(covered)));
		this.host.emit.pasted.emit({ cells, range: covered, skipped, rejected });
		this.sheet.cursor.announceSelection();
	}
}
