import { useCallback, useRef, useSyncExternalStore } from 'react';
import { useHubLayoutEffect } from 'react-hub-ui-utils';

/** Defaults overridden by the props that were given: one left `undefined` counts as not written. */
export function withGiven<T extends object>(defaults: T, props: Partial<T>): T {
	const given = Object.entries(props).filter(([, value]) => value !== undefined);
	return { ...defaults, ...(Object.fromEntries(given) as Partial<T>) };
}

/**
 * Server snapshot of a store that is idle in server HTML. React also asks for it in the browser
 * while it hydrates, when something may already be loading: answering with the live value there
 * would not match what the server wrote.
 */
export function onServer<T>(live: () => T, idle: T): () => T {
	return () => (typeof document === 'undefined' ? live() : idle);
}

const never = () => () => undefined;
const no = () => false;
const inBrowser = () => typeof document !== 'undefined';

/**
 * Tells whether the render in progress is the one that hydrates server HTML, for the getters that
 * read live state. Effects and event handlers are told it is not.
 */
export function useHubHydratingRender(): () => boolean {
	const hydrating = useSyncExternalStore(never, no, inBrowser);
	const painting = useRef(false);
	painting.current = hydrating;
	useHubLayoutEffect(() => {
		painting.current = false;
	});
	return useCallback(() => painting.current, []);
}
