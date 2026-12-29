/**
 * Setup every library suite loads before its specs (Vitest and jsdom).
 *
 * jsdom has no `window.matchMedia`, and components with a breakpoint, such as the nav, read it when
 * they are created. This stub answers that no media query matches.
 */
if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
	window.matchMedia = (query: string): MediaQueryList =>
		({
			matches: false,
			media: query,
			onchange: null,
			addListener: () => {},
			removeListener: () => {},
			addEventListener: () => {},
			removeEventListener: () => {},
			dispatchEvent: () => false
		}) as MediaQueryList;
}
