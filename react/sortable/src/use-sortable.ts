import { useContext, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Sortable, { type MoveEvent, type Options, type SortableEvent } from 'sortablejs';
import { SortableBindings } from '../../../projects/sortable/src/lib/sortable-bindings';
import type {
	SortableData,
	SortableEventName,
	SortableMoveEventPayload
} from '../../../projects/sortable/src/lib/sortable-data';
import {
	buildKeyboardSortEvent,
	isCloningDrag,
	suppressNativeSortableEvents
} from '../../../projects/sortable/src/lib/sortable-dom';
import {
	DEFAULT_SORTABLE_KEYBOARD_MESSAGES,
	SortableKeyboardController,
	type SortableKeyboardMessages,
	type SortableKeyboardReorder
} from '../../../projects/sortable/src/lib/sortable-keyboard';
import { INDIVIDUAL_OPTION_INPUTS } from '../../../projects/sortable/src/lib/sortable-options';
import { getIndexesFromEvent } from '../../../projects/sortable/src/lib/sortable-utils';
import { useHubLayoutEffect } from '../../utils/src/hooks';
import { HubSortableContext } from './provider';
import { sortableDragSession as session } from './session';

/** SortableJS options that can be given one by one, outside `options`. */
type IndividualOptions = Pick<
	Options,
	| 'group'
	| 'sort'
	| 'delay'
	| 'disabled'
	| 'draggable'
	| 'handle'
	| 'animation'
	| 'ghostClass'
	| 'chosenClass'
	| 'dragClass'
	| 'fallbackOnBody'
	| 'fallbackTolerance'
	| 'fallbackClass'
	| 'fallbackOffset'
	| 'forceFallback'
	| 'filter'
	| 'preventOnFilter'
	| 'direction'
	| 'swapThreshold'
	| 'invertSwap'
	| 'invertedSwapThreshold'
	| 'removeCloneOnHide'
	| 'ignore'
	| 'touchStartThreshold'
	| 'emptyInsertThreshold'
	| 'dropBubble'
	| 'dragoverBubble'
	| 'dataIdAttr'
	| 'delayOnTouchOnly'
	| 'easing'
	| 'setData'
	| 'store'
>;

/** Options of `useHubSortable`. */
export interface HubSortableOptions<T = any> extends IndividualOptions {
	/** Selector, inside the element with the `ref`, of the one whose children are sorted. */
	container?: string;
	/** SortableJS options. The ones given one by one win over these. */
	options?: Options;
	/** Copies an item that goes to another list from a list that clones. By default the same item. */
	cloneFunction?: (item: any) => any;
	/**
	 * Whether a drop reorders `items`. With `false` nothing is changed: the events say what happened
	 * and you update your state.
	 *
	 * @default true
	 */
	autoUpdateArray?: boolean;
	/**
	 * Whether the list can be reordered from the keyboard: `Enter` or `Space` grabs and drops an
	 * item, the arrows move it and `Escape` puts it back.
	 *
	 * @default true
	 */
	keyboardSorting?: boolean;
	/** Sentences announced while sorting with the keyboard. What is left out stays in English. */
	keyboardMessages?: Partial<SortableKeyboardMessages>;
	/**
	 * Receives a new array with the new order, for `items` held in state. Without it the array you
	 * pass is reordered in place.
	 */
	onItemsChange?: (items: T[]) => void;
	/** The SortableJS instance has been created. */
	onInit?: (sortable: Sortable) => void;
	/** A drag starts. */
	onStart?: (event: SortableEvent) => void;
	/** A drag ends. */
	onEnd?: (event: SortableEvent) => void;
	/** An item arrives from another list. */
	onAdd?: (event: SortableEvent) => void;
	/** An item changes position inside the list. */
	onUpdate?: (event: SortableEvent) => void;
	/** The list has been sorted in any way. */
	onSortEvent?: (event: SortableEvent) => void;
	/** An item leaves for another list. */
	onRemove?: (event: SortableEvent) => void;
	/** Somebody tried to drag a filtered element. */
	onFilterEvent?: (event: SortableEvent) => void;
	/** The order changes while dragging. */
	onChange?: (event: SortableEvent) => void;
	/** An item is chosen. */
	onChoose?: (event: SortableEvent) => void;
	/** An item is no longer chosen. */
	onUnchoose?: (event: SortableEvent) => void;
	/** A clone of the dragged item is made. */
	onClone?: (event: SortableEvent) => void;
	/** An item is being moved over another one. */
	onMove?: (payload: SortableMoveEventPayload) => void;
}

/** What `useHubSortable` returns. */
export interface HubSortableBinding {
	/** Goes on the element that holds the list. */
	ref: (node: HTMLElement | null) => void;
	/** The SortableJS instance, or `null` while there is none. */
	readonly sortable: Sortable | null;
}

/** The option of each event that has another name in SortableJS. */
const CALLBACKS = {
	onStart: 'onStart',
	onEnd: 'onEnd',
	onAdd: 'onAdd',
	onRemove: 'onRemove',
	onUpdate: 'onUpdate',
	onSort: 'onSortEvent',
	onFilter: 'onFilterEvent',
	onChange: 'onChange',
	onChoose: 'onChoose',
	onUnchoose: 'onUnchoose',
	onClone: 'onClone'
} as const;

const individualOf = (options: HubSortableOptions): Partial<Options> =>
	Object.fromEntries(
		INDIVIDUAL_OPTION_INPUTS.map((name) => [name, options[name as keyof HubSortableOptions]]).filter(
			([, value]) => value !== undefined
		)
	);

/**
 * Puts a node back among its siblings where it was before SortableJS moved it. React only copes
 * with a list whose nodes are where it left them.
 */
function putBack(list: HTMLElement, node: HTMLElement, index: number | undefined): void {
	if (index === undefined) return;
	const siblings = [...list.children].filter((child) => child !== node);
	list.insertBefore(node, siblings[index] ?? null);
}

/** Takes the dragged node back to the place its clone holds, and drops the clone. */
function swapBackClone({ item, clone }: SortableEvent): void {
	if (clone?.parentNode) clone.replaceWith(item);
	else item.remove();
}

/**
 * Makes the children of an element sortable by drag and drop and from the keyboard.
 *
 * The nodes SortableJS moves are put back before the data changes, so the order on screen always
 * comes from your render.
 *
 * @param items The data behind the list, in the order it is painted.
 * @param options SortableJS options and what to be told.
 * @returns The `ref` for the list and the SortableJS instance.
 */
export function useHubSortable<T = any>(
	items?: SortableData<T> | SortableBindings | null,
	options: HubSortableOptions<T> = {}
): HubSortableBinding {
	const globals = useContext(HubSortableContext);
	const [node, setNode] = useState<HTMLElement | null>(null);
	const [, setVersion] = useState(0);
	const latest = useRef({ items, options, globals });
	const sortable = useRef<Sortable | null>(null);
	const keyboard = useRef<SortableKeyboardController | null>(null);
	const applied = useRef(options);
	const painted = useRef(items);

	useHubLayoutEffect(() => {
		latest.current = { items, options, globals };
	});

	const [actions] = useState(() => {
		const settings = (): Options => ({
			...latest.current.globals,
			...latest.current.options.options,
			...individualOf(latest.current.options)
		});
		const auto = () => latest.current.options.autoUpdateArray ?? true;

		const bindings = (): SortableBindings => {
			const data = latest.current.items;
			if (data instanceof SortableBindings) return data;
			return new SortableBindings(data ? [data] : []);
		};

		/** Changes the data and gets it painted: a new array for whoever holds it, else in place. */
		const edit = (change: (target: SortableBindings) => void) => {
			const { items: data, options: current } = latest.current;
			if (Array.isArray(data) && current.onItemsChange) {
				const next = [...data];
				change(new SortableBindings([next]));
				current.onItemsChange(next);
			} else {
				change(bindings());
				setVersion((version) => version + 1);
			}
		};

		const emit = (name: SortableEventName, ...params: any[]): any => {
			const handler = (settings() as Record<string, any>)[name];
			const result = handler?.(...params);
			const current = latest.current.options;
			if (name === 'onMove') current.onMove?.({ event: params[0], originalEvent: params[1] });
			else if (name !== 'onAddOriginal') current[CALLBACKS[name]]?.(params[0]);
			return result;
		};

		/** A drop repeats in manual mode only, where nothing else would tell the two calls apart. */
		const isRepeated = () => {
			if (session.dropEventProcessed) return true;
			session.dropEventProcessed = true;
			return false;
		};

		const callbacks: Partial<Options> = {
			onAdd: (event) => {
				const index = getIndexesFromEvent(event).new;
				if (index === undefined) return;
				if (auto()) {
					session.transfer = (moved) => {
						edit((target) => target.injectIntoEvery(index, moved));
						emit('onAdd', event);
					};
					emit('onAddOriginal', event);
					return;
				}
				if (isRepeated()) return;
				if (event.clone) event.item.remove();
				else putBack(event.from, event.item, event.oldIndex);
				emit('onAdd', event);
			},
			onRemove: (event) => {
				const index = getIndexesFromEvent(event).old;
				if (index === undefined) return;
				const source = bindings();
				const cloning = isCloningDrag(sortable.current);
				if (cloning) swapBackClone(event);
				else if (!auto() || source.provided) putBack(event.from, event.item, event.oldIndex);

				/* Only an automatic target asks for the data: without one it stays where it is. */
				if (auto() && source.provided && session.transfer) {
					if (cloning) {
						const clone = latest.current.options.cloneFunction ?? ((item: unknown) => item);
						session.transfer(source.getFromEvery(index).map((item) => clone(item)));
					} else {
						let moved: unknown[] = [];
						edit((target) => (moved = target.extractFromEvery(index)));
						session.transfer(moved);
					}
					session.transfer = null;
				}
				emit('onRemove', event);
			},
			onUpdate: (event) => {
				const indexes = getIndexesFromEvent(event);
				const from = indexes.old;
				const to = indexes.new;
				if (from === undefined || to === undefined) return;
				if (!auto()) {
					if (isRepeated()) return;
					putBack(event.from, event.item, event.oldIndex);
				} else if (bindings().provided) {
					putBack(event.from, event.item, event.oldIndex);
					edit((target) => target.injectIntoEvery(to, target.extractFromEvery(from)));
				}
				emit('onUpdate', event);
			},
			onStart: (event) => {
				session.dropEventProcessed = false;
				session.transfer = null;
				emit('onStart', event);
			},
			onEnd: (event) => {
				session.dropEventProcessed = false;
				return emit('onEnd', event);
			},
			onSort: (event) => emit('onSort', event),
			onFilter: (event: Event) => emit('onFilter', event),
			onChange: (event) => emit('onChange', event),
			onChoose: (event) => emit('onChoose', event),
			onUnchoose: (event) => emit('onUnchoose', event),
			onClone: (event) => emit('onClone', event),
			onMove: (event: MoveEvent, originalEvent: Event) => emit('onMove', event, originalEvent)
		};

		const reorder = (container: HTMLElement, { item, from, to, reference }: SortableKeyboardReorder) => {
			const event = buildKeyboardSortEvent(container, item, from, to);
			/* The controller focuses the item right after this, so the new order has to be painted. */
			flushSync(() => {
				if (auto()) {
					if (bindings().provided) edit((target) => target.injectIntoEvery(to, target.extractFromEvery(from)));
					else container.insertBefore(item, reference);
				}
				emit('onUpdate', event);
				emit('onSort', event);
			});
		};

		return { settings, callbacks, reorder };
	});

	useHubLayoutEffect(() => {
		if (!node) return;
		const selector = latest.current.options.container;
		const container = selector ? node.querySelector<HTMLElement>(selector) : node;
		if (!container) return;

		const cleanups = suppressNativeSortableEvents(container);
		const instance = Sortable.create(container, { ...actions.settings(), ...actions.callbacks });
		sortable.current = instance;
		applied.current = latest.current.options;

		const controller = new SortableKeyboardController({
			container,
			isEnabled: () => {
				const { disabled, sort } = actions.settings();
				return (latest.current.options.keyboardSorting ?? true) && disabled !== true && sort !== false;
			},
			itemSelector: () => actions.settings().draggable,
			handleSelector: () => actions.settings().handle,
			messages: () => ({
				...DEFAULT_SORTABLE_KEYBOARD_MESSAGES,
				...latest.current.options.keyboardMessages
			}),
			reorder: (request) => actions.reorder(container, request)
		});
		controller.attach();
		keyboard.current = controller;
		latest.current.options.onInit?.(instance);

		return () => {
			cleanups.forEach((cleanup) => cleanup());
			controller.destroy();
			instance.destroy();
			keyboard.current = null;
			sortable.current = null;
		};
	}, [node, actions]);

	/* Options that changed are set on the instance that exists, and the Tab stops follow them. */
	useHubLayoutEffect(() => {
		const instance = sortable.current;
		const before = applied.current;
		const list = painted.current;
		applied.current = options;
		painted.current = items;
		if (!instance) return;

		if (before.options !== options.options) {
			const previous = (before.options ?? {}) as Record<string, unknown>;
			const merged = { ...actions.settings(), ...actions.callbacks } as Record<string, unknown>;
			for (const [name, value] of Object.entries(options.options ?? {}))
				if (value !== previous[name]) instance.option(name as keyof Options, merged[name] as never);
		}
		for (const name of INDIVIDUAL_OPTION_INPUTS) {
			const key = name as keyof HubSortableOptions;
			if (before[key] !== options[key]) instance.option(name, options[key] as never);
		}
		/* As with the inputs of Angular, only a new value recomputes the Tab stops: a paint of the list does not. */
		const changed = Object.keys({ ...before, ...options }).some((name) => {
			const key = name as keyof HubSortableOptions;
			return !/^on[A-Z]/.test(name) && before[key] !== options[key];
		});
		if (changed || list !== items) keyboard.current?.refresh();
	});

	return useMemo(
		() => ({
			ref: setNode,
			get sortable() {
				return sortable.current;
			}
		}),
		[]
	);
}
