/** What the registry of the open dropdown needs from one. */
export interface ClosableDropdown {
	close(): void;
}

/**
 * The one dropdown currently open, anywhere on the page.
 *
 * Closing on click-outside already made a second one *usually* replace the first, since
 * opening it is itself a click outside the first. Usually is not a guarantee: a dropdown
 * opened from code — a keyboard shortcut, a menu restored after a re-render, a table row
 * that opens its own — produces no such click, and two panels stay up at once. Held in a
 * module variable because the rule is about the page, not about anything a consumer
 * should have to provide.
 */
let openDropdown: ClosableDropdown | null = null;

/** Closes whichever dropdown is open and records this one in its place. */
export function claimOpenDropdown(next: ClosableDropdown): void {
	openDropdown?.close();
	openDropdown = next;
}

/** Forgets this dropdown, if it is the one recorded as open. */
export function releaseOpenDropdown(owner: ClosableDropdown): void {
	if (openDropdown === owner) {
		openDropdown = null;
	}
}

/**
 * How long, in milliseconds, the pointer is allowed to be over neither the trigger nor
 * the panel before a hover dropdown closes. The panel is body-level and sits away from its
 * trigger, so leaving the trigger is not yet a dismissal — leaving it and arriving nowhere is.
 */
const HOVER_GRACE_MS = 150;

/**
 * The listeners that live only while a dropdown is open, and the countdown of a hover one.
 *
 * Every listener is dropped by {@link stop}. A dropdown closed by Escape or from code never
 * fires the one-off listeners, which would otherwise survive holding the detached panel and
 * close the next panel on the first click inside it.
 */
export class DropdownInteractions {
	private removers: Array<() => void> = [];
	private timer: ReturnType<typeof setTimeout> | null = null;

	/** @param close Closes the dropdown these listeners belong to. */
	constructor(private readonly close: () => void) {}

	/** Closes on the first click that lands inside the panel. */
	closeOnSelect(panel: HTMLElement): void {
		const remove = this.listen(panel, 'click', () => {
			remove();
			this.close();
		});
	}

	/**
	 * Closes on the first click outside both the trigger and the panel. The panel has to be
	 * named: it hangs off the body, never inside the trigger, so without this every click on a
	 * menu item would read as a click outside.
	 *
	 * @param page Document to listen on.
	 * @param trigger Element that opens the dropdown.
	 * @param panel Element holding the menu.
	 * @param isAttached Whether the overlay is still on the page.
	 */
	closeOnOutsideClick(page: Document, trigger: HTMLElement, panel: HTMLElement | null, isAttached: () => boolean): void {
		// The click that opens the panel from another control is still on its way to the page. It never
		// went past this capture listener, so it is not taken for a click outside.
		let seen: Event | null = null;
		const unwatch = this.listen(page, 'click', (event) => (seen = event), true);
		const remove = this.listen(page, 'click', (event) => {
			const target = event.target as Node;
			if (event !== seen || trigger.contains(target) || panel?.contains(target) || !isAttached()) {
				return;
			}
			unwatch();
			remove();
			this.close();
		});
	}

	/** Keeps a hover dropdown open while the pointer is on the panel, and counts down when it leaves. */
	followPointer(panel: HTMLElement): void {
		this.listen(panel, 'mouseenter', () => this.cancelScheduledClose());
		this.listen(panel, 'mouseleave', () => this.scheduleClose());
	}

	/** Arms the grace period, replacing any countdown already running. */
	scheduleClose(): void {
		this.cancelScheduledClose();

		this.timer = setTimeout(() => {
			this.timer = null;
			this.close();
		}, HOVER_GRACE_MS);
	}

	/** Disarms the grace period, because the pointer arrived somewhere that counts as inside. */
	cancelScheduledClose(): void {
		if (this.timer === null) return;

		clearTimeout(this.timer);
		this.timer = null;
	}

	/** Drops the countdown and every listener. */
	stop(): void {
		this.cancelScheduledClose();
		this.removers.forEach((remove) => remove());
		this.removers = [];
	}

	private listen(target: EventTarget, type: string, listener: (event: Event) => void, capture = false): () => void {
		target.addEventListener(type, listener, capture);
		const remove = () => target.removeEventListener(type, listener, capture);
		this.removers.push(remove);
		return remove;
	}
}
