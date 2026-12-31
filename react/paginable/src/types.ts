import type { ComponentType } from 'react';
import type { DEFAULT_CORE_CONFIG } from '../../../projects/paginable/src/lib/constants/default-config';
import type { PaginableDefaults } from '../../../projects/paginable/src/lib/interfaces/paginable-defaults';
import type { PaginableStateContext } from '../../../projects/paginable/src/lib/interfaces/paginable-state-context';

/**
 * Imports a state component the first time it is needed. It is told apart from a component by its
 * name, which React requires to start with a capital letter and a loader must not. A minifier renames
 * functions, so a lowercase one that answers with no promise is taken for the component after all.
 */
export type PaginableStateComponentLoader = () => Promise<ComponentType<any>>;

/** A state component with the props it receives. */
export interface PaginableStateComponent {
	component: ComponentType<any> | PaginableStateComponentLoader;
	inputs?: (ctx: PaginableStateContext) => Record<string, unknown>;
}

/** Every way of declaring a default for the loading, error or no-results states. */
export type PaginableStateDefault = ComponentType<any> | PaginableStateComponentLoader | PaginableStateComponent;

/** A default once its component is loaded. */
export interface ResolvedStateDefault {
	component: ComponentType<any>;
	inputs?: (ctx: PaginableStateContext) => Record<string, unknown>;
}

type Core = typeof DEFAULT_CORE_CONFIG;

/** What an application configures for every table, list and paginator below the provider. */
export interface PaginableTableConfig {
	theme?: Core['theme'];
	mapping?: Partial<Core['mapping']>;
	views?: Partial<Core['views']>;
	language?: string;
	defaults?: PaginableDefaults;
	states?: {
		loading?: PaginableStateDefault;
		error?: PaginableStateDefault;
		noResults?: PaginableStateDefault;
	};
}
