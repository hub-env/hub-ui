import type { ItemsList, SelectListOptions } from '../items-list';
import type { SelectPanelCore } from '../select-panel/panel-core';
import type { SelectConfig } from '../services/select-config';
import { DropdownPosition, KeyCode, SelectEngineOption } from '../types/select-engine.types';
import { isDefined, isFunction, isObject, isPromise } from '../utils/value-utils';
import { createUnmatchedOptionValue, selectedItemsToModel, validateWriteValue } from './select-engine-model-value';

/** Pause after which the letters pressed on a select without search are looked for, in milliseconds. */
const KEY_PAUSE = 200;
/** Phase of the events that Angular repeats after hydration. Those of the browser stop at 3. */
const REPLAYED_PHASE = 101;
/** Pixels the pointer may move between press and release and still count as a click on the value. */
const VALUE_CLICK_TOLERANCE = 4;

/** Makes an option out of the text that was typed. It can take its time and answer with a promise. */
export type AddTagFn = (term: string) => any | Promise<any>;
/** Tells whether an option is the one of a value: the first is of the list and the second of the model. */
export type CompareWithFn = (a: any, b: any) => boolean;

/** A value that is read by calling it and written with `set`. */
export interface Cell<T> {
	(): T;
	set(value: T): void;
}

/** An option written as a child of the select, for when there are no `items`. */
export interface DeclaredOption {
	value: any;
	label?: string;
	classes?: string;
	disabled?: boolean;
}

/** Something that tells what has happened to whoever is listening. */
export interface Emitter<T = void> {
	emit(value: T): void;
}

/** Whoever searches the options outside of the select. While nobody listens to it, the select filters by itself. */
export interface TypeaheadTarget {
	readonly observed: boolean;
	next(term: string): void;
}

/**
 * Behaviour of the select: what a press, a key, a search or a written value do to the list, the
 * selection and the panel.
 *
 * It paints nothing and depends on no framework. Whoever extends it gives the options, the
 * elements of the page and the way to paint again.
 */
export abstract class SelectCore implements SelectListOptions {
	abstract readonly config: SelectConfig;
	abstract readonly dropdownId: string;

	abstract readonly addTag: () => boolean | AddTagFn;
	abstract readonly clearable: () => boolean;
	abstract readonly clearSearchOnAdd: () => boolean | undefined;
	abstract readonly closeOnSelect: () => boolean;
	abstract readonly compareWith: () => CompareWithFn | undefined;
	abstract readonly disabled: () => boolean;
	abstract readonly groupBy: SelectListOptions['groupBy'];
	abstract readonly groupValue: SelectListOptions['groupValue'];
	abstract readonly hideSelected: () => boolean;
	abstract readonly loading: () => boolean;
	abstract readonly maxSelectedItems: () => number | undefined;
	abstract readonly minTermLength: () => number;
	abstract readonly multiple: () => boolean;
	abstract readonly searchable: () => boolean;
	abstract readonly searchFn: SelectListOptions['searchFn'];
	abstract readonly selectableGroup: () => boolean;
	abstract readonly selectableGroupAsModel: () => boolean;
	abstract readonly typeahead: () => TypeaheadTarget | undefined;
	abstract readonly virtualScroll: () => boolean | undefined;

	abstract readonly bindLabel: Cell<string | undefined>;
	abstract readonly bindValue: Cell<string | undefined>;
	abstract readonly items: Cell<readonly any[]>;
	abstract readonly isOpen: Cell<boolean | undefined>;
	protected abstract readonly _searchTerm: Cell<string | null>;

	abstract readonly addEvent: Emitter<any>;
	abstract readonly blurEvent: Emitter<any>;
	abstract readonly changeEvent: Emitter<any>;
	abstract readonly clearEvent: Emitter;
	abstract readonly closeEvent: Emitter;
	abstract readonly focusEvent: Emitter<any>;
	abstract readonly openEvent: Emitter;
	abstract readonly removeEvent: Emitter<any>;
	abstract readonly searchEvent: Emitter<{ term: string; items: any[] }>;

	/** Panel with the options, while it is open. */
	abstract readonly dropdownPanel: () => SelectPanelCore | undefined;
	/** Tells whoever writes the form that something is wrong. */
	protected abstract readonly _console: { warn(message: string): void };

