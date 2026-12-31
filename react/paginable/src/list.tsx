import {
	forwardRef,
	useEffect,
	useReducer,
	useRef,
	useState,
	type DragEvent,
	type HTMLAttributes,
	type KeyboardEvent,
	type MouseEvent,
	type PointerEvent,
	type ReactNode,
	type Ref
} from 'react';
import { flushSync } from 'react-dom';
import {
	containsNode,
	createNativeDragImage,
	createPointerDragSession,
	HubHost,
	hubClassNames,
	hubDragDrop,
	hubTranslate,
	moveItemInArray,
	resolveHubAccent,
	toAbsoluteIndex,
	transferArrayItem,
	ucfirst,
	useHubControlled,
	useHubDragDrop,
	useHubEvent,
	useHubHandle,
	useHubId,
	useHubLayoutEffect,
	useHubOutlet,
	useHubTranslation,
	useHubUnwrapAsync,
	type DragContainerRef,
	type DragImageResult,
	type DragPointerMode,
	type DragTarget,
	type PointerDragSession
} from 'react-hub-ui-utils';
import {
	findListDropTarget,
	isEventForListRow,
	isListGrabKey,
	listDropEvent,
	listDropPosition,
	listKeyboardDelta,
	listKeyboardSortEvent,
	listPlaceholderGap,
	mayStartListDrag,
	planListDrop,
	refusesListDrop,
	styleListGhost,
	type ListKeyboardDrag
} from '../../../projects/paginable/src/lib/components/list/list-drag-logic';
import { ListRowSlide } from '../../../projects/paginable/src/lib/components/list/list-motion';
import {
	applySelection,
	asSelectionList,
	collectSelectedValues,
	DEFAULT_LIST_OPTIONS,
	drawsNestedRows,
	holdsItems,
	isPartiallySelectedRow,
	listClickEvent,
	listRowClass,
	listTrackKey,
	matchesListSearch,
	pageCount,
	perPageSteps,
	resolveRowValue,
	selectionLabel,
	selectionMode,
	setSubtree,
	sliceRange
} from '../../../projects/paginable/src/lib/components/list/list-tree';
import { SelectionTypes } from '../../../projects/paginable/src/lib/enums/selection-types';
import type { ListClickEvent } from '../../../projects/paginable/src/lib/interfaces/item-click-event';
import type { ListSortEvent } from '../../../projects/paginable/src/lib/interfaces/list-sort-event';
import type { HubPaginableResource } from '../../../projects/paginable/src/lib/interfaces/paginable-resource';
import type { PaginableTableOptions } from '../../../projects/paginable/src/lib/interfaces/paginable-table-options';
import { actionClasses } from '../../../projects/paginable/src/lib/utils/action-classes';
import { readPaginableSource } from '../../../projects/paginable/src/lib/utils/paginable-source';
import type { PaginableActionButton, PaginableTableDropdown } from './interfaces';
import { useHubFormReset } from './form-reset';
import { buildNodes, NODE_ROWS, type ListNode } from './list-nodes';
import { HubPaginator } from './paginator';
import { useHubPaginable, useHubPaginableDefaults } from './services';
import { HubPaginableStateOutlet } from './state-outlet';
import type { PaginableStateDefault } from './types';

/** What `renderItem` receives for each row. */
export interface HubPaginableListItemContext<T = any> {
	/** The item of the row. */
	data: T;
	/** How deep the row is nested, from 0. */
	depth: number;
	/** Position of the row in the collection shown. */
	index: number;
	/** Whether its children are folded. */
	collapsed: boolean;
	/** Whether the row is ticked. */
	selected: boolean;
}

/** Props of {@link HubPaginableList}. */
export interface HubPaginableListProps<T = any> extends Omit<
	HTMLAttributes<HTMLElement>,
	'children' | 'defaultValue' | 'resource'
