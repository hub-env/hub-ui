let holdAnnouncer: HTMLElement | undefined;

/**
 * Says the hold's progress to screen readers through one shared, visually hidden live region.
 * It lives outside the button because a button's children are presentational and a live
 * region inside it is not reliably read. Server rendering never holds, so `document` is there.
 */
function announceHoldProgress(fraction: number): void {
	if (!holdAnnouncer?.isConnected) {
		holdAnnouncer = document.createElement('div');
		holdAnnouncer.setAttribute('role', 'status');
		holdAnnouncer.setAttribute('aria-live', 'polite');
		holdAnnouncer.style.cssText =
			'position:fixed;inline-size:1px;block-size:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
		document.body.appendChild(holdAnnouncer);
	}
	holdAnnouncer.textContent = new Intl.NumberFormat(document.documentElement.lang || undefined, { style: 'percent' }).format(
		fraction
	);
}

/** Keys that hold a button the way the pointer does. */
export function isHoldKey(event: { key: string }): boolean {
	return event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar';
}

/**
 * The wait of a press-and-hold button, in four steps. The wait is a timer, not the CSS animation,
 * so it holds under `prefers-reduced-motion`, where the fill is not animated. Each quarter is
 * announced once to screen readers instead of every frame.
 */
export class HoldTimer {
	private timer: ReturnType<typeof setTimeout> | undefined;

	/**
	 * @param holding Told when a hold starts and ends.
	 * @param duration Milliseconds the hold lasts, read at each step.
	 * @param done Called when a hold lasts the whole duration.
	 */
	constructor(
		private readonly holding: (value: boolean) => void,
		private readonly duration: () => number,
		private readonly done: () => void
	) {}

	/** Starts a hold; a no-op while one is running. */
	start(): void {
		if (this.timer !== undefined) {
			return;
		}

		this.holding(true);
		const step = (quarter: number): void => {
			this.timer = setTimeout(() => {
				if (quarter < 4) {
					announceHoldProgress(quarter / 4);
					step(quarter + 1);
				} else {
					this.cancel();
					this.done();
				}
			}, this.duration() / 4);
		};
		step(1);
	}

	/** Stops the wait and empties the fill; a no-op when nothing is being held. */
	cancel(): void {
		if (this.timer === undefined) {
			return;
		}
		clearTimeout(this.timer);
		this.timer = undefined;
		this.holding(false);
		// Emptied so the same quarter is announced again on the next hold.
		holdAnnouncer?.replaceChildren();
	}
}
