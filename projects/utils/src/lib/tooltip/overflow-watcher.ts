/** What {@link watchOverflow} hands back to whoever started it. */
export interface OverflowWatcher {
	/** Finds the measured box again and measures it; call it when the selector changes. */
	observe(): void;
	/** Stops watching. */
	destroy(): void;
}

/**
 * Tells whether the text of an element is cut, now and every time that may have changed.
 *
 * Truncation has no event of its own, so it is measured again when a box changes size and when the
 * content does.
 *
 * @param host Element whose content is watched.
 * @param selector Reads the CSS selector, inside the host, of the box that is measured. Without
 * one, or when it matches nothing, the host measures itself rather than silently going quiet.
 * @param report Receives whether the content is wider than its box.
 */
export function watchOverflow(
	host: HTMLElement,
	selector: () => string | undefined,
	report: (overflowing: boolean) => void
): OverflowWatcher {
	const target = (): HTMLElement => {
		const name = selector();
		return (name ? host.querySelector<HTMLElement>(name) : null) ?? host;
	};

	const measure = () => {
		const box = target();
		report(box.scrollWidth > box.clientWidth + 1);
	};

	// Re-resolving on every callback rather than closing over the element: content rendered after
	// this point can bring the measured box with it.
	const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;

	// The host's width bounds everything, so it is watched even when another box is measured.
	const observe = () => {
		const box = target();
		resizeObserver?.disconnect();
		resizeObserver?.observe(host);
		if (box !== host) {
			resizeObserver?.observe(box);
		}
		measure();
	};

	// A mutation can replace the measured box, so the observers are re-pointed rather than merely
	// re-read.
	const mutationObserver = typeof MutationObserver !== 'undefined' ? new MutationObserver(observe) : null;
	mutationObserver?.observe(host, { childList: true, characterData: true, subtree: true });

	observe();

	return {
		observe,
		destroy: () => {
			resizeObserver?.disconnect();
			mutationObserver?.disconnect();
		}
	};
}
