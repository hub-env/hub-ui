import {
	computeTargetIndex,
	containsNode,
	resolveDropPosition,
	type ActiveDrag,
	type DragContainerRef,
	type DragTarget
} from 'ng-hub-ui-utils';
import type { ListSortEvent } from '../../interfaces/list-sort-event';

/** A row being moved with the keyboard. */
export interface ListKeyboardDrag<Container extends DragContainerRef = DragContainerRef> {
	/** Container the grabbed item lives in. */
	container: Container;
	/** Current absolute index of the grabbed item. */
	index: number;
	/** Absolute index the item had when it was grabbed. */
	originalIndex: number;
	/** The grabbed item. */
	item: any;
}

/** Whether a press on this element, inside `row`, may start a drag when the row declares handles. */
function isOnDragHandle(target: Element, row: Element): boolean {
	const handles = Array.from(row.querySelectorAll('.hub-list__drag-handle')).filter(
		(handle) => handle.closest('.hub-list__item') === row
	);
	if (!handles.length) {
		return true;
	}
	const handle = target.closest('.hub-list__drag-handle');
	return !!handle && handle.closest('.hub-list__item') === row;
}

/**
 * Whether a `pointerdown` may become a drag: not on a control of the row, unless that control is the
 * handle, and on a handle when the row has one.
 */
export function mayStartListDrag(target: Element, row: Element): boolean {
	const onHandle = !!target.closest('.hub-list__drag-handle');
	const interactive = !!target.closest('input, button, a, select, textarea');
	return (!interactive || onHandle) && isOnDragHandle(target, row);
}

/**
 * Whether an event belongs to this row and not to one below it in a nested list, whose events bubble
 * through it.
 */
export function isEventForListRow(event: Event, row: Element): boolean {
	const target = event.target as Element;
	// A hover over a nested collection's own box (its gaps, or the drop placeholder, which lets
	// pointer events through) has the parent row as its closest item; it belongs to that
	// collection, so the parent row must not take it.
	return target.closest('.hub-list__item') === row && target.closest('.hub-list__items') === row.parentElement;
}

/** Whether the dragged item may not land here: inside itself, or where `canDropInto` refuses it. */
export function refusesListDrop(
	active: ActiveDrag | null,
	container: DragContainerRef,
	bindChildren: string,
	canDropInto: (item: any, parentItem: any, depth: number) => boolean
): boolean {
	if (!active) {
		return true;
	}
	return (
		containsNode(active.item, container.parentItem, bindChildren) ||
		!canDropInto(active.item, container.parentItem, container.depth)
	);
}

/** The side of a row the pointer is on. Root cards flow in a grid; everything else is a column. */
export function listDropPosition(row: Element, clientX: number, clientY: number, cards: boolean, rtl: boolean) {
	return resolveDropPosition(clientX, clientY, row.getBoundingClientRect(), cards ? 'grid' : 'vertical', rtl);
}

/**
 * The drop target under an element of the list, for gestures without native drag events.
 *
 * @param element Element under the pointer.
 * @param list The list asking: its id, its collections by key, and how it reads them.
 * @returns The target, or `null` when the element is not in one of its collections or it is refused.
 */
export function findListDropTarget(
	element: Element,
	clientX: number,
	clientY: number,
	list: {
		ownerId: string;
		containers: ReadonlyMap<string, DragContainerRef>;
		isCards: (container: DragContainerRef) => boolean;
		rtl: boolean;
		refuses: (container: DragContainerRef) => boolean;
	}
): DragTarget | null {
	const ul = element.closest('.hub-list__items');
	const key = ul?.getAttribute('data-hub-container-key');
	const container = key ? list.containers.get(key) : null;
	if (!ul || !container || list.refuses(container)) {
		return null;
	}
	const row = element.closest('.hub-list__item');
	if (!row || row.closest('.hub-list__items') !== ul || row.classList.contains('hub-list__item--empty')) {
		return { ownerId: list.ownerId, container, index: container.items.length, position: 'after', atEnd: true };
	}
	const written = row.getAttribute('data-hub-index');
	const index = written != null ? Number(written) : container.items.length;
	const position = listDropPosition(row, clientX, clientY, list.isCards(container), list.rtl);
	return { ownerId: list.ownerId, container, index, position, atEnd: false };
}

