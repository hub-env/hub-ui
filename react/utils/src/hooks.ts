import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { isPromise } from '../../../projects/utils/src/lib/util-core';
import { isHubSubscribable, type HubSubscribable } from './stream';

/** `useLayoutEffect` in the browser. On the server, where it only warns, an effect that never runs. */
export const useHubLayoutEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect;

/**
 * An identifier that is the same on the server and in the browser. Unlike the one of React, it can
 * be written in a CSS selector.
 *
 * @param prefix Text it starts with.
 */
export function useHubId(prefix = 'hub'): string {
	return `${prefix}-${useId().replace(/[^\w-]/g, '')}`;
}

/** A function that never changes and always calls the last one it was given. */
export function useHubEvent<Args extends unknown[], Result>(
	handler: ((...args: Args) => Result) | undefined
): (...args: Args) => Result | undefined {
	const latest = useRef(handler);
	useHubLayoutEffect(() => {
		latest.current = handler;
	});
	return useCallback((...args: Args) => latest.current?.(...args), []);
}

/**
 * A value that the user of a component may control or leave to it.
 *
 * @param controlled The prop with the value. While it is `undefined` the component keeps its own.
 * @param initial Value to start with when nobody controls it.
 * @param onChange Called with each new value, controlled or not.
 * @returns The value and the way to change it.
 */
export function useHubControlled<T>(
	controlled: T | undefined,
	initial: T | (() => T),
	onChange?: (value: T) => void
): [T, (value: T) => void] {
	const [own, setOwn] = useState(initial);
	const isControlled = controlled !== undefined;
	const notify = useHubEvent(onChange);
	const change = useCallback(
		(value: T) => {
			if (!isControlled) setOwn(() => value);
			notify(value);
		},
		[isControlled, notify]
	);
	return [isControlled ? controlled : own, change];
}

/**
 * The value it receives, once it has stopped changing for a while.
 *
 * @param value Value to follow.
 * @param delay Milliseconds without changes to wait for.
 */
export function useHubDebouncedValue<T>(value: T, delay = 0): T {
	const [debounced, setDebounced] = useState(value);
	useEffect(() => {
		const timeout = setTimeout(() => setDebounced(() => value), delay);
		return () => clearTimeout(timeout);
	}, [value, delay]);
	return debounced;
}

/**
 * The last value of something that arrives over time. A plain value is returned as it is.
 *
 * @param source A value, a promise, or anything with `subscribe`.
 * @returns The value, or `null` until the first one arrives. The last one stays when the source changes.
 */
export function useHubUnwrapAsync<T>(source: T | Promise<T> | HubSubscribable<T>): T | null {
	const [last, setLast] = useState<T | null>(null);
	const isAsync = isHubSubscribable<T>(source) || isPromise<T>(source);
	useHubLayoutEffect(() => {
		let listening = true;
		const receive = (value: T | null) => {
			if (listening) setLast(() => value);
		};
		const subscription = isHubSubscribable<T>(source) ? source.subscribe(receive) : null;
		if (!subscription && isPromise<T>(source)) source.then(receive, () => undefined);
		else if (!subscription) receive(source as T);
		return () => {
			listening = false;
			subscription?.unsubscribe();
		};
	}, [source]);
	return isAsync ? last : (source as T);
}
