import {
	forwardRef,
	Fragment,
	useCallback,
	useContext,
	useMemo,
	useReducer,
	useRef,
	useState,
	type CSSProperties,
	type Ref
} from 'react';
import { flushSync } from 'react-dom';
import {
	HUB_FIELD_FEEDBACK,
	HubOutletScope,
	HUB_TRANSLATION_PREFIX,
	HubHost,
	hubClassNames,
	hubTranslate,
	isHubSubscribable,
	resolveHubAccent,
	ucfirst,
	useHubControlled,
	useHubEvent,
	useHubHandle,
	useHubId,
	useHubLayoutEffect,
	useHubTranslation
} from 'react-hub-ui-utils';
import {
	columnCssWidth,
	draggedWidth,
	headersWithWidth,
	keyedWidth,
	measureColumns,
	startColumnDrag,
	type ColumnDrag,
	type DragWidth
} from '../../../projects/paginable/src/lib/components/table/column-width';
import {
	appliesAt,
	NO_THRESHOLDS,
	tableLayout,
	watchTableLayout,
	type TableThresholds
} from '../../../projects/paginable/src/lib/components/table/table-layout-logic';
import {
	actionColor,
	ariaSort,
	batchActionClasses,
	coherentPage,
	filterName,
	fixTableHeaders,
	headerName,
	isFilterSet,
	nextOrdination,
	pageRows,
	responsiveClassName,
	searchableKeys,
	selectionReader,
	selectionNeedle,
	selectionToggled,
	selectionValues,
	selectionWithRows,
	sortSelectOrdination,
	sortSelectValue,
	tablePages,
	tableRow,
	tableSelection,
	withDropdownDefaults,
	type SelectionRules
} from '../../../projects/paginable/src/lib/components/table/table-logic';
import { perPageSteps, listRowClass } from '../../../projects/paginable/src/lib/components/list/list-tree';
import { StickyColumns } from '../../../projects/paginable/src/lib/directives/sticky-columns';
import { SelectionTypes } from '../../../projects/paginable/src/lib/enums/selection-types';
import type { MenuFilterValue } from '../../../projects/paginable/src/lib/interfaces/column-filter-event';
import type { TableRow } from '../../../projects/paginable/src/lib/interfaces/table-row';
import { PaginationLogic } from '../../../projects/paginable/src/lib/services/pagination-logic';
import { TableClientData } from '../../../projects/paginable/src/lib/services/table-client-data';
import { readPaginableSource } from '../../../projects/paginable/src/lib/utils/paginable-source';
import { HUB_PAGINABLE_ACTIONS, useHubPaginableActions } from './actions';
import type { HubDropdownHandle } from './dropdown';
import { HUB_PAGINABLE_FORM_CONTROLS, useHubPaginableControl, type HubPaginableControlOptions } from './form-controls';
import type { PaginableActionButton, PaginableTableDropdown, PaginableTableHeader } from './interfaces';
import { HubPaginator } from './paginator';
import { useHubPaginable, useHubPaginableDefaults } from './services';
import { useHubFormReset } from './form-reset';
import { HubPaginableStateOutlet } from './state-outlet';
import { HubPaginableTableDropdown } from './table-dropdown';
import { HUB_TABLE_LOCK } from './table-lock';
import { FilterCell, HeaderCell, SortOptions, type ColumnResizeHandlers } from './table-head';
import { AsyncText, RecordRow } from './table-row';
import { TableError, TableLoading, TableNoResults } from './table-states';
import type { HubTableHandle, HubTableProps } from './table-types';

export type * from './table-types';

const PREFIX = 'HUBUI.PAGINABLE';
/** A span no table reaches: the browser cuts it to the columns there are. */
const FULL = 1000;
const NO_ITEMS: any[] = [];
const NO_HEADERS: Array<PaginableTableHeader | string> = [];
const NO_FILTERS: Record<string, {}> = {};
const NO_ACTIONS: Array<PaginableTableDropdown | PaginableActionButton> = [];
const engine = new TableClientData(new PaginationLogic());

/* Written as bundlers look for it, to replace it with the text. */
declare const process: { env: { NODE_ENV?: string } };

function explains(): boolean {
	try {
		return process.env.NODE_ENV !== 'production';
	} catch {
		return false;
	}
}

/**
 * A key for each column that stays with it when others are hidden or reordered. Columns of buttons
 * have no property, and two columns may show the same one.
 */
function columnKeys(headers: PaginableTableHeader[]): Map<PaginableTableHeader, string> {
	const seen = new Map<string, number>();
	return new Map(
		headers.map((header) => {
			const name = header.property ?? '';
			const times = seen.get(name) ?? 0;
			seen.set(name, times + 1);
			return [header, `${times}:${name}`];
		})
	);
}

const sameList = (one: ReadonlyArray<unknown>, other: ReadonlyArray<unknown>) =>
	one.length === other.length && one.every((each, index) => Object.is(each, other[index]));

/** One search box, page size or other control, drawn by the form controls adapter. */
function AdapterControl({
	kind,
	disabled,
	...options
}: HubPaginableControlOptions & { kind: 'input' | 'select'; disabled: boolean }) {
	const { ref } = useHubPaginableControl<HTMLSpanElement>(kind, options);
	const element = useRef<HTMLSpanElement | null>(null);
	const attach = useCallback(
		(node: HTMLSpanElement | null) => {
			element.current = node;
			ref(node);
		},
		[ref]
	);
	/* An adapter has no way to be told, so what it built is taken out of reach as a whole. */
	useHubLayoutEffect(() => {
		element.current!.toggleAttribute('inert', disabled);
	}, [disabled]);
	return <span ref={attach} style={{ display: 'contents' }} />;
}

