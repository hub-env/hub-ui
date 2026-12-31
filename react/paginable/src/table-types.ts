import type { HTMLAttributes, ReactNode } from 'react';
import type { TableBreakpoint } from '../../../projects/paginable/src/lib/constants/breakpoints';
import type { HubTableLayoutTrigger } from '../../../projects/paginable/src/lib/constants/table-layout';
import type { SelectionTypes } from '../../../projects/paginable/src/lib/enums/selection-types';
import type { HubPaginableResource } from '../../../projects/paginable/src/lib/interfaces/paginable-resource';
import type { PaginableTableOptions } from '../../../projects/paginable/src/lib/interfaces/paginable-table-options';
import type { PaginableTableOrdination } from '../../../projects/paginable/src/lib/interfaces/paginable-table-ordination';
import type { PaginationState } from '../../../projects/paginable/src/lib/interfaces/pagination-state';
import type { TableRow } from '../../../projects/paginable/src/lib/interfaces/table-row';
import type { TableRowEvent } from '../../../projects/paginable/src/lib/interfaces/table-row-event';
import type {
	PaginableActionButton,
	PaginableColumnResizeEvent,
	PaginableTableDropdown,
	PaginableTableHeader
} from './interfaces';
import type { PaginableStateDefault } from './types';

/** What `renderCell` receives. */
export interface HubTableCellContext<T = any> {
	/** The column of the cell. */
	header: PaginableTableHeader;
	/** The record. */
	item: T;
	/** The record with its selection and folding state. */
	row: TableRow<T>;
	/** The value of the column in the record. */
	property: any;
}

/** What `renderHeader` receives. */
export interface HubTableHeaderContext {
	/** The column of the header cell. */
	header: PaginableTableHeader;
	/** The property of the definition named like the column. */
	property: any;
}

/** What `renderFilter` receives: the column and the value of its filter. */
export interface HubTableFilterContext {
	/** The filtered column. */
	header: PaginableTableHeader;
	/** What the filter holds, `null` while it holds nothing. */
	value: any;
	/** Writes the value of the filter. The table publishes it after `debounce`. */
	onValueChange: (value: unknown) => void;
}

/** What `renderRow` receives. */
export interface HubTableRowContext<T = any> {
	/** The record with its selection and folding state. */
	row: TableRow<T>;
	/** Position of the record within the rows on screen. */
	index: number;
}

/** What `renderExpandingRow` receives. */
export interface HubTableExpandingRowContext<T = any> {
	/** The unfolded record. */
	row: TableRow<T>;
	/** `colSpan` of a cell that takes the whole row. */
	colspan: number;
}

/** What `renderCard` receives for each record. */
export interface HubTableCardContext<T = any> {
	/** The record. */
	data: T;
	/** Position of the record within the rows on screen. */
	index: number;
}

