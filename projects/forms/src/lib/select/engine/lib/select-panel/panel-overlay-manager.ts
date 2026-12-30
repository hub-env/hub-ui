import type { OverlayConfig, OverlayPosition, OverlayRef } from 'ng-hub-ui-utils';

import { DropdownPosition } from '../types/select-engine.types';
import { DROPDOWN_POSITIONS } from './panel-position';

/**
 * Describes the state required to open and position the dropdown overlay of a select.
 *
 * @since 24.0.5
 */
export interface SelectPanelOverlayRequest {
	appendTo: string | null;
	/**
	 * Paints the panel in the overlay.
	 *
	 * @param overlayRef - The overlay, still closed.
	 * @returns The panel, or `null` when it arrives later through {@link SelectPanelOverlayManager.panelPainted}.
	 */
	attach: (overlayRef: OverlayRef) => HTMLElement | null;
	origin: HTMLElement;
	position: DropdownPosition;
}

/** Whoever creates overlays. */
export interface SelectPanelOverlays {
	create(config: OverlayConfig): OverlayRef;
	position(): OverlayPosition;
}

/**
 * Owns the overlay used by one select.
 *
 * The overlay is created on open and disposed on close, which destroys the panel with it: the
 * panel's subscriptions (outside click, scroll, resize) and its first-render work must not outlive
 * the open list.
 *
 * @since 24.0.5
 */
export class SelectPanelOverlayManager {
	overlayRef: OverlayRef | null = null;

	private panel: HTMLElement | null = null;
	private origin: HTMLElement | null = null;

	/**
	 * Creates an instance of SelectPanelOverlayManager.
	 *
	 * @param overlays - Gives whoever creates overlays. Asked for on each open.
	 * @param selectElement - The host element of the select.
	 *
	 * @since 24.0.5
	 */
	constructor(
		private readonly overlays: () => SelectPanelOverlays,
		private readonly selectElement: HTMLElement
	) {}

	/**
	 * Opens the dropdown panel.
	 *
	 * @param request - The request.
	 * @returns The attached overlay reference.
	 *
	 * @since 24.0.5
	 */
	open(request: SelectPanelOverlayRequest): OverlayRef {
		this.origin = request.origin;
		if (this.overlayRef?.hasAttached()) {
			this.place();
			return this.overlayRef;
		}

		// Resolved on each open so a selector keeps working when its matching element is replaced.
		const host = request.appendTo ? this.resolveAppendToHost(request.appendTo) : undefined;
		const overlays = this.overlays();
		const positionStrategy = overlays
			.position()
			.flexibleConnectedTo(request.origin)
			.withPositions([...(DROPDOWN_POSITIONS[request.position] ?? DROPDOWN_POSITIONS.auto)]);
		const overlayRef = overlays.create({
			positionStrategy,
			host,
			// Painted above any z-index, so the list shows over a modal with no stacking tuning.
			topLayer: true
		});
		this.overlayRef = overlayRef;

		const panel = request.attach(overlayRef);
		if (panel) {
			this.panelPainted(panel);
		}
		return overlayRef;
	}

	/**
	 * Gives its size and its place to a panel that has just been painted.
	 *
	 * @param panel - Root element of the panel.
	 */
	panelPainted(panel: HTMLElement): void {
		this.panel = panel;
		this.place();
	}

	/**
	 * Closes the dropdown panel and releases its overlay.
	 *
	 * @since 24.0.5
	 */
	close(): void {
		this.overlayRef?.dispose();
		this.overlayRef = null;
		this.panel = null;
		this.origin = null;
	}

	/**
	 * Disposes the owned overlay resources.
	 *
	 * @since 24.0.5
	 */
	destroy(): void {
		this.close();
	}

	/**
	 * Makes the list at least as wide as the element it lines up with, and places it. A minimum, not
	 * a width: the list may grow to its options (capped by the theme's max-width).
	 *
	 * @since 24.0.5
	 */
	private place(): void {
		if (this.panel && this.origin) {
			this.panel.style.minWidth = `${this.origin.getBoundingClientRect().width}px`;
		}
		this.overlayRef?.updatePosition();
	}

	/**
	 * Resolves the configured `appendTo` selector within the select root.
	 *
	 * @param selector - The CSS selector to resolve.
	 * @returns The element matching the selector.
	 *
	 * @since 24.0.5
	 */
	private resolveAppendToHost(selector: string): HTMLElement {
		const root = this.selectElement.getRootNode();
		const scope = typeof ShadowRoot !== 'undefined' && root instanceof ShadowRoot ? root : this.selectElement.ownerDocument;
		const host = scope.querySelector<HTMLElement>(selector);
		if (!host) {
			throw new Error(`appendTo selector ${selector} did not found any parent element`);
		}
		return host;
	}
}
