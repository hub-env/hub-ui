import { getFocusableBoundaryElements } from 'ng-hub-ui-utils';

/** What the window asks and tells while it listens to the keyboard and the pointer. */
export interface ModalWindowEvents {
	/** Whether `Escape` dismisses, read when the key is pressed. */
	keyboard(): boolean;
	/** The backdrop option, read when the event happens. */
	backdrop(): boolean | string;
	/** `Escape` was pressed and nothing inside claimed it. */
	escape(): void;
	/** The reader clicked outside the dialog. */
	backdropClick(): void;
	/** The reader tried to leave a dialog with a static backdrop. */
	bump(): void;
}

/**
 * Listens for the ways out of a modal window.
 *
 * A press that starts inside the dialog and ends outside it does not dismiss, so selecting text
 * and releasing beyond the edge keeps the dialog open.
 *
 * @returns Function that removes every listener.
 */
export function listenModalWindow(host: HTMLElement, dialog: HTMLElement, events: ModalWindowEvents): () => void {
	let preventClose = false;
	let releaseMouseup = () => {};

	const onKeydown = (event: KeyboardEvent) => {
		if (event.key !== 'Escape') {
			return;
		}

		if (events.keyboard()) {
			// A frame later, so whatever is inside had the chance to prevent the default.
			requestAnimationFrame(() => {
				if (!event.defaultPrevented) {
					events.escape();
				}
			});
		} else if (events.backdrop() === 'static') {
			events.bump();
		}
	};

	const onMousedown = () => {
		preventClose = false;
		releaseMouseup();

		const onMouseup = ({ target }: MouseEvent) => {
			releaseMouseup();
			if (target === host) {
				preventClose = true;
			}
		};
		releaseMouseup = () => host.removeEventListener('mouseup', onMouseup);
		host.addEventListener('mouseup', onMouseup);
	};

	const onClick = ({ target }: MouseEvent) => {
		if (target === host) {
			const backdrop = events.backdrop();
			if (backdrop === 'static') {
				events.bump();
			} else if (backdrop === true && !preventClose) {
				events.backdropClick();
			}
		}

		preventClose = false;
	};

	host.addEventListener('keydown', onKeydown);
	dialog.addEventListener('mousedown', onMousedown);
	host.addEventListener('click', onClick);

	return () => {
		releaseMouseup();
		host.removeEventListener('keydown', onKeydown);
		dialog.removeEventListener('mousedown', onMousedown);
		host.removeEventListener('click', onClick);
	};
}

/**
 * Moves the focus into a window that has just opened, unless something inside has it already.
 *
 * The dialog's own dismiss button is skipped. It is the first focusable element in the DOM, so it
 * would take the focus on every open and a destructive confirm would start on «cancel». Whoever
 * wants it focused can say so with `hubAutofocus`, and a dialog whose only focusable element is
 * that button gets the focus itself, which is why the window carries `tabindex="-1"`.
 */
export function focusModalWindow(host: HTMLElement, closeButton: HTMLElement | null): void {
	if (host.contains(document.activeElement)) {
		return;
	}

	const autoFocusable = host.querySelector(`[hubAutofocus]`) as HTMLElement;
	const firstFocusable = getFocusableBoundaryElements(host).find((element) => element !== closeButton);

	const elementToFocus = autoFocusable || firstFocusable || host;
	elementToFocus.focus();
}

/** Gives the focus back to what had it before the window opened, or to the body if that is gone. */
export function restoreModalFocus(body: HTMLElement, previous: Element | null): void {
	const target = previous instanceof HTMLElement && body.contains(previous) ? previous : body;
	setTimeout(() => target.focus());
}

/**
 * Reports every change of size of the content box, a frame after it happens.
 *
 * The frame matters: animating the height inside the observer callback changes layout again before
 * the browser finishes delivering observations, which raises «ResizeObserver loop completed with
 * undelivered notifications» on every growth.
 *
 * @returns Function that stops observing and drops a pending report.
 */
export function observeModalResize(content: HTMLElement, resized: () => void): () => void {
	if (typeof ResizeObserver === 'undefined') {
		return () => {};
	}

	let frame: number | null = null;
	const cancelFrame = () => {
		if (frame !== null) {
			cancelAnimationFrame(frame);
			frame = null;
		}
	};
	const observer = new ResizeObserver(() => {
		cancelFrame();
		frame = requestAnimationFrame(() => {
			frame = null;
			resized();
		});
	});

	observer.observe(content);

	return () => {
		observer.disconnect();
		cancelFrame();
	};
}

/**
 * Animates the dialog between heights instead of letting it jump.
 *
 * A modal is sized by whatever it holds, so its height is `auto` before a change and `auto`
 * after it. CSS transitions never fire on that, and `interpolate-size` does not notice a box
 * growing underneath a keyword either. So the two heights are measured and animated explicitly.
 */
export class ModalResizeAnimator {
	private _lastHeight: number | null = null;
	private _animation: Animation | null = null;

	/**
	 * @param _animated - Whether the modal wants its transitions, read on every change.
	 */
	constructor(private readonly _animated: () => boolean) {}

	/** Takes note of the height of the box and animates towards it when it has changed. */
	resized(content: HTMLElement): void {
		// While our own animation drives the box, every one of its frames comes back through
		// here. Reacting would cancel and restart it on each frame, which reads as a stutter.
		if (this._animation) {
			return;
		}

		const next = content.getBoundingClientRect().height;
		const previous = this._lastHeight;
		this._lastHeight = next;

		// The first report is the modal arriving, which the entry transition already owns.
		if (previous === null || Math.abs(next - previous) < 1 || !this._shouldAnimate(content)) {
			return;
		}

		this._animate(content, previous, next);
	}

	/** Stops the running animation. */
	cancel(): void {
		this._animation?.cancel();
	}

	/** Honours both the modal's own opt-out and the reader's. */
	private _shouldAnimate(content: HTMLElement): boolean {
		return this._animated() && !content.ownerDocument.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches;
	}

	private _animate(content: HTMLElement, from: number, to: number): void {
		const styles = getComputedStyle(content);
		const duration = parseFloat(styles.getPropertyValue('--hub-modal-resize-duration')) || 200;
		const easing = styles.getPropertyValue('--hub-modal-resize-easing').trim() || 'ease-in-out';

		content.style.overflow = 'hidden';

		const animation = content.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration, easing });
		this._animation = animation;

		const settle = () => {
			content.style.overflow = '';

			if (this._animation !== animation) {
				return;
			}

			this._animation = null;
			// The content may have moved again while this ran, so record where it truly ended.
			this._lastHeight = content.getBoundingClientRect().height;
		};

		animation.finished.then(settle).catch(settle);
	}
}
