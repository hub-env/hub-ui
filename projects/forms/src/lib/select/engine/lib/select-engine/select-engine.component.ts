import {
	afterEveryRender,
	AfterViewInit,
	booleanAttribute,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	computed,
	contentChild,
	contentChildren,
	DestroyRef,
	effect,
	ElementRef,
	forwardRef,
	HostAttributeToken,
	inject,
	InjectionToken,
	Injector,
	input,
	linkedSignal,
	model,
	numberAttribute,
	OnChanges,
	OnInit,
	output,
	Renderer2,
	signal,
	SimpleChanges,
	TemplateRef,
	untracked,
	viewChild,
	ViewContainerRef,
	ViewEncapsulation
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { Subject } from 'rxjs';

import {
	NgClearButtonTemplateDirective,
	NgFooterTemplateDirective,
	NgHeaderTemplateDirective,
	NgLabelTemplateDirective,
	NgLoadingSpinnerTemplateDirective,
	NgLoadingTextTemplateDirective,
	NgMultiLabelTemplateDirective,
	NgNotFoundTemplateDirective,
	NgOptgroupTemplateDirective,
	NgOptionTemplateDirective,
	NgPlaceholderTemplateDirective,
	NgTagTemplateDirective,
	NgTypeToSearchTemplateDirective
} from '../directives/engine-templates.directive';

import { NgClass, NgTemplateOutlet } from '@angular/common';
import { OverlayRef, OverlayService } from 'ng-hub-ui-utils';
import { SelectPanelOverlayManager } from '../select-panel/panel-overlay-manager';
import { ClassValue, mergeClassValues, readConsumerHostClasses } from '../select-panel/panel-classes';
import { HubSelectPanelComponent } from '../select-panel/select-panel.component';
import { SelectPanelService } from '../select-panel/select-panel.service';
import { ItemsList } from '../items-list';
import { HubOptionComponent } from '../option.component';
import { DefaultSelectionModelFactory, SelectionModelFactory } from '../selection-model';
import { HubSelectConfig } from '../services/select-config.service';
import { ConsoleService } from '../services/console.service';
import { newId } from '../types/id';
import { SelectEngineOption } from '../types/select-engine.types';
import { isDefined, isFunction } from '../utils/value-utils';
import { AddTagFn, CompareWithFn, SelectCore } from './select-core';

export type { AddTagFn, CompareWithFn } from './select-core';

/** DI token for SelectionModel implementation. You can provide custom implementation changing selection behaviour. */
export const SELECTION_MODEL_FACTORY = new InjectionToken<SelectionModelFactory>('ng-select-selection-model');
export type GroupValueFn = (key: string | any, children: any[]) => string | any;
/** Custom templates the engine can render, each receiving the same context as its `ng-*-tmp` directive. */
export interface HubSelectEngineTemplates {
	option?: TemplateRef<any> | null;
	optgroup?: TemplateRef<any> | null;
	label?: TemplateRef<any> | null;
	multiLabel?: TemplateRef<any> | null;
	header?: TemplateRef<any> | null;
	footer?: TemplateRef<any> | null;
	notFound?: TemplateRef<any> | null;
	typeToSearch?: TemplateRef<any> | null;
	loadingText?: TemplateRef<any> | null;
	tag?: TemplateRef<any> | null;
	loadingSpinner?: TemplateRef<any> | null;
	clearButton?: TemplateRef<any> | null;
}

/**
 * Transforms an optional attribute value while preserving `undefined`.
 *
 * @param value - The value to process.
 * @returns The optional boolean attribute result.
 *
 * @since 22.0.0
 */
function optionalBooleanAttribute(value: unknown): boolean | undefined {
	return value == null ? undefined : booleanAttribute(value);
}

/**
 * Provides select, multiselect, autocomplete, keyboard, accessibility, and Signal, Reactive, and Template-driven Forms behavior.
 *
 * @since 3.0.0
 */
@Component({
	selector: 'hub-select-engine',
	exportAs: 'hubSelectEngine',
	templateUrl: './select-engine.component.html',
	styleUrls: ['./select-engine.component.scss'],
	providers: [
		{
			provide: NG_VALUE_ACCESSOR,
			useExisting: forwardRef(() => HubSelectEngineComponent),
			multi: true
		},
		SelectPanelService
	],
	encapsulation: ViewEncapsulation.None,
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [NgClass, NgTemplateOutlet, HubSelectPanelComponent],
	host: {
		'[class.ng-select]': 'true',
		'[class.hub-select__control]': 'true',
		'[class.ng-select-single]': '!multiple()',
		'[class.ng-select-typeahead]': 'typeahead()',
		'[class.ng-select-multiple]': 'multiple()',
		'[class.ng-select-taggable]': 'addTag()',
		'[class.ng-select-searchable]': 'searchable()',
		'[class.ng-select-clearable]': 'clearable()',
		'[class.ng-select-filtered]': 'filtered',
		'[class.ng-select-disabled]': 'disabled()',
		// The `.ng-*` names above are kept until 23.0.0 so consumer stylesheets keep matching;
		// the library itself only styles the `hub-select__*` names.
		'[class.hub-select__control--single]': '!multiple()',
		'[class.hub-select__control--typeahead]': 'typeahead()',
		'[class.hub-select__control--multiple]': 'multiple()',
		'[class.hub-select__control--taggable]': 'addTag()',
		'[class.hub-select__control--searchable]': 'searchable()',
		'[class.hub-select__control--clearable]': 'clearable()',
		'[class.hub-select__control--filtered]': 'filtered',
		'[class.hub-select__control--disabled]': 'disabled()',
		'(keydown)': 'handleKeyDown($event)'
	}
})
export class HubSelectEngineComponent extends SelectCore implements OnChanges, OnInit, AfterViewInit, ControlValueAccessor {
	readonly classes = inject(new HostAttributeToken('class'), { optional: true });
	readonly config = inject(HubSelectConfig);
	// signals
	public readonly _disabled = signal<boolean>(false);
	// inputs: underscored input() + alias + linkedSignal() for stable public names (back compat)
	/** Placeholder text. */
	readonly _placeholder = input<string | undefined>(this.config.placeholder, { alias: 'placeholder' });
	readonly placeholder = linkedSignal(() => this._placeholder());
	/** Set placeholder visible even when an item is selected */
	readonly _fixedPlaceholder = input<boolean>(this.config.fixedPlaceholder, { alias: 'fixedPlaceholder' });
	readonly fixedPlaceholder = linkedSignal(() => this._fixedPlaceholder());
	/** Set custom text when filter returns empty result */
	readonly _notFoundText = input<string | undefined>(undefined, { alias: 'notFoundText' });
	readonly notFoundText = linkedSignal(() => this._notFoundText());
	/** Set custom text when using tagging */
	readonly _addTagText = input<string | undefined>(undefined, { alias: 'addTagText' });
	readonly addTagText = linkedSignal(() => this._addTagText());
	/**
	 * Append the dropdown overlay to any element using a css selector, resolved against the
	 * select's own root (document or shadow root). The panel keeps its viewport-based
	 * positioning and top-layer painting; the target controls where the overlay lives in the
	 * DOM — ancestor-scoped styles, stacking context and focus containment. Defaults to the
	 * document body.
	 */
	readonly _appendTo = input<string | undefined>(undefined, { alias: 'appendTo' });
	readonly appendTo = linkedSignal(() => this._appendTo());
	/** You can set the loading state from the outside (e.g. async items loading) */
	readonly _loading = input(false, { alias: 'loading', transform: booleanAttribute });
	readonly loading = linkedSignal(() => this._loading());
	/** Whether to close the menu when a value is selected */
	readonly _closeOnSelect = input(true, { alias: 'closeOnSelect', transform: booleanAttribute });
	readonly closeOnSelect = linkedSignal(() => this._closeOnSelect());
	/** Allows to hide selected items. */
	readonly _hideSelected = input(false, { alias: 'hideSelected', transform: booleanAttribute });
	readonly hideSelected = linkedSignal(() => this._hideSelected());
	/** When multiple = true, allows to set a limit number of selection. */
	readonly _maxSelectedItems = input<number, unknown>(undefined, { alias: 'maxSelectedItems', transform: numberAttribute });
	readonly maxSelectedItems = linkedSignal(() => this._maxSelectedItems());
	/** Allow to group items by key or function expression */
	readonly _groupBy = input<string | ((value: any) => any)>(undefined, { alias: 'groupBy' });
	readonly groupBy = linkedSignal(() => this._groupBy());
	/** Function expression to provide group value */
	readonly _groupValue = input<GroupValueFn>(undefined, { alias: 'groupValue' });
	readonly groupValue = linkedSignal(() => this._groupValue());
	/** Used in virtual scrolling, the `bufferAmount` property controls the number of items preloaded in the background to ensure smoother and more seamless scrolling. */
	readonly _bufferAmount = input(4, { alias: 'bufferAmount', transform: numberAttribute });
	readonly bufferAmount = linkedSignal(() => this._bufferAmount());
	/** Enable virtual scroll for better performance when rendering a lot of data */
	readonly _virtualScroll = input<boolean | undefined, unknown>(undefined, {
		alias: 'virtualScroll',
		transform: optionalBooleanAttribute
	});
	readonly virtualScroll = linkedSignal(() => this._virtualScroll());
	/** Allow to select group when groupBy is used */
	readonly _selectableGroup = input(false, { alias: 'selectableGroup', transform: booleanAttribute });
	readonly selectableGroup = linkedSignal(() => this._selectableGroup());
	/** Indicates whether to select all children or group itself */
	readonly _selectableGroupAsModel = input(true, { alias: 'selectableGroupAsModel', transform: booleanAttribute });
	readonly selectableGroupAsModel = linkedSignal(() => this._selectableGroupAsModel());
	/** Allow to filter by custom search function */
	readonly _searchFn = input<((term: string, item: any) => boolean) | null>(null, { alias: 'searchFn' });
	readonly searchFn = linkedSignal(() => this._searchFn());
	/** Id to associate control with label. */
	readonly _labelForId = input<string | null>(null, { alias: 'labelForId' });
	readonly labelForId = linkedSignal(() => this._labelForId());
	/** Pass custom attributes to underlying `input` element */
	readonly _inputAttrs = input<Record<string, string>>({}, { alias: 'inputAttrs' });
	readonly inputAttrs = linkedSignal(() => this._inputAttrs());
	/** Prevent user changes while preserving the current selection. */
	readonly _readonly = input(false, { alias: 'readonly', transform: booleanAttribute });
	readonly readonly = linkedSignal(() => this._readonly());
	/** Minimum term length to start a search. Should be used with `typeahead` */
	readonly _minTermLength = input(0, { alias: 'minTermLength', transform: numberAttribute });
	readonly minTermLength = linkedSignal(() => this._minTermLength());
	/** Additional CSS classes applied to the dropdown panel. Merged with mirrored host `class` and `[class]` values. */
	readonly _panelClass = input<ClassValue | null>(null, { alias: 'panelClass' });
	readonly panelClass = linkedSignal(() => this._panelClass());
	/** Custom autocomplete or advanced filter. */
	readonly _typeahead = input<Subject<string>>(undefined, { alias: 'typeahead' });
	readonly typeahead = linkedSignal(() => this._typeahead());
	/** Allows to select multiple items. */
	readonly _multiple = input(false, { alias: 'multiple', transform: booleanAttribute });
	readonly multiple = linkedSignal(() => this._multiple());
	/** Allows to create custom options. */
	readonly _addTag = input<boolean | AddTagFn>(false, { alias: 'addTag' });
	readonly addTag = linkedSignal(() => this._addTag());
	/** Allow to search for value. Default `true` */
	readonly _searchable = input(true, { alias: 'searchable', transform: booleanAttribute });
	readonly searchable = linkedSignal(() => this._searchable());
	/** Allow to clear selected value. Default `true` */
	readonly _clearable = input(true, { alias: 'clearable', transform: booleanAttribute });
	readonly clearable = linkedSignal(() => this._clearable());
	/** Clears search input when item is selected. Default `true`. Default `false` when **closeOnSelect** is `false` */
	readonly _clearSearchOnAdd = input<boolean | undefined>(undefined, { alias: 'clearSearchOnAdd' });
	readonly clearSearchOnAdd = linkedSignal(() => this._clearSearchOnAdd());
	/** A function to compare the option values with the selected values. The first argument is a value from an option. The second is a value from the selection(model). A boolean should be returned. */
	readonly _compareWith = input<CompareWithFn | undefined, CompareWithFn | undefined>(undefined, {
		alias: 'compareWith',
		transform: (fn: CompareWithFn | undefined) => {
			if (fn !== undefined && fn !== null && !isFunction(fn)) {
				throw Error('`compareWith` must be a function.');
			}
			return fn;
		}
	});
	readonly compareWith = linkedSignal(() => this._compareWith());
	/**
	 * Custom templates handed over by the owning field. A content query cannot see through that
	 * field's own `<ng-content>`, so it passes them in directly; templates written inside the
	 * engine's own tags (`ng-*-tmp`) are the fallback.
	 */
	readonly templates = input<HubSelectEngineTemplates>({});
	/** Finds the element the open list lines up with instead of this control; asked each time the list opens. */
	readonly dropdownAnchor = input<(() => HTMLElement | null) | null>(null);
	// models
	/** Object property to use for label. Default `label` */
	readonly bindLabel = model<string | undefined>(undefined);
	/** Object property to use for selected model. By default binds to whole object. */
	readonly bindValue = model<string | undefined>(undefined);
	/** Allows manual control of dropdown opening and closing. `true` - won't close. `false` - won't open. */
	readonly isOpen = model<boolean | undefined>(false);
	/** Items array */
	readonly items = model<readonly any[]>([]);
	// output events
	/** Fired on select blur */
	readonly blurEvent = output<any>({ alias: 'blur' });
	/** Fired on select focus */
	readonly focusEvent = output<any>({ alias: 'focus' });
	/** Fired on model change. Outputs whole model */
	readonly changeEvent = output<any>({ alias: 'change' });
	/** Fired on select dropdown open */
	readonly openEvent = output({ alias: 'open' });
	/** Fired on select dropdown close */
	readonly closeEvent = output({ alias: 'close' });
	/** Fired while typing search term. Outputs search term with filtered items */
	readonly searchEvent = output<{
		term: string;
		items: any[];
	}>({ alias: 'search' });
	/** Fired on clear icon click */
	readonly clearEvent = output({ alias: 'clear' });
	/** Fired when item is added while `[multiple]="true"`. Outputs added item */
	readonly addEvent = output<any>({ alias: 'add' });
	/** Fired when item is removed while `[multiple]="true"` */
	readonly removeEvent = output<any>({ alias: 'remove' });
	/** Fired when scrolled (only when `[virtualScroll]="true"`). Provides the start and end index of the currently available items. Can be used for loading more items in chunks before the user has scrolled all the way to the bottom of the list. */
	readonly scroll = output<{
		start: number;
		end: number;
	}>({ alias: 'scroll' });
	/** Fired when scrolled to the end of items. Can be used for loading more items in chunks. */
	readonly scrollToEnd = output<any>({ alias: 'scrollToEnd' });
	// Read once: a partial config object supplied by a consumer may lack these two.
	readonly outsideClickEvent = this.config.outsideClickEvent ?? 'click';
	readonly closeOnScroll = this.config.closeOnScroll ?? false;
	// computed
	readonly disabled = computed(() => this.readonly() || this._disabled());
	// content child queries
	private readonly _contentOptionTemplate = contentChild(NgOptionTemplateDirective, { read: TemplateRef });
	readonly optionTemplate = computed(() => this.templates().option ?? this._contentOptionTemplate());
	private readonly _contentOptgroupTemplate = contentChild(NgOptgroupTemplateDirective, { read: TemplateRef });
	readonly optgroupTemplate = computed(() => this.templates().optgroup ?? this._contentOptgroupTemplate());
	private readonly _contentLabelTemplate = contentChild(NgLabelTemplateDirective, { read: TemplateRef });
	readonly labelTemplate = computed(() => this.templates().label ?? this._contentLabelTemplate());
	private readonly _contentMultiLabelTemplate = contentChild(NgMultiLabelTemplateDirective, { read: TemplateRef });
	readonly multiLabelTemplate = computed(() => this.templates().multiLabel ?? this._contentMultiLabelTemplate());
	private readonly _contentHeaderTemplate = contentChild(NgHeaderTemplateDirective, { read: TemplateRef });
	readonly headerTemplate = computed(() => this.templates().header ?? this._contentHeaderTemplate());
	private readonly _contentFooterTemplate = contentChild(NgFooterTemplateDirective, { read: TemplateRef });
	readonly footerTemplate = computed(() => this.templates().footer ?? this._contentFooterTemplate());
	private readonly _contentNotFoundTemplate = contentChild(NgNotFoundTemplateDirective, { read: TemplateRef });
	readonly notFoundTemplate = computed(() => this.templates().notFound ?? this._contentNotFoundTemplate());
	private readonly _contentTypeToSearchTemplate = contentChild(NgTypeToSearchTemplateDirective, { read: TemplateRef });
	readonly typeToSearchTemplate = computed(() => this.templates().typeToSearch ?? this._contentTypeToSearchTemplate());
	private readonly _contentLoadingTextTemplate = contentChild(NgLoadingTextTemplateDirective, { read: TemplateRef });
	readonly loadingTextTemplate = computed(() => this.templates().loadingText ?? this._contentLoadingTextTemplate());
	private readonly _contentTagTemplate = contentChild(NgTagTemplateDirective, { read: TemplateRef });
	readonly tagTemplate = computed(() => this.templates().tag ?? this._contentTagTemplate());
	private readonly _contentLoadingSpinnerTemplate = contentChild(NgLoadingSpinnerTemplateDirective, { read: TemplateRef });
	readonly loadingSpinnerTemplate = computed(() => this.templates().loadingSpinner ?? this._contentLoadingSpinnerTemplate());
	private readonly _contentClearButtonTemplate = contentChild(NgClearButtonTemplateDirective, { read: TemplateRef });
	readonly clearButtonTemplate = computed(() => this.templates().clearButton ?? this._contentClearButtonTemplate());
	readonly placeholderTemplate = contentChild(NgPlaceholderTemplateDirective, { read: TemplateRef });
	readonly ngOptions = contentChildren(HubOptionComponent, { descendants: true });
	// view children queries
	readonly dropdownPanel = viewChild(forwardRef(() => HubSelectPanelComponent));
	readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');
	readonly clearButton = viewChild<ElementRef<HTMLSpanElement>>('clearButton');
	private readonly _dropdownTemplate = viewChild<TemplateRef<any>>('dropdownTemplate');
	// The portal's embedded view is anchored at the template's own container so it stays
	// part of this component's logical view tree (DI, view queries, detectChanges) while
	// its DOM nodes live in the overlay
	private readonly _dropdownOutlet = viewChild('dropdownTemplate', { read: ViewContainerRef });
	private readonly _selectContainer = viewChild<ElementRef<HTMLDivElement>>('selectContainer');
	// public variables
	readonly dropdownId = newId();
	readonly element: HTMLElement;
	private readonly _cd = inject(ChangeDetectorRef);
	protected readonly _console = inject(ConsoleService);
	private readonly _destroyRef = inject(DestroyRef);
	private readonly autoFocus = inject(new HostAttributeToken('autofocus'), { optional: true });
	/** Overlay hosting the dropdown panel while open. Bound into the panel so it can request repositioning. */
	protected dropdownOverlayRef: OverlayRef | null = null;
	/** Element the open list lines up with. Bound into the panel, which keeps its minimum width in step with it. */
	protected dropdownOrigin: HTMLElement | null = null;
	private _injector = inject(Injector);
	private readonly _dropdownOverlay: SelectPanelOverlayManager;
	protected readonly _searchTerm = signal<string | null>(null);
	/** Consumer classes on the host from static `class` and `[class]` bindings. */
	private readonly _consumerHostClasses = signal<string | null>(null);
	/** Classes forwarded to the overlay panel (mirrored host classes + `panelClass`). */
	readonly panelClasses = computed(() => {
		return mergeClassValues(
			// Preserve explicitly declared static classes even when they share a name with
			// a framework-managed class that is otherwise filtered from the observed host.
			this.classes,
			this._consumerHostClasses(),
			this.panelClass()
		);
	});

	private readonly _renderer = inject(Renderer2);

	/**
	 * Creates an instance of HubSelectEngineComponent.
	 *
	 * @since 3.0.0
	 */
	constructor() {
		super();
		const config = this.config;
		const newSelectionModel = inject<SelectionModelFactory | undefined>(SELECTION_MODEL_FACTORY, { optional: true });
		const _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

		this._mergeGlobalConfig(config);
		this.itemsList = new ItemsList(this, newSelectionModel ? newSelectionModel() : DefaultSelectionModelFactory());
		this.element = _elementRef.nativeElement;
		this._dropdownOverlay = new SelectPanelOverlayManager(() => this._injector.get(OverlayService), this.element);
		effect(() => this._reflectOpenState(this.isOpen() ?? false));
		this._handleSignalChanges();
		afterEveryRender({
			read: () => {
				const consumerClasses = readConsumerHostClasses(this.element);
				const normalized = consumerClasses || null;
				if (normalized !== this._consumerHostClasses()) {
					this._consumerHostClasses.set(normalized);
				}
			}
		});
		this._destroyRef.onDestroy(() => {
			this._forgetLetters();
			this._dropdownOverlay.destroy();
			this.dropdownOverlayRef = null;
		});
	}

	/**
	 * Initializes the instance after Angular has assigned its inputs.
	 *
	 * @since 3.0.0
	 */
	ngOnInit() {
		this._setInputAttributes();
	}

	/**
	 * Responds to Angular input changes.
	 *
	 * @param changes - The changed Angular inputs.
	 *
	 * @since 3.0.0
	 */
	ngOnChanges(changes: SimpleChanges) {
		const itemsChange = changes['items'];
		const isOpenChange = changes['isOpen'];
		const groupByChange = changes['_groupBy'] ?? changes['groupBy'];

		if (itemsChange?.firstChange) {
			this._itemsAreUsed = true;
			this._setItems(itemsChange.currentValue || []);
		}

		const bindLabelChange = changes['bindLabel'];

		// Not an effect: mapping the items writes `bindLabel`, which would run it again.
		if (bindLabelChange && !bindLabelChange.firstChange && this._itemsAreUsed) {
			this._setItems([...this.items()]);
			this._resyncSelectionFromWrittenValue();
		}

		if (isOpenChange) {
			this._manualOpen = isDefined(isOpenChange.currentValue);
		}

		if (groupByChange?.firstChange && !itemsChange) {
			this._setItems([...this.items()]);
		}
	}

	/**
	 * Completes initialization that depends on rendered view children.
	 *
	 * @since 3.0.0
	 */
	ngAfterViewInit() {
		if (!this._itemsAreUsed) {
			this._setItemsFromNgOptions();
		}

		if (isDefined(this.autoFocus)) {
			this.focus();
		}
	}

	/**
	 * Registers the ControlValueAccessor model-change callback.
	 *
	 * @param fn - The fn.
	 *
	 * @since 3.0.0
	 */
	registerOnChange(fn: any): void {
		this._onChange = fn;
	}

	/**
	 * Registers the ControlValueAccessor touched callback.
	 *
	 * @param fn - The fn.
	 *
	 * @since 3.0.0
	 */
	registerOnTouched(fn: any): void {
		this._onTouched = fn;
	}

	/**
	 * Updates the disabled state supplied by Angular forms.
	 *
	 * @param state - The state.
	 *
	 * @since 3.0.0
	 */
	setDisabledState(state: boolean): void {
		this._disabled.set(state);
		this._cd.markForCheck();
	}

	/**
	 * Requests an OnPush change-detection pass.
	 *
	 * @since 3.0.0
	 */
	detectChanges() {
		if (!(<any>this._cd).destroyed) {
			this._cd.detectChanges();
		}
	}

	/** @inheritdoc */
	protected _markForCheck(): void {
		this._cd.markForCheck();
	}

	/** @inheritdoc */
	protected _afterPaint(then: () => void): void {
		this.detectChanges();
		then();
	}

	/** @inheritdoc */
	protected _inputElement(): HTMLElement | undefined {
		return this.searchInput()?.nativeElement;
	}

	/** @inheritdoc */
	protected _clearElement(): HTMLElement | undefined {
		return this.clearButton()?.nativeElement;
	}

	/**
	 * Adds or removes the classes of an open select. A host binding only runs while the PARENT view
	 * refreshes, and open() ends in a local detectChanges(), so the class never appeared without a
	 * global tick (zoneless/OnPush).
	 *
	 * @param open - Whether the list is open.
	 */
	protected _reflectOpenState(open: boolean): void {
		this._toggleHostClasses(open, 'ng-select-opened', 'hub-select__control--opened');
	}

	/** @inheritdoc */
	protected _reflectFocus(focused: boolean): void {
		this._toggleHostClasses(focused, 'ng-select-focused', 'hub-select__control--focused');
	}

	/** Adds or removes classes of the host right away, without waiting for its bindings. */
	private _toggleHostClasses(on: boolean, ...names: string[]): void {
		for (const name of names) {
			if (on) {
				this._renderer.addClass(this.element, name);
			} else {
				this._renderer.removeClass(this.element, name);
			}
		}
	}

	/**
	 * Applies configured attributes to the native search input.
	 *
	 * @since 3.0.0
	 */
	private _setInputAttributes() {
		const input = this.searchInput()?.nativeElement;
		if (!input) {
			return;
		}
		const attributes: Record<string, string> = {
			type: 'text',
			autocorrect: 'off',
			autocapitalize: 'off',
			autocomplete: 'off',
			...this.inputAttrs()
		};

		for (const key of Object.keys(attributes)) {
			input.setAttribute(key, attributes[key]);
		}
	}

	/**
	 * Registers effects that synchronize signal-based inputs with component state.
	 *
	 * @since 23.0.4
	 */
	private _handleSignalChanges() {
		let itemsInitialized = false;
		effect(
			() => {
				const items = this.items();

				if (!itemsInitialized) {
					itemsInitialized = true;
					return;
				}

				untracked(() => {
					this._itemsAreUsed = true;
					this._setItems(items || []);
				});
			},
			{ injector: this._injector }
		);

		let multipleInitialized = false;
		effect(
			() => {
				this.multiple();

				if (!multipleInitialized) {
					multipleInitialized = true;
					return;
				}

				untracked(() => this._adaptToMode());
			},
			{ injector: this._injector }
		);

		// Re-map the retained form value when the value binding or comparator changes.
		// bindLabel is intentionally not tracked: _setItems writes it and would loop.
		let bindingsInitialized = false;
		effect(
			() => {
				this.bindValue();
				this.compareWith();

				if (!bindingsInitialized) {
					bindingsInitialized = true;
					return;
				}

				untracked(() => this._resyncSelectionFromWrittenValue());
			},
			{ injector: this._injector }
		);

		let groupByInitialized = false;
		effect(
			() => {
				this.groupBy();

				if (!groupByInitialized) {
					groupByInitialized = true;
					return;
				}

				untracked(() => this._setItems([...this.items()]));
			},
			{ injector: this._injector }
		);

		effect(
			() => {
				this.inputAttrs();
				const input = this.searchInput();

				if (!input) {
					return;
				}

				untracked(() => this._setInputAttributes());
			},
			{ injector: this._injector }
		);

		// open()/close() sync the overlay imperatively; this effect covers the paths that
		// bypass them — an [isOpen] binding (manual mode), programmatic isOpen.set(), and
		effect(
			() => {
				this.isOpen();
				// Track the template query too: with [isOpen] pre-set, the first run can happen
				// before view children resolve, and this re-runs the effect once they do
				this._dropdownTemplate();

				untracked(() => this._syncDropdownOverlay());
			},
			{ injector: this._injector }
		);
	}

	/**
	 * Maps projected `ng-option` components into the internal option list.
	 *
	 * @since 3.0.0
	 */
	private _setItemsFromNgOptions() {
		effect(
			() => {
				const options = this.ngOptions();
				// Wait until all ng-option inputs are initialized (avoids _groupBy crash when values load async)
				if (options.length > 0 && !options.every((opt) => opt.isInitialized())) {
					return;
				}

				this._setDeclaredOptions(
					options.map((option) => ({
						value: option.value(),
						label: option.label(),
						classes: option.classes(),
						disabled: option.disabled()
					}))
				);
			},
			{ injector: this._injector }
		);
	}

	/**
	 * Attaches or detaches the dropdown overlay to match the current open state. Idempotent.
	 *
	 * @since 23.7.0
	 */
	protected _syncDropdownOverlay() {
		const template = this._dropdownTemplate();
		const viewContainer = this._dropdownOutlet();
		if (!template || !viewContainer) {
			return;
		}
		if (this.isOpen()) {
			const origin = this._dropdownOrigin();
			this._dropdownOverlay.open({
				appendTo: this.appendTo() ?? this.config.appendTo ?? null,
				attach: (overlayRef) => {
					// The template binds both into the panel, so they are set before it is painted.
					this.dropdownOverlayRef = overlayRef;
					this.dropdownOrigin = origin;
					return overlayRef.attach(template, viewContainer);
				},
				origin,
				position: 'auto'
			});
		} else {
			this._dropdownOverlay.close();
		}
	}

	/**
	 * The dropdown anchors to the `.hub-select__box` box, not the host: themes may pad
	 * the host below the container (material reserves 1.25em of subscript space under the
	 * underline), and the panel must sit flush against the visible field — the same anchor
	 * the pre-overlay `appendTo` positioning used.
	 *
	 * @since 23.7.0
	 */
	private _dropdownOrigin(): HTMLElement {
		return this.dropdownAnchor()?.() ?? this._selectContainer()?.nativeElement ?? this.element;
	}
}
