import {
	useCallback,
	useEffect,
	useId,
	useImperativeHandle,
	useLayoutEffect,
	useReducer,
	useRef,
	useState,
	type ForwardedRef
} from 'react';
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
 * Gives a `ref` one object that lasts as long as the component, with methods that act on its last
 * render. An object that changed on every render would repaint forever a parent that keeps it in
 * its state, as in `ref={setHandle}`.
 *
 * @param ref The ref the component receives.
 * @param handle Methods and getters to give. Their names cannot change between renders.
 */
export function useHubHandle<T extends object>(ref: ForwardedRef<T>, handle: T): void {
	const latest = useRef(handle);
	const given = useRef<T | null>(null);
	useHubLayoutEffect(() => {
		latest.current = handle;
	});
	/* It runs again for each new `ref`, and a function written in the JSX is a new one on every render. */
	useImperativeHandle(ref, () => {
		if (given.current) return given.current;
		const lasting = {} as T;
		const members = Object.getOwnPropertyDescriptors(latest.current) as Record<string, PropertyDescriptor>;
		const read = (name: string) => latest.current[name as keyof T] as unknown;
		for (const [name, { value }] of Object.entries(members)) {
			Object.defineProperty(lasting, name, {
				configurable: true,
				enumerable: true,
				...(typeof value === 'function'
					? {
							writable: true,
							value: (...args: unknown[]) => (read(name) as (...given: unknown[]) => unknown)(...args)
						}
					: { get: () => read(name) })
			});
		}
		return (given.current = lasting);
	}, []);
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
	const isAsync = isHubSubscribable<T>(source) || isPromise<T>(source);
	/* A plain value is not kept in a state: one written in the JSX is new on every render and would never settle. */
	const last = useRef<T | null>(null);
	if (!isAsync) last.current = source as T;
	const [, repaint] = useReducer((count: number) => count + 1, 0);
	useHubLayoutEffect(() => {
		let listening = true;
		const receive = (value: T) => {
			if (!listening || Object.is(value, last.current)) return;
			last.current = value;
			repaint();
		};
		const subscription = isHubSubscribable<T>(source) ? source.subscribe(receive) : null;
		if (!subscription && isPromise<T>(source)) source.then(receive, () => undefined);
		return () => {
			listening = false;
			subscription?.unsubscribe();
		};
	}, [source]);
	return last.current;
}
