import { Type } from '@angular/core';
import type { PaginableStateContext } from './paginable-state-context';

export type { PaginableStateContext };

/**
 * Lazy loader that resolves to a component class, enabling code-split default
 * state components (e.g. `() => import('./table-loading').then((m) => m.TableLoadingComponent)`).
 */
export type PaginableStateComponentLoader = () => Promise<Type<unknown>>;

/**
 * Full descriptor for a component-based default state. Lets callers attach an
 * input factory that maps the runtime context to the component's `@Input` values.
 */
export interface PaginableStateComponent {
	/** Component class, or a lazy loader resolving to one. */
	component: Type<unknown> | PaginableStateComponentLoader;
	/** Maps the runtime context to the component's `@Input` values. */
	inputs?: (ctx: PaginableStateContext) => Record<string, unknown>;
}

/**
 * Accepted shapes when registering a default state: a bare component class, a
 * lazy loader, or a full descriptor with an input factory.
 */
export type PaginableStateDefault = Type<unknown> | PaginableStateComponentLoader | PaginableStateComponent;

/**
 * A default state whose component class has already been resolved, ready to be
 * rendered through `NgComponentOutlet`.
 */
export interface ResolvedStateDefault {
	/** The resolved component class. */
	component: Type<unknown>;
	/** Maps the runtime context to the component's `@Input` values. */
	inputs?: (ctx: PaginableStateContext) => Record<string, unknown>;
}
