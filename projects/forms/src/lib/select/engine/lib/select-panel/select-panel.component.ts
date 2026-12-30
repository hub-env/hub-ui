import { NgTemplateOutlet } from '@angular/common';
import {
	booleanAttribute,
	ChangeDetectionStrategy,
	Component,
	computed,
	DestroyRef,
	ElementRef,
	inject,
	input,
	NgZone,
	OnChanges,
	OnInit,
	output,
	Renderer2,
	signal,
	SimpleChanges,
	TemplateRef,
	viewChild,
	ViewEncapsulation
} from '@angular/core';

import { OverlayRef } from 'ng-hub-ui-utils';
import { DropdownPosition, SelectEngineOption } from '../types/select-engine.types';
import { SelectPanelCore } from './panel-core';
import { DROPDOWN_CSS_POSITIONS } from './panel-position';
import { SelectPanelService } from './select-panel.service';

/**
 * Renders, positions, and virtualizes the dropdown option panel.
 *
 * @since 3.0.0
 */
@Component({
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	selector: 'hub-select-panel',
	template: `
		@if (headerTemplate()) {
			<div class="ng-dropdown-header hub-select__panel-header">
				<ng-container [ngTemplateOutlet]="headerTemplate()" [ngTemplateOutletContext]="{ searchTerm: filterValue() }" />
			</div>
		}
		<div
			#scroll
			role="listbox"
			class="ng-dropdown-panel-items hub-select__panel-items scroll-host"
			[attr.id]="listboxId()"
			[attr.aria-label]="ariaLabelDropdown()"
		>
			<div #padding [class.total-padding]="virtualScroll()"></div>
			<div #content [class.scrollable-content]="virtualScroll() && items().length" [style.transform]="contentTransform()">
				<ng-content />
			</div>
		</div>
		@if (footerTemplate()) {
			<div class="ng-dropdown-footer hub-select__panel-footer">
				<ng-container [ngTemplateOutlet]="footerTemplate()" [ngTemplateOutletContext]="{ searchTerm: filterValue() }" />
			</div>
		}
	`,
	imports: [NgTemplateOutlet]
})
export class HubSelectPanelComponent extends SelectPanelCore implements OnInit, OnChanges {
	readonly items = input<SelectEngineOption[]>([]);
	readonly showAddTag = input(false, { transform: booleanAttribute });
	readonly markedItem = input<SelectEngineOption | undefined>(undefined);
	readonly position = input<DropdownPosition>('auto');
	readonly bufferAmount = input<number | undefined>(undefined);
	readonly virtualScroll = input(false, { transform: booleanAttribute });
	readonly headerTemplate = input<TemplateRef<any> | undefined>(undefined);
	readonly footerTemplate = input<TemplateRef<any> | undefined>(undefined);
	readonly filterValue = input<string | null>(null);
	readonly ariaLabelDropdown = input<string | null>(null);
	readonly listboxId = input<string | null>(null);
	/**
	 * Which DOM event to listen to for outside click detection
	 */
	readonly outsideClickEvent = input<'click' | 'mousedown'>('click');
	/** Close the dropdown when the page or an ancestor container scrolls. */
	readonly closeOnScroll = input(false, { transform: booleanAttribute });
	/** @deprecated Has no effect: the overlay renders in the native Popover API top layer automatically in supporting browsers. Will be removed in a future major version. */
	readonly popover = input(false, { transform: booleanAttribute });
	/** Overlay hosting this panel. Used to request repositioning when the rendered content changes. */
	readonly overlayRef = input<OverlayRef | null>(null);
	/** Element the list lines up with (the control, or what `dropdownAnchor` returns). Its width is the list's minimum. */
	readonly originElement = input<HTMLElement | null>(null);
	/** Host `hub-select-engine` element. The panel's DOM lives in the overlay, so the host cannot be derived from the DOM tree. */
	readonly selectElement = input<HTMLElement | undefined>(undefined);
	readonly update = output<any[]>();
	readonly scroll = output<{
		start: number;
		end: number;
	}>();
	readonly scrollToEnd = output<void>();
	readonly outsideClick = output<void>();
	readonly outsideScroll = output<void>();
	private _renderer = inject(Renderer2);
	private _zone = inject(NgZone);
	protected readonly _panelService = inject(SelectPanelService);
	private _destroyRef = inject(DestroyRef);
	protected readonly _panel = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly contentElementRef = viewChild<string, ElementRef<HTMLElement>>('content', { read: ElementRef });
	private readonly scrollElementRef = viewChild<string, ElementRef<HTMLElement>>('scroll', { read: ElementRef });
	private readonly paddingElementRef = viewChild<string, ElementRef<HTMLElement>>('padding', { read: ElementRef });

	protected readonly _virtualPadding = computed(() => this.paddingElementRef()?.nativeElement);
	protected readonly _scrollablePanel = computed(() => this.scrollElementRef()?.nativeElement);
	protected readonly _contentPanel = computed(() => this.contentElementRef()?.nativeElement);

	/** Offset of the rendered virtual-scroll range. Template-bound so it renders in the same pass as the range's rows (#2899). */
	protected readonly contentTransform = signal<string | null>(null);

	/**
	 * Initializes the instance after Angular has assigned its inputs.
	 *
	 * @since 3.0.0
	 */
	ngOnInit() {
		// The panel is always created inside a select host, so the parent exists here.
		const select = this.selectElement() ?? this._panel.parentElement!;
		this._destroyRef.onDestroy(this._zone.runOutsideAngular(() => this._start(select)));
	}

	/**
	 * Responds to Angular input changes.
	 *
	 * @param changes - The changed Angular inputs.
	 *
	 * @since 3.0.0
	 */
	ngOnChanges(changes: SimpleChanges) {
		// Outside the zone, or its promises and frames would check the whole application.
		this._zone.runOutsideAngular(() => {
			if (changes['items']) {
				const change = changes['items'];
				this._onItemsOrShowAddTagChange(change.currentValue, this.showAddTag(), change.firstChange);
			}
			if (changes['showAddTag']) {
				const change = changes['showAddTag'];
				this._onItemsOrShowAddTagChange(this.items(), change.currentValue, change.firstChange);
			}
		});
	}

	/** @inheritdoc */
	protected _isGone(): boolean {
		return this._destroyRef.destroyed;
	}

	/** Goes back to the zone, which is what tells a zone-based application that there is something to paint. */
	protected override _run(work: () => void): void {
		this._zone.run(work);
	}

	/**
	 * Updates the position-specific CSS classes on the panel and on the select, as
	 * `hub-select__panel--top` / `--bottom` (and `--left` / `--right`).
	 *
	 * @param currentPosition - The current position.
	 * @param select - Host of the select.
	 *
	 * @since 7.4.0
	 */
	protected _reflectPosition(currentPosition: DropdownPosition, select: HTMLElement) {
		DROPDOWN_CSS_POSITIONS.forEach((position) => {
			this._renderer.removeClass(this._panel, `ng-select-${position}`);
			this._renderer.removeClass(this._panel, `hub-select__panel--${position}`);
			this._renderer.removeClass(select, `ng-select-${position}`);
			this._renderer.removeClass(select, `hub-select__control--${position}`);
		});

		// The `ng-select-*` names are kept until 23.0.0 so consumer stylesheets keep matching.
		this._renderer.addClass(this._panel, `ng-select-${currentPosition}`);
		this._renderer.addClass(this._panel, `hub-select__panel--${currentPosition}`);
		this._renderer.addClass(select, `ng-select-${currentPosition}`);
		this._renderer.addClass(select, `hub-select__control--${currentPosition}`);
	}
}
