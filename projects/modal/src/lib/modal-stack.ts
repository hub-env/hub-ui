import { DOCUMENT, Location } from '@angular/common';
import {
	ApplicationRef,
	ComponentRef,
	createComponent,
	DestroyRef,
	EnvironmentInjector,
	EventEmitter,
	inject,
	Injectable,
	Injector,
	NgZone,
	TemplateRef,
	Type
} from '@angular/core';
import { ContentRef, hubFocusTrap, isString, ScrollBar } from 'ng-hub-ui-utils';
import { Subject } from 'rxjs';
import { take } from 'rxjs/operators';
import { ModalBackStack } from './modal-back-core';
import { HubModalBackdrop } from './modal-backdrop';
import { HubModalOptions, HubModalUpdatableOptions } from './modal-config';
import { ModalDismissReasons } from './modal-dismiss-reasons';
import { HUB_MODAL_DATA, HubActiveModal, HubModalRef } from './modal-ref';
import { listenModalTriggers, splitModalSlots, watchModalFooter } from './modal-slots';
import { ModalStackCore } from './modal-stack-core';
import { HubModalWindow } from './modal-window';

/**
 * The URL without its fragment, which is what decides whether the screen changed.
 *
 * An anchor moves the reader inside the screen the dialog belongs to; it does not replace it. A
 * sidebar that writes the anchor of the section on screen as the reader scrolls is ordinary, and
 * without this it would close every dialog a moment after it opened.
 */
function withoutFragment(url: string): string {
	const fragment = url.indexOf('#');
	return fragment === -1 ? url : url.slice(0, fragment);
}

/**
 * A service that manages the stack of currently active modal windows.
 * It is responsible for creating, attaching, and orchestrating the rendering
 * of the modal dialogue, its backdrop, and its content.
 */
@Injectable({ providedIn: 'root' })
export class HubModalStack {
	private _applicationRef = inject(ApplicationRef);
	private _injector = inject(Injector);
	private _environmentInjector = inject(EnvironmentInjector);
	private _document = inject(DOCUMENT);
	private _scrollBar = inject(ScrollBar);

	// Optional: the library has to work in an application with no router, where `Location`
	// has no strategy to read from and is not provided at all.
	private _location = inject(Location, { optional: true });
	private _destroyRef = inject(DestroyRef);

	private _closeOnNavigation = new WeakSet<HubModalRef>();
	private _watchingUrl = false;
	private _backStack: ModalBackStack<HubModalRef> | null = null;
	private _activeInstances: EventEmitter<HubModalRef[]> = new EventEmitter();
	private _core: ModalStackCore<HubModalRef>;

	constructor() {
		const ngZone = inject(NgZone);

		this._core = new ModalStackCore<HubModalRef>(
			{
				document: () => this._document,
				hideScrollBar: () => this._scrollBar.hide(),
				trapFocus: (element) => {
					const stop = new Subject<void>();
					hubFocusTrap(ngZone, element, stop);
					return () => stop.next();
				}
			},
			(refs) => this._activeInstances.emit(refs)
		);
	}

	/**
	 * Opens a new modal window configured with the provided options.
	 *
	 * @param contentInjector The dependency injector to be used for the modal content component.
	 * @param content The content to display inside the modal. Can be a component class, a template reference, or a string.
	 * @param options Configuration options that dictate how the modal is rendered and behaves.
	 * @returns An instance of `HubModalRef` which can be used to control the modal or subscribe to its events.
	 * @throws Error if the specified container element is not found in the DOM.
	 */
	open(contentInjector: Injector, content: any, options: HubModalOptions): HubModalRef {
		const containerEl = this._core.containerFor(options.container);

		this._core.hideScrollBar();

		const activeModal = new HubActiveModal(options.data ?? null);

		contentInjector = options.injector || contentInjector;
		const environmentInjector = contentInjector.get(EnvironmentInjector, null) || this._environmentInjector;
		const contentRef = this._getContentRef(contentInjector, environmentInjector, content, activeModal, options);

		const backdropCmptRef: ComponentRef<HubModalBackdrop> | undefined =
			options.backdrop !== false ? this._attachBackdrop(containerEl) : undefined;
		const windowCmptRef: ComponentRef<HubModalWindow> = this._attachWindowComponent(containerEl, contentRef.nodes, options);

		this._core.lift(windowCmptRef.location.nativeElement, backdropCmptRef?.location.nativeElement);
		const hubModalRef: HubModalRef = new HubModalRef(windowCmptRef, contentRef, backdropCmptRef, options.beforeDismiss);

		this._core.register(hubModalRef);
		this._core.addWindow(windowCmptRef.location.nativeElement);
		windowCmptRef.onDestroy(() => this._core.removeWindow(windowCmptRef.location.nativeElement));

		if (options.closeOnNavigation !== false) {
			this._closeOnNavigation.add(hubModalRef);
			this._watchUrlChanges();
		}

		if (options.closeOnBack !== false) {
			this._trackBack(hubModalRef);
		}

		// We have to cleanup DOM after the last modal when BOTH 'hidden' was emitted and 'result' promise was resolved:
		// - with animations OFF, 'hidden' emits synchronously, then 'result' is resolved asynchronously
		// - with animations ON, 'result' is resolved asynchronously, then 'hidden' emits asynchronously
		hubModalRef.hidden.pipe(take(1)).subscribe(() => this._core.releaseWhenEmpty());

		activeModal.close = (result: any) => {
			hubModalRef.close(result);
		};
		activeModal.dismiss = (reason: any) => {
			hubModalRef.dismiss(reason);
		};

		activeModal.update = (options: HubModalUpdatableOptions) => {
			hubModalRef.update(options);
		};

		hubModalRef.update(options);
		this._core.lockBody();

		if (backdropCmptRef && backdropCmptRef.instance) {
			backdropCmptRef.changeDetectorRef.detectChanges();
		}
		windowCmptRef.changeDetectorRef.detectChanges();
		return hubModalRef;
	}

