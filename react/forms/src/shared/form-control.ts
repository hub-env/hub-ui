import { useMemo, useState } from 'react';

/** Methods that every field has in its `ref`. */
export interface HubFieldHandle {
	/** Root element of the field. */
	readonly element: HTMLElement | null;
	/** Shows the field again after `hide()`. */
	show(): void;
	/** Takes the field out of sight without taking it out of the form. */
	hide(): void;
	/** Shows the field when it is hidden, and hides it when it is not. */
	toggle(): void;
}

/** What {@link useHubFormControl} takes. */
export interface HubFormControlOptions {
	/** Marks the field with an asterisk and asks for a value. @default false */
	required?: boolean | null;
}

/** What {@link useHubFormControl} gives. */
export interface HubFormControl {
	/** Whether the field asks for a value. */
	required: boolean;
	/** Whether the field is out of sight. */
	hidden: boolean;
	/** Class for the root element, or `undefined` while the field is in sight. */
	className: string | undefined;
	show(): void;
	hide(): void;
	toggle(): void;
}

/**
 * The least that a field has in common with the others: being required and being hidden. For a field
 * with a value and errors, use {@link useHubFieldControl}.
 */
export function useHubFormControl({ required }: HubFormControlOptions = {}): HubFormControl {
	const [hidden, setHidden] = useState(false);
	const methods = useMemo(
		() => ({
			show: () => setHidden(false),
			hide: () => setHidden(true),
			toggle: () => setHidden((before) => !before)
		}),
		[]
	);
	return { ...methods, required: Boolean(required), hidden, className: hidden ? 'hidden-control' : undefined };
}
