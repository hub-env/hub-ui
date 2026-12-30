import { getFocusableBoundaryElements, reflow } from 'ng-hub-ui-utils';

/** Options of a portal that its window reads, and so can change while it is open. */
export const PORTAL_WINDOW_OPTIONS = [
	'animation',
	'ariaLabelledBy',
	'ariaDescribedBy',
	'keyboard',
	'scrollable',
	'windowClass',
	'portalDialogClass',
	'portalContentClass'
] as const;

/**
 * Start function of the entry transition of a window.
 *
 * @param element - The window.
 * @param animation - Whether a transition is going to run, which needs the box measured first.
 */
export function revealPortalWindow(element: HTMLElement, animation: boolean): void {
	if (animation) {
		reflow(element);
	}
	element.classList.add('show');
}

/**
 * Moves the focus into a window that does not have it: to the element marked with `hubAutofocus`,
 * to the first focusable one or to the window itself.
 *
 * @param element - The window.
 */
export function focusPortalWindow(element: HTMLElement): void {
	if (!element.contains(element.ownerDocument.activeElement)) {
		const autoFocusable = element.querySelector(`[hubAutofocus]`) as HTMLElement;
		const firstFocusable = getFocusableBoundaryElements(element)[0];

		const elementToFocus = autoFocusable || firstFocusable || element;
		elementToFocus.focus();
	}
}

/**
 * Gives the focus back to the element that had it before the portal opened, or to the body when
 * it is gone. It waits for the next task, so the window can leave the page first.
 *
 * @param document - Document of the window.
 * @param previous - Element focused before the portal opened.
 */
export function restorePortalFocus(document: Document, previous: Element | null): void {
	const body = document.body;
	const elementToFocus = previous instanceof HTMLElement && body.contains(previous) ? previous : body;
	setTimeout(() => elementToFocus.focus());
}

/**
 * Listens for `Escape` on a window, ignoring the presses another handler has consumed.
 *
 * @param element - The window.
 * @param accepts - Whether this press dismisses the portal.
 * @param dismiss - Called when it does.
 * @returns Function that stops listening.
 */
export function onPortalEscape(
	element: HTMLElement,
	accepts: (event: KeyboardEvent) => boolean,
	dismiss: () => void
): () => void {
	const listener = (event: KeyboardEvent) => {
		if (event.key === 'Escape' && !event.defaultPrevented && accepts(event)) {
			dismiss();
		}
	};
	element.addEventListener('keydown', listener);
	return () => element.removeEventListener('keydown', listener);
}
