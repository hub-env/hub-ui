export const FOCUSABLE_ELEMENTS_SELECTOR = [
	'a[href]',
	'button:not([disabled])',
	'input:not([disabled]):not([type="hidden"])',
	'select:not([disabled])',
	'textarea:not([disabled])',
	'[contenteditable]',
	'[tabindex]:not([tabindex="-1"])'
].join(', ');

/**
 * Returns first and last focusable elements inside of a given element based on specific CSS selector
 */
export function getFocusableBoundaryElements(element: HTMLElement): HTMLElement[] {
	const list: HTMLElement[] = Array.from(
		element.querySelectorAll(FOCUSABLE_ELEMENTS_SELECTOR) as NodeListOf<HTMLElement>
	).filter((el) => el.tabIndex !== -1);
	return [list[0], list[list.length - 1]];
}

/**
 * Keeps the browser focus inside a DOM element until the returned function is called.
 *
 * Works only for clicks inside the element and navigation with 'Tab', ignoring clicks outside of the element.
 * Nothing happens until something inside has taken the focus: before that there is no edge to turn back from.
 *
 * @param element The element around which focus will be trapped inside
 * @param refocusOnClick Put the focus back to the last focused element whenever a click occurs on element (default to
 * false)
 * @returns Function that removes the listeners.
 */
export function trapFocus(element: HTMLElement, refocusOnClick = false): () => void {
	let lastFocused: EventTarget | null = null;

	const onFocusIn = (event: FocusEvent) => {
		lastFocused = event.target;
	};

	const onKeydown = (event: KeyboardEvent) => {
		if (event.key !== 'Tab' || !lastFocused) {
			return;
		}

		const [first, last] = getFocusableBoundaryElements(element);

		if ((lastFocused === first || lastFocused === element) && event.shiftKey) {
			last.focus();
			event.preventDefault();
			return;
		}

		if (lastFocused === last && !event.shiftKey) {
			first.focus();
			event.preventDefault();
		}
	};

	const onClick = () => (lastFocused as HTMLElement | null)?.focus();

	element.addEventListener('focusin', onFocusIn);
	element.addEventListener('keydown', onKeydown);
	if (refocusOnClick) {
		element.addEventListener('click', onClick);
	}

	return () => {
		element.removeEventListener('focusin', onFocusIn);
		element.removeEventListener('keydown', onKeydown);
		element.removeEventListener('click', onClick);
	};
}
