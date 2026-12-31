import type { CSSProperties, ForwardedRef, Ref, RefCallback } from 'react';

/** Joins the class names that apply, or gives `undefined` when none does, so no empty attribute is written. */
export function hubClassNames(...names: Array<string | false | null | undefined>): string | undefined {
	return names.filter(Boolean).join(' ') || undefined;
}

type AnyRef<T> = Ref<T> | ForwardedRef<T> | undefined;

const joined = new WeakMap<object, WeakMap<object, RefCallback<any>>>();
const nothing = () => undefined;

/**
 * A ref that hands its element to several others.
 *
 * The same refs always give the same function. A new one on each render would make React let go of
 * the element and take it again, and a tooltip on screen would close.
 */
export function hubMergeRefs<T>(...refs: AnyRef<T>[]): RefCallback<T> {
	const present = refs.filter((ref) => ref !== null && ref !== undefined);
	if (!present.length) return nothing;
	/* A lone ref object is joined too, so what comes back can always be called. */
	if (present.length === 1 && typeof present[0] !== 'function') return joinTwo<T>(present[0]!, nothing);
	return present.slice(1).reduce<AnyRef<T>>((first, second) => joinTwo(first!, second!), present[0]) as RefCallback<T>;
}

function joinTwo<T>(first: NonNullable<AnyRef<T>>, second: NonNullable<AnyRef<T>>): RefCallback<T> {
	const known = joined.get(first as object) ?? new WeakMap<object, RefCallback<any>>();
	joined.set(first as object, known);
	let both = known.get(second as object);
	if (!both) {
		both = (element: T | null) => {
			const undoFirst = fill(first, element);
			const undoSecond = fill(second, element);
			/*
			 * React 19 calls what a ref returns instead of calling the ref with `null`. Something is
			 * returned only when one of them did, so React 18 has nothing new to complain about.
			 */
			if (typeof undoFirst !== 'function' && typeof undoSecond !== 'function') return;
			return () => {
				if (typeof undoFirst === 'function') undoFirst();
				else fill(first, null);
				if (typeof undoSecond === 'function') undoSecond();
				else fill(second, null);
			};
		};
		known.set(second as object, both);
	}
	return both;
}

/** Gives a ref its element, and returns what a function ref returns. */
function fill<T>(ref: NonNullable<AnyRef<T>>, element: T | null): unknown {
	if (typeof ref === 'function') return ref(element);
	(ref as { current: T | null }).current = element;
	return undefined;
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
			if (value === undefined) merged[name] = before;
			else if (before === undefined) merged[name] = value;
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
