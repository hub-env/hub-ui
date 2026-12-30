import type { OverlayRef } from 'ng-hub-ui-utils';
import { oncePerFrame } from './once-per-frame';

/**
 * Configures DOM event handling for a rendered dropdown panel.
 *
 * @since 24.0.5
 */
export interface SelectPanelDomEventOptions {
	closeOnScroll: boolean;
	document: Document | null;
	dropdown: HTMLElement;
	onOutsideClick: () => void;
	onOutsideScroll: () => void;
	outsideClickEvent: 'click' | 'mousedown';
	/** Element the list lines up with; its width is the list's minimum. Falls back to `select`. */
	origin?: HTMLElement | null;
	overlayRef: OverlayRef | null;
	select: HTMLElement;
}

/**
 * Determines whether an event originated inside the select host or dropdown panel.
 *
 * @param event - The DOM event to inspect.
 * @param select - The host element of the select.
 * @param dropdown - The rendered dropdown panel element.
 * @returns Whether the event originated inside either element.
 *
 * @since 24.0.5
 */
export function isEventInside(event: Event & { path?: EventTarget[] }, select: HTMLElement, dropdown: HTMLElement): boolean {
	// composedPath preserves the real origin across shadow DOM boundaries.
	const path = event.path || event.composedPath?.();
	if (path?.length) {
		return path.includes(select) || path.includes(dropdown);
	}
	return select.contains(event.target as Node) || dropdown.contains(event.target as Node);
}

/**
 * Coordinates document- and host-level DOM events for one rendered dropdown panel.
 *
 * @since 24.0.5
 */
export class SelectPanelDomEvents {
	private lastMousedownInside = false;

	/**
	 * Creates an instance of SelectPanelDomEvents.
	 *
	 * @param options - The options.
	 *
	 * @since 24.0.5
	 */
	constructor(private readonly options: SelectPanelDomEventOptions) {}

	/**
	 * Starts dropdown DOM event monitoring.
	 *
	 * @returns Stops it.
	 *
	 * @since 24.0.5
	 */
	start(): () => void {
		const stops = [
			this.handleOutsideClick(),
			this.preventPanelMousedownFocus(),
			this.handleDocumentScroll(),
			this.handleSelectResize()
		];
		return () => stops.forEach((stop) => stop?.());
	}

	/**
	 * Listens to the configured outside-click event and closes when appropriate.
	 *
	 * @returns Stops listening.
	 *
	 * @since 24.0.5
	 */
	private handleOutsideClick(): (() => void) | undefined {
		const { document, outsideClickEvent } = this.options;
		if (!document) {
			return undefined;
		}

		// Track where a click started because opening/focusing can move layout before click.
		const notePress = (event: Event) => {
			this.lastMousedownInside = isEventInside(event, this.options.select, this.options.dropdown);
		};
		const checkToClose = (event: Event) => this.checkToClose(event);
		if (outsideClickEvent === 'click') {
			document.addEventListener('mousedown', notePress, { capture: true });
		}
		document.addEventListener(outsideClickEvent, checkToClose, { capture: true });
		return () => {
			document.removeEventListener('mousedown', notePress, { capture: true });
			document.removeEventListener(outsideClickEvent, checkToClose, { capture: true });
		};
	}

	/**
	 * Closes the dropdown when an event originated outside the select and panel.
	 *
	 * @param event - The DOM event to process.
	 *
	 * @since 24.0.5
	 */
	private checkToClose(event: Event): void {
		const pressStartedInside = this.lastMousedownInside;
		this.lastMousedownInside = false;
		if (pressStartedInside || isEventInside(event, this.options.select, this.options.dropdown)) {
			return;
		}
		this.options.onOutsideClick();
	}

	/**
	 * Prevents panel mouse interactions from stealing input focus.
	 *
	 * @returns Stops preventing them.
	 *
	 * @since 24.0.5
	 */
	private preventPanelMousedownFocus(): () => void {
		const { dropdown } = this.options;
		const prevent = (event: MouseEvent) => {
			if ((event.target as HTMLElement).tagName !== 'INPUT') {
				event.preventDefault();
			}
		};
		dropdown.addEventListener('mousedown', prevent);
		return () => dropdown.removeEventListener('mousedown', prevent);
	}

	/**
	 * Repositions the overlay, or closes it when `closeOnScroll` is set, when the document or an ancestor scrolls.
	 *
	 * @returns Stops following the scroll.
	 *
	 * @since 24.0.5
	 */
	private handleDocumentScroll(): (() => void) | undefined {
		const { closeOnScroll, document, dropdown, onOutsideScroll, overlayRef } = this.options;
		if (!document || (!overlayRef && !closeOnScroll)) {
			return undefined;
		}

		const { run, cancel } = oncePerFrame((target: Node | null) => {
			if (target && dropdown.contains(target)) {
				return;
			}
			if (closeOnScroll) {
				onOutsideScroll();
			} else {
				overlayRef?.updatePosition();
			}
		});
		const follow = (event: Event) => run(event.target as Node | null);
		// Capture sees window and arbitrary ancestor scroll containers, whatever marker they carry.
		const listen = () => document.addEventListener('scroll', follow, { capture: true, passive: true });
		const stop = () => {
			document.removeEventListener('scroll', follow, { capture: true });
			cancel();
		};

		if (!closeOnScroll || typeof requestAnimationFrame === 'undefined') {
			listen();
			return stop;
		}
		// Scrolls queued before the panel opened (e.g. focus-scroll) dispatch before this frame's rAF callbacks, so they are skipped.
		const frame = requestAnimationFrame(listen);
		return () => {
			cancelAnimationFrame(frame);
			stop();
		};
	}

	/**
	 * Keeps the overlay width and position synchronized with the select host.
	 *
	 * @returns Stops watching its size.
	 *
	 * @since 24.0.5
	 */
	private handleSelectResize(): (() => void) | undefined {
		const { origin, overlayRef, select, dropdown } = this.options;
		if (!overlayRef || typeof ResizeObserver === 'undefined') {
			return undefined;
		}

		const observer = new ResizeObserver(() => {
			// Minimum, not width: the list may grow to its options (see `SelectPanelOverlayManager.open`).
			dropdown.style.minWidth = `${(origin ?? select).getBoundingClientRect().width}px`;
			overlayRef.updatePosition();
		});
		observer.observe(select);
		return () => observer.disconnect();
	}
}