> {
	/** Items of the list, nested through `bindChildren`. A drag rearranges these arrays in place. */
	items?: T[] | null;
	/** A request with its items, loading state and failure. It wins over `items`, `loading` and `error`. */
	resource?: HubPaginableResource<T> | null;
	/** Whether the loading state shows, when the application keeps it. @default false */
	loading?: boolean;
	/** Loading state at first. @default false */
	defaultLoading?: boolean;
	/** Called when the loading state of `resource` changes. */
	onLoadingChange?: (loading: boolean) => void;
	/** A failure. While it is truthy the error state shows. @default null */
	error?: unknown;
	/** Failure at first. @default null */
	defaultError?: unknown;
	/** Called when the failure of `resource` changes. */
	onErrorChange?: (error: unknown) => void;
	/** Component of the loading state of this list. */
	loadingComponent?: PaginableStateDefault | null;
	/** Component of the error state of this list. */
	errorComponent?: PaginableStateDefault | null;
	/** Component of the empty state of this list. */
	noResultsComponent?: PaginableStateDefault | null;
	/** Draws the rows without cards, with a rule between them. @default false */
	flush?: boolean;
	/** Term the list is filtered by, when `options.searchable` is on. */
	searchTerm?: string;
	/** Term at first. @default '' */
	defaultSearchTerm?: string;
	/** Called when a search is submitted. */
	onSearchTermChange?: (term: string) => void;
	/** How an item matches the term, which arrives trimmed and lowercased. */
	searchFn?: ((item: T, term: string) => boolean) | null;
	/** Property of an item that is its value in the selection. Without it, the item itself. */
	bindValue?: string;
	/** Property of an item with its text. @default 'label' */
	bindLabel?: string;
	/** Property of an item with its children. @default 'children' */
	bindChildren?: string;
	/** One row (`single`, or `true`), several (`multiple`) or none. @default null */
	selectable?: SelectionTypes | boolean | null;
	/** The selection, when the application keeps it: one value in single mode, a list in multiple. */
	value?: any;
	/** Selection at first. */
	defaultValue?: any;
	/** Called when the person changes the selection. */
	onValueChange?: (value: any) => void;
	/** Name the selected values are sent with in a form, as text. */
	name?: string;
	/** Disables the selection controls. @default false */
	disabled?: boolean;
	/** Splits the root items in pages. */
	paginate?: boolean;
	/** Page shown, when the application keeps it. */
	page?: number;
	/** Page shown at first. @default 1 */
	defaultPage?: number;
	/** Called with each new page. */
	onPageChange?: (page: number) => void;
	/** Rows per page, when the application keeps it. */
	perPage?: number;
	/** Rows per page at first. @default 10 */
	defaultPerPage?: number;
	/** Called with each new page size. */
	onPerPageChange?: (perPage: number) => void;
	/** Sizes the person can choose. @default [10, 20, 50] */
	perPageOptions?: number[];
	/** Total of items, when the items are only one page of them. */
	totalItems?: number;
	/** Total at first. @default 0 */
	defaultTotalItems?: number;
	/** Called with the total that `resource` declares. */
	onTotalItemsChange?: (totalItems: number) => void;
	/** Lets the person reorder rows by dragging them. @default false */
	sortable?: boolean;
	/** Lists with the same group exchange items. @default null */
	dragGroup?: string | null;
	/** Which items cannot be dragged. */
	sortDisabled?: (item: T) => boolean;
	/** Whether a dragged item may land among the children of `parentItem` (`null` at the root). */
	canDropInto?: (item: T, parentItem: T | null, depth: number) => boolean;
	/** Reorders with the keyboard too: Space or Enter, arrows and Escape. @default false */
	keyboardSortable?: boolean;
	/** Draws a line between consecutive rows, as a timeline. @default false */
	connected?: boolean;
	/** Looks and behaviour: display, search, variant, direction and whether groups start folded. */
	options?: PaginableTableOptions;
	/** Actions on the selection, above the list. */
	batchActions?: Array<PaginableTableDropdown | PaginableActionButton>;
	/** Called when a row is clicked. Without it, or with `null`, rows do not look clickable. */
	clickFn?: ((event: ListClickEvent<T>) => void | Promise<void>) | null;
	/** Class of the rows, or what gives it for each item. */
	rowClass?: string | ((item: T) => string);
	/** Called by the list that receives an item after a drag or a keyboard move. */
	onSorted?: (event: ListSortEvent<T>) => void;
	/** Content of each row, instead of its label. */
	renderItem?: (context: HubPaginableListItemContext<T>) => ReactNode;
	/** Content of the empty state. */
	renderNoResults?: () => ReactNode;
	/** Content of the loading state. */
	renderLoading?: () => ReactNode;
	/** Content of the error state. */
	renderError?: (context: { error: unknown }) => ReactNode;
	/** Content of the slot where a dragged item would land. */
	renderPlaceholder?: (context: { item: T | undefined }) => ReactNode;
	/** Image that follows the pointer while an item is dragged. */
	renderPreview?: (context: { item: T }) => ReactNode;
}

/** What the `ref` of a list gives. */
export interface HubPaginableListHandle<T = any> {
	element: HTMLElement | null;
	/** The value of the accent of `options.variant`. */
	accentVar(): string | null;
	/** Text of a batch action: its `label`, or its `title`. */
	batchActionLabel(action: PaginableActionButton): PaginableActionButton['label'];
	/** Publishes the selection the rows have now. */
	onSelectionChange(): void;
	/** Name of the selection control of an item. */
	resolveSelectionLabel(data: T): string | null;
	/** Folds or unfolds the row of an item. */
	toggleCollapsed(item: T): void;
	/** Searches what the search box holds and goes to the first page. */
	filter(): void;
	/** Where a drag over this element would drop. */
	resolveTarget(element: HTMLElement, clientX: number, clientY: number): DragTarget | null;
	_getRowClass(item: T): string;
}

/** A collection of the list, as a drag sees it. */
interface Collection extends DragContainerRef {
	nodes: ListNode[];
}

const PREFIX = 'HUBUI.PAGINABLE';
const NOTHING: any[] = [];
/** A value that no prop can have. */
const UNSET = Symbol('unset');

const sameList = (one: ReadonlyArray<unknown>, other: ReadonlyArray<unknown>) =>
	one.length === other.length && one.every((each, index) => Object.is(each, other[index]));

const sameOptions = (one: object, other: object) => {
	const keys = Object.keys(one);
	return keys.length === Object.keys(other).length && keys.every((key) => Object.is((one as any)[key], (other as any)[key]));
};

