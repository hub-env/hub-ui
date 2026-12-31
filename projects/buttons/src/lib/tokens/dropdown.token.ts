import { InjectionToken, Signal } from '@angular/core';

/**
 * What a dropdown offers to the content of its panel. {@link HubDropdownDirective} provides it to the
 * template it opens, so a component of yours inside can close the dropdown without it being passed down.
 * The dropdown components of the library do not need it: the directive listens for the click itself.
 */
export interface DropdownContext {
	/** Whether clicking an item should close the dropdown. */
	readonly closeOnSelect: Signal<boolean>;
	/** Imperatively close the dropdown. */
	close(): void;
}

/** Injection token for DropdownContext. */
export const DROPDOWN_CONTEXT = new InjectionToken<DropdownContext>('HubDropdownContext');
