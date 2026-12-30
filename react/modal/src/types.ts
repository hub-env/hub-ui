import type { ComponentType, ReactNode, RefAttributes } from 'react';
import type { HubModalPlacement } from '../../../projects/modal/src/lib/modal-placement';
import type { HubActiveModal } from './active-modal';

/** Options that can be changed while a modal is open. */
export interface HubModalUpdatableOptions {
	/** `aria-labelledby` of the window. */
	ariaLabelledBy?: string;
	/** `aria-describedby` of the window. */
	ariaDescribedBy?: string;
	/** Whether the dialog is centred vertically. @default false */
	centered?: boolean;
	/** Where the dialog sits in the viewport. @default 'center' */
	placement?: HubModalPlacement;
	/**
	 * Opens the dialog as a drawer: flush against the edge named by `placement`, stretched along it
	 * and scrolling in the body. With no `placement` it opens from the end edge. @default false
	 */
	offcanvas?: boolean;
	/** `true` for a dialog that always fills the screen, or the breakpoint below which it does. @default false */
	fullscreen?: 'sm' | 'md' | 'lg' | 'xl' | 'xxl' | boolean | string;
	/** Class added to the backdrop. */
	backdropClass?: string;
	/** Size of the dialog. */
	size?: 'sm' | 'lg' | 'xl' | string;
	/**
	 * Accent of the modal. It adds `hub-modal--<variant>` to the window, which tints the surface, the
	 * borders and the title with `--hub-sys-color-<variant>`. Without it the modal is neutral.
	 */
	variant?: 'primary' | 'success' | 'danger' | 'warning' | 'info' | (string & {});
	/** Class added to the window. */
	windowClass?: string;
	/** Class added to the dialog. */
	modalDialogClass?: string;
}

/** Options of `open()`. `D` types the `data` handed to the content. */
export interface HubModalOptions<D = unknown> extends HubModalUpdatableOptions {
	/** Whether opening and closing are animated. @default true */
	animation?: boolean;
	/** Whether there is a backdrop. With `'static'`, clicking it does not dismiss. @default true */
	backdrop?: boolean | 'static';
	/** Whether `Escape` dismisses the modal. @default true */
	keyboard?: boolean;
	/** Asked before dismissing: `false`, or a promise of it or rejected, keeps the modal open. */
	beforeDismiss?: () => boolean | Promise<boolean>;
	/** Accessible name of the close button of the header, which has no text of its own. @default 'Close' */
	closeAriaLabel?: string;
	/** Whether the header has a close button. With `false` it is not in the page at all. @default true */
	closeButton?: boolean;
	/** Whether the Back button of the browser closes the modal and leaves the page as it is. @default true */
	closeOnBack?: boolean;
	/** Whether a change of path or query string dismisses the modal. A change of anchor does not. @default true */
	closeOnNavigation?: boolean;
	/** Whether the content scrolls inside the dialog. */
	scrollable?: boolean;
	/** Element, or selector of the element, the modal is appended to. The body by default. */
	container?: string | HTMLElement;
	/** Elements of the content whose children go to the header. */
	headerSelector?: string;
	/** Elements of the content whose children go first in the body. */
	bodySelector?: string;
	/** Elements of the content whose children go to the footer. */
	footerSelector?: string;
	/** Elements of the content that dismiss the modal when clicked. @default '[data-dismiss="modal"]' */
	dismissSelector?: string;
	/** Elements of the content that close the modal when clicked. @default '[data-close="modal"]' */
	closeSelector?: string;
	/** Data for the content, which reads it from `activeModal.data` or the `HUB_MODAL_DATA` context. */
	data?: D;
}

/** What the content of a modal receives, as props of a component or as the argument of a function. */
export interface HubModalContext<D = unknown> {
	/** The modal the content is in. */
	activeModal: HubActiveModal<D>;
	/** Closes the modal with a result. */
	close: (result?: any) => void;
	/** Dismisses the modal with a reason. */
	dismiss: (reason?: any) => void;
}

/**
 * What a modal shows: anything React paints, or a component or function that receives the
 * {@link HubModalContext}. What a component gives to its `ref` is `componentInstance`.
 */
export type HubModalContent<C = any> = ReactNode | ComponentType<HubModalContext<any> & RefAttributes<C>>;
