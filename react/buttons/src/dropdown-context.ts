import { createContext } from 'react';

/** What a dropdown offers to what is inside its panel. */
export interface DropdownContext {
	/** Whether choosing an item closes the dropdown. */
	readonly closeOnSelect: boolean;
	/** Closes the dropdown. */
	close(): void;
}

/**
 * Context for panels of your own that need to reach their dropdown. The components of this
 * package do not read it, and {@link useHubDropdown} does not fill it.
 */
export const DROPDOWN_CONTEXT = createContext<DropdownContext | null>(null);
