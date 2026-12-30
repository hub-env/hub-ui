/** The list of an appended value: the small second value of a cell, picked on its own. */
import { appendColumn } from '../../columns/cell-values';
import { appendOf, opensAppendListOf } from './sheet-cell-view';
import { SheetPart } from './sheet-part';
import { revealPicker } from './reveal-picker';
import { SheetKeyEvent, SheetPointerEvent } from './sheet-types';

export class SheetAppend<TRow> extends SheetPart<TRow> {
	/** Pressing the appended value opens its list on the first click, as the caret of a list does. */
	onAppendDown(
		event: Pick<SheetPointerEvent, 'button' | 'preventDefault' | 'stopPropagation'>,
		row: number,
		col: number
	): void {
		if (event.button !== 0 || !appendOf(this.view, row, col)?.editable) {
			return;
		}

		event.preventDefault();
		event.stopPropagation();
		this.sheet.editing.leaveEdit();
		this.sheet.cursor.moveTo({ row, col }, false);
		this.openAppend(row, col);
	}

	/**
	 * Opens the appended list in place of the appended text, so it is anchored to it, and puts the
	 * keyboard on it. The list is the platform's own, like a `select` column's.
	 */
	openAppend(row: number, col: number): void {
		this.host.remember({ appendOpen: { row, col } });

		this.host.afterRender(() => {
			const list = this.host.element().querySelector<HTMLElement>('.hub-spreadsheet__append-select');

			list?.focus();
			revealPicker(list);
		});
	}

	/** Whether Alt and the down arrow have an appended list to open on a cell. */
	canOpenAppend(row: number, col: number): boolean {
		return opensAppendListOf(this.view, this.host.parts, col) && !!appendOf(this.view, row, col)?.editable;
	}

	closeAppend(): void {
		this.host.remember({ appendOpen: null });
	}

	onAppendKeydown(event: SheetKeyEvent): void {
		event.stopPropagation();

		if (event.key === 'Escape') {
			event.preventDefault();
			this.closeAppend();
			this.sheet.cursor.focusActive();
		}
	}

	/** Reports the chosen answer as a change to a column of its own, keyed by the append's key. */
	onAppendChange(event: { readonly target: EventTarget | null }, row: number, col: number): void {
		const column = this.view.columns[col];
		const part = appendOf(this.view, row, col);
		const index = (event.target as HTMLSelectElement).value;
		const value = index === '' ? null : column.append!.options[Number(index)].value;

		this.closeAppend();
		this.sheet.cursor.focusActive();

		if (part && value !== part.value) {
			this.host.emit.commit.emit({
				coords: { row, col },
				row: this.view.rows[row],
				column: appendColumn(column),
				cell: { value: part.value, editable: part.editable },
				value
			});
		}
	}
}