/** The gap of a collection the target points at: the index the placeholder is drawn before. */
export function listPlaceholderGap(target: DragTarget): number {
	if (target.atEnd) {
		return target.container.items.length;
	}
	return target.position === 'after' ? target.index + 1 : target.index;
}

/**
 * Where a drop takes the dragged item.
 *
 * @param active The drag in progress.
 * @param target Where it is being dropped.
 * @param sameContainer Whether it stays in the collection it came from.
 * @returns The move, or `null` when the item is no longer there.
 */
export function planListDrop(active: ActiveDrag, target: DragTarget, sameContainer: boolean) {
	const source = active.sourceContainer;
	const dest = target.container;
	const fromIndex = active.sourceIndex;
	const item: any = source.items[fromIndex];
	if (item === undefined) {
		return null;
	}
	const toIndex = target.atEnd
		? dest.items.length
		: computeTargetIndex(target.index, target.position === 'after', sameContainer, fromIndex);
	return { source, dest, fromIndex, toIndex, item };
}

/** The `sorted` event of a drop, once the collections have been moved. */
export function listDropEvent<T>(
	plan: NonNullable<ReturnType<typeof planListDrop>>,
	sameContainer: boolean,
	previousGroup: string | null,
	group: string | null
): ListSortEvent<T> {
	const { source, dest, fromIndex, toIndex, item } = plan;
	const currentIndex = dest.items.indexOf(item);
	return {
		previousIndex: fromIndex,
		currentIndex: currentIndex < 0 ? toIndex : currentIndex,
		item,
		items: [...dest.items],
		isTransfer: !sameContainer,
		previousGroup,
		group,
		previousItems: sameContainer ? undefined : [...source.items],
		depth: dest.depth,
		parentItem: dest.parentItem
	};
}

/** The `sorted` event of a finished keyboard move. */
export function listKeyboardSortEvent<T>(grab: ListKeyboardDrag, group: string | null): ListSortEvent<T> {
	const currentIndex = grab.container.items.indexOf(grab.item);
	return {
		previousIndex: grab.originalIndex,
		currentIndex: currentIndex < 0 ? grab.index : currentIndex,
		item: grab.item,
		items: [...grab.container.items],
		isTransfer: false,
		previousGroup: group,
		group,
		depth: grab.container.depth,
		parentItem: grab.container.parentItem
	};
}

/** Whether a key grabs and releases a row. */
export function isListGrabKey(key: string): boolean {
	return key === ' ' || key === 'Spacebar' || key === 'Enter';
}

/** How far an arrow key moves a grabbed row; `0` for any other key. */
export function listKeyboardDelta(key: string, cards: boolean): -1 | 0 | 1 {
	if (key === 'ArrowUp' || (cards && key === 'ArrowLeft')) {
		return -1;
	}
	return key === 'ArrowDown' || (cards && key === 'ArrowRight') ? 1 : 0;
}

/**
 * Dresses the floating copy of a row. It hangs from the body, out of reach of the styles of the list,
 * so the design tokens are read from the row and written on it.
 */
export function styleListGhost(ghost: HTMLElement, row: Element): HTMLElement {
	const styles = getComputedStyle(row);
	ghost.style.opacity = styles.getPropertyValue('--hub-list-ghost-opacity').trim() || '0.85';
	ghost.style.boxShadow = styles.getPropertyValue('--hub-list-ghost-shadow').trim() || '0 0.5rem 1rem rgba(0, 0, 0, 0.15)';
	return ghost;
}
