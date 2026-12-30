/** How the content of a portal is shared out among the parts of the window that shows it. */
export interface PortalSlotOptions {
	headerSelector?: string;
	footerSelector?: string;
	dismissSelector?: string;
	closeSelector?: string;
}

/**
 * Split a container into the portal's three slots, taking nothing out of the document twice.
 *
 * Order is load-bearing. Every declared slot is taken out first; what nobody claimed is the body's,
 * captured as a static array, so nothing a consumer wrote can go missing. Capturing the body before
 * both markers are gone would ship the emptied marker inside it.
 *
 * @param container - Element that holds the content.
 * @param options - Selectors of the header and the footer.
 * @returns The nodes of the header, the body and the footer.
 */
export function splitIntoSlots(container: Element, options: PortalSlotOptions): Node[][] {
	const header = options.headerSelector ? extractAndRemoveNodesBySelector(container, options.headerSelector) : [];
	const footer = options.footerSelector ? extractAndRemoveNodesBySelector(container, options.footerSelector) : [];

	// Whatever is left belongs to the body.
	const body = Array.from(container.childNodes);

	return [header, body, footer];
}

/**
 * Extracts the children of every element matching `selector` inside `container` and takes those
 * matched elements out of the DOM, so the caller can hand the children to another slot without
 * the marker element travelling with them.
 *
 * @param container - Element searched for the selector.
 * @param selector - CSS selector identifying the slot markers.
 *
 * @returns The children of every matched element, in document order.
 */
function extractAndRemoveNodesBySelector(container: Element, selector: string): Array<Node> {
	const containerNodes = container.querySelectorAll(selector);

	const nodes = Array.from(containerNodes).reduce((acc, c) => {
		return [...acc, ...Array.from(c.childNodes)];
	}, [] as Array<Node>);

	Array.from(containerNodes).forEach((node) => node.remove());
	return nodes;
}

/**
 * Makes the elements of the content that match `dismissSelector` and `closeSelector` dismiss and
 * close the portal when clicked. Only the elements there at this moment are bound.
 *
 * @param container - Element that holds the content.
 * @param options - Selectors of the triggers.
 * @param portal - What to dismiss or close.
 */
export function listenPortalTriggers(
	container: Element,
	options: PortalSlotOptions,
	portal: { close(result?: any): void; dismiss(reason?: any): void }
): void {
	const listen = (selector: string | undefined, act: () => void) => {
		if (selector) {
			container.querySelectorAll(selector).forEach((item) => item.addEventListener('click', act));
		}
	};

	listen(options.dismissSelector, () => portal.dismiss());
	listen(options.closeSelector, () => portal.close());
}