	/**
	 * Allows observing the array of active modal instances.
	 *
	 * @returns An event emitter that streams changes to the active modal references.
	 */
	get activeInstances() {
		return this._activeInstances;
	}

	/**
	 * Dismisses all currently open modal windows.
	 *
	 * @param reason Optional reason to pass to the dismissal routines of the active modals.
	 */
	dismissAll(reason?: any) {
		this._core.dismissAll(reason);
	}

	/**
	 * Checks whether there are any currently open modal windows.
	 *
	 * @returns `true` if at least one modal is active, `false` otherwise.
	 */
	hasOpenModals(): boolean {
		return this._core.hasOpenModals();
	}

	private _attachBackdrop(containerEl: Element): ComponentRef<HubModalBackdrop> {
		let backdropCmptRef = createComponent(HubModalBackdrop, {
			environmentInjector: this._applicationRef.injector,
			elementInjector: this._injector
		});
		this._applicationRef.attachView(backdropCmptRef.hostView);
		containerEl.appendChild(backdropCmptRef.location.nativeElement);
		return backdropCmptRef;
	}

	private _attachWindowComponent(
		containerEl: Element,
		contentNodes: Node[][],
		options: HubModalOptions
	): ComponentRef<HubModalWindow> {
		const singleContent = !options.headerSelector && !options.footerSelector;
		let windowCmptRef = createComponent(HubModalWindow, {
			environmentInjector: this._applicationRef.injector,
			elementInjector: this._injector
		});

		Object.assign(windowCmptRef.instance, { singleContent });

		this._applicationRef.attachView(windowCmptRef.hostView);
		containerEl.appendChild(windowCmptRef.location.nativeElement);
		windowCmptRef.changeDetectorRef.detectChanges();
		windowCmptRef.instance.attachContent(contentNodes);

		const { footerSelector } = options;
		if (footerSelector && !contentNodes[2]?.length) {
			const stop = watchModalFooter(windowCmptRef.location.nativeElement, footerSelector, (body, footer) =>
				footer.append(...splitModalSlots(body, { footerSelector })[2])
			);
			windowCmptRef.onDestroy(stop);
		}
		return windowCmptRef;
	}

	private _getContentRef(
		contentInjector: Injector,
		environmentInjector: EnvironmentInjector,
		content: Type<any> | TemplateRef<any> | string,
		activeModal: HubActiveModal,
		options: HubModalOptions
	): ContentRef {
		if (!content) {
			return new ContentRef([]);
		} else if (content instanceof TemplateRef) {
			return this._createFromTemplateRef(content, activeModal, options);
		} else if (isString(content)) {
			return this._createFromString(content);
		} else {
			return this._createFromComponent(contentInjector, environmentInjector, content, activeModal, options);
		}
	}

