import { contentBoxWidth } from './content-box-width';

/**
 * Which of the two ends a scrollable strip has reached. From right to left `scrollLeft` starts at zero
 * and goes negative, so what counts is how far the strip is from its start.
 */
export function stripScrollEdges(scroller: HTMLElement): { atStart: boolean; atEnd: boolean } {
	const scrolled = Math.abs(scroller.scrollLeft);
	return { atStart: scrolled <= 0, atEnd: scrolled + contentBoxWidth(scroller) + 1 >= scroller.scrollWidth };
}

/** The headers of one container, leaving out those of the containers written inside its panels. */
export function ownHeaders(container: HTMLElement, selector: string): HTMLElement[] {
	return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
		(header) => header.closest('hub-panels') === container
	);
}

/** Scrolls the strip one viewport, less what the visible scroll buttons take from it. */
export function scrollStrip(scroller: HTMLElement, buttons: Array<HTMLElement | undefined>, direction: 1 | -1): void {
	const taken = buttons.reduce((total, button) => (button ? total + contentBoxWidth(button) : total), 0);
	const step = contentBoxWidth(scroller) - taken;
	const scrolled = Math.abs(scroller.scrollLeft);
	const target = direction < 0 ? Math.max(scrolled - step, 0) : Math.min(scrolled + step, scroller.scrollWidth - step);
	scroller.scrollLeft = getComputedStyle(scroller).direction === 'rtl' ? -target : target;
}

/**
 * Brings a tab inside the strip when the strip is wider than its frame.
 *
 * Moves only the strip, by the distance that is missing: `scrollIntoView` would also scroll
 * the page to a set of tabs the person is not looking at. Working with the difference between
 * the two boxes holds in both writing directions.
 *
 * @returns Whether the strip had to move.
 */
export function revealStripTab(scroller: HTMLElement | null | undefined, index: number): boolean {
	const tab = scroller?.querySelectorAll<HTMLElement>('.hub-panels__nav-item')[index];
	if (!scroller || !tab || scroller.scrollWidth <= scroller.clientWidth) {
		return false;
	}
	const frame = scroller.getBoundingClientRect();
	const box = tab.getBoundingClientRect();
	// A tab wider than the frame shows its left edge rather than jumping between both.
	const missing =
		box.left < frame.left || box.width > frame.width ? box.left - frame.left : Math.max(0, box.right - frame.right);
	if (Math.abs(missing) < 1) {
		return false;
	}
	scroller.scrollLeft += missing;
	return true;
}

/** Height of the header stack of a vertical block, which is the least width its content needs. */
export function headerStackHeight(block: HTMLElement): number | null {
	const header = block.querySelector(':scope > .hub-panels__header');
	return header instanceof HTMLElement ? Math.ceil(header.getBoundingClientRect().height) : null;
}
