/**
 * What the sheet reads off its own drawing: the direction, the viewport, the frozen tracks and the
 * places of everything that floats around the table.
 *
 * Every method reads layout, so each one is to be called after a render, and only what it reads
 * from the view tells when to call it again.
 */
import { columnLabel } from '../../formulas/formula-coordinates';
import { HubOutlineGroup } from '../../models/outline-groups';
import { isExpandedOf } from './sheet-cell-view';
import { frozenOffsets } from './frozen-panes';
import { SheetPart } from './sheet-part';
import { SheetGroupToggle } from './sheet-types';

export class SheetMeasure<TRow> extends SheetPart<TRow> {
	/**
	 * Which way the sheet actually runs, once the page has had its say.
	 *
	 * `'auto'` is answered by the element itself, because `dir` is inherited and only the element
	 * knows what it inherited. Read after render: before it, the attribute the sheet sets is not on
	 * the element yet, so the answer would be the page's and not the sheet's.
	 */
	direction(): void {
		const preference = this.view.direction;
		const computed = getComputedStyle(this.host.element()).direction === 'rtl' ? 'rtl' : 'ltr';

		this.host.remember({ resolvedDirection: preference === 'auto' ? computed : preference });
	}

	/**
	 * Where the coordinate badges go, in the host's own coordinates, while a formula is written.
	 *
	 * The badges live outside the sheet's frame rather than in its cells — so the frame stays
	 * between them and the table — which also means nothing lines them up for us: every position is
	 * measured off the drawn table. `start` is from the table's leading edge (either one: the sheet
	 * may run the other way), `top` from its top.
	 */
	coords(): void {
		if (!this.view.writingFormula) {
			if (this.view.coordColumns.length) {
				this.host.remember({ coordColumns: [] });
			}

			if (this.view.coordRows.length) {
				this.host.remember({ coordRows: [] });
			}

			return;
		}

		const host = this.host.element();
		const frame = host.getBoundingClientRect();
		const rtl = this.view.rtl;
		const columns = this.view.columns;
		const drawn = this.view.drawnRows;

		this.host.remember({
			coordColumns: [...host.querySelectorAll<HTMLElement>('.hub-spreadsheet__header[data-header]')].map((cell) => {
				const box = cell.getBoundingClientRect();
				const index = Number(cell.dataset['header']);

				return {
					start: Math.round(rtl ? frame.right - box.right : box.left - frame.left),
					width: Math.round(box.width),
					letter: columnLabel(index),
					alias: columns[index]?.key ?? ''
				};
			})
		});

		this.host.remember({
			coordRows: [...host.querySelectorAll<HTMLElement>('.hub-spreadsheet__row')].map((row, position) => {
				const box = row.getBoundingClientRect();

				return {
					top: Math.round(box.top - frame.top),
					height: Math.round(box.height),
					number: (drawn[position] ?? position) + 1
				};
			})
		});
	}

	/**
	 * PROTOTYPE — where each row's floating toggle goes, measured the way the coordinates are.
	 *
	 * Against the host's frame rather than inside a cell, so the toggle floats over the edge of the
	 * sheet instead of travelling with the cells, and re-measured as the sheet scrolls because the
	 * method reads the scroll.
	 */
	expansionToggles(): void {
		// Follow the sheet: reading the scroll puts the layer back on every scroll, the way the
		// frame itself moves.
		void this.view.scrollTop;
		void this.view.scrollLeft;

		if (!this.view.expandToggle || !this.view.hasExpansion) {
			if (this.view.expansionToggles.length) {
				this.host.remember({ expansionToggles: [] });
			}

			return;
		}

		const host = this.host.element();
		const frame = host.getBoundingClientRect();
		const drawn = this.view.drawnRows;

		this.host.remember({
			expansionToggles: [...host.querySelectorAll<HTMLElement>('.hub-spreadsheet__row')].map((row, position) => {
				const box = row.getBoundingClientRect();
				const index = drawn[position] ?? position;

				return {
					top: Math.round(box.top - frame.top),
					height: Math.round(box.height),
					key: this.view.keys[index],
					open: isExpandedOf(this.view, index)
				};
			})
		});
	}

