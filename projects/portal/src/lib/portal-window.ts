import { DOCUMENT } from '@angular/common';
import {
	ChangeDetectionStrategy,
	Component,
	ElementRef,
	inject,
	NgZone,
	OnDestroy,
	OnInit,
	ViewEncapsulation,
	input,
	output,
	viewChild
} from '@angular/core';
import { hubRunTransition, TransitionOptions } from 'ng-hub-ui-utils';
import { Observable, Subject, zip } from 'rxjs';
import { take } from 'rxjs/operators';
import { PortalDismissReasons } from './portal-dismiss-reasons';
import { focusPortalWindow, onPortalEscape, restorePortalFocus, revealPortalWindow } from './portal-window-core';

@Component({
	selector: 'hub-portal-window',
	imports: [],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[class]': '"portal d-block" + (windowClass() ? " " + windowClass() : "")',
		'[class.fade]': 'animation()',
		role: 'dialog',
		tabindex: '-1',
		'[attr.aria-labelledby]': 'ariaLabelledBy()',
		'[attr.aria-describedby]': 'ariaDescribedBy()'
	},
	template: `
		<div
			#dialog
			[class]="
				'portal-dialog' +
				(scrollable() ? ' portal-dialog-scrollable' : '') +
				(portalDialogClass() ? ' ' + portalDialogClass() : '')
			"
			role="document"
		>
			<div [class]="'portal-content' + (portalContentClass() ? ' ' + portalContentClass() : '')">
				@if (singleContent) {
					<ng-content></ng-content>
				} @else {
					<div class="portal-header">
						<ng-content />
						<button
							type="button"
							class="btn-close"
							data-bs-dismiss="portal"
							aria-label="Close"
							(click)="dismiss(null)"
						></button>
					</div>
					<div class="portal-body">
						<ng-content />
					</div>
					<div class="portal-footer">
						<ng-content />
					</div>
				}
			</div>
		</div>
	`,
	// Reason 1 of CODING_RULES: `scrollable` has to reach the `.portal-body` a single-content
	// portal brings with it — a node the consumer wrote, moved in here from a component created
	// with `createComponent`, so it carries their marker attribute and no encapsulated rule of
	// ours would ever match it. Every selector emitted stays under this element.
	encapsulation: ViewEncapsulation.None,
	styleUrl: './portal.scss'
})
export class HubPortalWindow implements OnInit, OnDestroy {
	private _document = inject(DOCUMENT);
	private _elRef = inject(ElementRef<HTMLElement>);
	private _zone = inject(NgZone);

	private _releaseEscape: (() => void) | null = null;
	private _elWithFocus: Element | null = null; // element that is focused prior to portal opening

	private readonly _dialogEl = viewChild.required<ElementRef<HTMLElement>>('dialog');

	readonly animation = input<boolean>(true);
	readonly ariaLabelledBy = input<string>();
	readonly ariaDescribedBy = input<string>();
	readonly keyboard = input<boolean>(true);
	readonly scrollable = input<boolean>();
	readonly windowClass = input<string>();
	readonly portalDialogClass = input<string>();
	readonly portalContentClass = input<string>();

	singleContent!: boolean;

	readonly dismissEvent = output({ alias: 'dismiss' });

	shown = new Subject<void>();
	hidden = new Subject<void>();

	dismiss(reason: any): void {
		this.dismissEvent.emit(reason);
	}

	ngOnInit() {
		this._elWithFocus = this._document.activeElement;
		this._enableEventHandling();
		this._zone.onStable
			.asObservable()
			.pipe(take(1))
			.subscribe(() => {
				this._show();
			});
	}

	ngOnDestroy() {
		this._disableEventHandling();
	}

	hide(): Observable<any> {
		const { nativeElement } = this._elRef;
		const context: TransitionOptions<any> = {
			animation: this.animation(),
			runningTransition: 'stop'
		};

		const windowTransition$ = hubRunTransition(
			this._zone,
			nativeElement,
			() => nativeElement.classList.remove('show'),
			context
		);
		const dialogTransition$ = hubRunTransition(this._zone, this._dialogEl().nativeElement, () => {}, context);

		const transitions$ = zip(windowTransition$, dialogTransition$);
		transitions$.subscribe(() => {
			this.hidden.next();
			this.hidden.complete();
		});

		this._disableEventHandling();
		this._restoreFocus();

		return transitions$;
	}

	private _show() {
		const context: TransitionOptions<any> = {
			animation: this.animation(),
			runningTransition: 'continue'
		};

		const windowTransition$ = hubRunTransition(this._zone, this._elRef.nativeElement, revealPortalWindow, context);
		const dialogTransition$ = hubRunTransition(this._zone, this._dialogEl().nativeElement, () => {}, context);

		zip(windowTransition$, dialogTransition$).subscribe(() => {
			this.shown.next();
			this.shown.complete();
		});

		this._setFocus();
	}

	/**
	 * Arms the `Escape` dismissal the `keyboard` option promises.
	 *
	 * It is armed from `ngOnInit` rather than from `_show()` so that a dialog whose entry
	 * transition never runs is still dismissable: a focus-trapped `role="dialog"` with no way
	 * out is the worse of the two failures. The listener sits on this window's own element, so
	 * in a stack only the window holding focus — the top-most one, which is where the focus trap
	 * keeps it — reacts to the key.
	 */
	private _enableEventHandling() {
		const { nativeElement } = this._elRef;
		this._zone.runOutsideAngular(() => {
			this._releaseEscape = onPortalEscape(
				nativeElement,
				() => this.keyboard(),
				() => this._zone.run(() => this.dismiss(PortalDismissReasons.ESC))
			);
		});
	}

	private _disableEventHandling() {
		this._releaseEscape?.();
		this._releaseEscape = null;
	}

	private _setFocus() {
		focusPortalWindow(this._elRef.nativeElement);
	}

	private _restoreFocus() {
		this._zone.runOutsideAngular(() => {
			restorePortalFocus(this._document, this._elWithFocus, this._elRef.nativeElement);
			this._elWithFocus = null;
		});
	}
}
