import type { HubStream } from 'react-hub-ui-utils';
import type { HubToastConfig, HubToastType } from '../../../projects/toast/src/lib/models/toast-config.types';
import type { HubToastIdentity } from '../../../projects/toast/src/lib/services/toast-stack';

export type * from '../../../projects/toast/src/lib/models/toast-config.types';

/** One moment of the life of a toast, as the toast itself reports it. */
export interface HubToastEvent extends HubStream<void> {
	/** Tells whoever is listening that it has happened. */
	next(value: void): void;
	/** Ends it: it will not happen again. */
	complete(): void;
}

/** One open toast, as `useHubToast` creates it and `HubToast` paints it. */
export interface HubToastData extends HubToastIdentity {
	/** `success`, `error`, `warning`, `info`, or a word of your own. */
	type: HubToastType | (string & {});
	/** Optional heading. */
	title?: string;
	/** Resolved config for this specific toast. */
	config: HubToastConfig;
	/** Fires once when the toast appears. */
	onShown$: HubToastEvent;
	/** Fires once when the toast is removed. */
	onHidden$: HubToastEvent;
	/** Fires each time the toast is clicked. */
	onTap$: HubToastEvent;
	/** Goes up with each `resetTimeout()`, which starts the countdown over. */
	restartToken: number;
}

/**
 * What showing a toast returns: its lifecycle and the way to act on it.
 *
 * `onShown`, `onHidden` and `onTap` take a listener and, optionally, a second function for the end,
 * and return how to unsubscribe. They end when the toast closes, so nothing is left subscribed.
 *
 * With the stack already at `maxOpened` and `autoDismiss` off, no toast is opened. The handle says so
 * with `dropped`: its `onHidden` fires at once, so whoever waits for the close is not left waiting,
 * the other two end without firing, and its methods do nothing.
 */
export interface HubToastRef {
	/** Id of the toast, or `-1` when it was dropped. */
	readonly toastId: number;
	/** Whether the toast was never shown. */
	readonly dropped: boolean;
	/** Fires once when the toast becomes visible. */
	readonly onShown: HubStream<void>;
	/** Fires once when the toast is removed. */
	readonly onHidden: HubStream<void>;
	/** Fires each time the body of the toast is clicked. */
	readonly onTap: HubStream<void>;
	/** Removes the toast now. */
	manualClose(): void;
	/** Starts the auto-dismiss countdown again from zero. */
	resetTimeout(): void;
}
