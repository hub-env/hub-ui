import type { ComponentType, ReactNode, RefAttributes } from 'react';
import type { PortalSlotOptions } from '../../../projects/portal/src/lib/portal-slots';
import type { HubActivePortal } from './active-portal';

export type { PortalSlotOptions };

/** Options that can be changed while a portal is open. */
export interface HubPortalUpdatableOptions {
	/** `aria-labelledby` of the window. */
	ariaLabelledBy?: string;
	/** `aria-describedby` of the window. */
	ariaDescribedBy?: string;
	/** Class added to the window. */
	windowClass?: string;
	/** Class added to the dialog. */
	portalDialogClass?: string;
	/** Class added to the content box. */
	portalContentClass?: string;
}

/** Options of `open()` and `toggle()`. */
export interface HubPortalOptions extends HubPortalUpdatableOptions, PortalSlotOptions {
	/** Whether opening and closing are animated. @default true */
	animation?: boolean;
	/** Asked before dismissing: `false`, or a promise of it or rejected, keeps the portal open. */
	beforeDismiss?: () => boolean | Promise<boolean>;
	/** Element, or selector of the element, the window is appended to. The body by default. */
	container?: string | HTMLElement;
	/** Whether `Escape` dismisses the portal. @default true */
	keyboard?: boolean;
	/** Whether the content scrolls inside the dialog. */
	scrollable?: boolean;
}

/** What the content of a portal receives, as props of a component or as the argument of a function. */
export interface HubPortalContext {
	/** The portal the content is in. */
	activePortal: HubActivePortal;
	/** Closes the portal with a result. */
	close: (result?: any) => void;
	/** Dismisses the portal with a reason. */
	dismiss: (reason?: any) => void;
}

/**
 * What a portal shows: anything React paints, or a component or function that receives the
 * {@link HubPortalContext}. What a component gives to its `ref` is `componentInstance`.
 */
export type HubPortalContent<C = any> = ReactNode | ComponentType<HubPortalContext & RefAttributes<C>>;
