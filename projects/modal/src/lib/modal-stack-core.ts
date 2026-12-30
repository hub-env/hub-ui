import { isDefined } from 'ng-hub-ui-utils';

/** How far a dialog and its backdrop are lifted over the level below: one each. */
const ZINDEX_STEP = 2;

/** What the stack needs from around it. */
export interface ModalStackHost {
	/** Document the modals open in. */
	document(): Document;
	/** Stops the page from scrolling and returns how to undo it. */
	hideScrollBar(): () => void;
	/** Keeps the focus inside an element until the returned function is called. */
	trapFocus(element: HTMLElement): () => void;
}

/** What the stack needs from each modal. */
export interface ModalStackRef {
	result: Promise<unknown>;
	dismiss(reason?: any): void;
}

/**
 * Bookkeeping of the open modals: which there are, what they lock in the page, and which window
 * keeps the focus and is the only one screen readers see.
 */
export class ModalStackCore<Ref extends ModalStackRef> {
	private _refs: Ref[] = [];
	private _windows: HTMLElement[] = [];
	private _releaseFocus: (() => void) | null = null;
	private _ariaHiddenValues: Map<Element, string | null> = new Map();
	private _scrollBarRestoreFn: null | (() => void) = null;

	/**
	 * @param _host - What the stack uses of the page.
	 * @param _changed - Told every time a modal is added or removed.
	 */
	constructor(
		private readonly _host: ModalStackHost,
		private readonly _changed: (refs: Ref[]) => void
	) {}

	/** The open modals, the last one on top. */
	get refs(): Ref[] {
		return this._refs;
	}

	/**
	 * The element new windows are appended to.
	 *
	 * @throws When the selector matches nothing.
	 */
	containerFor(container: string | HTMLElement | undefined): Element {
		const element =
			container instanceof HTMLElement
				? container
				: isDefined(container)
					? this._host.document().querySelector(container!)
					: this._host.document().body;

		if (!element) {
			throw new Error(`The specified modal container "${container || 'body'}" was not found in the DOM.`);
		}

		return element;
	}

	/** Stops the page from scrolling, once however many modals there are. */
	hideScrollBar(): void {
		if (!this._scrollBarRestoreFn) {
			this._scrollBarRestoreFn = this._host.hideScrollBar();
		}
	}

	/**
	 * Lifts a dialog and its backdrop above the ones already open. Call it before registering the
	 * new modal: the number of modals then open is the level it goes to.
	 *
	 * The first dialog is left untouched on purpose. Writing the value inline would override
	 * a `--hub-modal-zindex` the application themed, and at level zero there is nothing to
	 * lift it above.
	 */
	lift(windowEl: HTMLElement, backdropEl?: HTMLElement): void {
		const level = this._refs.length;
		if (level === 0) {
			return;
		}

		const lift = level * ZINDEX_STEP;
		const base = 'var(--hub-modal-zindex-base, var(--hub-sys-zindex-modal, 1055))';

		windowEl.style.setProperty('--hub-modal-zindex', `calc(${base} + ${lift})`);
		// Set on the element rather than left to the `:root` rule that derives it: a custom
		// property is substituted where it is declared, so the derived value inherits already
		// computed and never sees the window's own.
		backdropEl?.style.setProperty('--hub-modal-backdrop-zindex', `calc(${base} + ${lift - 1})`);
	}

	/** Adds a modal, which leaves the stack as soon as its result is settled. */
	register(ref: Ref): void {
		const unregister = () => {
			const index = this._refs.indexOf(ref);
			if (index > -1) {
				this._refs.splice(index, 1);
				this._changed(this._refs);
			}
		};
		this._refs.push(ref);
		this._changed(this._refs);
		ref.result.then(unregister, unregister);
	}

	/** Puts a window on top. */
	addWindow(element: HTMLElement): void {
		this._windows.push(element);
		this._focusTopWindow();
	}

	/** Takes a window away. */
	removeWindow(element: HTMLElement): void {
		const index = this._windows.indexOf(element);
		if (index > -1) {
			this._windows.splice(index, 1);
			this._focusTopWindow();
		}
	}

	/** Marks the body when the first modal opens. */
	lockBody(): void {
		if (this._refs.length === 1) {
			this._host.document().body.classList.add('hub-modal-open');
		}
	}

	/**
	 * Undoes what the modals did to the page if none is left. It waits a microtask, because the
	 * window may be hidden before the result of its modal has been settled.
	 */
	releaseWhenEmpty(): void {
		Promise.resolve(true).then(() => {
			if (!this._refs.length) {
				this._host.document().body.classList.remove('hub-modal-open');
				this._restoreScrollBar();
				this._revertAriaHidden();
			}
		});
	}

	dismissAll(reason?: any): void {
		this._refs.forEach((ref) => ref.dismiss(reason));
	}

	hasOpenModals(): boolean {
		return this._refs.length > 0;
	}

	private _focusTopWindow(): void {
		this._releaseFocus?.();
		this._releaseFocus = null;

		const top = this._windows[this._windows.length - 1];
		if (top) {
			this._releaseFocus = this._host.trapFocus(top);
			this._revertAriaHidden();
			this._setAriaHidden(top);
		}
	}

	private _restoreScrollBar(): void {
		const scrollBarRestoreFn = this._scrollBarRestoreFn;
		if (scrollBarRestoreFn) {
			this._scrollBarRestoreFn = null;
			scrollBarRestoreFn();
		}
	}

	private _setAriaHidden(element: Element): void {
		const parent = element.parentElement;
		if (parent && element !== this._host.document().body) {
			Array.from(parent.children).forEach((sibling) => {
				if (sibling !== element && sibling.nodeName !== 'SCRIPT') {
					this._ariaHiddenValues.set(sibling, sibling.getAttribute('aria-hidden'));
					sibling.setAttribute('aria-hidden', 'true');
				}
			});

			this._setAriaHidden(parent);
		}
	}

	private _revertAriaHidden(): void {
		this._ariaHiddenValues.forEach((value, element) => {
			if (value) {
				element.setAttribute('aria-hidden', value);
			} else {
				element.removeAttribute('aria-hidden');
			}
		});
		this._ariaHiddenValues.clear();
	}
}
