import type { WritableSignal } from '@angular/core';
import { Subject } from 'rxjs';
import type { HubToastConfig, HubToastType } from './toast-config.types';

export type { HubToastConfig, HubToastPosition, HubToastType } from './toast-config.types';

/**
 * Internal representation of one active toast.
 * Created by `HubToastService` and consumed by `HubToastComponent`.
 */
export interface HubToastData {
	/** Monotonically increasing identifier. */
	toastId: number;
	/** Semantic or custom type string. */
	type: HubToastType | (string & {});
	/** Notification body text. */
	message: string;
	/** Optional heading. */
	title?: string;
	/** Resolved config for this specific toast. */
	config: HubToastConfig;
	/** Subject fired once when the toast enters the DOM. */
	onShown$: Subject<void>;
	/** Subject fired once when the toast leaves the DOM. */
	onHidden$: Subject<void>;
	/** Subject fired when the user taps the toast. */
	onTap$: Subject<void>;
	/**
	 * Restart nonce for the auto-dismiss countdown, bumped by
	 * {@link HubToastRef.resetTimeout}. The data object keeps its identity for
	 * the whole life of the toast, so a signal is what carries the order from
	 * the service to the rendered component, whose timer effect reads it.
	 */
	restartToken: WritableSignal<number>;
}

/**
 * Handle returned to callers of `HubToastService`. Provides reactive
 * observables for the toast lifecycle and imperative control methods.
 *
 * The three observables complete when the toast closes, so a subscription
 * taken on a handle releases itself without an explicit teardown.
 *
 * A call is not guaranteed to open a notification: with the stack already at
 * `maxOpened` and `autoDismiss` off, the call is dropped and the handle stands for
 * a toast that never reached the screen. {@link HubToastRef.dropped} is how a caller
 * tells the two apart — see it for what such a handle does.
 */
export interface HubToastRef {
	/** Unique id of this toast instance, or `-1` when the notification was dropped. */
	readonly toastId: number;
	/**
	 * Whether the notification was dropped instead of shown, which happens when the stack
	 * is already at `maxOpened` and `autoDismiss` is off.
	 *
	 * A dropped handle is inert and says so at once rather than waiting for something that
	 * will never happen: `onHidden` emits and completes immediately, so awaiting the close
	 * resolves instead of hanging for the rest of the session; `onShown` and `onTap`
	 * complete without ever emitting, because neither event can occur; and `manualClose()`
	 * and `resetTimeout()` do nothing.
	 */
	readonly dropped: boolean;
	/** Emits once when the toast becomes visible. */
	readonly onShown: import('rxjs').Observable<void>;
	/** Emits once when the toast is removed from the DOM. */
	readonly onHidden: import('rxjs').Observable<void>;
	/** Emits each time the user clicks on the toast body. */
	readonly onTap: import('rxjs').Observable<void>;
	/** Immediately removes the toast. */
	manualClose(): void;
	/** Restart the auto-dismiss timer from zero. */
	resetTimeout(): void;
}
