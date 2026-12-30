import type Sortable from 'sortablejs';
import type { SortableEvent } from 'sortablejs';

const SORTABLE_EVENTS = [
	'start',
	'end',
	'add',
	'update',
	'sort',
	'remove',
	'filter',
	'change',
	'choose',
	'unchoose',
	'clone'
] as const;

/**
 * Stops the `CustomEvent`s SortableJS sends on the list, so a listener of `update` or `add` does not
 * run once for them and once for the callback of the same name.
 *
 * Several of those names are native DOM events too, so anything that is not a `CustomEvent` goes
 * through: a checkbox inside an item still reports its `change`.
 *
 * @param container - Sortable container element.
 * @returns One function per listener, to remove them.
 */
export function suppressNativeSortableEvents(container: HTMLElement): Array<() => void> {
	return SORTABLE_EVENTS.map((eventName) => {
		const handler = (event: Event) => {
			if (event instanceof CustomEvent) {
				event.stopImmediatePropagation();
			}
		};

		container.addEventListener(eventName, handler, true);
		return () => container.removeEventListener(eventName, handler, true);
	});
}

/**
 * Whether the drag in progress leaves a clone in the source list, read off the `group` option.
 *
 * @param sortable - Instance of the source list, or `null`.
 */
export function isCloningDrag(sortable: Sortable | null): boolean {
	const group = sortable?.options?.group;
	if (!group || typeof group !== 'object') {
		return false;
	}

	// SortableJS turns `pull` into a `checkPull` function on the instance it creates.
	if ('checkPull' in group && typeof group.checkPull === 'function') {
		try {
			return (group.checkPull as any)(sortable, sortable) === 'clone';
		} catch {
			return false;
		}
	}

	return 'pull' in group && group.pull === 'clone';
}

/**
 * Builds the `SortableEvent` a keyboard reorder reports, shaped like the one SortableJS hands over
 * for a same-list drop so a single handler serves both.
 *
 * `from` and `to` are the same container because the keyboard never moves an item between lists, and
 * `clone` is the item itself: SortableJS types the field as non-nullable and no clone exists here.
 *
 * @param container - Element holding the sortable items.
 * @param item - Element that moved.
 * @param from - Index it left.
 * @param to - Index it reached.
 */
export function buildKeyboardSortEvent(container: HTMLElement, item: HTMLElement, from: number, to: number): SortableEvent {
	return Object.assign(new CustomEvent('update'), {
		item,
		clone: item,
		from: container,
		to: container,
		oldIndex: from,
		newIndex: to,
		oldDraggableIndex: from,
		newDraggableIndex: to
	}) as unknown as SortableEvent;
}