/** Text of a batch action, which may arrive later. */
function ActionLabel({ label }: { label: PaginableActionButton['label'] }) {
	const text = useHubUnwrapAsync(label ?? '');
	return <>{text}</>;
}

/** The list behind `HubPaginableList`, kept apart so that the export can carry its type argument. */
function HubPaginableListInner<T>(props: HubPaginableListProps<T>, ref: Ref<HubPaginableListHandle<T>>) {
	const config = useHubPaginable().config.defaults ?? {};
	const {
		items,
		resource = null,
		loading: givenLoading,
		defaultLoading = false,
		onLoadingChange,
		error: givenError,
		defaultError = null,
		onErrorChange,
		loadingComponent = null,
		errorComponent = null,
		noResultsComponent = null,
		flush = false,
		searchTerm: givenTerm,
		defaultSearchTerm = '',
		onSearchTermChange,
		searchFn = null,
		bindValue,
		bindLabel = 'label',
		bindChildren = 'children',
		selectable,
		value: givenValue,
		defaultValue,
		onValueChange,
		name,
		disabled = false,
		paginate = config.paginate ?? false,
		page: givenPage,
		defaultPage = 1,
		onPageChange,
		perPage: givenPerPage,
		defaultPerPage = config.perPage ?? 10,
		onPerPageChange,
		perPageOptions = config.perPageOptions ?? [10, 20, 50],
		totalItems: givenTotal,
		defaultTotalItems = 0,
		onTotalItemsChange,
		sortable = false,
		dragGroup = null,
		sortDisabled,
		canDropInto = () => true,
		keyboardSortable = false,
		connected = false,
		options: givenOptions,
		batchActions = NOTHING as PaginableActionButton[],
		clickFn,
		rowClass,
		onSorted,
		renderItem,
		renderNoResults,
		renderLoading,
		renderError,
		renderPlaceholder,
		renderPreview,
		className,
		style,
		...rest
	} = props;

	const options = { ...DEFAULT_LIST_OPTIONS, ...givenOptions };
	const rtl = options.rtl === true;
	const isCards = options.display === 'cards';
	const mode = selectionMode(selectable);

	const [ownLoading] = useHubControlled(givenLoading, defaultLoading);
	const [ownError] = useHubControlled<unknown>(givenError, defaultError);
	const [searchTerm, setSearchTerm] = useHubControlled(givenTerm, defaultSearchTerm, onSearchTermChange);
	const [page, setPage] = useHubControlled(givenPage, defaultPage, onPageChange);
	const [perPage, setPerPage] = useHubControlled(givenPerPage, defaultPerPage, onPerPageChange);
	const [totalItems, setTotalItems] = useHubControlled(givenTotal, defaultTotalItems, onTotalItemsChange);
	const [draft, setDraft] = useState('');
	const [announcement, setAnnouncement] = useState<{ key: string; params?: Record<string, unknown> } | null>(null);
	/* Ticks, folds and drags change objects that React cannot see. */
	const [, repaint] = useReducer((count: number) => count + 1, 0);

	/* A failed resource has nothing to hand over and rethrows from `value()`. */
	const failure = resource ? (resource.error() ?? null) : null;
	const loading = resource ? resource.isLoading() : ownLoading;
	const error = resource ? failure : ownError;
	const loaded = resource && !failure ? readPaginableSource<T>(resource.value()) : null;

	const [model] = useState(() => ({
		source: null as T[] | null,
		rendered: [] as T[],
		nodes: [] as ListNode[],
		options: undefined as PaginableTableOptions | undefined,
		selected: asSelectionList(defaultValue),
		/** The `value` the selection was last read from, and the one the list itself published. */
		read: UNSET as unknown,
		published: UNSET as unknown,
		resourceItems: null as T[] | null,
		containers: new Map<string, Collection>()
	}));

	if (!resource) model.resourceItems = null;
	else if (loaded && !(model.resourceItems && sameList(model.resourceItems, loaded.items)))
		model.resourceItems = loaded.items;
	const source: T[] = model.resourceItems ?? items ?? (NOTHING as T[]);

	const select = () => applySelection(NODE_ROWS, model.nodes, model.selected, bindValue);
	const rebuild = () => {
		model.nodes = buildNodes(model.rendered, options.collapsed, bindChildren);
	};
	if (source !== model.source) {
		/* The same items in a new array keep their rows as they are. */
		const same =
			model.source !== null &&
			holdsItems(NODE_ROWS, model.nodes, source, bindChildren) &&
			sameOptions(model.options!, options);
		model.source = source;
		model.rendered = source;
		model.options = options;
		if (!same) {
			rebuild();
			/* Rebuilding is not the person changing their mind: what was chosen is ticked again. */
			select();
		}
	} else if (model.options && !sameOptions(model.options, options)) {
		model.options = options;
		rebuild();
		select();
	}
	if (givenValue !== undefined) {
		if (givenValue !== model.read) {
			if (givenValue !== model.published) {
				model.selected = asSelectionList(givenValue);
				select();
			}
			model.read = givenValue;
			model.published = UNSET;
		}
	}

	const host = useRef<HTMLElement>(null);
	const listId = useHubId('hub-list');
	const radioName = `${listId}-selection`;
	const drag = useHubDragDrop();
	const outlet = useHubOutlet();
	const labels = useHubTranslation();
	const t = (key: string, params?: Record<string, unknown>) => hubTranslate(labels, key, params, PREFIX);
	const label = (key: string) => ucfirst(t(key));
	const defaults = useHubPaginableDefaults();
	const [slide] = useState(() => new ListRowSlide());
	const keyboard = useRef<ListKeyboardDrag<Collection> | null>(null);
	const pointerSession = useRef<PointerDragSession | null>(null);
	const dragImage = useRef<DragImageResult | null>(null);
	/* `dragstart` only knows the row, so what was pressed is remembered from `pointerdown`. */
	const dragStartRow = useRef<Element | null>(null);
	const handled = useRef(new WeakSet<Event>());
	const toFocus = useRef<HTMLElement | null>(null);

	const matches = (item: unknown) =>
		matchesListSearch(item, {
			term: searchTerm,
			searchable: options.searchable,
			searchFn: searchFn as ((item: any, term: string) => boolean) | null,
			bindLabel,
			bindChildren
		});
	const filteredItems = model.rendered.filter(matches);
	const filteredNodes = model.nodes.filter((node) => matches(node.data));
	const range = paginate ? sliceRange(filteredItems.length, page, perPage) : null;
	const visibleItems = range ? filteredItems.slice(range.start, range.end) : filteredItems;
	const visibleNodes = range ? filteredNodes.slice(range.start, range.end) : filteredNodes;
	const sliceStart = paginate ? sliceRange(model.rendered.length, page, perPage).start : 0;
	const total = totalItems || filteredItems.length;

	const publish = () => {
		if (disabled) return;
		model.selected = collectSelectedValues(NODE_ROWS, model.nodes, bindValue);
		const value = mode === SelectionTypes.Single ? (model.selected[0] ?? null) : model.selected;
		model.published = value;
		/* A controlled list shows what `value` says on the next paint, even if nobody took the change. */
		model.read = UNSET;
		repaint();
		onValueChange?.(value);
	};

	const changed = <V,>(current: V, next: V, set: (value: V) => void) => {
		if (current !== next) set(next);
	};
	const filter = () => {
		changed(searchTerm, draft, setSearchTerm);
		changed(page, 1, setPage);
	};

	/* The page, size and total a new value of the resource declares, and only then. */
	const resourceValue = loaded ? resource!.value() : undefined;
	useHubLayoutEffect(() => {
		const state = loaded?.state;
		if (state?.page != null) changed(page, state.page, setPage);
		if (state?.perPage != null) changed(perPage, state.perPage, setPerPage);
		if (state?.totalItems != null) changed(totalItems, state.totalItems, setTotalItems);
	}, [resourceValue]);

	const told = useRef({ loading: false, error: null as unknown });
	useHubLayoutEffect(() => {
		if (!resource) return;
		if (told.current.loading !== loading) onLoadingChange?.(loading);
		if (told.current.error !== failure) onErrorChange?.(failure);
		told.current = { loading, error: failure };
	});

	const nodeOf = (item: unknown, list: ListNode[] = model.nodes): ListNode | undefined => {
		for (const node of list) {
			const found = node.data === item ? node : nodeOf(item, node.children);
			if (found) return found;
		}
		return undefined;
	};

	const refreshSelf = () => {
		model.rendered = [...model.rendered];
		repaint();
	};

	const forbids = (container: DragContainerRef) =>
		refusesListDrop(hubDragDrop.active, container, bindChildren, canDropInto as never);

	const resolveTarget = (element: HTMLElement, clientX: number, clientY: number) =>
		findListDropTarget(element, clientX, clientY, {
			ownerId: listId,
			containers: model.containers,
			isCards: (container) => container.depth === 0 && isCards,
			rtl,
			refuses: forbids
		});

	const commitDrop = () => {
		const { active, target } = hubDragDrop;
		if (!active || !target || target.ownerId !== listId || !hubDragDrop.canDrop(listId)) return hubDragDrop.end();
		const from = active.sourceContainer as Collection;
		const to = target.container as Collection;
		if (forbids(to)) return hubDragDrop.end();
		const sameContainer = from.nodes === to.nodes;
		const plan = planListDrop(active, target, sameContainer);
		if (!plan) return hubDragDrop.end();

		if (sameContainer) {
			moveItemInArray(to.items, plan.fromIndex, plan.toIndex);
			moveItemInArray(to.nodes, plan.fromIndex, plan.toIndex);
		} else {
			transferArrayItem(from.items, to.items, plan.fromIndex, plan.toIndex);
			transferArrayItem(from.nodes, to.nodes, plan.fromIndex, plan.toIndex);
		}
		const event = listDropEvent<T>(plan, sameContainer, active.sourceGroup, dragGroup);

		refreshSelf();
		if (!sameContainer) hubDragDrop.refreshSource(active.sourceId);
		hubDragDrop.end();
		onSorted?.(event);
	};

	const commit = useHubEvent(commitDrop);
	const refresh = useHubEvent(refreshSelf);
	const resolve = useHubEvent(resolveTarget);
	const group = useRef(dragGroup);
	group.current = dragGroup;

	useHubLayoutEffect(() => {
		hubDragDrop.register({
			ownerId: listId,
			group: () => group.current,
			refresh: () => refresh(),
			commit: () => commit(),
			resolveTarget: (element, clientX, clientY) => resolve(element, clientX, clientY) ?? null
		});
		return () => {
			pointerSession.current?.destroy();
			hubDragDrop.unregister(listId);
		};
	}, [listId]);

	useEffect(() => () => dragImage.current?.destroy(), []);

	/* Measured again after every paint a drag causes: the target moving, the start, the end and each key. */
	useHubLayoutEffect(() => {
		slide.run(host.current!, hubDragDrop.isDragging || keyboard.current !== null);
	}, [drag.target, drag.active, announcement]);

	/* Moving a row in the page takes the focus from it. */
	useHubLayoutEffect(() => {
		const row = toFocus.current;
		toFocus.current = null;
		if (row?.isConnected && row.ownerDocument.activeElement !== row) row.focus();
	});

	useHubFormReset(host, () => {
		if (givenValue === undefined) {
			model.selected = asSelectionList(defaultValue);
			select();
		}
		/* The browser has put its fields back to how they were first painted. */
		repaint();
	});

	useHubHandle(ref, {
		get element() {
			return host.current;
		},
		accentVar: () => resolveHubAccent(options.variant),
		batchActionLabel: (action) => action.label ?? action.title,
		onSelectionChange: publish,
		resolveSelectionLabel: (data) => selectionLabel(data, bindLabel),
		toggleCollapsed: (item) => {
			const node = nodeOf(item);
			if (!node) return;
			node.collapsed = !node.collapsed;
			repaint();
		},
		filter,
		resolveTarget,
		_getRowClass: (item) => listRowClass(rowClass, item)
	});

	const beginDrag = (container: Collection, index: number, item: unknown, mode: DragPointerMode) =>
		hubDragDrop.begin({
			sourceId: listId,
			sourceGroup: dragGroup,
			item,
			sourceContainer: container,
			sourceIndex: index,
			pointerMode: mode
		});

	const rowDisabled = (item: T) => !!sortDisabled?.(item);

	const onDragStart = (event: DragEvent<HTMLElement>, container: Collection, index: number, item: T) => {
		const row = event.currentTarget;
		if (!isEventForListRow(event.nativeEvent, row)) return;
		if (!sortable || rowDisabled(item) || dragStartRow.current !== row) return event.preventDefault();
		dragStartRow.current = null;
		if (event.dataTransfer) {
			event.dataTransfer.effectAllowed = 'move';
			event.dataTransfer.setData('application/x-hub-list', listId);
		}
		beginDrag(container, index, item, 'native');
		/* On the element itself: a row taken to another list is gone before React can hear of it. */
		row.addEventListener(
			'dragend',
			() => {
				dragImage.current?.destroy();
				dragImage.current = null;
				hubDragDrop.end();
			},
			{ once: true }
		);
		if (renderPreview && typeof event.dataTransfer?.setDragImage === 'function') {
			dragImage.current = createNativeDragImage<{ item: T }>(renderPreview, { item }, undefined, outlet());
			if (dragImage.current) event.dataTransfer.setDragImage(dragImage.current.node, 0, 0);
		}
	};

	const refuse = (event: DragEvent) => {
		if (event.dataTransfer) event.dataTransfer.dropEffect = 'none';
		/* The slot of the last allowed hover would promise a drop here. */
		hubDragDrop.setTarget(null);
	};
	const accept = (event: DragEvent) => {
		event.preventDefault();
		if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
	};

	const onDragOver = (event: DragEvent<HTMLElement>, container: Collection, index: number) => {
		const row = event.currentTarget;
		if (!hubDragDrop.isDragging || !isEventForListRow(event.nativeEvent, row)) return;
		if (!hubDragDrop.canDrop(listId) || forbids(container)) return refuse(event);
		accept(event);
		const cards = container.depth === 0 && isCards;
		const position = listDropPosition(row, event.clientX, event.clientY, cards, rtl);
		hubDragDrop.setTarget({ ownerId: listId, container, index, position, atEnd: false });
	};

	const onContainerDragOver = (event: DragEvent<HTMLElement>, container: Collection) => {
		/* A hover inside a nested collection bubbles through the outer ones and belongs to the innermost. */
		if (!hubDragDrop.isDragging || (event.target as Element).closest('.hub-list__items') !== event.currentTarget) return;
		if (!hubDragDrop.canDrop(listId) || forbids(container)) return refuse(event);
		accept(event);
		if (container.items.length === 0)
			hubDragDrop.setTarget({ ownerId: listId, container, index: 0, position: 'before', atEnd: true });
	};

	const movePointer = useHubEvent((clientX: number, clientY: number) => {
		const active = hubDragDrop.active;
		if (!active) return;
		const target = hubDragDrop.resolveTargetAt(clientX, clientY);
		hubDragDrop.setTarget(target && !containsNode(active.item, target.container.parentItem, bindChildren) ? target : null);
	});
	const dropPointer = useHubEvent((clientX: number, clientY: number) => {
		movePointer(clientX, clientY);
		const target = hubDragDrop.target;
		if (target) hubDragDrop.requestCommit(target.ownerId);
		else hubDragDrop.end();
	});

	const onPointerDown = (event: PointerEvent<HTMLElement>, container: Collection, index: number, item: T) => {
		const row = event.currentTarget;
		if (!isEventForListRow(event.nativeEvent, row)) return;
		if (!sortable || rowDisabled(item)) {
			dragStartRow.current = null;
			return;
		}
		const allowed = mayStartListDrag(event.target as Element, row);
		dragStartRow.current = allowed ? row : null;
		/* A mouse drags natively. */
		if (event.pointerType === 'mouse' || !allowed) return;
		let preview: { close(): void } | null = null;
		pointerSession.current = createPointerDragSession({
			startEvent: event.nativeEvent,
			sourceEl: row,
			ghostFactory: () => {
				let ghost: HTMLElement;
				if (renderPreview) {
					ghost = document.createElement('div');
					preview = flushSync(() => outlet().open(renderPreview({ item }), ghost));
				} else ghost = row.cloneNode(true) as HTMLElement;
				return styleListGhost(ghost, row);
			},
			onStart: () => beginDrag(container, index, item, 'pointer'),
			onMove: (x, y) => movePointer(x, y),
			onDrop: (x, y) => dropPointer(x, y),
			onCancel: () => hubDragDrop.end(),
			onEnd: () => {
				preview?.close();
				pointerSession.current = null;
			}
		});
	};

	const announce = (key: string, params?: Record<string, unknown>) => setAnnouncement({ key, params });

	const move = (grab: ListKeyboardDrag<Collection>, to: number) => {
		moveItemInArray(grab.container.items, grab.index, to);
		moveItemInArray(grab.container.nodes, grab.index, to);
		grab.index = to;
		refreshSelf();
	};

	const onKeyDown = (event: KeyboardEvent<HTMLElement>, container: Collection, index: number, item: T) => {
		if (!keyboardSortable || !sortable || rowDisabled(item)) return;
		const row = event.currentTarget;
		if (!isEventForListRow(event.nativeEvent, row)) return;
		const grab = keyboard.current;
		const count = (of: ListKeyboardDrag<Collection>) => ({
			index: of.index + 1,
			total: of.container.items.length
		});

		if (isListGrabKey(event.key)) {
			event.preventDefault();
			if (!grab) {
				keyboard.current = { container, index, originalIndex: index, item };
				announce('DRAG_PICKED_UP', count(keyboard.current));
			} else {
				announce('DRAG_DROPPED_AT', count(grab));
				onSorted?.(listKeyboardSortEvent<T>(grab, dragGroup));
				keyboard.current = null;
			}
			return;
		}
		if (!grab) return;
		if (event.key === 'Escape') {
			event.preventDefault();
			if (grab.index !== grab.originalIndex) move(grab, grab.originalIndex);
			announce('DRAG_CANCELLED');
			keyboard.current = null;
			toFocus.current = row;
			return;
		}
		const delta = listKeyboardDelta(event.key, container.depth === 0 && isCards);
		if (!delta) return;
		event.preventDefault();
		const to = Math.max(0, Math.min(grab.container.items.length - 1, grab.index + delta));
		if (to === grab.index) return;
		move(grab, to);
		toFocus.current = row;
		announce('DRAG_MOVED_TO', count(grab));
	};

	const onRowClick = (event: MouseEvent<HTMLElement>, node: ListNode, depth: number, index: number) => {
		/* A menu painted elsewhere sends its clicks up through React, and they are not clicks on the row. */
		if (!event.nativeEvent.composedPath().includes(event.currentTarget)) return;
		/* A child row lives inside its parent, so the innermost one claims the click. */
		if (handled.current.has(event.nativeEvent)) return;
		handled.current.add(event.nativeEvent);
		/* Clicking a label sends a second click to its field, which is not the person choosing the row. */
		if ((event.target as Element).closest?.('input, select, textarea') || !clickFn) return;
		clickFn(listClickEvent<T>(node, { depth, index, mouseEvent: event.nativeEvent }, bindLabel));
	};

	const placeholder = () => (
		<li className="hub-list__placeholder" aria-hidden="true" key="hub-list-placeholder">
			{renderPlaceholder ? (
				renderPlaceholder({ item: drag.active?.item as T | undefined })
			) : (
				<div className="hub-list__placeholder-inner" aria-hidden="true" />
			)}
		</li>
	);

	model.containers.clear();

	const collection = (
		nodes: ListNode[],
		list: T[],
		itemsFull: T[],
		shown: ListNode[],
		parent: T | null,
		depth: number
	): ReactNode => {
		const isRoot = depth === 0;
		const key = isRoot ? `${listId}:root` : `${listId}:${depth}:${listTrackKey(parent, depth, bindValue)}`;
		const container: Collection = {
			key,
			ownerId: listId,
			group: dragGroup,
			items: itemsFull ?? [],
			nodes,
			parentItem: parent,
			depth
		};
		model.containers.set(key, container);
		const over = drag.target && (drag.target.container as Collection).nodes === nodes ? drag.target : null;
		const gap = sortable && over ? listPlaceholderGap(over) : null;
		const end = isRoot ? sliceStart + shown.length : shown.length;

		return (
			<ul
				className={hubClassNames(
					'hub-list__items',
					isRoot && 'hub-list__items--root',
					isRoot && isCards && 'hub-list__items--cards',
					isRoot && connected && 'hub-list__items--connected',
					drag.isDragging && forbids(container) && 'hub-list__items--refused'
				)}
				data-hub-container-key={key}
				onDragOver={(event) => onContainerDragOver(event, container)}
				onDrop={(event) => {
					event.preventDefault();
					commitDrop();
				}}
			>
				{/* One flat array: a row nested with its slot would be mounted again, in mid drag. */}
				{shown.flatMap((node, index) => {
					const item = list[index] ?? (node.data as T);
					const at = isRoot ? toAbsoluteIndex(index, sliceStart) : index;
					const enabled = sortable && !rowDisabled(item);
					const dragging = drag.active?.item === item || keyboard.current?.item === item;
					const children = (item as any)?.[bindChildren];
					const rowLabel = () => selectionLabel(item, bindLabel) ?? label('SELECT_ROW');
					const row = (
						<li
							key={listTrackKey(node.data, index, bindValue)}
							className={hubClassNames(
								'hub-list__item',
								listRowClass(rowClass, item),
								clickFn && 'hub-list__item--clickable',
								mode && 'hub-list__item--selectable',
								node.selected && 'hub-list__item--selected',
								dragging && 'hub-list__item--dragging',
								sortable && rowDisabled(item) && 'hub-list__item--drag-disabled'
							)}
							draggable={enabled ? true : undefined}
							data-hub-index={at}
							tabIndex={keyboardSortable && enabled ? 0 : undefined}
							aria-roledescription={sortable ? t('DRAG_SORTABLE_ITEM') : undefined}
							aria-grabbed={sortable ? dragging : undefined}
							onClick={(event) => onRowClick(event, node, depth, index)}
							onDragStart={(event) => onDragStart(event, container, at, item)}
							onDragEnter={(event) => onDragOver(event, container, at)}
							onDragOver={(event) => onDragOver(event, container, at)}
							onDrop={(event) => {
								event.preventDefault();
								event.stopPropagation();
								commitDrop();
							}}
							onPointerDown={(event) => onPointerDown(event, container, at, item)}
							onKeyDown={(event) => onKeyDown(event, container, at, item)}
						>
							<div className="hub-list__item-content">
								{mode === SelectionTypes.Multiple ? (
									<input
										className="hub-list__checkbox"
										type="checkbox"
										aria-label={rowLabel()}
										draggable={false}
										disabled={disabled}
										checked={!!node.selected}
										ref={(box) => {
											if (box) box.indeterminate = isPartiallySelectedRow(NODE_ROWS, node);
										}}
										onChange={(event) => {
											if (disabled) return;
											node.selected = event.target.checked;
											if (node.children.length) setSubtree(NODE_ROWS, node.children, node.selected);
											publish();
										}}
										onClick={(event) => event.stopPropagation()}
									/>
								) : (
									mode === SelectionTypes.Single &&
									!children?.length && (
										<input
											className="hub-list__radio"
											type="radio"
											draggable={false}
											disabled={disabled}
											name={radioName}
											checked={!!node.selected}
											aria-label={rowLabel()}
											onChange={() => {
												if (disabled) return;
												const value = resolveRowValue(node.data, bindValue);
												applySelection(NODE_ROWS, model.nodes, [value], bindValue);
												publish();
											}}
											onClick={(event) => event.stopPropagation()}
										/>
									)
								)}
								<div className="hub-list__label">
									{renderItem
										? renderItem({
												data: item,
												depth,
												index,
												collapsed: !!node.collapsed,
												selected: node.selected
											})
										: (item as any)[bindLabel]}
								</div>
								{!!children?.length && (
									<div className="hub-list__actions">
										<button
											className="hub-list__chevron"
											type="button"
											aria-label={label(node.collapsed ? 'EXPAND_ROW' : 'COLLAPSE_ROW')}
											draggable={false}
											onClick={(event) => {
												node.collapsed = !node.collapsed;
												repaint();
												event.preventDefault();
												event.stopPropagation();
											}}
										>
											<i
												className={hubClassNames(
													'hub-list__icon',
													node.collapsed
														? 'hub-list__icon--chevron-down'
														: 'hub-list__icon--chevron-up'
												)}
											/>
										</button>
									</div>
								)}
							</div>
							{drawsNestedRows(children, sortable) &&
								!node.collapsed &&
								collection(node.children, children, children, node.children, item, depth + 1)}
						</li>
					);
					return gap === at ? [placeholder(), row] : [row];
				})}
				{gap === end && placeholder()}
			</ul>
		);
	};

	const state = (modifier: 'state' | 'empty', content: ReactNode) => (
		<ul className="hub-list__items hub-list__items--root">
			<li className={`hub-list__item hub-list__item--${modifier}`}>{content}</li>
		</ul>
	);
	const fallback = (className: string, role: string, key: string) => (
		<div className={className} role={role}>
			<i className="hub-list__icon hub-list__icon--info hub-list__icon--2x" aria-hidden="true" />
			{label(key)}
		</div>
	);

	const search = () => {
		const text = label('SEARCH');
		const input = (
			<input
				key="input"
				type="text"
				className="hub-list__search-input"
				value={draft}
				placeholder={text}
				aria-label={text}
				onChange={(event) => setDraft(event.target.value)}
				onClick={(event) => event.stopPropagation()}
				onKeyUp={(event) => event.key === 'Enter' && filter()}
			/>
		);
		const button = (
			<button key="button" className="hub-list__search-btn" type="button" aria-label={text} onClick={filter}>
				<i className="hub-list__search-icon" aria-hidden="true" />
			</button>
		);
		return <div className="hub-list__search">{rtl ? [button, input] : [input, button]}</div>;
	};

	const single = mode === SelectionTypes.Single;
	const accent = resolveHubAccent(options.variant);

	return (
		<HubHost
			as="hub-list"
			{...rest}
			ref={host}
			className={hubClassNames(
				'hub-list',
				rtl && 'hub-list--rtl',
				flush && 'hub-list--flush',
				/* Only a list that can take the dragged row opens its empty drop slots. */
				drag.canDrop(listId) && 'hub-list--dragging',
				className
			)}
			data-variant={options.variant ?? undefined}
			data-hub-drag-owner={listId}
			style={{ ...style, ...(accent && { '--hub-list-accent': accent }) }}
		>
			{(!!batchActions.length || options.searchable) && (
				<div className="hub-list__top-bar">
					{!!batchActions.length && (
						<div className="hub-list__batch-actions">
							{batchActions.map((action, index) => {
								if ((action as PaginableTableDropdown).buttons?.length) return null;
								const button = action as PaginableActionButton;
								const text = button.label ?? button.title;
								return (
									<button
										key={index}
										className={hubClassNames(
											'hub-list__batch-action-btn',
											...actionClasses(
												button.classlist,
												'hub-list__',
												'hub-list__batch-action-btn--default'
											)
										)}
										type="button"
										onClick={() =>
											(button.handler as ((items: ReadonlyArray<T>) => void) | undefined)?.(
												model.selected as T[]
											)
										}
										disabled={!model.selected.length}
									>
										{button.icon && <i className={String(button.icon)} />}
										<ActionLabel label={text} />
									</button>
								);
							})}
						</div>
					)}
					{options.searchable && search()}
				</div>
			)}

			{loading
				? state(
						'state',
						<HubPaginableStateOutlet
							template={renderLoading?.()}
							instanceDefault={loadingComponent}
							globalDefault={defaults.loading()}
							fallback={fallback('hub-list__loading', 'status', 'LOADING')}
						/>
					)
				: error
					? state(
							'state',
							<HubPaginableStateOutlet
								template={renderError?.({ error })}
								instanceDefault={errorComponent}
								globalDefault={defaults.error()}
								fallback={fallback('hub-list__error', 'alert', 'ERROR_OCURRED')}
								context={{ error }}
							/>
						)
					: !visibleItems.length
						? state(
								'empty',
								<HubPaginableStateOutlet
									template={renderNoResults?.()}
									instanceDefault={noResultsComponent}
									globalDefault={defaults.noResults()}
									fallback={fallback('hub-list__no-results', 'alert', 'NO_RESULTS_FOUND')}
								/>
							)
						: collection(model.nodes, visibleItems, model.rendered, visibleNodes, null, 0)}

			{sortable && keyboardSortable && (
				<div className="hub-list__sr-only" role="status" aria-live="polite">
					{announcement && t(announcement.key, announcement.params)}
				</div>
			)}

			{paginate && (
				<div className="hub-list__bottom-bar">
					<HubPaginator
						className="hub-list__bottom-bar-paginator"
						page={page}
						onPageChange={(next) => changed(page, next, setPage)}
						numberOfPages={pageCount(total, perPage)}
						rtl={rtl}
					/>
					<div className="hub-list__bottom-bar-settings hub-paginator__settings">
						<label className="hub-paginator__label">{` ${label('ROWS_PER_PAGE')}: `}</label>
						<select
							className="hub-paginator__select"
							aria-label={label('ROWS_PER_PAGE')}
							value={perPage}
							onChange={(event) => {
								const size = Number(event.target.value);
								if (!Number.isFinite(size) || size <= 0) return;
								changed(perPage, size, setPerPage);
								changed(page, 1, setPage);
							}}
						>
							{perPageSteps(perPage, perPageOptions ?? []).map((option) => (
								<option key={option} value={option} className="hub-paginator__select-option">
									{option}
								</option>
							))}
						</select>
					</div>
					<p className="hub-list__bottom-bar-info hub-paginator__info">
						{ucfirst(t('SHOWING_X_OF_Y_ROWS', { amount: visibleItems.length, total }))}
					</p>
				</div>
			)}

			{name &&
				(single ? model.selected.slice(0, 1) : model.selected).map((value, index) => (
					<input key={index} type="hidden" name={name} value={String(value)} disabled={disabled} />
				))}
		</HubHost>
	);
}

/**
 * A list of items with selection, search, pagination, nested groups and reordering by drag or
 * keyboard. Give it items that keep their identity between renders: a new set of objects folds
 * the groups again.
 */
export const HubPaginableList = forwardRef(HubPaginableListInner) as <T = any>(
	props: HubPaginableListProps<T> & { ref?: Ref<HubPaginableListHandle<T>> }
) => ReturnType<typeof HubPaginableListInner>;