	/**
	 * Where each row's grip and each column's grip go: a floating layer over the frame's edges rather
	 * than a column the owner has to make room for. Only the grip of what is under the pointer is
	 * drawn; every one is measured so it is ready.
	 */
	moveHandles(): void {
		void this.view.scrollTop;
		void this.view.scrollLeft;
		void this.view.columnWidths;
		void this.view.columns;

		const host = this.host.element();
		const frame = host.getBoundingClientRect();

		if (!this.view.canMoveRows) {
			if (this.view.rowHandles.length) {
				this.host.remember({ rowHandles: [] });
			}
		} else {
			const drawn = this.view.drawnRows;
			// The empty-state line is drawn as a row too, and there is nothing in it to move.
			const rows = host.querySelectorAll<HTMLElement>('.hub-spreadsheet__row:not(.hub-spreadsheet__row--empty)');

			this.host.remember({
				rowHandles: [...rows].map((row, position) => {
					const box = row.getBoundingClientRect();

					return {
						top: Math.round(box.top - frame.top),
						height: Math.round(box.height),
						row: drawn[position] ?? position
					};
				})
			});
		}

		if (!this.view.reorderableColumns) {
			if (this.view.columnHandles.length) {
				this.host.remember({ columnHandles: [] });
			}
		} else {
			const rtl = this.view.rtl;

			this.host.remember({
				columnHandles: [...host.querySelectorAll<HTMLElement>('.hub-spreadsheet__header[data-header]')].map((cell) => {
					const box = cell.getBoundingClientRect();

					return {
						start: Math.round(rtl ? frame.right - box.right : box.left - frame.left),
						width: Math.round(box.width),
						col: Number(cell.dataset['header'])
					};
				})
			});
		}
	}

	/**
	 * Where each column group's toggle goes, measured off the headers it folds.
	 *
	 * At the trailing edge of the group, or — when the group is folded and has no header of its own
	 * — at the trailing edge of the column before it, so the way back in stays where the group was.
	 */
	columnToggles(): void {
		void this.view.scrollTop;
		void this.view.scrollLeft;

		const groups = this.view.columnGroups;

		if (!groups.length) {
			if (this.view.columnToggles.length) {
				this.host.remember({ columnToggles: [] });
			}

			return;
		}

		const host = this.host.element();
		const frame = host.getBoundingClientRect();
		const rtl = this.view.rtl;
		const folded = new Set(this.view.collapsedColumns);
		const headers = [...host.querySelectorAll<HTMLElement>('.hub-spreadsheet__header[data-header]')];

		const boxAt = (index: number) => {
			const cell = headers.find((one) => Number(one.dataset['header']) === index);

			return cell ? cell.getBoundingClientRect() : null;
		};
		const leadingAt = (index: number): number | null => {
			const box = boxAt(index);

			return box ? Math.round(rtl ? frame.right - box.right : box.left - frame.left) : null;
		};
		const trailingAt = (index: number): number | null => {
			if (index < 0) {
				return 0;
			}

			const box = boxAt(index);

			return box ? Math.round(rtl ? frame.right - box.left : box.right - frame.left) : null;
		};

		// A folded run is not drawn, so its edge is the one it left behind: the leading edge of
		// the column that follows it, or the trailing edge of the one before when it was last.
		const drawn = this.view.drawnColumns;
		const boundaryOf = (group: HubOutlineGroup): number | null => {
			const after = drawn.find((index) => index > group.end);

			if (after !== undefined) {
				return leadingAt(after);
			}

			const before = [...drawn].reverse().find((index) => index < group.start);

			return before !== undefined ? trailingAt(before) : 0;
		};

		this.host.remember({
			columnToggles: groups
				.map((group) => {
					const open = !folded.has(group.id);
					const toggle = open ? trailingAt(group.end) : boundaryOf(group);

					return toggle === null ? null : { id: group.id, toggle, open };
				})
				.filter((one): one is SheetGroupToggle => one !== null)
		});
	}

	/**
	 * Where each row group's toggle goes, measured off the rows it folds.
	 *
	 * At the vertical middle of the row whose fold it is, at the frame's leading edge — a handle on
	 * the heading, not a cell's control.
	 */
	rowGroupToggles(): void {
		void this.view.scrollTop;
		void this.view.scrollLeft;

		const groups = this.view.rowGroups;

		if (!groups.length) {
			if (this.view.rowGroupToggles.length) {
				this.host.remember({ rowGroupToggles: [] });
			}

			return;
		}

		const host = this.host.element();
		const frame = host.getBoundingClientRect();
		const rows = [...host.querySelectorAll<HTMLElement>('.hub-spreadsheet__row')];
		const drawn = this.view.drawnRows;
		const folded = new Set(this.view.collapsedRows);

		const boxAt = (index: number) => {
			const position = drawn.indexOf(index);
			const row = position === -1 ? null : rows[position];

			return row ? row.getBoundingClientRect() : null;
		};

		// A folded run is not drawn, so its edge is the one it left behind: the top of the row
		// that follows it, or the bottom of the one before when it was last.
		const boundaryOf = (group: HubOutlineGroup): number => {
			const after = drawn.find((index) => index > group.end);
			const box = after !== undefined ? boxAt(after) : null;

			if (box) {
				return Math.round(box.top - frame.top);
			}

			const before = [...drawn].reverse().find((index) => index < group.start);
			const last = before !== undefined ? boxAt(before) : null;

			return last ? Math.round(last.bottom - frame.top) : 0;
		};

		this.host.remember({
			rowGroupToggles: groups
				.map((group) => {
					const open = !folded.has(group.id);

					if (open) {
						const box = boxAt(group.end);

						return box === null
							? null
							: { id: group.id, toggle: Math.round(box.top - frame.top + box.height / 2), open };
					}

					return { id: group.id, toggle: boundaryOf(group), open };
				})
				.filter((one): one is SheetGroupToggle => one !== null)
		});
	}

