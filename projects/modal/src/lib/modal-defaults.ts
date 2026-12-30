import { HubModalPlacement } from './modal-placement';

/** Values of the options a modal has when nobody says otherwise. */
export const MODAL_DEFAULTS = {
	closeAriaLabel: 'Close',
	closeButton: true,
	backdrop: true,
	closeOnNavigation: true,
	closeOnBack: true,
	placement: HubModalPlacement.Center,
	offcanvas: false,
	fullscreen: false,
	keyboard: true,
	dismissSelector: '[data-dismiss="modal"]',
	closeSelector: '[data-close="modal"]'
};
