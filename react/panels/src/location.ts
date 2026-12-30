/** The address routed panels are compared with: the hash route when there is one, else the path. */
export function panelAddress({ pathname, search, hash }: Location): string {
	return /^#!?\//.test(hash) ? hash.slice(hash.indexOf('/')) : `${pathname}${search}`;
}

type Listener = () => void;
const listeners = new Set<Listener>();
let release: Listener | undefined;

const announce = () => queueMicrotask(() => listeners.forEach((listener) => listener()));

/* Routers move through `pushState` and `replaceState`, which fire no event of their own. */
function hook(view: Window): Listener {
	const { history } = view;
	const { pushState, replaceState } = history;
	const push: History['pushState'] = (...args) => {
		pushState.apply(history, args);
		announce();
	};
	const replace: History['replaceState'] = (...args) => {
		replaceState.apply(history, args);
		announce();
	};
	history.pushState = push;
	history.replaceState = replace;
	view.addEventListener('popstate', announce);
	return () => {
		view.removeEventListener('popstate', announce);
		if (history.pushState === push) history.pushState = pushState;
		if (history.replaceState === replace) history.replaceState = replaceState;
	};
}

/** Calls `listener` after the address changes. Returns the function that stops it. */
export function watchAddress(listener: Listener): Listener {
	listeners.add(listener);
	release ??= hook(window);
	return () => {
		listeners.delete(listener);
		if (!listeners.size) {
			release?.();
			release = undefined;
		}
	};
}

/**
 * Goes to a route without reloading. The `popstate` it sends is what routers listen to in order
 * to draw the new screen.
 */
export function goTo(route: string): void {
	const url = /^#!?\//.test(window.location.hash) ? `#${route}` : route;
	window.history.pushState(null, '', url);
	window.dispatchEvent(new PopStateEvent('popstate'));
}
