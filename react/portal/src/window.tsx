import { forwardRef, useEffect, useImperativeHandle, useRef, type ReactNode } from 'react';
import { hubClassNames, hubRunTransition, useHubLayoutEffect } from 'react-hub-ui-utils';
import { PortalDismissReasons } from '../../../projects/portal/src/lib/portal-dismiss-reasons';
import {
	focusPortalWindow,
	onPortalEscape,
	restorePortalFocus,
	revealPortalWindow
} from '../../../projects/portal/src/lib/portal-window-core';
import { arrangePortalContent } from './content-slots';
import type { HubPortalOptions } from './types';

/** What the owner of a window can ask of it. */
export interface PortalWindowHandle {
	/** Runs the closing transition, gives the focus back and calls `done` when it can be removed. */
	hide(done: () => void): void;
}

export interface PortalWindowProps extends HubPortalOptions {
	/** Root element of the window, which this component fills. */
	host: HTMLElement;
	/** Element that gets the focus back when the window closes. */
	returnFocus: Element | null;
	/** Dismisses the portal, from `Escape` or from the close button. */
	onDismiss: (reason: unknown) => void;
	/** What the triggers of the content dismiss or close. */
	portal: { close(result?: any): void; dismiss(reason?: any): void };
	/** Called when the window mounts; what it returns, when it unmounts. Hiding it does not count. */
	onMount?: () => () => void;
	/** Called once, when the window has finished appearing. */
	onShown?: () => void;
	/** The content of the portal. */
	children?: ReactNode;
}

/** Keeps the classes and attributes of the root element of a window in step with its options. */
export function dressPortalWindow(host: HTMLElement, options: HubPortalOptions, previousClass = ''): string {
	const { windowClass = '', animation = true, ariaLabelledBy, ariaDescribedBy } = options;
	const words = (text: string) => text.split(' ').filter(Boolean);
	host.classList.remove(...words(previousClass));
	host.classList.add('portal', 'd-block', ...words(windowClass));
	host.classList.toggle('fade', animation);
	host.setAttribute('role', 'dialog');
	host.setAttribute('tabindex', '-1');
	for (const [name, value] of [
		['aria-labelledby', ariaLabelledBy],
		['aria-describedby', ariaDescribedBy]
	] as const)
		if (value) host.setAttribute(name, value);
		else host.removeAttribute(name);
	return windowClass;
}

/** Calls `done` once both elements have finished their transition. */
function transitionBoth(
	elements: [HTMLElement, HTMLElement],
	start: (element: HTMLElement, animation: boolean) => void,
	options: { animation: boolean; runningTransition: 'continue' | 'stop' },
	done: () => void
): void {
	let pending = elements.length;
	elements.forEach((element, index) =>
		hubRunTransition(element, index ? () => undefined : start, options).subscribe(() => {
			if (!--pending) done();
		})
	);
}

/** The inside of a portal window: the dialog, its slots, and the focus and keyboard of the whole. */
export const PortalWindow = forwardRef<PortalWindowHandle, PortalWindowProps>(function PortalWindow(props, ref) {
	const { host, scrollable, portalDialogClass, portalContentClass, headerSelector, footerSelector, children } = props;
	const single = !headerSelector && !footerSelector;
	const dialog = useRef<HTMLDivElement>(null);
	const content = useRef<HTMLDivElement>(null);
	const header = useRef<HTMLDivElement>(null);
	const body = useRef<HTMLDivElement>(null);
	const footer = useRef<HTMLDivElement>(null);
	const arranged = useRef(false);
	const shown = useRef(false);
	const releaseEscape = useRef<(() => void) | null>(null);
	const returnFocus = useRef(props.returnFocus);
	const latest = useRef(props);

	useHubLayoutEffect(() => {
		latest.current = props;
	});

	/* A passive effect, which stays while a Suspense boundary higher up hides the window. */
	useEffect(() => latest.current.onMount?.(), []);

	useHubLayoutEffect(() => {
		if (arranged.current) return;
		arranged.current = true;
		const parts = { content: content.current!, header: header.current, body: body.current, footer: footer.current };
		arrangePortalContent(parts, latest.current, latest.current.portal);
	}, []);

	useHubLayoutEffect(() => {
		/* A key press that something inside stopped on its way does not dismiss the portal. */
		const release = onPortalEscape(
			host,
			(event) => !event.cancelBubble && (latest.current.keyboard ?? true),
			() => latest.current.onDismiss(PortalDismissReasons.ESC)
		);
		releaseEscape.current = release;
		return release;
	}, [host]);

	useHubLayoutEffect(() => {
		if (shown.current) return;
		shown.current = true;
		const { animation = true } = latest.current;
		transitionBoth([host, dialog.current!], revealPortalWindow, { animation, runningTransition: 'continue' }, () =>
			latest.current.onShown?.()
		);
		focusPortalWindow(host);
	}, [host]);

	useImperativeHandle(
		ref,
		() => ({
			hide(done) {
				const { animation = true } = latest.current;
				transitionBoth(
					[host, dialog.current!],
					(element) => element.classList.remove('show'),
					{ animation, runningTransition: 'stop' },
					done
				);
				releaseEscape.current?.();
				restorePortalFocus(host.ownerDocument, returnFocus.current, host);
				returnFocus.current = null;
			}
		}),
		[host]
	);

	return (
		<div
			ref={dialog}
			className={hubClassNames('portal-dialog', scrollable && 'portal-dialog-scrollable', portalDialogClass)}
			role="document"
		>
			<div ref={content} className={hubClassNames('portal-content', portalContentClass)}>
				{single ? (
					children
				) : (
					<>
						<div ref={header} className="portal-header">
							<button
								type="button"
								className="btn-close"
								data-bs-dismiss="portal"
								aria-label="Close"
								onClick={() => props.onDismiss(null)}
							></button>
						</div>
						<div ref={body} className="portal-body"></div>
						<div ref={footer} className="portal-footer"></div>
						{children}
					</>
				)}
			</div>
		</div>
	);
});