	private _createFromTemplateRef(
		templateRef: TemplateRef<any>,
		activeModal: HubActiveModal,
		options: HubModalOptions
	): ContentRef {
		const context = {
			$implicit: activeModal,
			close(result: any) {
				activeModal.close(result);
			},
			dismiss(reason: any) {
				activeModal.dismiss(reason);
			}
		};
		const viewRef = templateRef.createEmbeddedView(context);
		this._applicationRef.attachView(viewRef);

		const containerNode = document.createElement('ng-container');
		containerNode.append(...viewRef.rootNodes);

		listenModalTriggers(containerNode, options, context);

		return new ContentRef(splitModalSlots(containerNode, options), viewRef);
	}

	private _createFromString(content: string): ContentRef {
		const component = this._document.createTextNode(`${content}`);
		// Three slots, always: `attachContent` destructures `[header, body, footer]`, and
		// `splitModalSlots` — the path every other kind of content takes — returns three.
		// Returning one put the text in the HEADER slot and left the body `undefined`, so
		// appending it threw before the window could arm its Escape handler: a string modal
		// opened blank and could not be closed with the keyboard.
		return new ContentRef([[], [component], []]);
	}

	private _createFromComponent(
		contentInjector: Injector,
		environmentInjector: EnvironmentInjector,
		componentType: Type<any>,
		context: HubActiveModal,
		options: HubModalOptions
	): ContentRef {
		const elementInjector = Injector.create({
			providers: [
				{ provide: HubActiveModal, useValue: context },
				{ provide: HUB_MODAL_DATA, useValue: options.data ?? null }
			],
			parent: contentInjector
		});
		const componentRef = createComponent(componentType, {
			environmentInjector,
			elementInjector
		});

		/**
		 * @deprecated Since 22.3.0. Kept for one release for backward compatibility.
		 * Prefer reading the payload through the typed `inject(HUB_MODAL_DATA)` token or
		 * `inject(HubActiveModal).data`. This untyped monkey-patch of a `data` field on the
		 * component instance will be removed in a future major.
		 */
		if (options.data) {
			Object.assign(componentRef.instance, {
				data: options.data
			});
		}

		const componentNativeEl: HTMLElement = componentRef.location.nativeElement;
		this._applicationRef.attachView(componentRef.hostView);

		listenModalTriggers(componentNativeEl, options, context);

		// The component host is only a query root: `splitModalSlots` hands its children to the
		// window and the host itself never enters the document, so anything set on it is lost.
		// `scrollable` is delivered by the dialog instead, in `HubModalWindow`.
		return new ContentRef(splitModalSlots(componentNativeEl, options), componentRef.hostView, componentRef);
	}

	/**
	 * Starts listening for URL changes, so an open dialog does not outlive the screen that
	 * opened it.
	 *
	 * `Location.onUrlChange` rather than `Location.subscribe`: the latter only hears the browser's
	 * own back and forward, and the navigation that strands a dialog is usually a link the reader
	 * clicked, which the router resolves without any of that.
	 *
	 * One listener for the whole stack, registered once and dropped only when the application is
	 * torn down. One per dialog is what this looked like first, and it does not work: `Location`
	 * notifies with a `forEach` over the live array, and a dialog that unsubscribes while being
	 * dismissed shifts the indices under that walk, so the listener sitting after it is skipped —
	 * silently, and not necessarily one of ours.
	 */
	private _watchUrlChanges() {
		if (this._watchingUrl || !this._location) {
			return;
		}

		this._watchingUrl = true;
		let previous = withoutFragment(this._location.path());

		this._destroyRef.onDestroy(
			this._location.onUrlChange(() => {
				// Read back rather than taken from the argument: that one arrives in the browser's
				// own form («#/orders» under hash routing), which never matches `path()`.
				const next = withoutFragment(this._location!.path());
				if (next === previous) {
					return;
				}

				previous = next;
				this._dismissOnNavigation();
			})
		);
	}

	/** Gives a dialog its own history entry, so Back closes it instead of the page under it. */
	private _trackBack(hubModalRef: HubModalRef) {
		const win = this._document.defaultView;
		if (!win) {
			return;
		}

		if (!this._backStack) {
			const backStack = new ModalBackStack<HubModalRef>(win);
			this._backStack = backStack;
			this._destroyRef.onDestroy(() => backStack.destroy());
		}

		this._backStack.track(hubModalRef);
	}

	/**
	 * Dismisses every open dialog that did not opt out of closing on navigation.
	 *
	 * Walks a copy: a dismissal takes its own reference out of the stack as it goes.
	 */
	private _dismissOnNavigation() {
		for (const hubModalRef of [...this._core.refs]) {
			if (this._closeOnNavigation.has(hubModalRef)) {
				hubModalRef.dismiss(ModalDismissReasons.NAVIGATION);
			}
		}
	}
}
