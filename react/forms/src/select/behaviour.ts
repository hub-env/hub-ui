import type { HubOverlay } from 'react-hub-ui-utils';
import { ItemsList } from '../../../../projects/forms/src/lib/select/engine/lib/items-list';
import {
	SelectCore,
	type AddTagFn,
	type Cell,
	type CompareWithFn,
	type DeclaredOption,
	type Emitter,
	type TypeaheadTarget
} from '../../../../projects/forms/src/lib/select/engine/lib/select-engine/select-core';
import { SelectPanelOverlayManager } from '../../../../projects/forms/src/lib/select/engine/lib/select-panel/panel-overlay-manager';
import type { SelectPanelCore } from '../../../../projects/forms/src/lib/select/engine/lib/select-panel/panel-core';
import { DefaultSelectionModel } from '../../../../projects/forms/src/lib/select/engine/lib/selection-model';
import type { SelectConfig } from '../../../../projects/forms/src/lib/select/engine/lib/services/select-config';
import type {
	DropdownPosition,
	SelectEngineOption
} from '../../../../projects/forms/src/lib/select/engine/lib/types/select-engine.types';
import { inDevelopment } from '../shared/development';

/** Whoever searches the options outside of the select: a function, or a subject with `next`. */
export type HubSelectTypeahead = ((term: string) => void) | { next(term: string): void; readonly observed?: boolean };

/** Options and events of the select, without what it paints. */
export interface SelectOptions {
	addTag?: boolean | AddTagFn;
	appendTo?: string | null;
	bindLabel?: string;
	bindValue?: string;
	bufferAmount?: number;
	clearable?: boolean;
	clearSearchOnAdd?: boolean;
	closeOnSelect?: boolean;
	compareWith?: CompareWithFn;
	disabled?: boolean;
	/** Finds the element the open list lines up with instead of the control. Asked each time it opens. */
	dropdownAnchor?: (control: HTMLElement) => HTMLElement | null;
	groupBy?: string | ((value: any) => any);
	groupValue?: (key: string | any, children: any[]) => string | any;
	hideSelected?: boolean;
	/** Decides from outside whether the list is open. Even with `false`, the select does not open by itself. */
	isOpen?: boolean;
	items?: readonly any[] | null;
	loading?: boolean;
	maxSelectedItems?: number;
	minTermLength?: number;
	multiple?: boolean;
	readonly?: boolean;
	searchable?: boolean;
	searchFn?: ((term: string, item: any) => boolean) | null;
	selectableGroup?: boolean;
	selectableGroupAsModel?: boolean;
	typeahead?: HubSelectTypeahead;
	value?: any;
	virtualScroll?: boolean;

	/** Called with the value that the form keeps. */
	onValueChange?: (value: any) => void;
	/** Called when the select has been visited. */
	onTouched?: () => void;
	onAdd?: (item: any) => void;
	onBlur?: (event: any) => void;
	/** Called with the items picked, whole. */
	onChange?: (items: any) => void;
	onClear?: () => void;
	onClose?: () => void;
	onFocus?: (event: any) => void;
	onOpen?: () => void;
	onRemove?: (item: any) => void;
	onScroll?: (range: { start: number; end: number }) => void;
	onScrollToEnd?: () => void;
	onSearch?: (search: { term: string; items: any[] }) => void;
}

/** What the select asks of whoever paints it. */
export interface SelectSurroundings {
	id: string;
	config: SelectConfig;
	overlays: HubOverlay;
	/** Paints again. */
	repaint: () => void;
}

/** A cell that can also be written without painting, for what arrives while painting. */
export interface QuietCell<T> extends Cell<T> {
	put(value: T): void;
}

export function cellOf<T>(value: T, changed: () => void): QuietCell<T> {
	return Object.assign(() => value, {
		put: (next: T) => void (value = next),
		set: (next: T) => {
			if (Object.is(value, next)) return;
			value = next;
			changed();
		}
	});
}

