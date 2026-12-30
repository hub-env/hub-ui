import type { HubLoadingOptions } from '../models/loading.types';

/** What the counter needs to put the overlay on the page and take it off. */
export interface HubLoadingOverlayView {
	/** Shows the overlay, or redraws it when it is already up. */
	mount(): void;
	/** Redraws the overlay, if it is up. */
	apply(): void;
	/** Removes the overlay, if it is up. */
	unmount(): void;
}

/**
 * The reference counter behind the fullscreen overlay: it appears with the first `show()` and goes
 * once every caller has balanced it with a `hide()`.
 */
export class HubLoadingCounter {
	/** Options of the calls in progress. Forgotten when the overlay goes. */
	options: HubLoadingOptions = {};

	/**
	 * @param count - Number of callers, held by the framework. Reading it must not subscribe anyone.
	 * @param view - The overlay.
	 */
	constructor(
		private readonly count: { read(): number; write(value: number): void },
		private readonly view: HubLoadingOverlayView
	) {}

	/** Registers one caller and shows the overlay. */
	show(options: HubLoadingOptions = {}): void {
		this.merge(options);
		this.count.write(this.count.read() + 1);
		this.view.mount();
	}

	/** Retires one caller. The count stops at zero, so a stray call cannot swallow the next `show()`. */
	hide(): void {
		const left = Math.max(0, this.count.read() - 1);
		this.count.write(left);
		if (left === 0) {
			this.close();
		}
	}

	/** Drops every caller. */
	hideAll(): void {
		this.count.write(0);
		this.close();
	}

	/** Changes what the overlay shows without touching the count. */
	update(options: HubLoadingOptions): void {
		this.merge(options);
		this.view.apply();
	}

	private close(): void {
		this.options = {};
		this.view.unmount();
	}

	/** `undefined` leaves an option as it was, while `null` clears it. */
	private merge(options: HubLoadingOptions): void {
		for (const [key, value] of Object.entries(options)) {
			if (value !== undefined) {
				(this.options as Record<string, unknown>)[key] = value;
			}
		}
	}
}