	/** Text box of the select. */
	protected abstract _inputElement(): HTMLElement | undefined;
	/** Button that empties the select, when it is painted. */
	protected abstract _clearElement(): HTMLElement | undefined;
	/** Puts the panel on the page, or takes it away, to match `isOpen`. */
	protected abstract _syncDropdownOverlay(): void;
	/** Marks the select as open or closed. */
	protected abstract _reflectOpenState(open: boolean): void;
	/** Marks the select as focused or not. */
	protected abstract _reflectFocus(focused: boolean): void;
	/** Asks to be painted soon. */
	protected abstract _markForCheck(): void;
	/** Paints right now. */
	abstract detectChanges(): void;
	/** Paints and does something that needs what has been painted, such as measuring it. */
	protected abstract _afterPaint(then: () => void): void;

	/** Options of the list, with what is filtered, marked and picked. */
	itemsList!: ItemsList;

	/** Options painted in the panel. They are fewer than those of the list when it scrolls virtually. */
	viewPortItems: SelectEngineOption[] = [];

	protected readonly _defaultLabel = 'label';

	private _isComposing = false;

	/** Whether the options come from `items`. While it is false, they are the ones declared as children. */
	protected _itemsAreUsed = false;

	/** Whether the owner decides when the list is open. */
	protected _manualOpen = false;

	private _pressedKeys: string[] = [];

	private _keyTimer: ReturnType<typeof setTimeout> | undefined;

	private _primitive: any;

	/** Last value written via `writeValue` or emitted via `_updateNgModel`; re-applied when mode/bindings change. */
	protected _lastWrittenValue: any | any[] = null;

	private _focused = false;

	/** Where the pointer went down on a selected value that can be highlighted, until its click arrives. */
	private _valuePress: { x: number; y: number } | null = null;

	/**
	 * Whether the panel only paints the rows in view.
	 *
	 * @returns The option of this select, or the opposite of the global `disableVirtualScroll`.
	 */
	dropdownVirtualScroll(): boolean {
		const value = this.virtualScroll();
		return isDefined(value) ? value : this.isVirtualScrollDisabled(this.config);
	}

	/**
	 * Whether the search text goes away when an option is picked.
	 *
	 * @returns The option of this select, the global one, or whether the list closes when picking.
	 */
	clearSearchOnAddValue(): boolean {
		return this.clearSearchOnAdd() ?? this.config.clearSearchOnAdd ?? this.closeOnSelect();
	}

	/**
	 * Whether pressing a picked option removes it.
	 *
	 * @returns The global option, or whether several can be picked.
	 */
	deselectOnClickValue(): boolean {
		return this.config.deselectOnClick ?? this.multiple();
	}

	/**
	 * Whether the search text is long enough to look for it.
	 *
	 * @returns The trimmed text or the result of comparing its length.
	 */
	private _validTerm() {
		const term = this._searchTerm()?.trim();
		return term && term.length >= this.minTermLength();
	}

	/**
	 * Gets whether the component currently owns focus.
	 *
	 * @returns The focused.
	 *
	 * @since 20.4.2
	 */
	get focused() {
		return this._focused;
	}

	/**
	 * Gets whether search filtering or text composition is active.
	 *
	 * @returns The filtered.
	 *
	 * @since 3.0.0
	 */
	get filtered() {
		return (!!this.searchTerm && this.searchable()) || this._isComposing;
	}

	/**
	 * Gets the search term.
	 *
	 * @returns The search term.
	 *
	 * @since 20.4.2
	 */
	get searchTerm() {
		return this._searchTerm();
	}

	/**
	 * Gets the selected items.
	 *
	 * @returns The selected items.
	 *
	 * @since 3.0.0
	 */
	get selectedItems(): SelectEngineOption[] {
		return this.itemsList.selectedItems;
	}

	/**
	 * Gets the selected values.
	 *
	 * @returns The selected values.
	 *
	 * @since 3.0.0
	 */
	get selectedValues() {
		return this.selectedItems.map((x) => x.value);
	}

	/**
	 * Determines whether the component has selected values.
	 *
	 * @returns Whether has value.
	 *
	 * @since 3.0.0
	 */
	get hasValue() {
		return this.selectedItems.length > 0;
	}

	/**
	 * Gets the current panel position.
	 *
	 * @returns The current panel position.
	 *
	 * @since 3.0.0
	 */
	get currentPanelPosition(): DropdownPosition | undefined {
		if (this.dropdownPanel()) {
			return this.dropdownPanel()!.currentPosition;
		}
		return undefined;
	}

