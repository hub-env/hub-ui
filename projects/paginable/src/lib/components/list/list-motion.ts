/** Id of the row slide animation, so a new measure cancels only its own. */
const ROW_SLIDE = 'hub-list-row-slide';

/** Whether the user asked the system for less motion. */
function prefersReducedMotion(): boolean {
	return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Reads a CSS time (`200ms`, `0.2s`) as milliseconds, or the fallback when it is not one. */
function toMilliseconds(value: string, fallback: number): number {
	const time = value.trim();
	const amount = parseFloat(time);
	if (Number.isNaN(amount)) {
		return fallback;
	}
	return time.endsWith('ms') ? amount : time.endsWith('s') ? amount * 1000 : fallback;
}

/**
 * Slides the rows a drag has just rearranged from where they were to where they are, so the
 * opening slot pushes its neighbours instead of making them jump. Only renders that belong to a
 * drag animate: paging, filtering or a data refresh keep moving rows instantly. With reduced
 * motion the rows are still measured but never animated.
 */
export class ListRowSlide {
	/** Where each row sat at the last render, relative to its own collection. */
	readonly #rowBoxes = new WeakMap<HTMLElement, { x: number; y: number }>();
	/** Whether the previous render belonged to a drag; the first render of a drag only measures. */
	#slidesNext = false;

	/**
	 * Measures the rows after a render and slides the ones that moved.
	 *
	 * @param host Root element of the list.
	 * @param dragging Whether a drag, by pointer or keyboard, is under way.
	 */
	run(host: HTMLElement, dragging: boolean): void {
		const slides = this.#slidesNext && typeof host.animate === 'function' && !prefersReducedMotion();
		this.#slidesNext = dragging;

		const style = getComputedStyle(host);
		const duration = toMilliseconds(style.getPropertyValue('--hub-list-drag-duration'), 200);
		const easing = style.getPropertyValue('--hub-list-drag-easing').trim() || 'cubic-bezier(0.2, 0, 0, 1)';

		for (const row of Array.from(host.querySelectorAll<HTMLElement>('.hub-list__item'))) {
			const collection = row.parentElement;
			if (!collection) {
				continue;
			}
			// A slide still running would skew the measure; the new one starts from the old box.
			row.getAnimations?.().forEach((animation) => animation.id === ROW_SLIDE && animation.cancel());

			const rowBox = row.getBoundingClientRect();
			const collectionBox = collection.getBoundingClientRect();
			const box = { x: rowBox.left - collectionBox.left, y: rowBox.top - collectionBox.top };
			const previous = this.#rowBoxes.get(row);
			this.#rowBoxes.set(row, box);

			const [dx, dy] = previous ? [previous.x - box.x, previous.y - box.y] : [0, 0];
			if (!slides || (Math.abs(dx) < 1 && Math.abs(dy) < 1)) {
				continue;
			}
			row.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], {
				duration,
				easing,
				id: ROW_SLIDE
			});
		}
	}
}