/** The folded batch actions, drawn by the actions adapter. */
function CollapsedBatch({
	actions,
	moreLabel,
	disabled,
	run
}: {
	actions: Array<PaginableTableDropdown | PaginableActionButton>;
	moreLabel: string;
	disabled: boolean;
	run: (action: PaginableActionButton) => void;
}) {
	const invoke = useHubEvent(run);
	const { ref } = useHubPaginableActions<any, HTMLDivElement>(actions, {
		collapsed: true,
		moreLabel,
		placement: 'bottom-start',
		invoke,
		disabled
	});
	return <div className="hub-table__batch-actions" ref={ref} />;
}

/**
 * Which columns are hidden. An answer that arrives later leaves its column on screen until it says
 * otherwise.
 */
function useHiddenColumns(headers: PaginableTableHeader[]): (header: PaginableTableHeader) => boolean {
	const [later] = useState(() => new Map<PaginableTableHeader, { source: any; hidden: boolean; stop?: () => void }>());
	const [, repaint] = useReducer((count: number) => count + 1, 0);
	const found = new Map<PaginableTableHeader, boolean>();

	for (const header of headers) {
		if (typeof header.hidden !== 'function') {
			found.set(header, !!header.hidden);
			continue;
		}
		/* A column that once answered later is not asked again: each call would start another request. */
		let entry = later.get(header);
		if (!entry) {
			/* Definitions written in the JSX are new on every render, so the last answer of the column stands. */
			const before = [...later].find(([known]) => known.property === header.property)?.[1];
			const answer: any = header.hidden();
			if (!isHubSubscribable(answer) && !(answer instanceof Promise)) {
				found.set(header, !!answer);
				continue;
			}
			later.set(header, (entry = { source: answer, hidden: before?.hidden ?? false }));
		}
		found.set(header, entry.hidden);
	}

	useHubLayoutEffect(() => {
		for (const [header, entry] of later) {
			if (!headers.includes(header)) {
				entry.stop?.();
				later.delete(header);
				continue;
			}
			if (entry.stop) continue;
			const tell = (value: unknown) => {
				if (entry.hidden === !!value) return;
				entry.hidden = !!value;
				repaint();
			};
			if (isHubSubscribable(entry.source)) {
				const subscription = entry.source.subscribe(tell);
				entry.stop = () => subscription.unsubscribe();
			} else {
				let listening = true;
				entry.source.then(
					(value: unknown) => listening && tell(value),
					() => undefined
				);
				entry.stop = () => (listening = false);
			}
		}
	});
	useHubLayoutEffect(
		() => () => {
			for (const entry of later.values()) {
				entry.stop?.();
				entry.stop = undefined;
			}
		},
		[]
	);

	return (header) => !!found.get(header);
}