	/**
	 * Determines whether the add-tag option should be displayed.
	 *
	 * @returns Whether show add tag.
	 *
	 * @since 3.0.0
	 */
	get showAddTag() {
		if (!this._validTerm()) {
			return false;
		}

		const term = (this.searchTerm ?? '').toLowerCase().trim();
		return (
			this.addTag() &&
			!this.itemsList.filteredItems.some((x) => x.label?.toLowerCase() === term) &&
			((!this.hideSelected() && this.isOpen()) || !this.selectedItems.some((x) => x.label?.toLowerCase() === term)) &&
			!this.loading()
		);
	}

	/** Removes a picked value. The label templates receive it as `clear`. */
	clearItem = (item: any) => {
		const option = this.selectedItems.find((x) => x.value === item);
		if (option) {
			this.unselect(option);
		}
	};

	/**
	 * Routes a keyboard event to the handler of the right interaction.
	 *
	 * @param $event - The DOM event to process.
	 *
	 * @since 3.0.0
	 */
	handleKeyDown($event: KeyboardEvent) {
		const keyName = $event.key;
		if (Object.values(KeyCode).includes(keyName as KeyCode)) {
			this.handleKeyCode($event);
		} else if (keyName && keyName.length === 1) {
			this._onLetter(keyName.toLocaleLowerCase());
		}
	}

	/**
	 * Handles navigation and selection key codes.
	 *
	 * @param $event - The DOM event to process.
	 *
	 * @since 3.1.1
	 */
	handleKeyCode($event: KeyboardEvent) {
		const target = $event.target;

		const clearButton = this._clearElement();
		if (clearButton && clearButton === target) {
			this.handleKeyCodeClear($event);
		} else {
			this.handleKeyCodeInput($event);
		}
	}

	/**
	 * Handles keyboard interaction originating from the search input.
	 *
	 * @param $event - The DOM event to process.
	 *
	 * @since 11.1.2
	 */
	handleKeyCodeInput($event: KeyboardEvent) {
		switch ($event.key) {
			case KeyCode.ArrowDown:
				this._handleArrowDown($event);
				break;
			case KeyCode.ArrowUp:
				this._handleArrowUp($event);
				break;
			case KeyCode.Space:
				this._handleSpace($event);
				break;
			case KeyCode.Enter:
				this._handleEnter($event);
				break;
			case KeyCode.Tab:
				this._handleTab($event);
				break;
			case KeyCode.Esc:
				// Only consume Escape when it closes the dropdown so parent overlays/dialogs can still handle Escape when already closed
				if (!this.isOpen() || this._manualOpen) {
					return;
				}
				this.close();
				$event.preventDefault();
				break;
			case KeyCode.Backspace:
				this._handleBackspace();
				break;
		}
	}

	/**
	 * Handles keyboard interaction on the clear control.
	 *
	 * @param $event - The DOM event to process.
	 *
	 * @since 11.1.2
	 */
	handleKeyCodeClear($event: KeyboardEvent) {
		switch ($event.key) {
			case KeyCode.Enter:
			case KeyCode.Space:
				this.handleClearClick();
				$event.preventDefault();
				break;
		}
	}

	/**
	 * Handles keyboard removal of a selected value.
	 *
	 * @param $event - The DOM event to process.
	 * @param item - The option to process.
	 *
	 * @since 23.3.0
	 */
	handleRemoveKeydown($event: KeyboardEvent, item: SelectEngineOption) {
		if (item.disabled) {
			return;
		}
		if ($event.key === KeyCode.Enter || $event.key === KeyCode.Space) {
			$event.preventDefault();
			$event.stopPropagation();
			this.unselect(item);
		}
	}

