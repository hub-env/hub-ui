import { isPlatformBrowser } from '@angular/common';
import {
	DestroyRef,
	Injectable,
	NgZone,
	PLATFORM_ID,
	Signal,
	WritableSignal,
	computed,
	inject,
	signal,
	untracked
} from '@angular/core';
import { HUB_LOADING_BAR_CONFIG } from '../loading-bar-config';
import { HubLoadingBarCell, HubLoadingBarEngine } from './loading-bar-engine';

/**
 * A signal as a cell of the engine.
 *
 * The read is untracked because a caller is not necessarily outside a reactive context: Angular does
 * not untrack interceptors, so a tracked read in `start()` would subscribe the caller's effect to the
 * counter, and every later request would re-run it.
 */
function cellOf<T>(source: WritableSignal<T>): HubLoadingBarCell<T> {
	return { read: () => untracked(source), write: (value) => source.set(value) };
}

/**
 * Drives the page-level loading bar: the thin strip under the navbar that says
 * "something is on its way" without pretending to know how long it will take.
 *
 * Three decisions shape the whole service, and each exists because the naive version is
 * worse:
 *
 * - **Reference counting, not a boolean.** A route change and the three requests its
 *   page fires are four independent callers. With a boolean, the first one to finish
 *   would take the bar down while the other three were still working. The bar completes
 *   when the count reaches zero, and {@link completeAll} is the escape hatch for a caller
 *   that never balanced its `start()`.
 * - **A grace period before anything is painted.** Work that finishes within `delay`
 *   never shows a bar at all. A cached route that flashes a progress bar for 40 ms reads
 *   as a glitch, not as speed.
 * - **A trickle that never reaches the end.** Nothing here knows the real percentage, so
 *   the bar advances in shrinking steps and stops at `max`. Only `complete()` may show
 *   100, because only `complete()` knows it is true.
 *
 * Timers run outside the Angular zone. Inside it, a 250 ms interval would trigger change
 * detection for the whole application on every tick and — far worse — would keep
 * `ApplicationRef.isStable` false forever, which hangs server-side rendering. The state
 * is signals, so change detection is still scheduled correctly when a value actually
 * changes. On the server no timer is created at all: the counter stays truthful and the
 * rendered HTML carries no bar to mismatch on hydration.
 *
 * @example
 * ```typescript
 * private readonly bar = inject(HubLoadingBarService);
 *
 * async import(): Promise<void> {
 *   this.bar.start();
 *   try {
 *     await this.api.import();
 *   } finally {
 *     this.bar.complete();
 *   }
 * }
 * ```
 */
@Injectable({ providedIn: 'root' })
export class HubLoadingBarService {
	private readonly config = inject(HUB_LOADING_BAR_CONFIG);
	private readonly zone = inject(NgZone);
	private readonly platformId = inject(PLATFORM_ID);

	/** How many callers are holding the bar up. Only `isActive` reads it tracked. */
	private readonly pending = signal(0);

	/** Current fill, 0–100. */
	private readonly _progress = signal(0);

	/** Whether the bar is painted right now; false during the grace period. */
	private readonly _visible = signal(false);

	/** Current fill, 0–100. Bound by `<hub-loading-bar>`; safe to read during SSR. */
	readonly progress: Signal<number> = this._progress.asReadonly();

	/**
	 * Whether the bar is on screen. Differs from {@link isActive} at both ends of a cycle:
	 * false while the grace period runs, and still true during the completion tail.
	 */
	readonly isVisible: Signal<boolean> = this._visible.asReadonly();

	/**
	 * Whether any caller is still waiting — the honest "is the page loading?" question,
	 * regardless of whether the bar has decided to show itself yet.
	 */
	readonly isActive: Signal<boolean> = computed(() => this.pending() > 0);

	/** The behaviour, shared with every framework; the signals above are its state. */
	private readonly engine = new HubLoadingBarEngine({
		pending: cellOf(this.pending),
		progress: cellOf(this._progress),
		visible: cellOf(this._visible),
		config: () => this.config,
		isBrowser: isPlatformBrowser(this.platformId),
		outside: (work) => this.zone.runOutsideAngular(work)
	});

	constructor() {
		// A root service outlives most things, but not a TestBed reset or an HMR reload;
		// an orphan interval would keep ticking against a dead injector.
		inject(DestroyRef).onDestroy(() => this.engine.dispose());
	}

	/**
	 * Registers one caller. The first one starts a cycle; the rest simply join the count.
	 */
	start(): void {
		this.engine.start();
	}

	/**
	 * Retires one caller. Once none are left the bar runs to 100% and fades away — or, if
	 * the grace period swallowed the whole operation, disappears without ever having been
	 * seen.
	 */
	complete(): void {
		this.engine.complete();
	}

	/** Drops every pending caller and completes the bar immediately. */
	completeAll(): void {
		this.engine.completeAll();
	}

	/**
	 * Moves the bar to an exact value and reveals it, bypassing the grace period.
	 *
	 * For work whose real percentage is known — a file upload, a paged import. The value
	 * is not capped at `max`, because a caller reporting a true 100 is not guessing;
	 * finishing the cycle is still {@link complete}'s job.
	 *
	 * @param value - Target fill, 0–100. Values outside the range are clamped.
	 */
	set(value: number): void {
		this.engine.set(value);
	}

	/**
	 * Advances the bar and reveals it, bypassing the grace period.
	 *
	 * @param amount - Step to add. Omitted, the configured trickle curve decides, which is
	 * what makes an unknown wait keep moving without ever arriving.
	 */
	inc(amount?: number): void {
		this.engine.inc(amount);
	}

	/**
	 * Cancels everything at once: no completion animation, no pending callers, nothing on
	 * screen. For an error handler that wants the bar gone rather than finished.
	 */
	reset(): void {
		this.engine.reset();
	}
}
