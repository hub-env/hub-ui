import type { HubToastConfig, HubToastPosition } from '../models/toast-config.types';

/** Default configuration applied to every toast unless overridden. */
export const HUB_TOAST_DEFAULT_CONFIG: HubToastConfig = {
	timeOut: 5000,
	extendedTimeOut: 2500,
	closeButton: true,
	closeButtonAriaLabel: 'Close',
	progressBar: false,
	tapToDismiss: true,
	disableTimeOut: false,
	newestOnTop: true,
	positionClass: 'toast-top-right' as HubToastPosition,
	maxOpened: 0,
	autoDismiss: false,
	preventDuplicates: false
};