	/**
	 * Handles pointer interaction within the select container.
	 *
	 * @param $event - The DOM event to process.
	 *
	 * @since 3.0.0
	 */
	handleMousedown($event: MouseEvent): void {
		this._valuePress = null;
		if (this.disabled()) {
			return;
		}

		const target = $event.target as HTMLElement;

		// Allow highlighting/copying the selected label when search is disabled.
		// Skipping preventDefault lets the browser start a text selection, so the toggle
		// waits for handleValueClick, which can tell a click from a drag.
		// See https://github.com/ng-select/ng-select/issues/2669
		const onSelectedValue = !!target.closest?.('.hub-select__value');
		const onValueIcon =
			target.classList.contains('hub-select__value-remove') || !!target.closest?.('.hub-select__value-remove');
		if (!this.searchable() && onSelectedValue && !onValueIcon) {
			if (!this._focused) {
				this.focus();
			}
			this._valuePress = { x: $event.clientX, y: $event.clientY };
			return;
		}

		// `preventDefault` throws on an event that the browser has already finished with (#2549).
		if (target.tagName !== 'INPUT' && $event.eventPhase !== REPLAYED_PHASE) {
			$event.preventDefault();
		}

		if (target.classList.contains('hub-select__clear')) {
			// Don't handle clear on mousedown - let click event handle it
			return;
		}

		if (target.classList.contains('hub-select__arrow-wrapper')) {
			this.handleArrowClick();
			return;
		}

		if (target.classList.contains('hub-select__value-remove')) {
			return;
		}

		if (!this._focused) {
			this.focus();
		}

		if (this.searchable()) {
			this.open();
		} else {
			this.toggle();
		}
	}

	/**
	 * Toggles the dropdown when a selected value is clicked and search is disabled.
	 * A drag, a double click and a shift click select text, so they leave the dropdown as it is.
	 *
	 * @param $event - The DOM event to process.
	 *
	 * @since 22.53.1
	 */
	handleValueClick($event: MouseEvent): void {
		const press = this._valuePress;
		this._valuePress = null;
		if (!press || this.disabled() || $event.detail > 1 || $event.shiftKey) {
			return;
		}

		const moved = Math.hypot($event.clientX - press.x, $event.clientY - press.y);
		if (moved > VALUE_CLICK_TOLERANCE) {
			return;
		}

		// The browser moves focus off the search input after an unprevented mousedown.
		this.focus();
		this.toggle();
	}

	/**
	 * Toggles the dropdown from the arrow control.
	 *
	 * @since 3.0.0
	 */
	handleArrowClick() {
		if (this.isOpen()) {
			this.close();
		} else {
			this.open();
		}
	}

	/**
	 * Clears the model from a pointer interaction.
	 *
	 * @param _event - The DOM event to process.
	 *
	 * @since 3.0.0
	 */
	handleClearClick(_event?: MouseEvent) {
		if (this.hasValue) {
			this.itemsList.clearSelected(true);
			this._updateNgModel();
		}
		this._clearSearch();
		this.focus();
		this.clearEvent.emit();

		this._onSelectionChanged();
	}

	/**
	 * Clears the selected model values and resets the search state.
	 *
	 * @since 3.0.0
	 */
	clearModel() {
		if (!this.clearable()) {
			return;
		}
		this.itemsList.clearSelected(false);
		this._updateNgModel();
	}

	/**
	 * Writes a ControlValueAccessor model value into the component.
	 *
	 * @param value - The value to process.
	 *
	 * @since 3.0.0
	 */
	writeValue(value: any | any[]): void {
		this._lastWrittenValue = value;
		this.itemsList.clearSelected(false);
		this._handleWriteValue(value);
		this._markForCheck();
	}

	/**
	 * Toggles the dropdown panel.
	 *
	 * @since 3.0.0
	 */
	toggle() {
		if (!this.isOpen()) {
			this.open();
		} else {
			this.close();
		}
	}

	/**
	 * Opens the select dropdown panel
	 *
	 * @since 3.0.0
	 */
	open() {
		if (this.disabled() || this.isOpen() || this._manualOpen) {
			return;
		}

		if (!this.typeahead()?.observed && !this.addTag() && this.itemsList.noItemsToSelect) {
			return;
		}
		this.isOpen.set(true);
		this._reflectOpenState(true);
		this.itemsList.markSelectedOrDefault(true);
		this.openEvent.emit();
		if (!this.searchTerm) {
			this.focus();
		}
		// Attach right away: consumers expect the panel to be in the DOM when open() returns
		this._syncDropdownOverlay();
		this.detectChanges();
	}

	/**
	 * Closes the select dropdown panel
	 *
	 * @since 3.0.0
	 */
	close() {
		if (!this.isOpen() || this._manualOpen) {
			return;
		}
		this.isOpen.set(false);
		this._reflectOpenState(false);
		this._isComposing = false;
		this._clearSearch();
		this.itemsList.unmarkItem();
		this._onTouched();
		this.closeEvent.emit();
		// Detach right away: the panel must leave the DOM without waiting for the next paint (#2765)
		this._syncDropdownOverlay();
		this.detectChanges();
	}