/** What makes a list of items another one. An item may have been disabled in place. */
const seenOf = (items: readonly any[] | null | undefined) => (items ?? []).flatMap((item) => [item, item?.disabled]);

const isSameList = (one: readonly any[] = [], other: readonly any[] = []) =>
	one.length === other.length && one.every((item, index) => Object.is(item, other[index]));

/** Whether two values are the same. A list written in the JSX is another array each time. */
const isSameValue = (one: any, other: any) =>
	Array.isArray(one) && Array.isArray(other) ? isSameList(one, other) : Object.is(one ?? null, other ?? null);

/** Whether an option written as a child says the same as before. */
export const isSameOption = (one: DeclaredOption, other: DeclaredOption | undefined) =>
	Object.is(one.value, other?.value) &&
	one.label === other?.label &&
	one.disabled === other?.disabled &&
	one.classes === other?.classes;

function checked(options: SelectOptions): SelectOptions {
	const { compareWith } = options;
	if (compareWith !== undefined && compareWith !== null && typeof compareWith !== 'function')
		throw new Error('`compareWith` must be a function.');
	return options;
}

/** The behaviour of the select over the props of React. One for each select, for as long as it lives. */
export class SelectBehaviour extends SelectCore {
	/** Element with the class `hub-select__control`. */
	element: HTMLElement | null = null;
	/** Part of the control that the list lines up with. */
	box: HTMLElement | null = null;
	input: HTMLInputElement | null = null;
	clear: HTMLElement | null = null;
	panel: SelectPanelCore | undefined;
	/** Where the panel is painted, while the list is open. */
	container: HTMLElement | null = null;
	/** Side the list opened to the last time. */
	side: DropdownPosition | null = null;

	#overlay: SelectPanelOverlayManager | null = null;
	#origin: HTMLElement | null = null;
	#painted: SelectOptions;
	/** What was seen of the last `items`, which may be changed in place before they come in another list. */
	#listed: readonly any[];
	#declared: readonly DeclaredOption[] = [];
	#isMounted = false;

	readonly dropdownId: string;
	readonly isOpen: QuietCell<boolean | undefined>;
	readonly bindLabel: QuietCell<string | undefined>;
	readonly bindValue: QuietCell<string | undefined>;
	readonly items: QuietCell<readonly any[]>;
	protected readonly _searchTerm: QuietCell<string | null>;

	/**
	 * @param options Props of the first paint. {@link receive} takes the rest.
	 * @param declared Options written as children of the select.
	 */
	constructor(
		private options: SelectOptions,
		private around: SelectSurroundings,
		declared: DeclaredOption[]
	) {
		super();
		const changed = () => this._markForCheck();
		this.#painted = checked(options);
		this.#listed = seenOf(options.items);
		this.dropdownId = `${around.id}-list`;
		this.bindLabel = cellOf<string | undefined>(undefined, changed);
		this.bindValue = cellOf<string | undefined>(undefined, changed);
		this.isOpen = cellOf<boolean | undefined>(options.isOpen ?? false, changed);
		this.items = cellOf(options.items ?? [], changed);
		this._searchTerm = cellOf<string | null>(null, changed);
		this.itemsList = new ItemsList(this, new DefaultSelectionModel());
		this._mergeGlobalConfig(around.config);
		/* An option that is given counts over the shared one even when it is empty. */
		if ('bindLabel' in options) this.bindLabel.put(options.bindLabel);
		if ('bindValue' in options) this.bindValue.put(options.bindValue);
		this._manualOpen = options.isOpen !== undefined;
		this._itemsAreUsed = options.items !== undefined;
		if (this._itemsAreUsed) this._setItems(this.items());
		else if (declared.length) this.declare(declared);
		this.writeValue(options.value);
	}

	get config(): SelectConfig {
		return this.around.config;
	}