	/**
	 * Reads the viewport after it has scrolled, or been resized, or drawn its first rows.
	 *
	 * Kept in the state rather than as a stored geometry, so the window is worked out like
	 * everything else and nothing has to remember to recompute it. The row height is measured from
	 * the first row in the document, which is also the only row that is certainly there.
	 */
	viewportScroll(): void {
		const viewport = this.host.viewport();

		if (!viewport) {
			return;
		}

		this.host.remember({
			scrollTop: viewport.scrollTop,
			viewportHeight: viewport.clientHeight,
			scrollLeft: viewport.scrollLeft,
			viewportWidth: viewport.clientWidth
		});

		// The cell being edited has moved with the scroll, and so has the list hanging off it.
		if (this.view.editing) {
			this.sheet.formula.placeSuggestions();
		}

		if (!this.view.rowHeight) {
			const row = viewport.querySelector<HTMLElement>('.hub-spreadsheet__row');
			const height = row?.getBoundingClientRect().height ?? 0;

			// A row of nought is a sheet that has not been laid out — a closed tab, a hidden
			// panel. Keeping the last good measurement is better than throwing the window away.
			if (height > 0) {
				this.host.remember({ measuredRowHeight: height });
			}
		}
	}

	/**
	 * Keeps the viewport's measurements up to date while virtualising.
	 *
	 * It settles rather than loops. Measuring feeds the window, the window changes what is drawn,
	 * and the next pass measures the same numbers — a value set to what it already holds tells
	 * nobody, so the third pass does not happen. It reads the drawn rows so that a sheet whose
	 * data arrives later is measured when its first row finally exists, which is the common case
	 * and the one a single measurement at birth gets wrong.
	 */
	virtualViewport(): void {
		if (!this.view.virtual) {
			return;
		}

		void this.view.drawnRows;
		this.viewportScroll();
	}

	/**
	 * Measures the frozen tracks and turns the sizes into offsets.
	 *
	 * Reading layout has to happen once the page is written, or it forces a synchronous reflow in
	 * the middle of writing it, which is the classic way a grid loses frames while scrolling.
	 */
	frozen(): void {
		const columns = this.view.frozenColumns;
		const rows = this.view.frozenRows;
		const widths = this.columnWidths();

		if (columns <= 0 && rows <= 0) {
			this.host.remember({ columnOffsets: [], rowOffsets: [] });
			return;
		}

		const host = this.host.element();
		const bodyRows = [...host.querySelectorAll<HTMLElement>('.hub-spreadsheet__row')];

		this.host.remember({ columnOffsets: frozenOffsets(widths, columns) });

		// Frozen rows start below the header, which is itself pinned at the top.
		const headerHeight = host.querySelector<HTMLElement>('.hub-spreadsheet__header')?.getBoundingClientRect().height ?? 0;

		this.host.remember({
			rowOffsets: frozenOffsets(
				bodyRows.map((row) => row.getBoundingClientRect().height),
				rows
			).map((offset) => offset + Math.round(headerHeight))
		});
	}

	/**
	 * The width of every column, read off the headers by the index they carry.
	 *
	 * By index and not by position, because a windowed header holds the frozen columns and then
	 * the ones in view — so the third header in the document is rarely the third column. A width
	 * that is not on screen keeps whatever was measured last, which is what makes windowing the
	 * columns possible at all: they are measured once, while the sheet is still drawing them all.
	 */
	private columnWidths(): number[] {
		const total = this.view.columns.length;
		const known = [...this.view.measuredColumnWidths];

		known.length = total;

		for (const header of this.host.element().querySelectorAll<HTMLElement>('.hub-spreadsheet__header')) {
			const index = Number(header.getAttribute('data-header'));
			const width = header.getBoundingClientRect().width;

			if (Number.isInteger(index) && index >= 0 && index < total && width > 0) {
				known[index] = width;
			}
		}

		const measured = Array.from(known, (width) => width ?? 0);
		const previous = this.view.measuredColumnWidths;

		// Only when something actually moved. A fresh array is a fresh reference, and a reference
		// set after every render is a render after every render: the measurement feeds the window,
		// the window is drawn, and the drawing measures again for ever.
		if (measured.length !== previous.length || measured.some((width, index) => width !== previous[index])) {
			this.host.remember({ measuredColumnWidths: measured });
		}

		return measured;
	}
}
