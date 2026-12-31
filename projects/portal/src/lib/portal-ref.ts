import { ComponentRef } from '@angular/core';
import { ContentRef, isDefined } from 'ng-hub-ui-utils';
import { Observable, Subject, zip } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { HubPortalOptions, HubPortalUpdatableOptions } from './portal-config';
import { createPortalResult, guardPortalDismiss } from './portal-ref-core';
import { HubPortalWindow } from './portal-window';
import { PORTAL_WINDOW_OPTIONS } from './portal-window-core';

/**
 * A reference to the currently opened (active) portal.
 *
 * Instances of this class can be injected into your component passed as portal content.
 * So you can `.update()`, `.close()` or `.dismiss()` the portal window from your component.
 */
export class HubActivePortal {
	/**
	 * Updates options of an opened portal.
	 *
	 * @since 14.2.0
	 */
	update(options: HubPortalUpdatableOptions): void {}
	/**
	 * Closes the portal with an optional `result` value.
	 *
	 * The `HubPortalRef.result` promise will be resolved with the provided value.
	 */
	close(result?: any): void {}

	/**
	 * Dismisses the portal with an optional `reason` value.
	 *
	 * The `HubPortalRef.result` promise will be rejected with the provided value.
	 */
	dismiss(reason?: any): void {}
}

/**
 * A reference to the newly opened portal returned by the `HubPortal.open()` method.
 *
 * `C` is the type of the component used as content, so `componentInstance` needs no cast,
 * and `R` is the type of the value the portal closes with. Both default to `any`, which is
 * what the reference used to be everywhere, so existing code keeps compiling untouched.
 */
export class HubPortalRef<C = any, R = any> {
	private _closed = new Subject<R>();
	private _dismissed = new Subject<any>();
	private _hidden = new Subject<void>();
	private _resolve!: (result: R | PromiseLike<R>) => void;
	private _reject!: (reason?: any) => void;
	private _closing = false;
	/** Set by `toggle()`, which has to know when `beforeDismiss` says no. */
	private _refused?: () => void;

	private _applyWindowOptions(options: HubPortalOptions): void {
		const opts: any = options as any;
		PORTAL_WINDOW_OPTIONS.forEach((optionName: string) => {
			if (isDefined(opts[optionName])) {
				// `HubPortalWindow` exposes these as signal inputs (read-only
				// functions). They must be set through `setInput`; a direct
				// instance assignment would overwrite the signal itself and break
				// host bindings like `[class.fade]="animation()"`.
				this._windowCmptRef.setInput(optionName, opts[optionName]);
			}
		});
	}

	/**
	 * Updates options of an opened portal.
	 *
	 * @since 14.2.0
	 */
	update(options: HubPortalUpdatableOptions): void {
		this._applyWindowOptions(options);
	}

	/**
	 * The instance of a component used for the portal content.
	 *
	 * When a `TemplateRef` is used as the content or when the portal is closed, will return `undefined`.
	 */
	get componentInstance(): C | void {
		if (this._contentRef && this._contentRef.componentRef) {
			return this._contentRef.componentRef.instance;
		}
	}

	/**
	 * The promise that is resolved when the portal is closed and rejected when the portal is dismissed.
	 */
	result: Promise<R>;

	/**
	 * The observable that emits when the portal is closed via the `.close()` method.
	 *
	 * It will emit the result passed to the `.close()` method.
	 */
	get closed(): Observable<R> {
		return this._closed.asObservable().pipe(takeUntil(this._hidden));
	}

	/**
	 * The observable that emits when the portal is dismissed via the `.dismiss()` method.
	 *
	 * It will emit the reason passed to the `.dismissed()` method by the user.
	 */
	get dismissed(): Observable<any> {
		return this._dismissed.asObservable().pipe(takeUntil(this._hidden));
	}

	/**
	 * The observable that emits when portal window is closed and animations were finished.
	 * At this point portal element will be removed from the DOM tree.
	 *
	 * This observable will be completed after emitting.
	 */
	get hidden(): Observable<void> {
		return this._hidden.asObservable();
	}

	/**
	 * The observable that emits when portal is fully visible and animation was finished.
	 * Portal DOM element is always available synchronously after calling 'portal.open()' service.
	 *
	 * This observable will be completed after emitting.
	 * It will not emit, if portal is closed before open animation is finished.
	 */
	get shown(): Observable<void> {
		return this._windowCmptRef.instance.shown.asObservable();
	}

	constructor(
		private _windowCmptRef: ComponentRef<HubPortalWindow>,
		private _contentRef: ContentRef,
		private _beforeDismiss?: () => boolean | Promise<boolean>
	) {
		_windowCmptRef.instance.dismissEvent.subscribe((reason: any) => {
			this.dismiss(reason);
		});

		const outcome = createPortalResult<R>();
		this.result = outcome.result;
		this._resolve = outcome.resolve;
		this._reject = outcome.reject;
	}

	/**
	 * Closes the portal with an optional `result` value.
	 *
	 * The `HubMobalRef.result` promise will be resolved with the provided value.
	 */
	close(result?: R): void {
		if (this._windowCmptRef && !this._closing) {
			// Closing without a value legitimately pushes `undefined` through the `R`-typed
			// stream, mirroring the optional parameter.
			this._closed.next(result as R);
			this._resolve(result as R);
			this._removePortalElements();
		}
	}

	private _dismiss(reason?: any) {
		// An asynchronous `beforeDismiss` may answer when the portal is already on its way out.
		if (this._closing) {
			return;
		}
		this._dismissed.next(reason);
		this._reject(reason);
		this._removePortalElements();
	}

	/**
	 * Dismisses the portal with an optional `reason` value.
	 *
	 * The `HubPortalRef.result` promise will be rejected with the provided value.
	 */
	dismiss(reason?: any): void {
		if (this._windowCmptRef && !this._closing) {
			guardPortalDismiss(
				this._beforeDismiss,
				() => this._dismiss(reason),
				() => this._refused?.()
			);
		}
	}

	/** Disposes of a portal that was never shown, so there is no window to hide. */
	private _discard(reason: any) {
		this._closing = true;
		this._dismissed.next(reason);
		this._reject(reason);
		this._windowCmptRef.destroy();
		this._contentRef?.viewRef?.destroy();
		this._windowCmptRef = <any>null;
		this._contentRef = <any>null;
		this._hidden.next();
		this._hidden.complete();
	}

	private _removePortalElements() {
		// Closing again while the window leaves would settle and report the portal twice.
		this._closing = true;

		const windowTransition$ = this._windowCmptRef.instance.hide();

		// hiding window
		windowTransition$.subscribe(() => {
			const { nativeElement } = this._windowCmptRef.location;
			nativeElement.parentNode?.removeChild(nativeElement);
			this._windowCmptRef.destroy();
			this._contentRef?.viewRef?.destroy();

			this._windowCmptRef = <any>null;
			this._contentRef = <any>null;
		});

		// all done
		zip(windowTransition$).subscribe(() => {
			this._hidden.next();
			this._hidden.complete();
		});
	}
}
