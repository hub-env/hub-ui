/**
 * The part of the address that says which screen is on. An anchor only moves the reader inside it,
 * unless the application routes through the hash (`#/orders`).
 */
function screenOf({ pathname, search, hash }: Location): string {
	const route = /^#!?\//.test(hash) ? hash.split('#')[1] : '';
	return `${pathname}${search}#${route}`;
}

/**
 * Calls `navigated` every time the screen changes, whichever router changes it.
 *
 * A router moves with `history.pushState` and `replaceState`, which fire no event, so both are
 * wrapped for as long as this watches.
 *
 * @returns Function that stops watching and puts the history methods back.
 */
export function watchNavigation(view: Window, navigated: () => void): () => void {
	const { history } = view;
	let previous = screenOf(view.location);
	let watching = true;

	const check = () => {
		const next = screenOf(view.location);
		if (!watching || next === previous) return;
		previous = next;
		navigated();
	};

	const unwrap = (['pushState', 'replaceState'] as const).map((name) => {
		const own = Object.prototype.hasOwnProperty.call(history, name);
		const original = history[name];
		const wrapper: History['pushState'] = (...args) => {
			original.apply(history, args);
			check();
		};
		history[name] = wrapper;
		return () => {
			/* Someone who wrapped it later keeps calling this one, which no longer does anything. */
			if (history[name] !== wrapper) return;
			if (own) history[name] = original;
			else delete (history as Partial<History>)[name];
		};
	});

	view.addEventListener('popstate', check);
	view.addEventListener('hashchange', check);

	return () => {
		watching = false;
		unwrap.forEach((undo) => undo());
		view.removeEventListener('popstate', check);
		view.removeEventListener('hashchange', check);
	};
}
