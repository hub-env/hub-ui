/**
 * What the lists of a page share while something is dragged. SortableJS tells the target of a move
 * before its source, so the target leaves here what to do once the source has let the item go.
 */
export interface SortableDragSession {
	transfer: ((items: unknown[]) => void) | null;
	/** SortableJS may call `onAdd` and `onUpdate` twice for one drop. */
	dropEventProcessed: boolean;
}

export const sortableDragSession: SortableDragSession = { transfer: null, dropEventProcessed: false };
