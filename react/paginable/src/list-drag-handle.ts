/**
 * Marks an element of a row of `HubPaginableList` as its drag handle. A row with a handle is only
 * dragged from it; without any, the whole row is.
 *
 * @returns Props for the handle.
 */
export function useHubListDragHandle(): { className: string } {
	return { className: 'hub-list__drag-handle' };
}
