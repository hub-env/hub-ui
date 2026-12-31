import { isDefined } from 'ng-hub-ui-utils';

/** Values of the options a portal has when nobody says otherwise. */
export const PORTAL_DEFAULTS = {
	animation: true,
	keyboard: true,
	dismissSelector: '[data-dismiss="portal"]',
	closeSelector: '[data-close="portal"]'
};

/**
 * Class written on `<body>` while at least one portal is open.
 *
 * It replaces the unprefixed `portal-open`, which claimed a name in the application's
 * namespace rather than in the library's. Nothing warns a host whose own `.portal-open` rule is
 * silently joined by ours.
 */
const BODY_OPEN_CLASS = 'hub-portal-open';

/**
 * @deprecated Since 22.2.0, removed in 23.0.0. Written beside {@link BODY_OPEN_CLASS} so a
 * stylesheet still matching the old name keeps working; match `hub-portal-open` instead.
 */
const LEGACY_BODY_OPEN_CLASS = 'portal-open';

/** What the stack needs from around it. */
export interface PortalStackHost {
	/** Document the portals open in. */
	document(): Document;
	/** Stops the page from scrolling and returns how to undo it. */
	hideScrollBar(): () => void;
	/** Keeps the focus inside an element until the returned function is called. */
	trapFocus(element: HTMLElement): () => void;
}

/** What the stack needs from each portal. */
export interface PortalStackRef {
	result: Promise<unknown>;
	dismiss(reason?: any): void;
}

/**
 * Bookkeeping of the open portals: which there are, what they lock in the page, and which window
 * keeps the focus and is the only one screen readers see.
 */
export class PortalStackCore<Ref extends PortalStackRef> {
	private _refs: Ref[] = [];
	private _windows: HTMLElement[] = [];
	private _releaseFocus: (() => void) | null = null;
	private _ariaHiddenValues: Map<Element, string | null> = new Map();
	private _scrollBarRestoreFn: null | (() => void) = null;

	/**
	 * @param _host - What the stack uses of the page.
	 * @param _changed - Told every time a portal is added or removed.
	 */
	constructor(
		private readonly _host: PortalStackHost,
		private readonly _changed: (refs: Ref[]) => void
	) {}

	/**
	 * The element new windows are appended to.
	 *
	 * @throws When the selector matches nothing.
	 */
	containerFor(container: string | HTMLElement | undefined): Element {
		const document = this._host.document();
		const element =
			container instanceof HTMLElement
				? container
				: isDefined(container)
					? document.querySelector(container!)
					: document.body;

		if (!element) {
			throw new Error(`The specified portal container "${container || 'body'}" was not found in the DOM.`);
		}

		return element;
	}

	/** Stops the page from scrolling, once however many portals there are. */
	hideScrollBar(): void {
		if (!this._scrollBarRestoreFn) {
			this._scrollBarRestoreFn = this._host.hideScrollBar();
		}
	}

	/** Adds a portal, which leaves the stack as soon as its result is settled. */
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

	/** Marks the body when the first portal opens. */
	lockBody(): void {
		if (this._refs.length === 1) {
			this._host.document().body.classList.add(BODY_OPEN_CLASS, LEGACY_BODY_OPEN_CLASS);
		}
	}

	/**
	 * Undoes what the portals did to the page if none is left. It waits a microtask, because the
	 * window may be hidden before the result of its portal has been settled.
	 */
	releaseWhenEmpty(): void {
		Promise.resolve(true).then(() => {
			if (!this._refs.length) {
				this._host.document().body.classList.remove(BODY_OPEN_CLASS, LEGACY_BODY_OPEN_CLASS);
				this._restoreScrollBar();
				this._revertAriaHidden();
			}
		});
	}

	/**
	 * Dismisses every open portal and, once all of them are hidden, shows the next one. A portal
	 * that refuses to be dismissed stays, and the next one is called off.
	 *
	 * @param watch - Calls `hidden` when a portal is hidden, or `refused` when its guard says no.
	 * @param show - Shows the next portal.
	 * @param cancel - Disposes of the next portal.
	 */
	replaceAll(watch: (ref: Ref, hidden: () => void, refused: () => void) => void, show: () => void, cancel: () => void): void {
		const answers = [...this._refs].map(
			(ref) =>
				new Promise<boolean>((resolve) => {
					watch(
						ref,
						() => resolve(true),
						() => resolve(false)
					);
					ref.dismiss('toggle');
				})
		);
		Promise.all(answers).then((left) => (left.every(Boolean) ? show() : cancel()));
	}

	dismissAll(reason?: any): void {
		this._refs.forEach((ref) => ref.dismiss(reason));
	}

	hasOpenPortals(): boolean {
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