/** Props of {@link HubTable}. */
export interface HubTableProps<T = any> extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'defaultValue' | 'resource'> {
	/** Identifier of the table, which its rows-per-page controls are named after. */
	id?: string;
	/** Looks and behaviour: stripes, hover, variant, direction and scrolling. */
	options?: PaginableTableOptions;
	/** Milliseconds without typing before the search and the filters are published. @default 0 */
	debounce?: number;
	/** Columns, as names or definitions, when the application keeps them. A resize changes them. */
	headers?: Array<PaginableTableHeader | string>;
	/** Columns at first. @default [] */
	defaultHeaders?: Array<PaginableTableHeader | string>;
	/** Called with the columns after a resize. */
	onHeadersChange?: (headers: Array<PaginableTableHeader | string>) => void;
	/** Lets the person resize columns with the mouse or the keyboard. @default false */
	resizableColumns?: boolean;
	/** Called once per finished resize. */
	onColumnResize?: (event: PaginableColumnResizeEvent) => void;
	/** Values of the column filters, when the application keeps them. */
	filters?: Record<string, {}> | null;
	/** Filters at first. @default {} */
	defaultFilters?: Record<string, {}> | null;
	/** Called with the values of the filters when the person changes them. */
	onFiltersChange?: (filters: Record<string, {}> | null) => void;
	/** The records, or one page of them with its page, size and total. */
	data?: T[] | PaginationState | null;
	/** A request with its records, loading state and failure. It wins over `data`. */
	resource?: HubPaginableResource<T> | null;
	/** Sizes the person can choose. @default [10, 20, 50, 100] */
	perPageOptions?: number[];
	/** Page shown, when the application keeps it. */
	page?: number | null;
	/** Page shown at first. @default null */
	defaultPage?: number | null;
	/** Called with each new page. */
	onPageChange?: (page: number | null) => void;
	/** Rows per page, when the application keeps it. */
	perPage?: number | null;
	/** Rows per page at first. @default 10 */
	defaultPerPage?: number | null;
	/** Called with each new page size. */
	onPerPageChange?: (perPage: number | null) => void;
	/** Total of records, when `data` is only one page of them. */
	totalItems?: number | null;
	/** Total at first. @default null */
	defaultTotalItems?: number | null;
	/** Called with the total that a page of records declares. */
	onTotalItemsChange?: (totalItems: number | null) => void;
	/** Column the rows are ordered by, when the application keeps it. */
	ordination?: PaginableTableOrdination;
	/** Order at first. */
	defaultOrdination?: PaginableTableOrdination;
	/** Called when the person orders by a column. */
	onOrdinationChange?: (ordination: PaginableTableOrdination) => void;
	/**
	 * Draws the pagination bar. With a plain array and no `totalItems`, the table also searches,
	 * filters, orders and pages it. @default true
	 */
	paginate?: boolean;
	/** Property of a record that is its value in the selection. Without it, the record itself. */
	bindValue?: string;
	/** Whether the loading state shows, when the application keeps it. */
	loading?: boolean;
	/** Loading state at first. @default false */
	defaultLoading?: boolean;
	/** Called when the loading state of `resource` changes. */
	onLoadingChange?: (loading: boolean) => void;
	/** A failure. While it is truthy the error state shows. */
	error?: unknown;
	/** Failure at first. @default null */
	defaultError?: unknown;
	/** Called when the failure of `resource` changes. */
	onErrorChange?: (error: unknown) => void;
	/** Component of the loading state of this table. */
	loadingComponent?: PaginableStateDefault | null;
	/** Component of the error state of this table. */
	errorComponent?: PaginableStateDefault | null;
	/** Component of the empty state of this table. */
	noResultsComponent?: PaginableStateDefault | null;
	/** Where the pagination bar is drawn. @default 'bottom' */
	paginationPosition?: 'bottom' | 'top' | 'both';
	/** Shows how many records are on screen out of the total. @default true */
	paginationInfo?: boolean;
	/** Keeps the expander column pinned while the table scrolls. @default false */
	stickyActions?: boolean;
	/** Pins the header while the body scrolls. @default false */
	stickyHeader?: boolean;
	/** Draws the table without outer border or cell rules. @default false */
	flush?: boolean;
	/** Draws the fields inside the cells without border, with their messages in a tooltip. @default false */
	flushFields?: boolean;
	/** Actions on the selected records, above the table. */
	batchActions?: Array<PaginableTableDropdown | PaginableActionButton>;
	/** One row (`single`, or `true`), several (`multiple`) or none. @default null */
	selectable?: SelectionTypes | boolean | null;
	/** Lets several rows be selected when `selectable` is on. @default false */
	multiple?: boolean;
	/** While something is selected, a click on a row selects it instead of opening it. @default false */
	selectWhileSelecting?: boolean;
	/** Shows the search box. @default true */
	searchable?: boolean;
	/** Term the table is searched by, when the application keeps it. */
	searchTerm?: string;
	/** Term at first. @default '' */
	defaultSearchTerm?: string;
	/** Called with the term once the person stops typing. */
	onSearchTermChange?: (term: string) => void;
	/** How a record matches the term, which arrives trimmed and lowercased. */
	searchFn?: (item: T, term: string) => boolean;
	/** Whether two selection values are the same record. */
	compareFn?: (a: any, b: any) => boolean;
	/** Called when a row is clicked, or activated with Enter or Space. */
	clickFn?: (event: TableRowEvent<T>) => void | Promise<void>;
	/** Class of the rows, or what gives it for each record. */
	rowClass?: string | ((item: T) => string);
	/** Breakpoint under which the table scrolls sideways. */
	responsive?: TableBreakpoint | null;
	/** Draws each record as a card under this width: `true`, a breakpoint or a CSS length. @default false */
	list?: HubTableLayoutTrigger;
	/** The same as `list`, with the cards in a grid. @default false */
	grid?: HubTableLayoutTrigger;
	/** Width under which the actions of a row fold behind one trigger. It needs an actions adapter. */
	actionsMenu?: HubTableLayoutTrigger;
	/** Content next to the search box while the table is drawn as cards. */
	toolbar?: ReactNode;
	/** The selection, when the application keeps it: one value in single mode, a list in multiple. */
	value?: any;
	/** Selection at first. */
	defaultValue?: any;
	/** Called when the person changes the selection. */
	onValueChange?: (value: any) => void;
	/** Name the selected values are sent with in a form, as text. */
	name?: string;
	/** Disables everything the table draws to act on the records. @default false */
	disabled?: boolean;
	/** Draws a whole row, as `tr` elements, instead of the built-in one. */
	renderRow?: (context: HubTableRowContext<T>) => ReactNode;
	/** Content of the header cells, by the property of the column. */
	renderHeader?: Record<string, (context: HubTableHeaderContext) => ReactNode>;
	/** Content of the cells, by the property of the column. */
	renderCell?: Record<string, (context: HubTableCellContext<T>) => ReactNode>;
	/** Content of the filter fields, by the property of the column. */
	renderFilter?: Record<string, (context: HubTableFilterContext) => ReactNode>;
	/** Rows under an unfolded record, as `tr` elements. It adds the column that unfolds them. */
	renderExpandingRow?: (context: HubTableExpandingRowContext<T>) => ReactNode;
	/** Content of each card while the table is drawn as cards. */
	renderCard?: (context: HubTableCardContext<T>) => ReactNode;
	/** Content of the empty state. */
	renderNoResults?: (context: { colspan: number; filters?: Record<string, unknown> }) => ReactNode;
	/** Content of the loading state. */
	renderLoading?: (context: { colspan: number }) => ReactNode;
	/** Content of the error state. */
	renderError?: (context: { error: unknown; colspan: number }) => ReactNode;
}

