import { createContext } from 'react';

/** What a dropdown offers to what is inside its panel. */
export interface DropdownContext {
	/** Whether choosing an item closes the dropdown. */
	readonly closeOnSelect: boolean;
	/** Closes the dropdown. */
	close(): void;
}

/**
 * What a dropdown offers to the content of its panel. {@link useHubDropdown} provides it, so a
 * component of yours inside can close the dropdown without it being passed down. The components of
 * this package do not need it: the dropdown listens for the click itself.
 */
export const DROPDOWN_CONTEXT = createContext<DropdownContext | null>(null);