	/**
	 * Selects or unselects an option based on its current state.
	 *
	 * @param item - The option to process.
	 *
	 * @since 3.0.0
	 */
	toggleItem(item: SelectEngineOption) {
		if (!item || item.disabled || this.disabled()) {
			return;
		}

		if (this.deselectOnClickValue() && item.selected) {
			this.unselect(item);
		} else {
			this.select(item);
		}
	}

	/**
	 * Selects an option according to the active selection mode.
	 *
	 * @param item - The option to process.
	 *
	 * @since 3.0.0
	 */
	select(item: SelectEngineOption) {
		if (!item.selected) {
			this.itemsList.select(item);
			if (this.clearSearchOnAddValue()) {
				this._clearSearch();
			}

			this._updateNgModel();
			if (this.multiple()) {
				this.addEvent.emit(item.value);
			}
		}

		if (this.closeOnSelect() || this.itemsList.noItemsToSelect) {
			this.close();
		}

		this._onSelectionChanged();
	}

	/**
	 * Focuses the select element
	 *
	 * @since 3.0.0
	 */
	focus() {
		this._inputElement()?.focus();
	}

	/**
	 * Blurs the select element
	 *
	 * @since 3.0.0
	 */
	blur() {
		this._inputElement()?.blur();
	}

	/**
	 * Removes an option from the current selection.
	 *
	 * @param item - The option to process.
	 *
	 * @since 3.0.0
	 */
	unselect(item: SelectEngineOption) {
		if (!item || this.disabled() || item.disabled) {
			return;
		}

		this.itemsList.unselect(item);
		this.focus();
		this._updateNgModel();
		this.removeEvent.emit(item.value);
		this._onSelectionChanged();
	}

	/**
	 * Creates and selects an option from the current search term.
	 *
	 * @since 3.0.0
	 */
	selectTag() {
		let tag;
		if (isFunction(this.addTag())) {
			tag = (<AddTagFn>this.addTag())(this.searchTerm!);
		} else {
			tag = this._primitive ? this.searchTerm : { [String(this.bindLabel())]: this.searchTerm };
		}

		// Read once, up front: the panel may close before the promise resolves, and whether the
		// created item joins the list is decided by the state the user acted in.
		const wasOpen = this.isOpen();
		const handleTag = (item: any) =>
			this.typeahead()?.observed || !wasOpen ? this.itemsList.mapItem(item, null) : this.itemsList.addItem(item);
		if (isPromise(tag)) {
			// Close now, as the synchronous branch does: an `addTag` that opens a dialog must not
			// leave the panel hanging over it until the promise resolves.
			if (this.closeOnSelect()) {
				this.close();
			}

			// Same guard as the synchronous branch: resolving with nothing means "nothing to add".
			tag.then((item) => {
				if (item) {
					this.select(handleTag(item));
				}
			}).catch(() => {});
		} else if (tag) {
			this.select(handleTag(tag));
		}
	}

	/**
	 * Determines whether the clear control should be displayed.
	 *
	 * @since 3.0.0
	 */
	showClear() {
		return this.clearable() && (this.hasValue || this.searchTerm) && !this.disabled();
	}

	/**
	 * Moves keyboard focus to the clear control.
	 *
	 * @since 11.1.2
	 */
	focusOnClear() {
		this.blur();
		this._clearElement()?.focus();
	}

	/** Key of a painted option: its place in the list. */
	trackByOption = (index: number, _item: SelectEngineOption) => {
		// Track by position: options are re-created on every items change, so identity tracking
		// would replace the option DOM between mousedown and click (#2551).
		return index;
	};

	/**
	 * Determines whether the empty-results message should be displayed.
	 *
	 * @since 3.0.0
	 */
	showNoItemsFound() {
		const empty = this.itemsList.filteredItems.length === 0;
		return (
			((empty && !this.typeahead()?.observed && !this.loading()) ||
				(empty && this.typeahead()?.observed && this._validTerm() && !this.loading())) &&
			!this.showAddTag
		);
	}

	/**
	 * Determines whether the type-to-search prompt should be displayed.
	 *
	 * @since 3.0.0
	 */
	showTypeToSearch() {
		const empty = this.itemsList.filteredItems.length === 0;
		return empty && this.typeahead()?.observed && !this._validTerm() && !this.loading();
	}

	/**
	 * Marks the start of an input method editor composition.
	 *
	 * @since 3.0.5
	 */
	onCompositionStart() {
		this._isComposing = true;
	}

