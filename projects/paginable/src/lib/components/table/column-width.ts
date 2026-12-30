/**
 * Widths of the columns: their bounds, what a resize handle reports and the gestures that change them.
 */
import type { PaginableTableHeaderShape } from '../../interfaces/paginable-table-header.shape';

/** A column, whatever types its texts and buttons have. */
type Header = PaginableTableHeaderShape<any, any, any, any>;

/** Smallest width a column can be resized to when it declares no `minWidth`. */
const DEFAULT_MIN_COLUMN_WIDTH = 48;

/** Width a column is being dragged to. */
export interface DragWidth {
	property: string;
	width: number;
}

/** A pointer gesture on a resize handle. */
export interface ColumnDrag<H> {
	header: H;
	pointerId: number;
	startX: number;
	startWidth: number;
}

/** Whether the header cell of a column gets a resize handle. */
export function isColumnResizable(header: Header, resizableColumns: boolean): boolean {
	return !header.onlyButtons && (header.resizable ?? resizableColumns);
}

/** Lower bound of a column's width in pixels. */
export function minColumnWidth(header: Header): number {
	return header.minWidth ?? DEFAULT_MIN_COLUMN_WIDTH;
}

/** Upper bound of a column's width in pixels, or `null` when unbounded. */
export function maxColumnWidth(header: Header): number | null {
	return header.maxWidth ?? null;
}

/** Clamps a width to the column's bounds. */
export function clampColumnWidth(header: Header, width: number): number {
	return Math.min(maxColumnWidth(header) ?? Infinity, Math.max(minColumnWidth(header), Math.round(width)));
}

/** CSS width of the column's `<col>`. A number is pixels within the bounds; a string is any CSS length. */
export function columnCssWidth(header: Header, dragging: DragWidth | null): string | null {
	if (dragging && dragging.property === header.property) {
		return `${dragging.width}px`;
	}
	if (typeof header.width === 'number') {
		return `${clampColumnWidth(header, header.width)}px`;
	}
	return header.width ?? null;
}

/** Current width in pixels for `aria-valuenow`, or `null` when it is not known yet. */
export function handleWidth(header: Header, dragging: DragWidth | null, measured: Record<string, number>): number | null {
	if (dragging && dragging.property === header.property) {
		return dragging.width;
	}
	if (typeof header.width === 'number') {
		return header.width;
	}
	return measured[header.property] ?? null;
}

/** The value in pixels, because without a maximum a screen reader would read the number as a percentage. */
export function handleWidthText(width: number | null): string | null {
	return width === null ? null : `${width} px`;
}

/** Width of the header cell that holds the handle. */
export function cellWidth(handle: EventTarget | null): number {
	return (handle as HTMLElement).closest('th')!.getBoundingClientRect().width;
}

/**
 * Widths, by property, of the columns sized by the browser, which a focusable separator has to
 * report. `null` when every resizable column declares its own.
 */
export function measureColumns(
	host: HTMLElement,
	headers: ReadonlyArray<Header>,
	resizableColumns: boolean
): Record<string, number> | null {
	const pending = headers.filter((header) => isColumnResizable(header, resizableColumns) && typeof header.width !== 'number');
	if (!pending.length) {
		return null;
	}
	const cells = Array.from(host.querySelector<HTMLTableElement>('.hub-table__element')?.tHead?.rows[0]?.cells ?? []);
	const widths: Record<string, number> = {};
	for (const { property } of pending) {
		const cell = cells.find((candidate) => candidate.dataset['col'] === property);
		if (cell) {
			widths[property] = Math.round(cell.getBoundingClientRect().width);
		}
	}
	return widths;
}

/**
 * Starts a drag on a handle: keeps the pointer on it and notes where it began.
 *
 * @returns The gesture, or `null` when it was not the main button.
 */
export function startColumnDrag<H>(header: H, event: PointerEvent): ColumnDrag<H> | null {
	if (event.button !== 0) {
		return null;
	}
	event.preventDefault();
	event.stopPropagation();
	const handle = event.currentTarget as HTMLElement;
	handle.setPointerCapture(event.pointerId);
	return { header, pointerId: event.pointerId, startX: event.clientX, startWidth: cellWidth(handle) };
}

/** Width of the dragged column with the pointer where it is now. */
export function draggedWidth<H extends Header>(drag: ColumnDrag<H>, clientX: number, rtl: boolean): number {
	const delta = (clientX - drag.startX) * (rtl ? -1 : 1);
	return clampColumnWidth(drag.header, drag.startWidth + delta);
}

/**
 * What a key does on a handle: arrows step the width, Home and End take it to its bounds.
 *
 * @param headers The column definitions as written, which hold the live width while a held key repeats.
 * @returns The width before and after, or `null` for any other key.
 */
export function keyedWidth(
	header: Header,
	headers: ReadonlyArray<Header | string>,
	event: KeyboardEvent,
	rtl: boolean
): { current: number; next: number } | null {
	const step = event.shiftKey ? 50 : 10;
	const toEnd = rtl ? -1 : 1;
	const live = headers.find((entry) => typeof entry !== 'string' && entry.property === header.property);
	const liveWidth = typeof live === 'object' ? live.width : undefined;
	const current =
		typeof liveWidth === 'number' ? clampColumnWidth(header, liveWidth) : Math.round(cellWidth(event.currentTarget));
	let next: number;
	switch (event.key) {
		case 'ArrowRight':
			next = current + step * toEnd;
			break;
		case 'ArrowLeft':
			next = current - step * toEnd;
			break;
		case 'Home':
			next = minColumnWidth(header);
			break;
		case 'End':
			next = maxColumnWidth(header) ?? current;
			break;
		default:
			return null;
	}
	event.preventDefault();
	event.stopPropagation();
	return { current, next: clampColumnWidth(header, next) };
}

/**
 * The definitions with a width written into one column. A column given as a name becomes a
 * definition.
 */
export function headersWithWidth<H extends Header>(
	headers: ReadonlyArray<H | string>,
	property: string,
	width: number
): { headers: Array<H | string>; header: H } {
	let header!: H;
	const next = headers.map((entry) => {
		const current = typeof entry === 'string' ? ({ title: entry, property: entry } as H) : entry;
		if (current.property !== property) {
			return entry;
		}
		return (header = { ...current, width });
	});
	return { headers: next, header };
}
