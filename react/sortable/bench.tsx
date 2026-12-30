/** How the Angular tests of this library find what they ask for in React, where the name does not say it. */
import type { ReactNode } from 'react';
import { HubSortableContext, HubSortableProvider } from './src/provider';
import { sortableDragSession } from './src/session';
import type { Glue } from '../bench/stand-in';

const useDragSession = () => sortableDragSession;

const glue: Record<string, Glue> = {
	SortableDirective: { instance: (handle) => ({ sortableInstance: handle?.sortable ?? null }) },
	SortableService: { react: useDragSession },
	GLOBALS: { value: HubSortableContext },
	provideSortable: {
		provider: ([options], children: ReactNode) => <HubSortableProvider options={options}>{children}</HubSortableProvider>
	}
};
export default glue;
