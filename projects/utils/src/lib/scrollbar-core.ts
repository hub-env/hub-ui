/** Type for the callback used to revert the scrollbar. */
export type ScrollbarReverter = () => void;

/**
 * Hides the vertical scrollbar of a document and fills the gap it leaves, so the page does not
 * jump sideways.
 *
 * @param document Document whose body stops scrolling.
 * @returns A callback used to revert the change.
 */
export function hideScrollbar(document: Document): ScrollbarReverter {
	// Resolved from the given document rather than from the global: on the server there is
	// no `window` at all, and the document a framework hands over has no view either, so the whole
	// measurement is meaningless there and the caller gets a no-op undo instead of a crash.
	const view = document.defaultView;
	if (!view) {
		return () => undefined;
	}

	const scrollbarWidth = Math.abs(view.innerWidth - document.documentElement.clientWidth);
	const body = document.body;
	const bodyStyle = body.style;
	const { overflow, paddingRight } = bodyStyle;
	if (scrollbarWidth > 0) {
		const actualPadding = parseFloat(view.getComputedStyle(body).paddingRight);
		bodyStyle.paddingRight = `${actualPadding + scrollbarWidth}px`;
	}
	bodyStyle.overflow = 'hidden';
	return () => {
		if (scrollbarWidth > 0) {
			bodyStyle.paddingRight = paddingRight;
		}
		bodyStyle.overflow = overflow;
	};
}