	readonly addTag = () => this.options.addTag ?? false;
	readonly bufferAmount = () => this.options.bufferAmount ?? 4;
	readonly clearable = () => this.options.clearable ?? true;
	readonly clearSearchOnAdd = () => this.options.clearSearchOnAdd;
	readonly closeOnSelect = () => this.options.closeOnSelect ?? true;
	readonly compareWith = () => this.options.compareWith;
	readonly disabled = () => Boolean(this.options.readonly || this.options.disabled);
	readonly groupBy = () => this.options.groupBy;
	readonly groupValue = () => this.options.groupValue;
	readonly hideSelected = () => this.options.hideSelected ?? false;
	readonly loading = () => this.options.loading ?? false;
	readonly maxSelectedItems = () => this.options.maxSelectedItems;
	readonly minTermLength = () => this.options.minTermLength ?? 0;
	readonly multiple = () => this.options.multiple ?? false;
	readonly searchable = () => this.options.searchable ?? true;
	readonly searchFn = () => this.options.searchFn ?? null;
	readonly selectableGroup = () => this.options.selectableGroup ?? false;
	readonly selectableGroupAsModel = () => this.options.selectableGroupAsModel ?? true;
	readonly virtualScroll = () => this.options.virtualScroll;
	readonly typeahead = (): TypeaheadTarget | undefined => {
		const given = this.options.typeahead;
		if (!given) return undefined;
		if (typeof given === 'function') return { observed: true, next: given };
		return { observed: given.observed ?? true, next: (term) => given.next(term) };
	};

	readonly addEvent: Emitter<any> = { emit: (item) => this.options.onAdd?.(item) };
	readonly blurEvent: Emitter<any> = { emit: (event) => this.options.onBlur?.(event) };
	readonly changeEvent: Emitter<any> = { emit: (items) => this.options.onChange?.(items) };
	readonly clearEvent: Emitter = { emit: () => this.options.onClear?.() };
	readonly closeEvent: Emitter = { emit: () => this.options.onClose?.() };
	readonly focusEvent: Emitter<any> = { emit: (event) => this.options.onFocus?.(event) };
	readonly openEvent: Emitter = { emit: () => this.options.onOpen?.() };
	readonly removeEvent: Emitter<any> = { emit: (item) => this.options.onRemove?.(item) };
	readonly searchEvent: Emitter<{ term: string; items: any[] }> = { emit: (search) => this.options.onSearch?.(search) };
	readonly scroll: Emitter<{ start: number; end: number }> = { emit: (range) => this.options.onScroll?.(range) };
	readonly scrollToEnd: Emitter = { emit: () => this.options.onScrollToEnd?.() };

	readonly dropdownPanel = () => this.panel;
	protected readonly _console = {
		warn: (message: string) => {
			if (inDevelopment()) console.warn(`[react-hub-ui-forms] ${message.replace('[compareWith]', '`compareWith`')}`);
		}
	};
	protected override _onChange = (value: any) => this.options.onValueChange?.(value);
	protected override _onTouched = () => this.options.onTouched?.();

	/** Element the open list lines up with, which is as wide as it at least. */
	get origin(): HTMLElement | null {
		return this.#origin;
	}

	/** Overlay of the open list. */
	get overlayRef() {
		return this.#overlay?.overlayRef ?? null;
	}

	/** Does what an event asks for and paints, because the options change in place and do not tell. */
	hear(work: () => void): void {
		work();
		this._markForCheck();
	}

	/** Takes the props of a paint. What depends on them changes in {@link settle}, once they are on the page. */
	receive(options: SelectOptions, around: SelectSurroundings): void {
		const before = this.options;
		this.options = checked(options);
		this.around = around;
		if (options.bindLabel !== before.bindLabel) this.bindLabel.put(options.bindLabel);
		if (options.bindValue !== before.bindValue) this.bindValue.put(options.bindValue);
		if (options.isOpen !== before.isOpen) {
			this._manualOpen = options.isOpen !== undefined;
			this.isOpen.put(options.isOpen);
		}
	}

