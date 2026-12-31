import { createElement, forwardRef, type HTMLAttributes, type ReactNode } from 'react';

/** Attributes whose value is text even when it reads as a boolean. */
const isTextual = (name: string) =>
	name.startsWith('aria-') || name.startsWith('data-') || name === 'contentEditable' || name === 'spellCheck';

export interface HubHostProps extends HTMLAttributes<HTMLElement> {
	/** Name of the tag, such as `hub-badge`. */
	as: string;
	/** What goes inside the element. */
	children?: ReactNode;
}

/**
 * Renders the root of a component with the element Angular uses, such as `<hub-badge>`.
 *
 * React treats those names as custom elements and its versions disagree on them: 18 writes
 * `className` as an unknown attribute, and 19 turns `aria-pressed={true}` into an empty string.
 */
export const HubHost = forwardRef<HTMLElement, HubHostProps>(function HubHost({ as, className, children, ...rest }, ref) {
	const attributes: Record<string, unknown> = { ref };
	if (className) attributes['class'] = className;
	for (const [name, value] of Object.entries(rest)) {
		if (value === undefined || value === null) continue;
		/* An empty `draggable` means "not set", and `false` as text would read as true in React 19. */
		if (name === 'draggable' && value === true) attributes[name] = 'true';
		else if (name === 'draggable') attributes[name] = value;
		else if (typeof value === 'boolean' && isTextual(name)) attributes[name] = String(value);
		else if (typeof value === 'boolean') {
			if (value) attributes[name] = '';
		} else attributes[name] = value;
	}
	return createElement(as, attributes, children);
});
