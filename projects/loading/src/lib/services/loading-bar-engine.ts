import type { HubLoadingBarConfig } from '../models/loading-bar.types';

/** A value of the bar, held however the framework holds state. Reading it must not subscribe anyone. */
export interface HubLoadingBarCell<T> {
	read(): T;
	write(value: T): void;
}

/** What the engine needs from the framework it runs in. */
export interface HubLoadingBarHost {
	/** How many callers are holding the bar up. */
	pending: HubLoadingBarCell<number>;
	/** Current fill, 0–100. */
	progress: HubLoadingBarCell<number>;
	/** Whether the bar is painted right now; false during the grace period. */
	visible: HubLoadingBarCell<boolean>;
	/** Read on every use, so the defaults can change. */
	config(): HubLoadingBarConfig;
	/** False on a server, where no timer is created. */
	isBrowser: boolean;
	/** Creates the timers where they do not disturb the framework. */
	outside(work: () => void): void;
}

/** The three timers the bar juggles; named so `clearTimer` reads at the call site. */
type HubLoadingBarTimer = 'reveal' | 'trickle' | 'complete';

/**
 * The behaviour of the page-level loading bar: callers are counted rather than flagged, so parallel
 * work finishes once; nothing is painted before the grace period; and the trickle never reaches the
 * end, because only `complete()` knows that the work is done.
 */
export class HubLoadingBarEngine {
	/** Handles of the running timers, so each can be cancelled independently. */
	private readonly timers: Record<HubLoadingBarTimer, ReturnType<typeof setTimeout> | null> = {
		reveal: null,
		trickle: null,
		complete: null
	};

	constructor(private readonly host: HubLoadingBarHost) {}

	/** Registers one caller. The first one starts a cycle; the rest simply join the count. */
	readonly start = (): void => {
		const { pending, progress, visible, isBrowser } = this.host;
		const count = pending.read();
		pending.write(count + 1);
		if (count !== 0) {
			return;
		}

		if (this.timers.complete !== null) {
			// Interrupting the completion tail. The bar is dropped before it is rewound: the fill
			// only transitions while visible, and would be seen running backwards.
			this.clearTimer('complete');
			visible.write(false);
		}

		progress.write(this.host.config().min);
		if (!isBrowser) {
			return;
		}

		// `delay: 0` has to mean "paint now": work that settles within the task that started it
		// would cancel a deferred reveal before it ever ran.
		const { delay } = this.host.config();
		if (delay <= 0) {
			this.reveal();
			return;
		}
		this.schedule('reveal', delay, () => this.reveal());
	};

	/** Retires one caller, and finishes the bar once none are left. */
	readonly complete = (): void => {
		const count = Math.max(0, this.host.pending.read() - 1);
		this.host.pending.write(count);
		if (count === 0) {
			this.finish();
		}
	};

	/** Drops every pending caller and completes the bar immediately. */
	readonly completeAll = (): void => {
		this.host.pending.write(0);
		this.finish();
	};

	/** Shows an exact value, clamped to 0–100, without waiting out the grace period. */
	readonly set = (value: number): void => {
		this.reveal();
		this.host.progress.write(Math.min(100, Math.max(0, value)));
	};

	/** Advances the bar by the amount, or by what the trickle curve says. */
	readonly inc = (amount?: number): void => {
		this.reveal();
		this.advance(amount);
	};

	/** Cancels everything at once: no completion, no pending callers, nothing on screen. */
	readonly reset = (): void => {
		this.dispose();
		this.host.pending.write(0);
		this.host.visible.write(false);
		this.host.progress.write(0);
	};

	/** Cancels every timer. */
	readonly dispose = (): void => {
		this.clearTimer('reveal');
		this.clearTimer('trickle');
		this.clearTimer('complete');
	};

	private reveal(): void {
		this.clearTimer('reveal');
		this.host.visible.write(true);
		this.startTrickling();
	}

	/** The fill stays at 100 once hidden; the next `start()` rewinds it while it cannot be seen. */
	private finish(): void {
		this.clearTimer('reveal');
		this.clearTimer('trickle');

		const { progress, visible } = this.host;
		if (!visible.read()) {
			progress.write(0);
			return;
		}
		progress.write(100);
		this.schedule('complete', this.host.config().completeDelay, () => visible.write(false));
	}

	private startTrickling(): void {
		const { trickle, trickleSpeed } = this.host.config();
		if (!trickle || this.timers.trickle !== null || this.host.pending.read() === 0 || !this.host.isBrowser) {
			return;
		}
		this.host.outside(() => {
			this.timers.trickle = setInterval(() => this.advance(), trickleSpeed);
		});
	}

	/** Adds one step, capped at `max` so the trickle can never claim to be finished. */
	private advance(amount?: number): void {
		const { max, trickleFn } = this.host.config();
		const current = this.host.progress.read();
		const step = amount ?? trickleFn(current);
		this.host.progress.write(Math.min(max, Math.max(0, current + step)));
	}

	private schedule(name: HubLoadingBarTimer, delay: number, action: () => void): void {
		this.clearTimer(name);
		this.host.outside(() => {
			this.timers[name] = setTimeout(() => {
				this.timers[name] = null;
				action();
			}, delay);
		});
	}

	private clearTimer(name: HubLoadingBarTimer): void {
		const handle = this.timers[name];
		if (handle === null) {
			return;
		}
		this.timers[name] = null;
		// Intervals and timeouts share a handle space, so both clears are safe on either.
		clearTimeout(handle);
		clearInterval(handle as ReturnType<typeof setInterval>);
	}
}