/** What the `ref` of a table gives. */
export interface HubTableHandle<T = any> {
	/** The host element, for what only the DOM can do, such as scrolling to the table. */
	element: HTMLElement | null;
	/** A record as the table keeps it: folded and not selected. */
	transformIntoRow(data: T): TableRow<T>;
	/** Empties the search box and publishes the empty term at once. */
	clearSearch(): void;
	/** Orders by a column, or turns its order round. */
	sort(header: PaginableTableHeader): void;
	/** The `aria-sort` of a column. */
	ariaSortFor(header: PaginableTableHeader): 'ascending' | 'descending' | 'none' | null;
	/** Name of a column in the label of a control. */
	columnName(header: PaginableTableHeader, title?: unknown): string;
	/** Text of a batch action: its `label`, or its `title`. */
	batchActionLabel(action: PaginableActionButton): PaginableActionButton['label'];
	/** The colour an action paints with. */
	actionAccent(action: PaginableActionButton): string | null;
	/** Folds or unfolds a row. */
	toggleExpandedRow(row: TableRow<T>): void;
	/** Selects every row on screen, or none. */
	toggleAll(): void;
	/** Selects a row, or releases it. */
	toggle(row: TableRow<T>): void;
	/** Ticks the rows on screen that the selection holds. */
	markSelected(): void;
	/** Calls `onValueChange` with the selection. */
	emitValue(): void;
	/** Makes the filter fields follow the columns. A column that was filterable keeps what was typed. */
	initializeFilterFG(): void;
	/** Empties every filter and publishes it. */
	clearFilters(): void;
	/** The class `rowClass` gives a row. */
	_getRowClass(row: TableRow<T>): string;
}
