/**
 * Writes where the selected option is onto the bar, as `--hub-segmented-indicator-{x,y,width,height}`,
 * which the sliding indicator reads. Without an option the indicator collapses.
 */
export function placeIndicator(bar: HTMLElement, button: HTMLElement | null | undefined): void {
	const set = (name: string, pixels: number) => bar.style.setProperty(`--hub-segmented-indicator-${name}`, `${pixels}px`);

	if (button) {
		set('x', button.offsetLeft);
		set('y', button.offsetTop);
	}
	set('width', button?.offsetWidth ?? 0);
	set('height', button?.offsetHeight ?? 0);
}

/**
 * Calls back when the bar may have been laid out again without any change of its own.
 *
 * @returns A function that stops watching.
 */
export function watchBarLayout(bar: HTMLElement, changed: () => void): () => void {
	const observers: Array<{ disconnect(): void }> = [];

	// Container resize, font swaps and wrapping.
	if (typeof ResizeObserver !== 'undefined') {
		const observer = new ResizeObserver(changed);
		observer.observe(bar);
		observers.push(observer);
	}

	// A direction flip re-lays the options out without resizing anything, so the
	// ResizeObserver never fires and the pill stays at the coordinate it was last
	// measured at — which under RTL can be a whole bar away from the option it marks.
	//
	// Watched across the whole subtree rather than on the document root alone: an
	// application may flip `dir` on a container instead of on `<html>` — an RTL island
	// inside an LTR page is an ordinary thing to build, and it is the only shape a
	// docs example can demonstrate. `attributeFilter` keeps the cost to a rejected
	// check on attribute mutations that are not `dir`.
	if (typeof MutationObserver !== 'undefined') {
		const root = bar.ownerDocument.documentElement;
		const observer = new MutationObserver(changed);
		if (root) observer.observe(root, { attributes: true, attributeFilter: ['dir'], subtree: true });
		observers.push(observer);
	}

	return () => observers.forEach((observer) => observer.disconnect());
}
