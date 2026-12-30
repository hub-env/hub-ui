/** The structural changes the reader asks for. The sheet only asks: the owner applies them. */
import { isStructureAllowed, nextColumnKey, resolveInsertIndex } from '../../models/spreadsheet-structure';
import { mergeRequestFor, spansWithin } from '../../models/spreadsheet-spans';
import { seedForOf } from './sheet-panel-view';
import { SheetPart } from './sheet-part';

export class SheetMenu<TRow> extends SheetPart<TRow> {
	closeMenu(): void {
		this.host.remember({ menuAt: null });
	}

	runMenuEntry(id: string): void {
		this.closeMenu();

		switch (id) {
			case 'row-before':
				this.requestInsertRow('before');
				break;
			case 'row-after':
				this.requestInsertRow('after');
				break;
			case 'row-delete':
				this.requestDeleteRows();
				break;
			case 'col-before':
				this.requestInsertColumn('before');
				break;
			case 'col-after':
				this.requestInsertColumn('after');
				break;
			case 'col-delete':
				this.requestDeleteColumns();
				break;
			case 'merge':
				this.requestMerge();
				break;
			case 'unmerge':
				this.requestUnmerge();
				break;
		}
	}

	/** Asks the owner to add a row beside the cursor, if it allows it. */
	requestInsertRow(side: 'before' | 'after'): void {
		const active = this.view.active;
		const rows = this.view.rows;
		const subject = active ? (rows[active.row] ?? null) : null;

		if (!isStructureAllowed(this.view.structure.insertRows, subject, active?.row ?? 0)) {
			return;
		}

		this.host.emit.insertRequested.emit({
			axis: 'row',
			at: resolveInsertIndex(active?.row ?? rows.length, side, rows.length),
			count: 1,
			...seedForOf(this.view, active?.row ?? null)
		});
	}

	/** Asks the owner to remove the rows the selection covers, if it allows it. */
	requestDeleteRows(): void {
		const range = this.view.range;
		const rows = this.view.rows;

		if (!range) {
			return;
		}

		for (let row = range.top; row <= range.bottom; row++) {
			if (!isStructureAllowed(this.view.structure.deleteRows, rows[row], row)) {
				return;
			}
		}

		this.host.emit.deleteRequested.emit({ axis: 'row', at: range.top, count: range.bottom - range.top + 1 });
	}

	/** Asks the owner to add a column, handing over an alias that has never been used here. */
	requestInsertColumn(side: 'before' | 'after'): void {
		const active = this.view.active;
		const columns = this.view.columns;
		const subject = active ? (columns[active.col] ?? null) : null;

		if (!isStructureAllowed(this.view.structure.insertColumns, subject, active?.col ?? 0)) {
			return;
		}

		this.host.emit.insertRequested.emit({
			axis: 'column',
			at: resolveInsertIndex(active?.col ?? columns.length, side, columns.length),
			count: 1,
			key: nextColumnKey([...columns.map((column) => column.key), ...this.view.retiredColumnKeys])
		});
	}

	/** Asks the owner to remove the columns the selection covers, naming the aliases at stake. */
	requestDeleteColumns(): void {
		const range = this.view.range;
		const columns = this.view.columns;

		if (!range) {
			return;
		}

		for (let col = range.left; col <= range.right; col++) {
			if (!isStructureAllowed(this.view.structure.deleteColumns, columns[col], col)) {
				return;
			}
		}

		this.host.emit.deleteRequested.emit({
			axis: 'column',
			at: range.left,
			count: range.right - range.left + 1,
			keys: columns.slice(range.left, range.right + 1).map((column) => column.key)
		});
	}

	/** Reports the block the selection would become, with what it swallows. */
	private requestMerge(): void {
		const range = this.view.range;
		const request = range && mergeRequestFor(this.view.spans, range);

		if (request) {
			this.host.emit.mergeRequested.emit(request);
		}
	}

	/** Reports the blocks the selection touches, so the host can take them apart. */
	private requestUnmerge(): void {
		const range = this.view.range;

		if (!range) {
			return;
		}

		const anchors = spansWithin(this.view.spans, range).map((span) => ({ row: span.row, col: span.col }));

		if (anchors.length) {
			this.host.emit.unmergeRequested.emit(anchors);
		}
	}
}
