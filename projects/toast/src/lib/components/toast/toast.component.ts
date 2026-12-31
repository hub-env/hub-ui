import { ChangeDetectionStrategy, Component, computed, effect, input, OnDestroy, output, signal } from '@angular/core';
import { HubToastData, HubToastType } from '../../models/toast.types';
import { resolveHubAccent } from 'ng-hub-ui-utils';
import { HubToastCountdown } from './toast-countdown';
import { hubToastCustomType, isUrgentHubToast } from './toast-type';

/**
 * Renders a single toast notification.
 *
 * Driven by a {@link HubToastData} input. Manages its own auto-dismiss timer
 * via `signal` + `effect` and emits `(closed)` with the toast id when done.
 *
 * The `data-type` host attribute drives the `@each` SCSS accent loop;
 * `--hub-toast-accent` is set inline only for custom types.
 */
@Component({
	selector: 'hub-toast',
	templateUrl: './toast.component.html',
	styleUrl: './toast.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'hub-toast hub-glass-surface',
		// Live region: inserting an element with role=alert/status announces it.
		// Errors/warnings interrupt (assertive); the rest wait their turn (polite).
		'[attr.role]': '_isUrgent() ? "alert" : "status"',
		'[attr.aria-live]': '_isUrgent() ? "assertive" : "polite"',
		'aria-atomic': 'true',
		'[attr.data-type]': 'data().type',
		'[style.--hub-toast-accent]': 'accentToken()',
		'(click)': 'onTap()'
	}
})
export class HubToastComponent implements OnDestroy {
	/** Toast data provided by `HubToastContainerComponent`. */
	readonly data = input.required<HubToastData>();

	/** Emits the toast id when this toast should be dismissed. */
	readonly closed = output<number>();

	/** Remaining progress as a percentage (100 → 0). Used by the progress bar. */
	readonly progress = signal(100);

	/**
	 * Inline accent for the `--hub-toast-accent` slot. Null for built-in types
	 * (covered by the SCSS `@each` / the `error`→`danger` mapping). For any other
	 * type it accepts ANY colour: a bareword resolves to its `--hub-sys-color-*`
	 * token with the word as raw fallback (named CSS colours work too), while a
	 * literal `#hex` / `rgb()` / `oklch()` / `var()` is passed through unchanged —
	 * `color-mix` derives the rest of the family either way.
	 */
	readonly accentToken = computed<string | null>(() => {
		const type = hubToastCustomType(this.data().type);
		return type ? resolveHubAccent(type) : null;
	});

	/** Urgent severities interrupt the screen reader; the rest queue politely. */
	protected readonly _isUrgent = computed(() => isUrgentHubToast(this.data().type));

	private readonly _countdown = new HubToastCountdown(
		(percentage) => this.progress.set(percentage),
		() => this._dismiss()
	);

	constructor() {
		effect(() => {
			const data = this.data();
			// Read as a dependency: resetTimeout() bumps it to start the countdown over.
			data.restartToken();
			this._countdown.restart(data.config);
		});

		effect(() => {
			const { onShown$ } = this.data();
			// In a corner already on the page this runs inside show(), before the caller has the ref to
			// subscribe to. Waiting for the call to return lets every toast be heard.
			queueMicrotask(() => onShown$.next());
		});
	}

	/** Called by `(mouseenter)` binding in the template. */
	onMouseEnter(): void {
		this._countdown.pause(this.data().config);
	}

	/** Called by `(mouseleave)` binding in the template. */
	onMouseLeave(): void {
		this._countdown.resume(this.data().config);
	}

	/** Called by the host `(click)` binding. */
	onTap(): void {
		const cfg = this.data().config;
		this.data().onTap$.next();
		if (cfg.tapToDismiss) {
			this._dismiss();
		}
	}

	/** Called by the close button in the template. */
	onClose(event: Event): void {
		event.stopPropagation();
		this._dismiss();
	}

	ngOnDestroy(): void {
		this._countdown.stop();
	}

	private _dismiss(): void {
		this._countdown.stop();
		this.closed.emit(this.data().toastId);
	}
}
