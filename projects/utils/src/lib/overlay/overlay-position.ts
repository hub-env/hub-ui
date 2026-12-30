import { ElementRef } from '@angular/core';
import type { ConnectionPosition } from './connection-position';
import { OverlayPositionEngine } from './overlay-position-engine';

/**
 * Positions an overlay container relative to an origin element.
 * The first configured position that fits within the viewport is applied.
 */
export class OverlayPosition {
	private readonly _engine = new OverlayPositionEngine();

	/**
	 * Registers a callback fired when the candidate in use changes, and on the first placement.
	 * A panel that restyles itself per side (a flipped menu loses its top radius) needs to hear
	 * about the flip, including the ones a scroll causes long after opening. One callback; the
	 * last registered replaces the previous.
	 *
	 * @param callback Receives the candidate now applied.
	 * @returns This position instance for chaining.
	 */
	onPositionChange(callback: (position: ConnectionPosition) => void): this {
		this._engine.onPositionChange(callback);
		return this;
	}

	/**
	 * Forces the writing direction used to resolve `start` and `end`.
	 *
	 * Rarely needed: left unset, the direction is read from the origin element itself, which is
	 * what a field inside an RTL container reports. Set it only when the overlay must follow a
	 * direction its origin does not have.
	 *
	 * @param direction Writing direction, or `null` to go back to reading the origin's.
	 * @returns This position instance for chaining.
	 */
	withDirection(direction: 'ltr' | 'rtl' | null): this {
		this._engine.withDirection(direction);
		return this;
	}

	/**
	 * Sets the origin element used to position the overlay.
	 *
	 * @param origin Element reference or HTMLElement.
	 * @returns This position instance for chaining.
	 */
	flexibleConnectedTo(origin: ElementRef | HTMLElement): this {
		this._engine.flexibleConnectedTo(
			origin instanceof ElementRef
				? {
						get current() {
							return origin.nativeElement;
						}
					}
				: origin
		);
		return this;
	}

	/**
	 * The element this overlay is anchored to, resolved to a plain node.
	 *
	 * Exposed because the strategy is the only place that knows what the panel is connected to,
	 * and the overlay has to watch that element to keep up with it when it moves.
	 *
	 * @returns The origin element, or `null` while none has been set.
	 */
	get origin(): HTMLElement | null {
		return this._engine.origin;
	}

	/**
	 * Sets the preferred positions for the overlay.
	 * The order of the array determines the fallback priority.
	 *
	 * @param positions Array of position configurations.
	 * @returns This position instance for chaining.
	 */
	withPositions(positions: ConnectionPosition[]): this {
		this._engine.withPositions(positions);
		return this;
	}

	/**
	 * Applies the calculated position to the overlay element.
	 *
	 * @param overlayElement The overlay container element.
	 */
	apply(overlayElement: HTMLElement): void {
		this._engine.apply(overlayElement);
	}
}
