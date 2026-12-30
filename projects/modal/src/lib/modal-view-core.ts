import { isString } from 'ng-hub-ui-utils';
import { HubModalPlacement } from './modal-placement';

/** The options that decide the classes of a modal window and of its dialog. */
export interface ModalLook {
	size?: string;
	placement?: HubModalPlacement;
	offcanvas?: boolean;
	centered?: boolean;
	fullscreen?: string | boolean;
	scrollable?: boolean;
	variant?: string;
	windowClass?: string;
	modalDialogClass?: string;
}

/**
 * The placement the dialog is actually anchored to.
 *
 * A drawer with no edge is not a drawer, so asking for `offcanvas` without a placement
 * resolves to the end edge rather than leaving the mode inert against a centred dialog.
 */
export function effectiveModalPlacement({ placement, offcanvas }: ModalLook): HubModalPlacement | undefined {
	if (offcanvas && (!placement || placement === HubModalPlacement.Center)) {
		return HubModalPlacement.End;
	}

	return placement;
}

/** Class of the dialog for the fullscreen option. */
export function modalFullscreenClass({ fullscreen }: ModalLook): string {
	return fullscreen === true
		? ' hub-modal__dialog--fullscreen'
		: isString(fullscreen)
			? ` hub-modal__dialog--fullscreen-${fullscreen}-down`
			: '';
}

/** Class of the dialog for the edge it is anchored to. */
export function modalPlacementClass(look: ModalLook): string {
	const placement = effectiveModalPlacement(look);
	return placement && placement !== HubModalPlacement.Center ? ` hub-modal__dialog--placement-${placement}` : '';
}

/** Classes of the window element that anchor it in the viewport. */
export function modalHostPlacementClass(look: ModalLook): string {
	const placement = effectiveModalPlacement(look);
	const placementClass = placement && placement !== HubModalPlacement.Center ? ` hub-modal--placement-${placement}` : '';

	return look.offcanvas ? `${placementClass} hub-modal--offcanvas` : placementClass;
}

/** Class that centres the dialog on the secondary axis, which depends on its placement. */
export function modalCenteredClass({ centered, placement }: ModalLook): string {
	if (!centered) {
		return '';
	}

	switch (placement) {
		case HubModalPlacement.Start:
		case HubModalPlacement.End:
			return ' hub-modal__dialog--centered-vertical';
		case HubModalPlacement.Top:
		case HubModalPlacement.Bottom:
			return '';
		case HubModalPlacement.Center:
		default:
			return ' hub-modal__dialog--centered';
	}
}

/** Every class of the window element, the transition ones apart. */
export function modalWindowClasses(look: ModalLook): string {
	const variant = look.variant ? ` hub-modal--${look.variant}` : '';
	const extra = look.windowClass ? ` ${look.windowClass}` : '';

	return `hub-modal${modalHostPlacementClass(look)}${variant}${extra}`;
}

/** Every class of the dialog element. */
export function modalDialogClasses(look: ModalLook): string {
	return (
		'hub-modal__dialog' +
		(look.size ? ` hub-modal__dialog--${look.size}` : '') +
		modalPlacementClass(look) +
		modalCenteredClass(look) +
		modalFullscreenClass(look) +
		(look.scrollable ? ' hub-modal__dialog--scrollable' : '') +
		(look.modalDialogClass ? ` ${look.modalDialogClass}` : '')
	);
}
