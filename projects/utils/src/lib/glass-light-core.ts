/** Class every glass surface carries (ng-hub-ui-ds glass layer). */
const GLASS_SURFACE = '.hub-glass-surface';

/**
 * Writes the pointer position on every glass surface under it, so its sheen follows.
 *
 * One passive listener per document and at most one batch of writes per frame.
 *
 * @param document Document to listen on. Nothing is installed when it has no view or the reader
 * asked for reduced motion.
 * @returns Function that removes the listeners and the values written.
 */
export function followPointerLight(document: Document): () => void {
	const view = document.defaultView;

	if (!view || view.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
		return () => undefined;
	}

	// Every glass surface under the pointer, innermost first: a button on a card lights both,
	// or the card's light would jump back to its edge whenever the pointer reached the button.
	let lit: HTMLElement[] = [];
	let pending: PointerEvent | null = null;
	let frame = 0;

	const unlight = (surface: HTMLElement) => {
		surface.style.removeProperty('--hub-glass-light-x');
		surface.style.removeProperty('--hub-glass-light-y');
	};

	const clear = () => {
		lit.forEach(unlight);
		lit = [];
	};

	const paint = () => {
		frame = 0;
		const event = pending;
		pending = null;

		const surfaces: HTMLElement[] = [];
		let surface = event?.target instanceof Element ? event.target.closest<HTMLElement>(GLASS_SURFACE) : null;
		while (surface) {
			surfaces.push(surface);
			surface = surface.parentElement?.closest<HTMLElement>(GLASS_SURFACE) ?? null;
		}

		lit.filter((previous) => !surfaces.includes(previous)).forEach(unlight);
		lit = surfaces;

		for (const target of surfaces) {
			const box = target.getBoundingClientRect();
			target.style.setProperty('--hub-glass-light-x', `${event!.clientX - box.left}px`);
			target.style.setProperty('--hub-glass-light-y', `${event!.clientY - box.top}px`);
		}
	};

	const onMove = (event: PointerEvent) => {
		pending = event;
		frame ||= view.requestAnimationFrame(paint);
	};

	document.addEventListener('pointermove', onMove, { passive: true });
	document.documentElement.addEventListener('pointerleave', clear, { passive: true });

	return () => {
		document.removeEventListener('pointermove', onMove);
		document.documentElement.removeEventListener('pointerleave', clear);
		view.cancelAnimationFrame(frame);
		clear();
	};
}