	/**
	 * Finishes input method editor composition and applies the search term.
	 *
	 * @since 3.0.5
	 */
	onCompositionEnd() {
		this._isComposing = false;
	}

	/**
	 * Filters the available options using the current search configuration.
	 *
	 * @param term - The term.
	 *
	 * @since 3.0.0
	 */
	filter(term: string) {
		this._searchTerm.set(term);
		if (this.typeahead()?.observed && (this._validTerm() || this.minTermLength() === 0)) {
			this.typeahead()?.next(term);
		}

		if (!this.typeahead()?.observed) {
			this.itemsList.filter(term);
			if (this.isOpen()) {
				this.itemsList.markSelectedOrDefault(true);
			}
		}

		this.searchEvent.emit({ term, items: this.itemsList.filteredItems.map((x) => x.value) });
		this.open();
	}

	/**
	 * Handles focus entering the search input.
	 *
	 * @param $event - The DOM event to process.
	 *
	 * @since 3.0.0
	 */
	onInputFocus($event: FocusEvent) {
		if (this._focused) {
			return;
		}

		this._reflectFocus(true);
		this.focusEvent.emit($event);
		this._focused = true;
	}

	/**
	 * Handles focus leaving the search input.
	 *
	 * @param $event - The DOM event to process.
	 *
	 * @since 3.0.0
	 */
	onInputBlur($event: FocusEvent) {
		this._reflectFocus(false);
		this.blurEvent.emit($event);
		if (!this.isOpen() && !this.disabled()) {
			this._onTouched();
		}
		this._focused = false;
	}

	/**
	 * Marks an option when pointer interaction hovers it.
	 *
	 * @param item - The option to process.
	 *
	 * @since 3.0.0
	 */
	onItemHover(item: SelectEngineOption) {
		if (item.disabled) {
			return;
		}
		this.itemsList.markItem(item);
	}

	protected _onChange = (_: any) => {};

	protected _onTouched = () => {};

	/**
	 * Re-applies the last written value against the current mode and bindings.
	 *
	 * @since 24.0.5
	 */
	protected _resyncSelectionFromWrittenValue() {
		this.itemsList.clearSelected(false);
		this._handleWriteValue(this._lastWrittenValue);
		this._markForCheck();
	}

	/**
	 * Re-applies the last written value after changing between picking one and picking several.
	 *
	 * @since 24.0.5
	 */
	protected _adaptToMode() {
		const written = this._lastWrittenValue;
		this._resyncSelectionFromWrittenValue();
		const hadValue = isDefined(written) && !(Array.isArray(written) && written.length === 0);
		if (hadValue && !this.hasValue) {
			// The retained value cannot be represented in the new mode; emit the cleared value
			// so the form model and the UI stay in sync
			this._updateNgModel();
		}
	}

	/**
	 * Makes the list out of the options written as children of the select.
	 *
	 * @param options - The options, in the order they are written.
	 *
	 * @since 3.0.0
	 */
	protected _setDeclaredOptions(options: readonly DeclaredOption[]) {
		this.bindLabel.set(this._defaultLabel);
		const items = options.map((option) => ({
			$ngOptionValue: option.value,
			$ngOptionLabel: option.label,
			$ngOptionClasses: option.classes,
			disabled: option.disabled
		}));
		this.items.set(items);
		this.itemsList.setItems(items);
		if (this.hasValue) {
			this.itemsList.mapSelectedItems();
		}
		this.detectChanges();

		// All are found before changing any, because the label takes part in the search.
		const found = options.map((option) => ({ option, item: this.itemsList.findItem(option.value) }));
		for (const { option, item } of found) {
			if (item) {
				item.disabled = option.disabled;
				item.label = option.label || item.label;
				item.classes = option.classes;
			}
		}
	}

	/**
	 * Maps the bound items collection into the internal option list.
	 *
	 * @param items - The options to process.
	 *
	 * @since 3.0.0
	 */
	protected _setItems(items: readonly any[]) {
		const firstItem = items[0];
		this.bindLabel.set(this.bindLabel() || this._defaultLabel);
		this._primitive = isDefined(firstItem)
			? !isObject(firstItem)
			: this._primitive || this.bindLabel() === this._defaultLabel;
		this.itemsList.setItems(items);
		if (items.length > 0 && this.hasValue) {
			this.itemsList.mapSelectedItems();
		}
		if (this.isOpen() && isDefined(this.searchTerm) && !this.typeahead()?.observed) {
			this.itemsList.filter(this.searchTerm);
		}
		if (this.typeahead()?.observed || this.isOpen()) {
			this.itemsList.markSelectedOrDefault(true);
		}
	}

