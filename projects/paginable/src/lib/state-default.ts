import type { PaginableStateContext } from './interfaces/paginable-state-context';

/** A default state reduced to one shape: the component or what loads it, and its props. */
export interface ReducedStateDefault<Component> {
	component?: Component;
	loader?: () => Promise<Component>;
	inputs?: (ctx: PaginableStateContext) => Record<string, unknown>;
}

/**
 * Reduces the ways of declaring a default state (a component, a loader or an object with either of
 * them) to one. Each framework tells a component from a loader in its own way.
 */
export function reduceStateDefault<Component>(
	value: unknown,
	isComponent: (value: unknown) => boolean
): ReducedStateDefault<Component> | null {
	if (!value) return null;
	if (isComponent(value)) return { component: value as Component };
	if (typeof value === 'function') return { loader: value as () => Promise<Component> };

	const descriptor = value as { component?: unknown; inputs?: ReducedStateDefault<Component>['inputs'] };
	const inner = reduceStateDefault<Component>(descriptor.component, isComponent);
	return inner ? { ...inner, inputs: descriptor.inputs } : null;
}