/** The table behind `HubTable`, kept apart so that the export can carry its type argument. */
function HubTableInner<T>(props: HubTableProps<T>, ref: Ref<HubTableHandle<T>>) {
	const config = useHubPaginable().config.defaults ?? {};
	const {
		id: givenId,
		options = {},
		debounce = config.debounce ?? 0,
		headers: givenHeaders,
		defaultHeaders = NO_HEADERS,
		onHeadersChange,
		resizableColumns = config.resizableColumns ?? false,
		onColumnResize,
		filters: givenFilters,
		defaultFilters = NO_FILTERS,
		onFiltersChange,
		data,
		resource = null,
		perPageOptions = config.perPageOptions ?? [10, 20, 50, 100],
		page: givenPage,
		defaultPage = null,
		onPageChange,
		perPage: givenPerPage,
		defaultPerPage = config.perPage ?? 10,
		onPerPageChange,
		totalItems: givenTotal,
		defaultTotalItems = null,
		onTotalItemsChange,
		ordination: givenOrdination,
		defaultOrdination,
		onOrdinationChange,
		paginate = config.paginate ?? true,
		bindValue,
		loading: givenLoading,
		defaultLoading = false,
		onLoadingChange,
		error: givenError,
		defaultError = null,
		onErrorChange,
		loadingComponent = null,
		errorComponent = null,
		noResultsComponent = null,
		paginationPosition = config.paginationPosition ?? 'bottom',
		paginationInfo = config.paginationInfo ?? true,
		stickyActions = false,
		stickyHeader = false,
		flush = false,
		flushFields = false,
		batchActions: givenActions = NO_ACTIONS,
		selectable: givenSelectable,
		multiple = false,
		selectWhileSelecting = false,
		searchable = config.searchable ?? true,
		searchTerm: givenTerm,
		defaultSearchTerm = '',
		onSearchTermChange,
		searchFn,
		compareFn,
		clickFn,
		rowClass,
		responsive = null,
		list = false,
		grid = false,
		actionsMenu = false,
		toolbar = null,
		value: givenValue,
		defaultValue,
		onValueChange,
		name,
		disabled = false,
		renderRow,
		renderHeader,
		renderCell,
		renderFilter,
		renderExpandingRow,
		renderCard,
		renderNoResults,
		renderLoading,
		renderError,
		className,
		style,
		...rest
	} = props;

	const [writtenHeaders, setHeaders] = useHubControlled(givenHeaders, defaultHeaders, onHeadersChange);
	const [filters, setFilters] = useHubControlled(givenFilters, defaultFilters, onFiltersChange);
	const [page, setPage] = useHubControlled(givenPage, defaultPage, onPageChange);
	const [perPage, setPerPage] = useHubControlled(givenPerPage, defaultPerPage, onPerPageChange);
	const [totalItems, setTotalItems] = useHubControlled(givenTotal, defaultTotalItems, onTotalItemsChange);
	const [ordination, setOrdination] = useHubControlled<PaginableTableOrdinationValue>(
		givenOrdination,
		defaultOrdination,
		onOrdinationChange as ((value: PaginableTableOrdinationValue) => void) | undefined
	);
	const [searchTerm, setSearchTerm] = useHubControlled(givenTerm, defaultSearchTerm, onSearchTermChange);
	const [ownLoading] = useHubControlled(givenLoading, defaultLoading);
	const [ownError] = useHubControlled<unknown>(givenError, defaultError);
	/* Ticks, folds and filter fields change objects that React cannot see. */
	const [, repaint] = useReducer((count: number) => count + 1, 0);

	const changed = <V,>(current: V, next: V, set: (value: V) => void) => {
		if (!Object.is(current, next)) set(next);
	};

	const [model] = useState(() => ({
		source: null as T[] | null,
		rows: [] as Array<TableRow<T>>,
		resourceItems: null as T[] | null,
		value: selectionValues(defaultValue),
		allSelected: false,
		/** The `value` the selection was last read from, and the one the table itself published. */
		read: undefined as unknown,
		marked: null as Array<TableRow<T>> | null,
		bindValue,
		compareFn,
		form: {} as Record<string, any>,
		names: null as string | null,
		readFilters: null as string | null,
		publishedFilters: null as unknown,
		query: null as string | null,
		headers: [] as Array<PaginableTableHeader | string>,
		drag: null as ColumnDrag<PaginableTableHeader> | null,
		dragWidth: 0,
		dropdowns: new Set<HubDropdownHandle>()
	}));
	model.headers = writtenHeaders;

	const headers = useMemo(() => fixTableHeaders<PaginableTableHeader>(writtenHeaders), [writtenHeaders]);
	const hidden = useHiddenColumns(headers);
	const columns = headers.filter((header) => !hidden(header));
	const keys = columnKeys(headers);
	const headerFilters = headers.filter((header) => header.filter);
	const hasColumnFilters = headerFilters.some(({ filter }) => filter?.mode !== 'menu');
	const hasMenuFilters = headerFilters.some(({ filter }) => filter?.mode === 'menu');

	/* A failed resource has nothing to hand over and rethrows from `value()`. */
	const failure = resource ? (resource.error() ?? null) : null;
	const loading = resource ? resource.isLoading() : ownLoading;
	const error = resource ? failure : ownError;
	const resourceValue = resource && !failure ? resource.value() : undefined;
	const loaded = resource && !failure ? readPaginableSource<T>(resourceValue) : null;
	const given = readPaginableSource<T>(data as T[] | null | undefined);

	if (!resource) model.resourceItems = null;
	else if (loaded) model.resourceItems = loaded.items;
	const source: T[] = model.resourceItems ?? (given.items.length ? given.items : (NO_ITEMS as T[]));
	const sourceIsArray = resource && !failure ? Array.isArray(resourceValue) : Array.isArray(data);
	if (source !== model.source) {
		/* The same records in a new array keep their rows as they are. */
		if (!model.source || !sameList(source, model.source)) model.rows = source.map((item) => tableRow(item));
		model.source = source;
	}

	const clientMode = paginate && sourceIsArray && totalItems == null;
	const filtered = clientMode
		? engine.process(model.rows, {
				searchTerm,
				searchKeys: searchableKeys(headers),
				searchFn: (searchFn as ((item: T, term: string) => boolean) | undefined) ?? null,
				headers,
				filters: filters as Record<string, unknown> | null,
				ordination: ordination ?? null
			})
		: model.rows;
	const rows = clientMode ? pageRows(filtered, perPage, page) : model.rows;
	const pages = tablePages(perPage, clientMode ? filtered.length : null, totalItems);

	const selectable = tableSelection(givenSelectable);
	const multipleSelectable = selectable === SelectionTypes.Multiple || multiple;
	const rules: SelectionRules = { bindValue, compare: compareFn };
	const batchActions = useMemo(() => withDropdownDefaults(givenActions), [givenActions]);

	const markSelected = () => {
		const shown = model.marked;
		if (!shown?.length) return;
		const isSelected = selectionReader(model.value, compareFn);
		for (const row of shown) row.selected = isSelected(selectionNeedle(row, bindValue));
		model.allSelected = shown.every((row) => row.selected);
	};
	let remark = !model.marked || !sameList(model.marked, rows);
	if (model.bindValue !== bindValue || model.compareFn !== compareFn) {
		model.bindValue = bindValue;
		model.compareFn = compareFn;
		remark = true;
	}
	if (givenValue !== undefined && givenValue !== model.read) {
		model.read = givenValue;
		model.value = selectionValues(givenValue);
		remark = true;
	}
	if (remark) {
		model.marked = rows;
		markSelected();
	}

	/* The fields of the filters: one for each filterable column, empty when the columns change. */
	const names = headerFilters.map(filterName).join('\n');
	/* By content: an object written in the JSX is new on every render and would undo what is being typed. */
	const writtenFilters = JSON.stringify(filters ?? null);
	let patch = writtenFilters !== model.readFilters && filters !== model.publishedFilters;
	if (names !== model.names) {
		model.names = names;
		/* A column that was already filterable keeps what was typed in it. */
		const before = model.form;
		const written = filters as Record<string, unknown> | null;
		model.form = Object.fromEntries(
			headerFilters.map((header) => {
				const key = filterName(header);
				return [key, key in before ? before[key] : (written?.[key] ?? null)];
			})
		);
	}
	model.readFilters = writtenFilters;
	if (patch) {
		for (const key of Object.keys(model.form))
			if (filters && key in filters) model.form[key] = (filters as Record<string, unknown>)[key];
	}
	const activeFilterCount = Object.values(model.form).filter(isFilterSet).length;

	const host = useRef<HTMLElement>(null);
	const table = useRef<HTMLTableElement>(null);
	const generated = useHubId('hub-table');
	const id = givenId ?? generated;
	const radioName = `hub-table-selection-${generated}`;
	const labels = useHubTranslation();
	const t = (key: string, params?: Record<string, unknown>) => ucfirst(hubTranslate(labels, key, params, PREFIX));
	const defaults = useHubPaginableDefaults();
	const actionsAdapter = useContext(HUB_PAGINABLE_ACTIONS);
	const controlsAdapter = useContext(HUB_PAGINABLE_FORM_CONTROLS);
	const rtl = options.rtl === true;

	/* The layout follows the width of the table. */
	const [thresholds, setThresholds] = useState<TableThresholds>(NO_THRESHOLDS);
	const [hostWidth, setHostWidth] = useState<number | null>(null);
	const [warned] = useState(() => new Set<string>());
	useHubLayoutEffect(
		() =>
			watchTableLayout({
				host: host.current!,
				triggers: { list, grid, actionsMenu: actionsAdapter ? actionsMenu : false },
				browser: true,
				explain: explains(),
				warned,
				thresholds: (next) =>
					setThresholds((current) =>
						current.list === next.list && current.grid === next.grid && current.actionsMenu === next.actionsMenu
							? current
							: next
					),
				width: setHostWidth
			}),
		[list, grid, actionsMenu, actionsAdapter]
	);
	const layout = tableLayout(thresholds, hostWidth);
	const cards = layout !== 'table';
	const actionsCollapsed = appliesAt(thresholds.actionsMenu, hostWidth);
	const [filtersOpen, setFiltersOpen] = useState(false);

	useHubLayoutEffect(() => {
		const columns = new StickyColumns(table.current!);
		let gone = false;
		/* Once the whole page has been written, so that the columns are measured with their content. */
		queueMicrotask(() => gone || columns.start());
		return () => {
			gone = true;
			columns.stop();
		};
	}, []);

	/* Columns: widths, their handles and the gestures on them. */
	const [dragging, setDragging] = useState<DragWidth | null>(null);
	const [measured, setMeasured] = useState<Record<string, number>>({});
	const fixedLayout = resizableColumns || headers.some((header) => header.width != null);
	useHubLayoutEffect(() => {
		const widths = measureColumns(host.current!, headers, resizableColumns);
		if (!widths) return;
		setMeasured((current) =>
			Object.keys(widths).length === Object.keys(current).length &&
			Object.entries(widths).every(([key, width]) => current[key] === width)
				? current
				: widths
		);
	}, [headers, resizableColumns]);

	const clearForm = () => {
		model.form = Object.fromEntries(Object.keys(model.form).map((key) => [key, null]));
		repaint();
	};

	const commitWidth = (header: PaginableTableHeader, previousWidth: number, width: number) => {
		if (width === previousWidth) return;
		const written = headersWithWidth<PaginableTableHeader>(model.headers, header.property, width);
		/* A held key reads the width before the next paint. */
		model.headers = written.headers;
		setHeaders(written.headers);
		onColumnResize?.({ property: header.property, width, previousWidth, header: written.header });
	};

	const resize: ColumnResizeHandlers = {
		start: (header, event) => {
			const drag = startColumnDrag(header, event);
			if (!drag) return;
			model.drag = drag;
			model.dragWidth = Math.round(drag.startWidth);
			setDragging({ property: header.property, width: model.dragWidth });
		},
		move: (event) => {
			const drag = model.drag;
			if (!drag || drag.pointerId !== event.pointerId) return;
			model.dragWidth = draggedWidth(drag, event.clientX, rtl);
			/* Painted at once, so that the column keeps up with the pointer. */
			flushSync(() => setDragging({ property: drag.header.property, width: model.dragWidth }));
		},
		end: (event) => {
			const drag = model.drag;
			if (!drag || drag.pointerId !== event.pointerId) return;
			model.drag = null;
			setDragging(null);
			/* A cancelled gesture is abandoned. */
			if (event.type === 'pointerup') commitWidth(drag.header, Math.round(drag.startWidth), model.dragWidth);
		},
		key: (header, event) => {
			const widths = keyedWidth(header, model.headers, event, rtl);
			if (widths) commitWidth(header, widths.current, widths.next);
		},
		focus: (header, width) => setMeasured((current) => ({ ...current, [header.property]: width }))
	};

	/* Search and filters are published once the person stops. */
	const [draft, setDraft] = useState(searchTerm);
	const [seenTerm, setSeenTerm] = useState(searchTerm);
	if (searchTerm !== seenTerm) {
		setSeenTerm(searchTerm);
		setDraft(searchTerm);
	}
	const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
	const filterTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
	useHubLayoutEffect(
		() => () => {
			clearTimeout(searchTimer.current);
			clearTimeout(filterTimer.current);
		},
		[]
	);
	/* A term written from outside wins over the keystrokes still waiting to be published. */
	useHubLayoutEffect(() => clearTimeout(searchTimer.current), [searchTerm]);
	const publishTerm = useHubEvent((term: string) => changed(searchTerm, term, setSearchTerm));
	const type = (term: string) => {
		setDraft(term);
		clearTimeout(searchTimer.current);
		searchTimer.current = setTimeout(() => publishTerm(term), debounce);
	};
	const clearSearch = () => {
		clearTimeout(searchTimer.current);
		setDraft('');
		changed(searchTerm, '', setSearchTerm);
	};

	const publishFilters = useHubEvent(() => {
		const next = { ...model.form };
		model.publishedFilters = next;
		setFilters(next);
	});
	const scheduleFilters = () => {
		clearTimeout(filterTimer.current);
		filterTimer.current = setTimeout(() => publishFilters(), debounce);
	};
	const changeFilter = (key: string, next: unknown) => {
		/* A field of the application's own may still call this while the table is disabled. */
		if (disabled) return;
		model.form = { ...model.form, [key]: next };
		repaint();
		scheduleFilters();
	};
	const clearFilters = () => {
		clearForm();
		scheduleFilters();
	};

	/* The page, size and total a page of records declares. */
	const state = (resource ? loaded : given)?.state;
	useHubLayoutEffect(() => {
		if (!state) return;
		changed(page, state.page, setPage as (value: number | null) => void);
		changed(perPage, state.perPage, setPerPage as (value: number | null) => void);
		changed(totalItems, state.totalItems, setTotalItems as (value: number | null) => void);
	}, [state?.page, state?.perPage, state?.totalItems, state?.data]);

	useHubLayoutEffect(() => {
		if (!clientMode) {
			model.query = null;
			return;
		}
		const query = JSON.stringify([searchTerm, filters, ordination ?? null]);
		const next = coherentPage(model.query, query, page, pages);
		model.query = query;
		if (next !== null) setPage(next);
	}, [clientMode, JSON.stringify([searchTerm, filters, ordination ?? null]), pages, page]);

	const told = useRef({ loading: false, error: null as unknown });
	useHubLayoutEffect(() => {
		if (!resource) return;
		if (told.current.loading !== loading) onLoadingChange?.(loading);
		if (told.current.error !== failure) onErrorChange?.(failure);
		told.current = { loading, error: failure };
	});

	const emitValue = () => {
		const next = multipleSelectable ? model.value : model.value[0];
		/* A controlled table keeps the selection it shows until `value` changes. */
		model.read = givenValue;
		onValueChange?.(next);
	};
	const toggle = (row: TableRow<T>) => {
		model.value = selectionToggled(model.value, rows, row, multipleSelectable, rules);
		if (multipleSelectable) model.allSelected = rows.every((each) => each.selected);
		repaint();
		emitValue();
	};
	const toggleAll = () => {
		model.allSelected = !model.allSelected;
		model.value = selectionWithRows(model.value, rows, model.allSelected, rules);
		repaint();
		emitValue();
	};
	const toggleExpandedRow = (row: TableRow<T>) => {
		row.collapsed = !row.collapsed;
		repaint();
	};
	const sort = (header: PaginableTableHeader) => {
		if (header.sortable) setOrdination(nextOrdination(ordination, header.property));
	};

	/* While something is selected, a click may mean «this one too». */
	const selecting = selectWhileSelecting && model.value.length > 0;
	const activate = (event: Event, row: TableRow<T>) => {
		if (selecting) return disabled ? undefined : toggle(row);
		clickFn?.({ ...row, event: event as MouseEvent });
	};

	useHubFormReset(host, () => {
		if (givenValue === undefined) {
			model.value = selectionValues(defaultValue);
			markSelected();
		}
		/* The browser has put its fields back to how they were first painted. */
		repaint();
	});

	const actionAccent = (action: PaginableActionButton) => {
		const color = actionColor(action);
		return color === null ? null : resolveHubAccent(color);
	};
	const runBatch = (action: PaginableActionButton) =>
		(action.handler as ((items: ReadonlyArray<T>) => void) | undefined)?.(model.value as T[]);

	useHubHandle(ref, {
		get element() {
			return host.current;
		},
		transformIntoRow: (record) => tableRow(record),
		clearSearch,
		sort,
		ariaSortFor: (header) => ariaSort(header, ordination),
		columnName: (header, title = header.title) => headerName(header, title),
		batchActionLabel: (action) => action.label ?? action.title,
		actionAccent,
		toggleExpandedRow,
		toggleAll,
		toggle,
		markSelected: () => {
			markSelected();
			repaint();
		},
		emitValue,
		initializeFilterFG: repaint,
		clearFilters,
		_getRowClass: (row) => listRowClass(rowClass as never, row.data)
	});

	const cardSortHeaders = cards ? headers.filter((header) => header.sortable) : [];
	const paginated = paginate && page !== undefined && (page !== null || clientMode);
	const shownPage = page ?? 1;
	const expandable = !!renderExpandingRow;
	const accent = resolveHubAccent(options.variant);
	const responsiveClass = responsiveClassName(responsive);
	const searchText = t('SEARCH');

	const openMenu = (opened: HubDropdownHandle) => {
		for (const dropdown of model.dropdowns) if (dropdown !== opened) dropdown.closeDropdown();
		model.dropdowns.add(opened);
	};

	const selectAll = (
		<input
			type="checkbox"
			checked={model.allSelected}
			aria-label={t('SELECT_ALL_ROWS')}
			onClick={toggleAll}
			onChange={() => undefined}
			disabled={disabled}
		/>
	);

	const batchBar =
		!!batchActions.length &&
		(actionsAdapter && actionsCollapsed ? (
			<CollapsedBatch
				actions={batchActions}
				moreLabel={t('BATCH_ACTIONS')}
				disabled={!model.value.length || disabled}
				run={runBatch}
			/>
		) : (
			<div className="hub-table__batch-actions">
				{batchActions.map((action, index) => {
					if ((action as PaginableTableDropdown).buttons?.length)
						return (
							<HubPaginableTableDropdown
								key={index}
								className="hub-table__batch-actions-dropdown"
								options={action as PaginableTableDropdown}
								disabled={!model.value.length || disabled}
							/>
						);
					const button = action as PaginableActionButton;
					const color = actionAccent(button);
					const text = button.label ?? button.title;
					return (
						<button
							key={index}
							className={hubClassNames('hub-table__batch-actions-btn', ...batchActionClasses(button))}
							style={color ? ({ '--hub-table-action-accent': color } as CSSProperties) : undefined}
							type="button"
							role="button"
							onClick={() => runBatch(button)}
							disabled={!model.value.length || disabled}
						>
							{!!button.icon && <i className={`hub-table__batch-actions-btn-icon ${button.icon}`} />}
							{!!text && (
								<span className="hub-table__batch-actions-btn-title">
									<AsyncText source={text} />
								</span>
							)}
						</button>
					);
				})}
			</div>
		));

	const search = () => {
		const field = controlsAdapter ? (
			<AdapterControl
				key="field"
				kind="input"
				controlType="text"
				value={searchTerm}
				placeholder={searchText}
				label={searchText}
				labelType="visually-hidden"
				ariaLabel={searchText}
				cssClass="hub-table__search-input"
				disabled={disabled}
				onValueChange={(next) => type(next as string)}
			/>
		) : (
			<input
				key="field"
				type="text"
				className="hub-table__search-input"
				value={draft}
				onChange={(event) => type(event.target.value)}
				placeholder={searchText}
				aria-label={searchText}
				disabled={disabled}
			/>
		);
		const clear = !!draft && (
			<button
				key="clear"
				className="hub-table__search-clear"
				type="button"
				onClick={clearSearch}
				aria-label={t('CLEAR_SEARCH')}
				disabled={disabled}
			>
				<i className="hub-table__search-clear-icon hub-table__icon hub-table__icon--close" aria-hidden="true" />
			</button>
		);
		const button = (
			<button key="button" className="hub-table__search-button" type="button" aria-label={searchText} disabled={disabled}>
				<i className="hub-table__search-icon hub-table__icon hub-table__icon--search" aria-hidden="true" />
			</button>
		);
		return <div className="hub-table__search">{rtl ? [button, clear, field] : [field, clear, button]}</div>;
	};

	const sortValue = sortSelectValue(ordination, cardSortHeaders);
	const topBar =
		(!!batchActions.length && !cards) ||
		searchable ||
		!!headerFilters.length ||
		!!cardSortHeaders.length ||
		(cards && !!toolbar);

	const paginationBar = (placement: 'top' | 'bottom') => {
		const perPageId = `${id}-per-page-${placement}`;
		const rowsPerPage = t('ROWS_PER_PAGE');
		const steps = perPageSteps(perPage!, perPageOptions ?? []);
		return (
			<div className={`hub-table__bottom-bar hub-table__bottom-bar--${placement}`}>
				<HubPaginator
					className="hub-table__paginator hub-table__bottom-bar-paginator"
					page={shownPage}
					onPageChange={(next) => changed<number | null>(page, next, setPage)}
					numberOfPages={pages}
					rtl={rtl}
					placement={paginationPosition === 'both' ? placement : null}
				/>
				<div className="hub-table__bottom-bar-settings hub-paginator__settings">
					<label className="hub-paginator__label" htmlFor={controlsAdapter ? undefined : perPageId}>
						{` ${rowsPerPage}: `.trim()}
					</label>
					{controlsAdapter ? (
						<AdapterControl
							kind="select"
							value={perPage}
							options={steps.map((option) => ({ value: option, label: String(option) }))}
							ariaLabel={rowsPerPage}
							cssClass="hub-paginator__select"
							disabled={disabled}
							onValueChange={(next) => changed<number | null>(perPage, next as number, setPerPage)}
						/>
					) : (
						<select
							className="hub-paginator__select"
							id={perPageId}
							value={perPage ?? ''}
							disabled={disabled}
							onChange={(event) => changed<number | null>(perPage, Number(event.target.value), setPerPage)}
						>
							{steps.map((option) => (
								<option key={option} value={option} className="hub-paginator__select-option">
									{option}
								</option>
							))}
						</select>
					)}
				</div>
				{paginationInfo && (clientMode || (totalItems !== null && totalItems !== undefined)) && (
					<p className="hub-table__bottom-bar-info hub-paginator__info" role="status">
						{t('SHOWING_X_OF_Y_ROWS', { amount: rows.length, total: clientMode ? filtered.length : totalItems })}
					</p>
				)}
			</div>
		);
	};

	const stateRow = (content: React.ReactNode, styled: boolean) => (
		<tr className={styled ? 'hub-table__body-row' : undefined} role={cards ? 'row' : undefined}>
			<td className={styled ? 'hub-table__cell' : undefined} role={cards ? 'cell' : undefined} colSpan={FULL}>
				{content}
			</td>
		</tr>
	);

	let body: React.ReactNode;
	if (loading)
		body = stateRow(
			<HubPaginableStateOutlet
				template={renderLoading?.({ colspan: FULL })}
				instanceDefault={loadingComponent}
				globalDefault={defaults.loading()}
				fallback={<TableLoading />}
				context={{ colspan: FULL }}
			/>,
			true
		);
	else if (error)
		body = stateRow(
			<HubPaginableStateOutlet
				template={renderError?.({ error, colspan: FULL })}
				instanceDefault={errorComponent}
				globalDefault={defaults.error()}
				fallback={<TableError text={hubTranslate(labels, 'ERROR_OCURRED', undefined, PREFIX)} />}
				context={{ error, colspan: FULL }}
			/>,
			true
		);
	else if (rows.length)
		body = rows.map((row, index) =>
			renderRow ? (
				<Fragment key={index}>{renderRow({ row, index })}</Fragment>
			) : (
				<Fragment key={index}>
					<RecordRow
						row={row}
						index={index}
						headers={columns}
						keys={keys}
						cards={cards}
						collapsedActions={actionsCollapsed}
						selectable={!!selectable}
						multiple={multipleSelectable}
						radioName={radioName}
						rowClass={listRowClass(rowClass as never, row.data)}
						clickable={!!clickFn}
						selecting={selecting}
						disabled={disabled}
						onActivate={activate}
						onToggle={toggle}
						onExpand={toggleExpandedRow}
						renderCard={renderCard}
						renderCell={renderCell}
						expandable={expandable}
						stickyActions={stickyActions}
						t={t}
					/>
					{!row.collapsed && renderExpandingRow?.({ row, colspan: FULL })}
				</Fragment>
			)
		);
	else
		body = stateRow(
			<HubPaginableStateOutlet
				template={renderNoResults?.({ colspan: FULL, filters: filters ?? undefined })}
				instanceDefault={noResultsComponent}
				globalDefault={defaults.noResults()}
				fallback={<TableNoResults text={t('NO_RESULTS_FOUND')} />}
				context={{ colspan: FULL, filters: filters ?? undefined }}
			/>,
			false
		);

	const striped = options.striped;

	return (
		<HUB_TRANSLATION_PREFIX.Provider value={PREFIX}>
			<HUB_TABLE_LOCK.Provider value={disabled}>
				<HUB_FIELD_FEEDBACK.Provider value={flushFields ? 'tooltip' : 'bottom'}>
					<HubOutletScope>
						<HubHost
							as="hub-table"
							{...rest}
							id={givenId}
							ref={host}
							className={hubClassNames(
								'hub-table',
								rtl && 'hub-table--rtl',
								stickyHeader && 'hub-table--sticky-header',
								flush && 'hub-table--flush',
								flushFields && 'hub-table--flush-fields',
								cards && 'hub-table--cards',
								layout === 'list' && 'hub-table--list',
								layout === 'grid' && 'hub-table--grid',
								className
							)}
							style={{ ...style, ...(accent && { '--hub-table-accent': accent }) }}
						>
							{topBar && (
								<div className="hub-table__top-bar">
									{!cards && batchBar}
									{searchable && search()}
									{cards && toolbar}
									{cards && !!headerFilters.length && (
										/* One field per column would push the first record off the screen. */
										<button
											type="button"
											className="hub-table__filters-toggle"
											aria-expanded={filtersOpen}
											onClick={() => setFiltersOpen(!filtersOpen)}
										>
											<i className="hub-table__icon hub-table__icon--filter" aria-hidden="true" />
											{t('FILTERS')}
											{!!activeFilterCount && (
												<span className="hub-table__filter-count">{activeFilterCount}</span>
											)}
										</button>
									)}
									{!!cardSortHeaders.length && (
										/* In cards there is no header row to click. */
										<div className="hub-table__sort-select">
											<select
												className="hub-table__sort-select-control"
												aria-label={t('SORT')}
												value={sortValue ?? ''}
												disabled={disabled}
												onChange={(event) => {
													const next = sortSelectOrdination(event.target.value);
													if (next) setOrdination(next);
												}}
											>
												<option value="" disabled>
													{t('SORT')}
												</option>
												{cardSortHeaders
													.filter((header) => !hidden(header))
													.map((header) => (
														<SortOptions
															key={keys.get(header)}
															header={header}
															t={(key) => hubTranslate(labels, key, undefined, PREFIX)}
														/>
													))}
											</select>
										</div>
									)}
									{!!headerFilters.length && (!cards || (filtersOpen && !!activeFilterCount)) && (
										<div className="hub-table__delete-filters">
											<button
												type="button"
												className="hub-table__delete-filters-btn"
												onClick={clearFilters}
												disabled={disabled}
											>
												<i className="hub-table__delete-filters-icon hub-table__icon hub-table__icon--eraser" />
												{t('CLEAN_FILTERS')}
											</button>
										</div>
									)}
								</div>
							)}

							{cards && (!!batchActions.length || (!!selectable && multipleSelectable)) && (
								<div className="hub-table__selection-bar">
									{!!selectable && multipleSelectable && (
										<label className="hub-table__select-hit">
											{selectAll}
											<span className="hub-table__select-all-label">{t('SELECT_ALL_ROWS')}</span>
										</label>
									)}
									{batchBar}
								</div>
							)}

							{paginated &&
								(paginationPosition === 'top' || paginationPosition === 'both') &&
								paginationBar('top')}

							<div
								className={hubClassNames(
									'hub-table__container',
									responsiveClass,
									responsiveClass && 'hub-table__responsive'
								)}
							>
								<table
									ref={table}
									className={hubClassNames(
										'hub-table__element',
										(options.hoverableRows || !!selectable) && !loading && 'hub-table__hover',
										striped === 'rows-odd' && 'hub-table__striped-odd',
										striped === 'rows-even' && 'hub-table__striped-even',
										striped === 'columns-odd' && 'hub-table__striped-columns-odd',
										striped === 'columns-even' && 'hub-table__striped-columns-even',
										!!selectable && 'hub-table__selectable',
										options.scrollable && 'hub-table__scrollable',
										fixedLayout && 'hub-table__element--fixed-layout',
										options.variant && `hub-table__${options.variant}`
									)}
									role={cards ? 'table' : undefined}
									aria-busy={loading}
								>
									{fixedLayout && (
										<colgroup>
											{!!selectable && <col className="hub-table__col--utility" />}
											{columns.map((header) => (
												<col
													key={keys.get(header)}
													style={{ width: columnCssWidth(header, dragging) ?? undefined }}
												/>
											))}
											{expandable && <col className="hub-table__col--utility" />}
										</colgroup>
									)}
									<thead
										className={hubClassNames(
											'hub-table__head',
											cards && !(filtersOpen && !!headerFilters.length) && 'hub-table__head--idle'
										)}
										role={cards ? 'rowgroup' : undefined}
									>
										<tr
											className={hubClassNames(
												'hub-table__head-row',
												cards && !hasMenuFilters && 'hub-table__head-row--idle'
											)}
											role={cards ? 'row' : undefined}
										>
											{!!selectable && (
												<th
													className="hub-table__header-cell hub-table__header-cell--actions sticky-start"
													role={cards ? 'columnheader' : undefined}
													scope="col"
													data-col="__hub_select"
													aria-label={t('SELECT_ROW')}
												>
													{multipleSelectable && !cards && (
														<label className="hub-table__select-hit">{selectAll}</label>
													)}
												</th>
											)}
											{columns.map((header) => (
												<HeaderCell
													key={keys.get(header)}
													header={header}
													cards={cards}
													filtersOpen={filtersOpen}
													ordination={ordination}
													onSort={sort}
													disabled={disabled}
													render={renderHeader?.[header.property]}
													menuValue={model.form[filterName(header)] as MenuFilterValue | null}
													onMenuValue={(next) => changeFilter(filterName(header), next)}
													onMenuOpen={openMenu}
													t={t}
													resizableColumns={resizableColumns}
													dragging={dragging}
													measured={measured}
													resize={resize}
												/>
											))}
											{expandable && (
												<th
													className="hub-table__header-cell hub-table__header-cell--expander sticky-end"
													role={cards ? 'columnheader' : undefined}
													scope="col"
													data-col="__hub_expander"
													aria-label={t('EXPAND_ROW')}
												/>
											)}
										</tr>

										{hasColumnFilters && (!cards || filtersOpen) && (
											<tr className="hub-table__filter-row" role={cards ? 'row' : undefined}>
												{!!selectable && (
													<th
														className="hub-table__filter-cell sticky-start"
														role={cards ? 'cell' : undefined}
														data-col="__hub_select"
													/>
												)}
												{columns.map((header) => {
													const key = filterName(header);
													return (
														<FilterCell
															key={keys.get(header)}
															header={header}
															cards={cards}
															active={key in model.form && isFilterSet(model.form[key])}
															present={key in model.form}
															value={model.form[key]}
															onValueChange={(next) => changeFilter(key, next)}
															render={renderFilter?.[header.property]}
															t={t}
															disabled={disabled}
														/>
													);
												})}
											</tr>
										)}
									</thead>
									<tbody className="hub-table__body" role={cards ? 'rowgroup' : undefined}>
										{body}
									</tbody>
								</table>
							</div>

							{paginated &&
								(paginationPosition === 'bottom' || paginationPosition === 'both') &&
								paginationBar('bottom')}

							{name &&
								(multipleSelectable ? model.value : model.value.slice(0, 1)).map((value, index) => (
									<input key={index} type="hidden" name={name} value={String(value)} disabled={disabled} />
								))}
						</HubHost>
					</HubOutletScope>
				</HUB_FIELD_FEEDBACK.Provider>
			</HUB_TABLE_LOCK.Provider>
		</HUB_TRANSLATION_PREFIX.Provider>
	);
}

type PaginableTableOrdinationValue = HubTableProps['ordination'];

/**
 * A table of records with columns, search, filters, ordering, selection, pages and unfolding rows.
 * Give it records that keep their identity between renders: a new set of them folds the rows again.
 * With `headers` controlled, a resize only stays when `onHeadersChange` writes it back; use
 * `defaultHeaders` to leave the widths to the table.
 */
export const HubTable = forwardRef(HubTableInner) as <T = any>(
	props: HubTableProps<T> & { ref?: Ref<HubTableHandle<T>> }
) => ReturnType<typeof HubTableInner>;
