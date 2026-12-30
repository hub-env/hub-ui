import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
	DestroyRef,
	Directive,
	ElementRef,
	PLATFORM_ID,
	TemplateRef,
	ViewContainerRef,
	booleanAttribute,
	inject,
	input,
	model,
	output,
	signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent } from 'rxjs';
import { filter } from 'rxjs/operators';
import { OverlayService } from 'ng-hub-ui-utils';
import type { OverlayRef } from 'ng-hub-ui-utils';
import { HubDropdownPlacement } from '../models/button.types';
import { DropdownInteractions, claimOpenDropdown, releaseOpenDropdown } from './dropdown-interactions';
import { hubDropdownPositions } from './dropdown-positions';

/**
 * Turns any host element into a dropdown trigger.
 * Renders an ng-template in a body-level overlay managed by OverlayService (no CDK).
 * When closeOnSelect is true, any click inside the panel closes the overlay automatically.
 *
 * Only one dropdown is open at a time: opening one closes whichever was already open,
 * however it was opened.
 */
@Directive({
	selector: '[hubDropdown]',
	standalone: true,
	exportAs: 'hubDropdown',
	host: {
		'(click)': '_onHostClick()',
		'(mouseenter)': '_onHostEnter()',
		'(mouseleave)': '_onHostLeave()'
	}
})
export class HubDropdownDirective {
	/** The ng-template to render inside the overlay panel. */
	tpl = input.required<TemplateRef<any>>({ alias: 'hubDropdown' });
	/**
	 * Where the panel goes when it fits there, which is the only promise a placement can keep:
	 * a panel drawn outside the viewport is unusable whatever the consumer asked for. When it
	 * does not fit, the panel flips across the edge it would have overflowed — see
	 * {@link hubDropdownPositions} for the chain and why it is ordered as it is.
	 */
	placement = input<HubDropdownPlacement>('bottom-start');
	trigger = input<'click' | 'hover'>('click');
	/**
	 * When true, any click inside the panel content closes the dropdown.
	 *
	 * Transformed, so the bare HTML form works: `closeOnSelect` on its own passes the empty
	 * string an attribute without a value carries, which an untransformed `input(true)`
	 * rejects at compile time. Same for {@link disabled}.
	 */
	closeOnSelect = input(true, { transform: booleanAttribute });
	disabled = input(false, { transform: booleanAttribute });
	/** Vertical offset in pixels between the trigger and the panel. */
	offsetY = input(4);
	panelClass = input('');
	isOpen = model(false);
	opened = output<void>();
	closed = output<void>();

	private _overlayRef: OverlayRef | null = null;

	/** Listeners and hover countdown of the current opening. */
	private readonly _interactions = new DropdownInteractions(() => this.close());

	private readonly _el = inject(ElementRef<HTMLElement>);
	private readonly _vcr = inject(ViewContainerRef);
	private readonly _overlay = inject(OverlayService);
	private readonly _destroyRef = inject(DestroyRef);
	private readonly _document = inject(DOCUMENT);

	constructor() {
		// Escape-to-close relies on DOM events; inert on the server (SSR/prerender).
		if (isPlatformBrowser(inject(PLATFORM_ID))) {
			fromEvent<KeyboardEvent>(this._document, 'keydown')
				.pipe(
					filter((e) => e.key === 'Escape' && this.isOpen()),
					takeUntilDestroyed(this._destroyRef)
				)
				.subscribe(() => this.close());
		}

		// Torn down silently, not closed. `close()` emits `closed`, and a component that
		// is already gone has nobody to tell — Angular reports that as NG0953. Two things
		// have to go: the overlay, which lives on the body and would otherwise outlive the
		// view that owns it, and this directive's place as the one open dropdown, which
		// would leave a destroyed instance to be closed by whoever opens the next one.
		this._destroyRef.onDestroy(() => {
			releaseOpenDropdown(this);

			this._interactions.stop();
			this._overlayRef?.detach();
			this._overlayRef?.dispose();
			this._overlayRef = null;
		});
	}

	/** Open the dropdown and mount the overlay, closing whichever one was open. */
	open(): void {
		if (this.disabled() || this.isOpen()) return;

		claimOpenDropdown(this);

		const positionStrategy = this._overlay
			.position()
			.flexibleConnectedTo(this._el)
			.withPositions(hubDropdownPositions(this.placement(), this.offsetY()));

		const panelClasses = ['hub-dropdown-overlay'];
		if (this.panelClass()) panelClasses.push(this.panelClass());

		this._overlayRef = this._overlay.create({ positionStrategy, panelClass: panelClasses });

		const panelEl = this._overlayRef.attach(this.tpl(), this._vcr);

		if (this.closeOnSelect() && panelEl) {
			this._interactions.closeOnSelect(panelEl);
		}

		// The panel is body-level, so the pointer entering it is a leave as far as the
		// trigger is concerned. Tracked here so that reaching the panel keeps the dropdown
		// open, and only leaving the panel too starts the countdown again.
		if (this.trigger() === 'hover' && panelEl) {
			this._interactions.followPointer(panelEl);
		}

		this.isOpen.set(true);
		this.opened.emit();

		// Nothing is registered for scroll here. Closing was how the panel used to stay aligned
		// with its trigger, from before the overlay could follow one: it now re-applies the
		// position strategy on scroll, on resize and whenever the trigger's own box moves, so
		// the panel keeps up — and re-decides, each time, whether it still fits where it is.

		// The overlay is mounted without a backdrop, so this listener is the only thing that
		// closes it on an outside click.
		this._interactions.closeOnOutsideClick(
			this._document,
			this._el.nativeElement,
			panelEl,
			() => !!this._overlayRef?.hasAttached()
		);
	}

	/** Close the dropdown and destroy the overlay. */
	close(): void {
		// Before the guard: a pending hover countdown outlives whatever closed the dropdown
		// first (Escape, a call from code), and would otherwise fire into the next open one.
		// The listeners hold the panel that is about to be detached.
		this._interactions.stop();

		if (!this.isOpen()) return;
		// Released before the overlay goes, so a listener that closes on the way out
		// cannot find this one still recorded as the open one.
		releaseOpenDropdown(this);
		this._overlayRef?.detach();
		this._overlayRef?.dispose();
		this._overlayRef = null;
		this.isOpen.set(false);
		this.closed.emit();
	}

	/** Toggle between open and closed. */
	toggle(): void {
		this.isOpen() ? this.close() : this.open();
	}

	protected _onHostClick(): void {
		if (this.trigger() === 'click') this.toggle();
	}

	protected _onHostEnter(): void {
		if (this.trigger() !== 'hover') return;

		this._interactions.cancelScheduledClose();
		this.open();
	}

	/**
	 * Leaving the trigger only starts a countdown. Closing here and now would make the
	 * panel unreachable: it is body-level and offset from the trigger, so the pointer has
	 * to cross a gap that belongs to neither of them.
	 */
	protected _onHostLeave(): void {
		if (this.trigger() !== 'hover') return;

		this._interactions.scheduleClose();
	}
}
