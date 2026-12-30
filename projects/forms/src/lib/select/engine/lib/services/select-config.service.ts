import { Injectable } from '@angular/core';
import { selectConfigDefaults } from './select-config';

/**
 * Configuration provider for the NgSelect component. You can inject this service and provide application wide configuration.
 *
 * @since 3.0.0
 */
@Injectable({ providedIn: 'root' })
export class HubSelectConfig {
	/** Placeholder text. */
	placeholder?: string;
	/** Set placeholder visible even when an item is selected. */
	fixedPlaceholder = selectConfigDefaults.fixedPlaceholder;
	/** Set custom text when filter returns empty result. */
	notFoundText = selectConfigDefaults.notFoundText;
	/** Set custom text when using Typeahead. */
	typeToSearchText = selectConfigDefaults.typeToSearchText;
	/** Set custom text when using tagging. */
	addTagText = selectConfigDefaults.addTagText;
	/** Set custom text when loading items. */
	loadingText = selectConfigDefaults.loadingText;
	/** Set custom text for clear all icon title. */
	clearAllText = selectConfigDefaults.clearAllText;
	/** Set custom text prefixed to the option label in the aria-label of the remove icon on selected values (multiple mode). */
	removeText = selectConfigDefaults.removeText;
	/** Set custom aria-label for the dropdown options list. */
	ariaLabelDropdown = selectConfigDefaults.ariaLabelDropdown;
	/** Disable virtual scroll for the dropdown panel. */
	disableVirtualScroll = selectConfigDefaults.disableVirtualScroll;
	/** Open dropdown using enter. */
	openOnEnter = selectConfigDefaults.openOnEnter;
	/** Append the dropdown overlay of every select to any element using a css selector. Painting and positioning are unaffected; the target determines DOM containment (ancestor-scoped styles, focus enclosure). */
	appendTo?: string;
	/** Object property to use for selected model. By default binds to whole object. */
	bindValue?: string;
	/** Object property to use for label. */
	bindLabel?: string;
	/** @deprecated Has no effect: the Material appearances were removed along with the unused themes. */
	appearance = selectConfigDefaults.appearance;
	/** Clears search input when item is selected. */
	clearSearchOnAdd?: boolean;
	/** Deselects a selected item when it is clicked in the dropdown. */
	deselectOnClick?: boolean;
	/** Control tab navigation behavior for the clear button. */
	tabFocusOnClear = selectConfigDefaults.tabFocusOnClear;
	/**
	 * Controls which DOM event is used to detect outside clicks for closing the dropdown.
	 * Defaults to 'click'. Set to 'mousedown' to handle early outside interactions
	 * (useful when backdrops load on click and would otherwise close the dropdown).
	 */
	outsideClickEvent: 'click' | 'mousedown' = selectConfigDefaults.outsideClickEvent;
	/** Close the dropdown when the page or an ancestor container scrolls. */
	closeOnScroll = selectConfigDefaults.closeOnScroll;
}
