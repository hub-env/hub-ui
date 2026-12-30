/** Dragging a row or a column to another place. */
import { PointerDragSession, createPointerDragSession } from 'ng-hub-ui-utils';
import { moveColumn, moveRow } from '../../columns/column-sizing';
import { SheetPart } from './sheet-part';

export class SheetMove<TRow> extends SheetPart<TRow> {
	private session: PointerDragSession | null = null;

	/** A sheet removed mid-drag would leave its floating copy on the page. */
	destroy(): void {
		this.session?.destroy();
	}

	/** Starts a column drag from a header, unless the press landed on something clickable the host drew in it. */
	startHeaderMove(event: PointerEvent, col: number): void {
		// Something clickable in a header template keeps its press: a button is not a handle.
		if ((event.target as Element | null)?.closest?.('button, a, input, select, textarea, [role="button"]')) {
			return;
		}

		this.startMove(event, 'column', col);
	}

	/**
	 * Starts moving a row or a column, through the shared pointer drag session.
	 *
	 * The session waits for the pointer to travel before it calls anything a drag, so a click on a
	 * header still only clicks; past that it floats a copy of what is moving under the pointer and
	 * scrolls the viewport when the pointer nears its edge. The sheet only works out where the
	 * copy would land and lets the rest make room for it.
	 */
	startMove(event: PointerEvent, axis: 'row' | 'column', index: number): void {
		const allowed = axis === 'row' ? this.view.canMoveRows : this.view.reorderableColumns;

		if (event.button !== 0 || !allowed) {
			return;
		}

		const source = this.moveElement(axis, index);

		if (!source) {
			return;
		}

		event.preventDefault();
		event.stopPropagation();
		this.session?.destroy();

		const box = source.getBoundingClientRect();
		const size = axis === 'row' ? box.height : box.width;

		this.session = createPointerDragSession({
			startEvent: event,
			sourceEl: source,
			ghostFactory: () => this.moveGhost(axis, index),
			onStart: () => this.host.remember({ move: { axis, from: index, to: index, size, travel: 0 } }),
			onMove: (x, y) => this.trackMove(x, y),
			onDrop: () => this.commitMove(),
			onCancel: () => undefined,
			onEnd: () => {
				this.session = null;
				this.host.remember({ move: null });
				// The row that was under the pointer is now a different one; the next hover says which.
				this.sheet.pointer.clearHover();
			}
		});
	}

	/** The element a move drags: the row itself, or the header of the column. */
	private moveElement(axis: 'row' | 'column', index: number): HTMLElement | null {
		const selector = axis === 'row' ? `.hub-spreadsheet__row[aria-rowindex="${index + 1}"]` : `[data-header="${index}"]`;

		return this.host.element().querySelector<HTMLElement>(selector);
	}

	/**
	 * Works out where the dragged row or column would land under the pointer.
	 *
	 * Read off the layout offsets rather than the boxes on screen: the rows that step aside are
	 * translated, and measuring them where they are drawn would move the target as they move.
	 */
	private trackMove(x: number, y: number): void {
		const move = this.view.move;
		const table = this.host.element().querySelector<HTMLElement>('.hub-spreadsheet__table');

		if (!move || !table) {
			return;
		}

		const frame = table.getBoundingClientRect();
		const rtl = this.view.rtl;
		const items =
			move.axis === 'row'
				? [...table.querySelectorAll<HTMLElement>('.hub-spreadsheet__row[aria-rowindex]')].map((row) => ({
						index: Number(row.getAttribute('aria-rowindex')) - 1,
						start: row.offsetTop,
						size: row.offsetHeight
					}))
				: [...table.querySelectorAll<HTMLElement>('.hub-spreadsheet__header[data-header]')].map((cell) => ({
						index: Number(cell.dataset['header']),
						start: rtl ? table.offsetWidth - cell.offsetLeft - cell.offsetWidth : cell.offsetLeft,
						size: cell.offsetWidth
					}));
		const pointer = move.axis === 'row' ? y - frame.top : rtl ? frame.right - x : x - frame.left;
		let to = move.from;

		for (const item of items) {
			const middle = item.start + item.size / 2;

			if (item.index < move.from && pointer < middle) {
				to = Math.min(to, item.index);
			} else if (item.index > move.from && pointer > middle) {
				to = Math.max(to, item.index);
			}
		}

		// How far the dragged one travels to reach its slot: the size of everything it passed.
		const passed = items.filter((item) =>
			to > move.from ? item.index > move.from && item.index <= to : item.index >= to && item.index < move.from
		);
		const travel = passed.reduce((sum, item) => sum + item.size, 0) * (to < move.from ? -1 : 1);

		if (to !== move.to || travel !== move.travel) {
			this.host.remember({ move: { ...move, to, travel } });
		}
	}

	/** Reports where a dragged row or column was dropped, if it moved at all. */
	private commitMove(): void {
		const move = this.view.move;

		if (!move || move.from === move.to) {
			return;
		}

		const { from, to } = move;

		if (move.axis === 'row') {
			const keys = this.view.keys;

			this.host.emit.rowMoved.emit({ from, to, key: keys[from], keys: moveRow(keys, from, to) });
		} else {
			const keys = this.view.columns.map((column) => column.key);

			this.host.emit.columnMoved.emit({ from, to, key: keys[from], keys: moveColumn(keys, from, to) });
		}
	}

	/**
	 * The copy that follows the pointer: the row, or the column's header and its drawn cells, in a
	 * table of their own. Cloned nodes keep the sheet's style scoping, so they look like the sheet;
	 * what is inherited from the host — font and surface — is copied across by hand.
	 */
	private moveGhost(axis: 'row' | 'column', index: number): HTMLElement {
		const host = this.host.element();
		const source = host.querySelector<HTMLElement>('.hub-spreadsheet__table')!;
		const table = source.cloneNode(false) as HTMLElement;
		const style = getComputedStyle(host);

		table.removeAttribute('role');
		table.setAttribute('aria-hidden', 'true');
		table.style.tableLayout = 'fixed';
		table.style.font = style.font;
		table.style.color = style.color;
		table.style.background = surfaceOf(host);
		table.style.opacity = '0.92';
		table.style.boxShadow = '0 0.5rem 1.25rem rgb(0 0 0 / 18%)';

		const clone = (cell: HTMLElement): HTMLElement => {
			const copy = cell.cloneNode(true) as HTMLElement;

			copy.style.inlineSize = `${cell.offsetWidth}px`;
			copy.style.position = 'static';

			return copy;
		};

		if (axis === 'row') {
			const row = this.moveElement('row', index)!;
			const copy = row.cloneNode(false) as HTMLElement;

			row.querySelectorAll<HTMLElement>(':scope > td').forEach((cell) => copy.appendChild(clone(cell)));
			table.appendChild(copy);
		} else {
			const header = document.createElement('tr');

			header.appendChild(clone(this.moveElement('column', index)!));
			table.appendChild(header);
			host.querySelectorAll<HTMLElement>(`[data-cell$="-${index}"]`).forEach((cell) => {
				const row = document.createElement('tr');

				row.appendChild(clone(cell));
				table.appendChild(row);
			});
		}

		return table;
	}
}

/**
 * The first solid background behind an element, for a copy of it that floats outside its page.
 * Cells are usually transparent over the sheet, and the sheet over whatever holds it.
 */
function surfaceOf(element: HTMLElement): string {
	for (let node: HTMLElement | null = element; node; node = node.parentElement) {
		const background = getComputedStyle(node).backgroundColor;

		if (background && background !== 'transparent' && !background.endsWith(', 0)')) {
			return background;
		}
	}

	return 'Canvas';
}
