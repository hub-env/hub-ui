import { forwardRef, useEffect, useImperativeHandle, useRef, type ReactNode } from 'react';
import { hubRunTransition, reflow, useHubLayoutEffect } from 'react-hub-ui-utils';
import { ModalDismissReasons } from '../../../projects/modal/src/lib/modal-dismiss-reasons';
import { modalDialogClasses, modalWindowClasses } from '../../../projects/modal/src/lib/modal-view-core';
import {
	focusModalWindow,
	listenModalWindow,
	ModalResizeAnimator,
	observeModalResize
} from '../../../projects/modal/src/lib/modal-window-core';
import { arrangeModalContent } from './content';
import type { HubModalOptions } from './types';

/** What the owner of a window can ask of it. */
export interface ModalWindowHandle {
	/** The dialog box inside the window. */
	readonly dialog: HTMLElement;
	/** Stops listening to the keyboard and the pointer. */
	release(): void;
}

export interface ModalWindowProps {
	/** Options of the modal. */
	options: HubModalOptions<any>;
	/** Root element of the window, which this component fills. */
	host: HTMLElement;
	/** Whether the content is a plain string, which selectors do not apply to. */
	text?: boolean;
	/** What the triggers of the content dismiss or close. */
	modal: { close(result?: any): void; dismiss(reason?: any): void };
	/** Dismisses the modal, from `Escape`, the backdrop or the close button. */
	onDismiss: (reason: unknown) => void;
	/** Called when React takes the window away for good. Hiding it does not count. */
	onLeft?: () => void;
	/** Called once, when the window has been painted. */
	onMounted?: () => void;
	/** Called once, when the window has finished appearing. */
	onShown?: () => void;
	/** The content of the modal. */
	children?: ReactNode;
}

/** Fades an element in. */
export function revealModalElement(element: HTMLElement, animation: boolean): void {
	if (animation) reflow(element);
	element.classList.add('show');
}

/**
 * Keeps the classes and attributes of the root element of a window in step with its options,
 * leaving alone the classes the transitions add.
 *
 * @returns The classes it has written, to be passed the next time.
 */
export function dressModalWindow(host: HTMLElement, options: HubModalOptions<any>, previous = ''): string {
	const words = (text: string) => text.split(' ').filter(Boolean);
	const classes = modalWindowClasses(options);
	host.classList.remove(...words(previous));
	host.classList.add(...words(classes));
	host.classList.toggle('fade', options.animation ?? true);
	host.setAttribute('role', 'dialog');
	host.setAttribute('tabindex', '-1');
	host.setAttribute('aria-modal', 'true');
	for (const [name, value] of [
		['aria-labelledby', options.ariaLabelledBy],
		['aria-describedby', options.ariaDescribedBy]
	] as const)
		if (value) host.setAttribute(name, value);
		else host.removeAttribute(name);
	return classes;
}

/** The inside of a modal window: the dialog, its boxes, and the focus and the ways out of the whole. */
export const ModalWindow = forwardRef<ModalWindowHandle, ModalWindowProps>(function ModalWindow(props, ref) {
	const { options, host, children } = props;
	const single = !options.headerSelector && !options.footerSelector;
	const dialog = useRef<HTMLDivElement>(null);
	const content = useRef<HTMLDivElement>(null);
	const heading = useRef<HTMLDivElement>(null);
	const body = useRef<HTMLDivElement>(null);
	const footer = useRef<HTMLDivElement>(null);
	const closeButton = useRef<HTMLButtonElement>(null);
	const arranged = useRef(false);
	const shown = useRef(false);
	const release = useRef<() => void>(() => undefined);
	const stopWatching = useRef<() => void>(() => undefined);
	const latest = useRef(props);

	useHubLayoutEffect(() => {
		latest.current = props;
	});

	const mounted = useRef(false);
	/* A passive effect, which stays while a Suspense boundary higher up hides the window. */
	useEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
			/* StrictMode unmounts and mounts again at once, so the check waits for that. */
			queueMicrotask(() => {
				if (!mounted.current) latest.current.onLeft?.();
			});
		};
	}, []);

	useHubLayoutEffect(() => {
		if (arranged.current || latest.current.text) return;
		arranged.current = true;
		const boxes = { heading: heading.current, body: body.current!, footer: footer.current };
		stopWatching.current = arrangeModalContent(boxes, latest.current.options, latest.current.modal);
	}, []);

	useHubLayoutEffect(() => {
		const now = () => latest.current.options;
		const stop = listenModalWindow(host, dialog.current!, {
			keyboard: () => now().keyboard ?? true,
			backdrop: () => now().backdrop ?? true,
			escape: () => latest.current.onDismiss(ModalDismissReasons.ESC),
			backdropClick: () => latest.current.onDismiss(ModalDismissReasons.BACKDROP_CLICK),
			bump: () => {
				if (now().backdrop !== 'static') return;
				hubRunTransition(
					host,
					({ classList }) => {
						classList.add('hub-modal--static');
						return () => classList.remove('hub-modal--static');
					},
					{ animation: now().animation ?? true, runningTransition: 'continue' }
				);
			}
		});
		release.current = stop;
		return stop;
	}, [host]);

	useHubLayoutEffect(() => {
		if (shown.current) return;
		shown.current = true;
		latest.current.onMounted?.();
		const animation = latest.current.options.animation ?? true;
		let pending = 2;
		const arrived = () => {
			if (!--pending) latest.current.onShown?.();
		};
		const settings = { animation, runningTransition: 'continue' } as const;
		hubRunTransition(host, revealModalElement, settings).subscribe(arrived);
		hubRunTransition(dialog.current!, () => undefined, settings).subscribe(arrived);
		focusModalWindow(host, closeButton.current);
	}, [host]);

	useHubLayoutEffect(() => {
		const box = content.current!;
		const animator = new ModalResizeAnimator(() => latest.current.options.animation ?? true);
		const disconnect = observeModalResize(box, () => animator.resized(box));
		return () => {
			disconnect();
			animator.cancel();
		};
	}, []);

	useImperativeHandle(
		ref,
		() => ({
			get dialog() {
				return dialog.current!;
			},
			release: () => {
				release.current();
				stopWatching.current();
			}
		}),
		[]
	);

	const inside = (
		<div ref={body} className="hub-modal__body">
			{children}
		</div>
	);

	return (
		<div ref={dialog} className={modalDialogClasses(options)} role="document">
			<div ref={content} className="hub-modal__content hub-glass-surface">
				{single ? (
					inside
				) : (
					<>
						<div className="hub-modal__header">
							<div ref={heading} className="hub-modal__heading"></div>
							{(options.closeButton ?? true) && (
								<button
									ref={closeButton}
									type="button"
									className="hub-modal__close"
									aria-label={options.closeAriaLabel ?? 'Close'}
									onClick={() => props.onDismiss(null)}
								></button>
							)}
						</div>
						{inside}
						<div ref={footer} className="hub-modal__footer"></div>
					</>
				)}
			</div>
		</div>
	);
});
