/** A column's filter panel: opening it, and writing what the reader picks into the filters. */
import { parseDecimal } from '../../clipboard/clipboard-table';
import { toggleFilterValue, HubSpreadsheetFilter, withFilter } from '../../models/row-filters';
import { HubSpreadsheetColumn, HubSpreadsheetValue } from '../../models/spreadsheet.types';
import { filterChoicesOf, filterOf } from './sheet-panel-view';
import { SheetPart } from './sheet-part';
import { SheetKeyEvent } from './sheet-types';

export class SheetFilters<TRow> extends SheetPart<TRow> {
	toggleFilterChoice(column: HubSpreadsheetColumn<TRow>, value: HubSpreadsheetValue): void {
		const filter = filterOf(this.view, column);
		const all = filterChoicesOf(column, (key) => this.sheet.cursor.say(key, {})).map((choice) => choice.value);

		this.setColumnFilter(column, { ...filter, values: toggleFilterValue(filter.values, all, value) });
	}

	setFilterContains(column: HubSpreadsheetColumn<TRow>, text: string): void {
		this.setColumnFilter(column, { ...filterOf(this.view, column), contains: text });
	}

	/** Sets one end of a range from what was typed; text that is not a figure leaves that end open. */
	setFilterBound(column: HubSpreadsheetColumn<TRow>, end: 'min' | 'max', text: string): void {
		const value = parseDecimal(text, this.view.decimalMark);

		this.setColumnFilter(column, { ...filterOf(this.view, column), [end]: typeof value === 'number' ? value : null });
	}

	clearColumnFilter(column: HubSpreadsheetColumn<TRow>): void {
		this.setColumnFilter(column, null);
	}

	clearAllFilters(): void {
		this.host.publish({ filters: {} });
	}

	/**
	 * Opens a column's filter under its button, or closes it when it was the one open.
	 *
	 * Placed against the host, as the structural menu is, so it travels with a scrolled page. The
	 * keyboard goes into the panel, and comes back to the button when `Escape` closes it.
	 */
	toggleFilter(event: { readonly currentTarget: EventTarget | null }, col: number): void {
		if (this.view.filterOpen?.col === col) {
			this.closeFilter();

			return;
		}

		const host = this.host.element().getBoundingClientRect();
		const box = (event.currentTarget as HTMLElement).getBoundingClientRect();

		this.sheet.menu.closeMenu();
		this.host.remember({
			filterOpen: {
				col,
				x: Math.max(0, this.view.rtl ? host.right - box.right : box.left - host.left),
				y: box.bottom - host.top
			}
		});

		this.host.afterRender(() =>
			this.host
				.element()
				.querySelector<HTMLElement>('.hub-spreadsheet__filter input, .hub-spreadsheet__filter button:not(:disabled)')
				?.focus()
		);
	}

	/** Closes the open filter; with `restoreFocus`, the keyboard goes back to the button that opened it. */
	closeFilter(restoreFocus = false): void {
		const open = this.view.filterOpen;

		if (!open) {
			return;
		}

		this.host.remember({ filterOpen: null });

		if (restoreFocus) {
			this.host.element().querySelector<HTMLElement>(`[data-filter-toggle="${open.col}"]`)?.focus();
		}
	}

	/**
	 * Keeps the grid's keys off the filter button, which sits inside the table: `Enter` there would
	 * otherwise open the cell under the cursor instead of pressing the button.
	 */
	onFilterToggleKeydown(event: Pick<SheetKeyEvent, 'key' | 'preventDefault' | 'stopPropagation'>): void {
		event.stopPropagation();

		if (event.key === 'Escape' && this.view.filterOpen) {
			event.preventDefault();
			this.closeFilter(true);
		}
	}

	onFilterKeydown(event: Pick<SheetKeyEvent, 'key' | 'preventDefault' | 'stopPropagation'>): void {
		if (event.key === 'Escape') {
			event.preventDefault();
			event.stopPropagation();
			this.closeFilter(true);
		}
	}

	private setColumnFilter(column: HubSpreadsheetColumn<TRow>, filter: HubSpreadsheetFilter | null): void {
		this.host.publish({ filters: withFilter(this.view.filters, column.key, filter) });
	}
}