	/** Brings the list, the selection and the panel up to date with the props that have changed. */
	settle(): void {
		const before = this.#painted;
		const now = this.options;
		this.#painted = now;
		this._itemsAreUsed = now.items !== undefined;
		if (before.items !== now.items) {
			const seen = seenOf(now.items);
			if (!isSameList(this.#listed, seen)) {
				this.#declared = [];
				this.items.put(now.items ?? []);
				this._setItems(this.items());
				this._markForCheck();
			}
			this.#listed = seen;
		}
		if (Boolean(before.multiple) !== this.multiple()) this._adaptToMode();
		if (before.bindValue !== now.bindValue || before.compareWith !== now.compareWith)
			this._resyncSelectionFromWrittenValue();
		if (before.bindLabel !== now.bindLabel && this._itemsAreUsed) {
			this._setItems([...this.items()]);
			this._resyncSelectionFromWrittenValue();
		}
		if (before.groupBy !== now.groupBy) {
			this._setItems([...this.items()]);
			this._markForCheck();
		}
		if ('value' in now && !isSameValue(now.value, this._lastWrittenValue)) this.writeValue(now.value);
		if (Boolean(this.isOpen()) !== Boolean(this.container)) this._syncDropdownOverlay();
	}

	/** Takes the options written as children, when they have changed and there are no `items`. */
	declare(options: readonly DeclaredOption[]): void {
		if (this._itemsAreUsed) return;
		if (options.length === this.#declared.length && options.every((one, at) => isSameOption(one, this.#declared[at])))
			return;
		this.#declared = options;
		this._setDeclaredOptions(options);
	}

	/** Starts with the elements already on the page. */
	mount(): () => void {
		this.#isMounted = true;
		this.#overlay = new SelectPanelOverlayManager(() => this.around.overlays, this.element!);
		/* What is typed to search is not the value of any field, so nobody outside hears of it. */
		const { input } = this;
		const keepInside = (event: Event) => event.stopPropagation();
		input?.addEventListener('change', keepInside);
		return () => {
			input?.removeEventListener('change', keepInside);
			this.#isMounted = false;
			this._forgetLetters();
			this.#overlay?.destroy();
			this.#overlay = null;
			this.container = null;
		};
	}

	/** Gives its size and its place to a panel that has just been painted. */
	place(panel: HTMLElement): void {
		this.#overlay?.panelPainted(panel);
	}

	/** A promise of `addTag` may settle after the field has left the page, and then nobody is told. */
	override select(item: SelectEngineOption): void {
		if (this.#isMounted) super.select(item);
	}

	detectChanges(): void {
		this._markForCheck();
	}

	protected _markForCheck(): void {
		if (this.#isMounted) this.around.repaint();
	}

	#afterPaint: Array<() => void> = [];

	protected _afterPaint(then: () => void): void {
		this.#afterPaint.push(then);
		this._markForCheck();
	}

	/** Does what was waiting for a paint. */
	painted(): void {
		this.#afterPaint.splice(0).forEach((then) => then());
	}

	protected _inputElement(): HTMLElement | undefined {
		return this.input ?? undefined;
	}

	protected _clearElement(): HTMLElement | undefined {
		return this.clear ?? undefined;
	}

	protected _reflectOpenState(): void {
		this._markForCheck();
	}

	protected _reflectFocus(): void {
		this._markForCheck();
	}

	protected _syncDropdownOverlay(): void {
		const overlay = this.#overlay;
		if (!overlay) return;
		if (this.isOpen()) {
			this.#origin = this.options.dropdownAnchor?.(this.element!) ?? this.box ?? this.element!;
			overlay.open({
				appendTo: this.options.appendTo ?? this.config.appendTo ?? null,
				attach: (ref) => {
					this.container = ref.attach();
					this._markForCheck();
					return null;
				},
				origin: this.#origin,
				position: 'auto'
			});
		} else if (this.container) {
			overlay.close();
			this.container = null;
			this._markForCheck();
		}
	}
}
