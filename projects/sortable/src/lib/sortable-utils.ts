import { SortableEvent } from 'sortablejs';

/**
 * The positions of the moved item among the draggable ones, which are the positions in the data.
 * The plain indexes, which count every child, stand in when SortableJS gives no draggable one.
 */
export const getIndexesFromEvent = (event: SortableEvent) => ({
	new: event.newDraggableIndex ?? event.newIndex,
	old: event.oldDraggableIndex ?? event.oldIndex
});