	/**
	 * Maps a valid external model value into selected options.
	 *
	 * @param value - The form value.
	 *
	 * @since 3.0.0
	 */
	private _handleWriteValue(value: any | any[]) {
		const validation = validateWriteValue(value, {
			bindValue: this.bindValue(),
			compareWith: this.compareWith(),
			multiple: this.multiple()
		});
		if (!validation.valid) {
			if (validation.warning) {
				this._console.warn(validation.warning);
			}
			return;
		}

		const select = (val: any) => {
			let item = this.itemsList.findItem(val);
			if (item) {
				this.itemsList.select(item);
			} else {
				item = createUnmatchedOptionValue(val, this.bindLabel() || this._defaultLabel, this.bindValue());
				this.itemsList.select(this.itemsList.mapItem(item, null));
			}
		};

		if (this.multiple()) {
			(<any[]>value).forEach((item) => select(item));
		} else {
			select(value);
		}
	}

	/**
	 * Adds a letter to the ones being typed and looks for them after a short pause. A searchable
	 * select leaves the letters to its text box.
	 *
	 * @param letter - The letter, in lower case.
	 */
	private _onLetter(letter: string) {
		if (this.searchable()) {
			return;
		}
		this._pressedKeys.push(letter);
		clearTimeout(this._keyTimer);
		this._keyTimer = setTimeout(() => {
			const item = this.itemsList.findByLabel(this._pressedKeys.join(''));
			if (item) {
				if (this.isOpen()) {
					if (!item.disabled) {
						this.itemsList.markItem(item);
						this._scrollToMarked();
						// Nothing else tells that there is something to paint: this runs from a timer
						this._markForCheck();
					}
				} else {
					this.select(item);
				}
			}
			this._pressedKeys = [];
		}, KEY_PAUSE);
	}

	/** Forgets the letters that were waiting for their pause. For when the select goes away. */
	protected _forgetLetters() {
		clearTimeout(this._keyTimer);
		this._pressedKeys = [];
	}

	/**
	 * Builds and emits the current ControlValueAccessor model value.
	 *
	 * @since 3.0.0
	 */
	protected _updateNgModel() {
		const model = selectedItemsToModel(
			this.selectedItems,
			{
				bindValue: this.bindValue(),
				groupBy: this.groupBy(),
				hasGroupValue: !!this.groupValue()
			},
			(value, key) => this.itemsList.resolveNested(value, key)
		);

		const selected = this.selectedItems.map((x) => x.value);
		if (this.multiple()) {
			this._lastWrittenValue = model;
			this._onChange(model);
			this.changeEvent.emit(selected);
		} else {
			const single = isDefined(model[0]) ? model[0] : null;
			this._lastWrittenValue = single;
			this._onChange(single);
			this.changeEvent.emit(selected[0]);
		}

		// The only notice of the selection methods (select, unselect, clearModel, clearItem)
		// when they are called from outside an event of the select
		this._markForCheck();
	}

	/**
	 * Clears the current search term when configuration permits it.
	 *
	 * @since 3.0.0
	 */
	private _clearSearch() {
		if (!this.searchTerm) {
			return;
		}

		this._changeSearch(null);
		this.itemsList.resetFilteredItems();
	}

	/**
	 * Updates the search term and emits the search event.
	 *
	 * @param searchTerm - The search term.
	 *
	 * @since 3.0.6
	 */
	private _changeSearch(searchTerm: string | null) {
		this._searchTerm.set(searchTerm);
	}

	/**
	 * Scrolls the dropdown to the currently marked option.
	 *
	 * @since 3.0.0
	 */
	private _scrollToMarked() {
		if (!this.isOpen() || !this.dropdownPanel()) {
			return;
		}
		this.dropdownPanel()!.scrollTo(this.itemsList.markedItem);
	}

	/**
	 * Scrolls the dropdown to the add-tag option.
	 *
	 * @since 3.0.0
	 */
	private _scrollToTag() {
		if (!this.isOpen() || !this.dropdownPanel()) {
			return;
		}
		this.dropdownPanel()!.scrollToTag();
	}

