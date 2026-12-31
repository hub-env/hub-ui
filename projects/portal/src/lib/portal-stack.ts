import { DOCUMENT } from '@angular/common';
import {
	ApplicationRef,
	ComponentRef,
	createComponent,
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
import { HubPortalOptions, HubPortalUpdatableOptions } from './portal-config';
import { HubActivePortal, HubPortalRef } from './portal-ref';
import { listenPortalTriggers, splitIntoSlots } from './portal-slots';
import { PortalStackCore } from './portal-stack-core';
import { HubPortalWindow } from './portal-window';

@Injectable({ providedIn: 'root' })
export class HubPortalStack {
	private _applicationRef = inject(ApplicationRef);
	private _injector = inject(Injector);
	private _environmentInjector = inject(EnvironmentInjector);
	private _document = inject(DOCUMENT);
	private _scrollBar = inject(ScrollBar);
	private _ngZone: NgZone;

	private _activeInstances: EventEmitter<HubPortalRef[]> = new EventEmitter();
	private _core = new PortalStackCore<HubPortalRef>(
		{
			document: () => this._document,
			hideScrollBar: () => this._scrollBar.hide(),
			trapFocus: (element) => {
				const stop = new Subject<void>();
				hubFocusTrap(this._ngZone, element, stop);
				return () => stop.next();
			}
		},
		(refs) => this._activeInstances.emit(refs)
	);

	constructor() {
		this._ngZone = inject(NgZone);
	}

	open(contentInjector: Injector, content: any, options: HubPortalOptions): HubPortalRef {
		const containerEl = this._core.containerFor(options.container);

		this._core.hideScrollBar();

		const activePortal = new HubActivePortal();

		contentInjector = options.injector || contentInjector;
		const environmentInjector = contentInjector.get(EnvironmentInjector, null) || this._environmentInjector;
		const contentRef = this._getContentRef(contentInjector, environmentInjector, content, activePortal, options);

		const windowCmptRef: ComponentRef<HubPortalWindow> = this._createWindowComponent(contentRef.nodes, options);
		this._attachWindowComponent(containerEl, windowCmptRef);
		const hubPortalRef: HubPortalRef = new HubPortalRef(windowCmptRef, contentRef, options.beforeDismiss);

		this._core.register(hubPortalRef);
		this._registerWindowCmpt(windowCmptRef);

		// We have to cleanup DOM after the last portal when BOTH 'hidden' was emitted and 'result' promise was resolved:
		// - with animations OFF, 'hidden' emits synchronously, then 'result' is resolved asynchronously
		// - with animations ON, 'result' is resolved asynchronously, then 'hidden' emits asynchronously
		hubPortalRef.hidden.pipe(take(1)).subscribe(() => this._core.releaseWhenEmpty());

		activePortal.close = (result: any) => {
			hubPortalRef.close(result);
		};
		activePortal.dismiss = (reason: any) => {
			hubPortalRef.dismiss(reason);
		};

		activePortal.update = (options: HubPortalUpdatableOptions) => {
			hubPortalRef.update(options);
		};

		hubPortalRef.update(options);
		this._core.lockBody();

		windowCmptRef.changeDetectorRef.detectChanges();
		return hubPortalRef;
	}

	/**
	 * Toggles a portal by dismissing all existing portals and waiting for them to be hidden
	 * before showing the new one.
	 *
	 * @param contentInjector - The injector to use for dependency injection
	 * @param content - The content to display (component, template, or string)
	 * @param options - Portal configuration options
	 * @returns A reference to the newly created portal
	 */
	toggle(contentInjector: Injector, content: any, options: HubPortalOptions): HubPortalRef {
		// Create the new portal but suppress normal registration
		const containerEl = this._core.containerFor(options.container);

		this._core.hideScrollBar();

		const activePortal = new HubActivePortal();
		contentInjector = options.injector || contentInjector;
		const environmentInjector = contentInjector.get(EnvironmentInjector, null) || this._environmentInjector;

		const contentRef = this._getContentRef(contentInjector, environmentInjector, content, activePortal, options);

		const windowCmptRef = this._createWindowComponent(contentRef.nodes, options);

		const newPortalRef = new HubPortalRef(windowCmptRef, contentRef, options.beforeDismiss);

		// Setup active portal methods
		activePortal.close = (result: any) => {
			newPortalRef.close(result);
		};
		activePortal.dismiss = (reason: any) => {
			newPortalRef.dismiss(reason);
		};
		activePortal.update = (options: HubPortalUpdatableOptions) => {
			newPortalRef.update(options);
		};

		// Dismiss all existing portals, then register and show the new one once they are hidden
		this._core.replaceAll(
			(portal, hidden, refused) => {
				// On completion, which also answers for a portal that has just closed without animation.
				portal.hidden.subscribe({ complete: hidden });
				portal['_refused'] = refused;
			},
			() => {
				this._attachWindowComponent(containerEl, windowCmptRef);

				this._core.register(newPortalRef);
				this._registerWindowCmpt(windowCmptRef);
				this._core.lockBody();

				newPortalRef.update(options);
				windowCmptRef.changeDetectorRef.detectChanges();
			},
			() => newPortalRef['_discard']('toggle')
		);

		// Setup hidden cleanup like in open()
		newPortalRef.hidden.pipe(take(1)).subscribe(() => this._core.releaseWhenEmpty());

		return newPortalRef;
	}

	get activeInstances() {
		return this._activeInstances;
	}

	dismissAll(reason?: any) {
		this._core.dismissAll(reason);
	}

	hasOpenPortals(): boolean {
		return this._core.hasOpenPortals();
	}

	private _createWindowComponent(
		[headerNodes, bodyNodes, footerNodes]: Node[][],
		options: HubPortalOptions
	): ComponentRef<HubPortalWindow> {
		const singleContent = !options.headerSelector && !options.footerSelector;
		let windowCmptRef = createComponent(HubPortalWindow, {
			environmentInjector: this._applicationRef.injector,
			elementInjector: this._injector,
			projectableNodes: singleContent ? [bodyNodes] : [[], headerNodes, bodyNodes, footerNodes]
		});

		Object.assign(windowCmptRef.instance, { singleContent });

		return windowCmptRef;
	}

	private _attachWindowComponent(
		containerEl: Element,
		windowCmptRef: ComponentRef<HubPortalWindow>
	): ComponentRef<HubPortalWindow> {
		this._applicationRef.attachView(windowCmptRef.hostView);
		containerEl.appendChild(windowCmptRef.location.nativeElement);
		return windowCmptRef;
	}

	private _getContentRef(
		contentInjector: Injector,
		environmentInjector: EnvironmentInjector,
		content: Type<any> | TemplateRef<any> | string,
		activePortal: HubActivePortal,
		options: HubPortalOptions
	): ContentRef {
		if (!content) {
			return new ContentRef([]);
		} else if (content instanceof TemplateRef) {
			return this._createFromTemplateRef(content, activePortal, options);
		} else if (isString(content)) {
			return this._createFromString(content);
		} else {
			return this._createFromComponent(contentInjector, environmentInjector, content, activePortal, options);
		}
	}

	private _createFromTemplateRef(
		templateRef: TemplateRef<any>,
		activePortal: HubActivePortal,
		options: HubPortalOptions
	): ContentRef {
		const context = {
			$implicit: activePortal,
			close(result: any) {
				activePortal.close(result);
			},
			dismiss(reason: any) {
				activePortal.dismiss(reason);
			}
		};
		const viewRef = templateRef.createEmbeddedView(context);
		this._applicationRef.attachView(viewRef);

		const containerNode = document.createElement('ng-container');
		containerNode.append(...viewRef.rootNodes);

		listenPortalTriggers(containerNode, options, context);

		return new ContentRef(splitIntoSlots(containerNode, options), viewRef);
	}

	private _createFromString(content: string): ContentRef {
		const component = this._document.createTextNode(`${content}`);
		// Three slots, always: `_createWindowComponent` destructures `[header, body, footer]`, and
		// `splitIntoSlots` — the path every other kind of content takes — returns three. Returning
		// one put the text in the HEADER slot and left the body `undefined`, which Angular projects
		// as nothing: a string portal opened with an empty dialog.
		return new ContentRef([[], [component], []]);
	}

	private _createFromComponent(
		contentInjector: Injector,
		environmentInjector: EnvironmentInjector,
		componentType: Type<any>,
		context: HubActivePortal,
		options: HubPortalOptions
	): ContentRef {
		const elementInjector = Injector.create({
			providers: [{ provide: HubActivePortal, useValue: context }],
			parent: contentInjector
		});
		const componentRef = createComponent(componentType, {
			environmentInjector,
			elementInjector
		});

		const componentNativeEl: HTMLElement = componentRef.location.nativeElement;
		this._applicationRef.attachView(componentRef.hostView);

		listenPortalTriggers(componentNativeEl, options, context);

		// The component host is only a query root: `splitIntoSlots` hands its children to the
		// window and the host itself never enters the document, so anything set on it is lost.
		// `scrollable` is delivered by the dialog instead, in `HubPortalWindow`.
		return new ContentRef(splitIntoSlots(componentNativeEl, options), componentRef.hostView, componentRef);
	}

	private _registerWindowCmpt(hubWindowCmpt: ComponentRef<HubPortalWindow>) {
		const { nativeElement } = hubWindowCmpt.location;
		this._core.addWindow(nativeElement);
		hubWindowCmpt.onDestroy(() => this._core.removeWindow(nativeElement));
	}
}
