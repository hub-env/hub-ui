/**
 * Built-in semantic toast types. Each maps to the matching
 * `--hub-sys-color-<type>-*` design-system token family.
 */
export type HubToastType = 'success' | 'error' | 'warning' | 'info';

/**
 * Position of the toast container on screen.
 */
export type HubToastPosition =
	| 'toast-top-right'
	| 'toast-top-left'
	| 'toast-top-center'
	| 'toast-bottom-right'
	| 'toast-bottom-left'
	| 'toast-bottom-center';

/**
 * Per-toast configuration. All fields are optional — missing fields
 * fall back to the defaults of the application.
 */
export interface HubToastConfig {
	/** Duration in ms before auto-dismiss. 0 = persistent. @default 5000 */
	timeOut: number;
	/**
	 * Time in ms left once the pointer leaves the toast. A toast that does not close by itself only counts
	 * it down when the call that opens it sets this option.
	 * @default 2500
	 */
	extendedTimeOut: number;
	/** Show a close button. @default true */
	closeButton: boolean;
	/**
	 * Accessible name of the close button. The `×` glyph is decorative, so this
	 * string is the only name a screen reader has for the toast's single control;
	 * applications that are not in English must be able to translate it.
	 * @default 'Close'
	 */
	closeButtonAriaLabel: string;
	/** Show a progress bar counting down to dismissal. @default false */
	progressBar: boolean;
	/** Close on click anywhere on the toast. @default true */
	tapToDismiss: boolean;
	/**
	 * Disable auto-dismiss.
	 * - `true` / `'timeOut'`: disable the initial timer.
	 * - `'extendedTimeOut'`: disable the hover extension only.
	 * @default false
	 */
	disableTimeOut: boolean | 'timeOut' | 'extendedTimeOut';
	/**
	 * Newest toast appears at the top of its stack. Regardless of this order, a toast
	 * that has just opened is always painted above the ones already on screen.
	 * @default true
	 */
	newestOnTop: boolean;
	/**
	 * Corner this toast is shown in. Each position gets its own container, mounted the
	 * first time a toast asks for it, so a toast never moves because of a later one.
	 * @default 'toast-top-right'
	 */
	positionClass: HubToastPosition | string;
	/**
	 * Max simultaneous toasts, counted across every position rather than per corner:
	 * the cap is on how much of the screen notifications may take, which is not
	 * divisible by corner. 0 = unlimited.
	 * @default 0
	 */
	maxOpened: number;
	/**
	 * When maxOpened is reached, auto-remove the oldest toast on screen — which, since
	 * the cap is global, may be one shown in a different corner.
	 * @default false
	 */
	autoDismiss: boolean;
	/** Ignore duplicate messages already visible. @default false */
	preventDuplicates: boolean;
}
