/** Texts and behaviour that every select shares unless it says otherwise. */
export interface SelectConfig {
	/** Placeholder text. */
	placeholder?: string;
	/** Set placeholder visible even when an item is selected. */
	fixedPlaceholder: boolean;
	/** Set custom text when filter returns empty result. */
	notFoundText: string;
	/** Set custom text when using Typeahead. */
	typeToSearchText: string;
	/** Set custom text when using tagging. */
	addTagText: string;
	/** Set custom text when loading items. */
	loadingText: string;
	/** Set custom text for clear all icon title. */
	clearAllText: string;
	/** Set custom text prefixed to the option label in the aria-label of the remove icon on selected values (multiple mode). */
	removeText: string;
	/** Set custom aria-label for the dropdown options list. */
	ariaLabelDropdown: string;
	/** Disable virtual scroll for the dropdown panel. */
	disableVirtualScroll: boolean;
	/** Open dropdown using enter. */
	openOnEnter: boolean;
	/** Append the dropdown overlay of every select to any element using a css selector. Painting and positioning are unaffected; the target determines DOM containment (ancestor-scoped styles, focus enclosure). */
	appendTo?: string;
	/** Object property to use for selected model. By default binds to whole object. */
	bindValue?: string;
	/** Object property to use for label. */
	bindLabel?: string;
	/** @deprecated Has no effect: the Material appearances were removed along with the unused themes. */
	appearance: string;
	/** Clears search input when item is selected. */
	clearSearchOnAdd?: boolean;
	/** Deselects a selected item when it is clicked in the dropdown. */
	deselectOnClick?: boolean;
	/** Control tab navigation behavior for the clear button. */
	tabFocusOnClear: boolean;
	/**
	 * Controls which DOM event is used to detect outside clicks for closing the dropdown.
	 * Defaults to 'click'. Set to 'mousedown' to handle early outside interactions
	 * (useful when backdrops load on click and would otherwise close the dropdown).
	 */
	outsideClickEvent: 'click' | 'mousedown';
	/** Close the dropdown when the page or an ancestor container scrolls. */
	closeOnScroll: boolean;
}

/** What a select does when nobody has changed the options shared by all of them. */
export const selectConfigDefaults: SelectConfig = {
	fixedPlaceholder: true,
	notFoundText: 'No items found',
	typeToSearchText: 'Type to search',
	addTagText: 'Add item',
	loadingText: 'Loading...',
	clearAllText: 'Clear all',
	removeText: 'Remove',
	ariaLabelDropdown: 'Options List',
	disableVirtualScroll: true,
	openOnEnter: true,
	appearance: 'underline',
	tabFocusOnClear: true,
	outsideClickEvent: 'click',
	closeOnScroll: false
};