	/**
	 * Synchronizes search and close behavior after selection changes.
	 *
	 * @since 3.0.0
	 */
	private _onSelectionChanged() {
		if (this.isOpen() && this.deselectOnClickValue()) {
			// Make sure items are rendered.
			this._afterPaint(() => this.dropdownPanel()?.adjustPosition());
		}
	}

	/**
	 * Handles Tab selection, clear-control focus, and close behavior.
	 *
	 * @param $event - The DOM event to process.
	 *
	 * @since 3.0.0
	 */
	private _handleTab($event: KeyboardEvent) {
		if (this.isOpen() === false) {
			if (this.showClear() && !$event.shiftKey && this.config.tabFocusOnClear) {
				this.focusOnClear();
				$event.preventDefault();
			} else if (!this.addTag()) {
				return;
			}
		}

		this.close();
	}

	/**
	 * Handles Enter selection and dropdown opening.
	 *
	 * @param $event - The DOM event to process.
	 *
	 * @since 3.0.0
	 */
	private _handleEnter($event: KeyboardEvent) {
		if (this.isOpen() || this._manualOpen) {
			if (this.itemsList.markedItem) {
				this.toggleItem(this.itemsList.markedItem);
			} else if (this.showAddTag) {
				this.selectTag();
			}
		} else if (this.config.openOnEnter) {
			this.open();
		} else {
			return;
		}

		$event.preventDefault();
	}

	/**
	 * Handles Space selection and dropdown opening.
	 *
	 * @param $event - The DOM event to process.
	 *
	 * @since 3.0.0
	 */
	private _handleSpace($event: KeyboardEvent) {
		if (this.isOpen() || this._manualOpen) {
			return;
		}
		this.open();
		$event.preventDefault();
	}

	/**
	 * Moves the marked option down or opens the dropdown.
	 *
	 * @param $event - The DOM event to process.
	 *
	 * @since 3.0.0
	 */
	private _handleArrowDown($event: KeyboardEvent) {
		if (this._nextItemIsTag(+1)) {
			this.itemsList.unmarkItem();
			this._scrollToTag();
		} else {
			this.itemsList.markNextItem();
			this._scrollToMarked();
		}
		this.open();
		$event.preventDefault();
	}

	/**
	 * Moves the marked option up or opens the dropdown.
	 *
	 * @param $event - The DOM event to process.
	 *
	 * @since 3.0.0
	 */
	private _handleArrowUp($event: KeyboardEvent) {
		if (!this.isOpen()) {
			return;
		}

		if (this._nextItemIsTag(-1)) {
			this.itemsList.unmarkItem();
			this._scrollToTag();
		} else {
			this.itemsList.markPreviousItem();
			this._scrollToMarked();
		}
		$event.preventDefault();
	}

	/**
	 * Determines whether the next keyboard target is the add-tag option.
	 *
	 * @param nextStep - The next step.
	 * @returns Whether next item is tag.
	 *
	 * @since 3.0.0
	 */
	private _nextItemIsTag(nextStep: number): boolean {
		const nextIndex = this.itemsList.markedIndex + nextStep;
		return !!(
			this.addTag() &&
			this.searchTerm &&
			this.itemsList.markedItem &&
			(nextIndex < 0 || nextIndex === this.itemsList.filteredItems.length)
		);
	}

	/**
	 * Removes the last selected value when Backspace clearing is enabled.
	 *
	 * @since 3.0.0
	 */
	private _handleBackspace() {
		if (this.searchTerm || !this.clearable() || !this.hasValue) {
			return;
		}

		if (this.multiple()) {
			const last = this.itemsList.lastSelectedItem;
			if (last) {
				this.unselect(last);
			}
		} else {
			this.clearModel();
		}
	}

	/**
	 * Applies configured global defaults that were not set locally.
	 *
	 * @param config - The options of every select.
	 *
	 * @since 3.0.0
	 */
	protected _mergeGlobalConfig(config: SelectConfig) {
		this.bindValue.set(this.bindValue() || config.bindValue);
		this.bindLabel.set(this.bindLabel() || config.bindLabel || this._defaultLabel);
	}

	/**
	 * Gets disableVirtualScroll value from input or from config
	 *
	 *  @param config Options of every select
	 *
	 *  @returns `true` if disableVirtualScroll is enabled, `false` otherwise
	 *
	 * @since 14.7.0
	 */
	private isVirtualScrollDisabled(config: SelectConfig) {
		return isDefined(config.disableVirtualScroll) ? !config.disableVirtualScroll : false;
	}
}
