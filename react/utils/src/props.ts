import type { CSSProperties, ForwardedRef, Ref, RefCallback } from 'react';

/** Joins the class names that apply, or gives `undefined` when none does, so no empty attribute is written. */
export function hubClassNames(...names: Array<string | false | null | undefined>): string | undefined {
	return names.filter(Boolean).join(' ') || undefined;
}

/** A ref that hands its element to several others. */
export function hubMergeRefs<T>(...refs: Array<Ref<T> | ForwardedRef<T> | undefined>): RefCallback<T> {
	return (element) => {
		for (const ref of refs) {
			if (typeof ref === 'function') ref(element);
			else if (ref) (ref as { current: T | null }).current = element;
		}
	};
}

type Props = Record<string, any>;

/**
 * Joins the props of several hooks for the same element: the refs are all filled, the handlers all
 * called in order, and the classes and styles added up. Any other prop is the last one given.
 *
 * ```tsx
 * <button {...hubMergeProps(useHubTooltip('Save'), { onClick: save })}>…</button>
 * ```
 */
export function hubMergeProps<T extends Props[]>(...sets: T): Props {
	const merged: Props = {};
	for (const set of sets) {
		for (const [name, value] of Object.entries(set ?? {})) {
			const before = merged[name];
			if (before === undefined || value === undefined) merged[name] = value ?? before;
			else if (name === 'ref') merged[name] = hubMergeRefs(before, value);
			else if (name === 'className') merged[name] = `${before} ${value}`;
			else if (name === 'style') merged[name] = { ...(before as CSSProperties), ...(value as CSSProperties) };
			else if (/^on[A-Z]/.test(name) && typeof before === 'function' && typeof value === 'function')
				merged[name] = (...args: unknown[]) => {
					before(...args);
					value(...args);
				};
			else merged[name] = value;
		}
	}
	return merged;
}
