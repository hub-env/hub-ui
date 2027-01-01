/** Selectors that share out the content of a modal and bind its triggers. */
export interface ModalContentSelectors {
	headerSelector?: string;
	bodySelector?: string;
	footerSelector?: string;
	dismissSelector?: string;
	closeSelector?: string;
}

/**
 * Split a container into the modal's three slots, taking nothing out of the document twice.
 *
 * Every declared slot is taken out first; what nobody claimed is the body's, and it follows
 * whatever an explicit `bodySelector` matched. Naming the body can reorder it, never lose it.
 */
export function splitModalSlots(container: Element, options: ModalContentSelectors): Node[][] {
	const header = options.headerSelector ? extractAndRemoveNodesBySelector(container, options.headerSelector) : [];
	const footer = options.footerSelector ? extractAndRemoveNodesBySelector(container, options.footerSelector) : [];
	const declaredBody = options.bodySelector ? extractAndRemoveNodesBySelector(container, options.bodySelector) : [];

	// Whatever is left belongs to the body, so nothing a consumer wrote can go missing.
	const remainder = Array.from(container.childNodes);

	return [header, [...declaredBody, ...remainder], footer];
}

/**
 * Takes the elements matching `selector` out of the container and returns their children, so they
 * can go to another slot without the marker element travelling with them.
 */
function extractAndRemoveNodesBySelector(container: Element, selector: string): Node[] {
	const markers = Array.from(container.querySelectorAll(selector));
	const nodes = markers.reduce((all, marker) => [...all, ...Array.from(marker.childNodes)], [] as Node[]);

	markers.forEach((marker) => marker.remove());
	return nodes;
}

/**
 * Makes the elements of the content that match `dismissSelector` and `closeSelector` dismiss and
 * close the modal when clicked. Only the elements there at this moment are bound.
 */
export function listenModalTriggers(
	container: Element,
	options: ModalContentSelectors,
	modal: { close(result?: any): void; dismiss(reason?: any): void }
): void {
	const bind = (selector: string | undefined, act: () => void) => {
		if (selector) {
			container.querySelectorAll(selector).forEach((item) => item.addEventListener('click', act));
		}
	};

	bind(options.dismissSelector, () => modal.dismiss());
	bind(options.closeSelector, () => modal.close());
}

/**
 * Waits for content that is drawn after the window has shared out its slots, such as the buttons a
 * component puts behind a condition. It watches until the first match of the footer selector.
 *
 * @param host - Root element of the window.
 * @param selector - The footer selector.
 * @param move - Takes what matches from the body to the footer.
 * @returns Function that stops watching.
 */
export function watchModalFooter(host: Element, selector: string, move: (body: Element, footer: Element) => void): () => void {
	const content = ':scope > [role="document"] > .hub-modal__content > ';
	const body = host.querySelector(`${content}.hub-modal__body`);
	const footer = host.querySelector(`${content}.hub-modal__footer`);
	if (!body || !footer || typeof MutationObserver === 'undefined') {
		return () => {};
	}

	const observer = new MutationObserver(() => {
		if (body.querySelector(selector)) {
			observer.disconnect();
			const focused = document.activeElement;
			move(body, footer);
			// The browser drops the focus of an element that changes place, and the dialog has given it already.
			if (focused instanceof HTMLElement && footer.contains(focused)) {
				focused.focus({ preventScroll: true });
			}
		}
	});
	observer.observe(body, { childList: true, subtree: true, attributes: true });

	return () => observer.disconnect();
}
