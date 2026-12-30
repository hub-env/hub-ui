import { createContext, type ReactNode } from 'react';
import type { Options } from 'sortablejs';

/** SortableJS options shared by the lists below a `HubSortableProvider`. */
export const HubSortableContext = createContext<Options | null>(null);

export interface HubSortableProviderProps {
	/** SortableJS options every list starts from. Its own options override them. */
	options?: Options;
	/** The part of the application they apply to. */
	children?: ReactNode;
}

/** Gives every list below it the same default SortableJS options. */
export function HubSortableProvider({ options = {}, children }: HubSortableProviderProps) {
	return <HubSortableContext.Provider value={options}>{children}</HubSortableContext.Provider>;
}
