import { useMemo } from 'react';
import { hideScrollbar, type ScrollbarReverter } from '../../../projects/utils/src/lib/scrollbar-core';

export type { ScrollbarReverter } from '../../../projects/utils/src/lib/scrollbar-core';

/** Hides the vertical scrollbar of the page while something covers it. */
export interface HubScrollBar {
	/**
	 * Stops the page from scrolling and fills the gap of the scrollbar, so nothing jumps sideways.
	 *
	 * @returns A callback used to revert the change.
	 */
	hide(): ScrollbarReverter;
}

/**
 * Handles the scrollbar outside a component.
 *
 * @param target Document to act on; the global one by default.
 */
export const createHubScrollBar = (target?: Document): HubScrollBar => ({
	hide: () => hideScrollbar(target ?? document)
});

/** Handles the scrollbar of the page from a component. */
export function useHubScrollBar(): HubScrollBar {
	return useMemo(() => createHubScrollBar(), []);
}
