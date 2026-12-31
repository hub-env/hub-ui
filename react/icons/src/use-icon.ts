import { useContext, useRef, useState, type RefCallback } from 'react';
import { NOTHING_PAINTED, paintIcon } from '../../../projects/icons/src/lib/directives/icon-painter';
import { useHubLayoutEffect } from '../../utils/src/hooks';
import { HubIconsErrorContext } from './config';
import { useHubIconRegistry } from './registry';

export interface UseHubIconOptions {
	/** Icon name. It wins over the first argument of the hook. */
	name?: string;
	/** Pack key. Wins over a shorthand pack and over `defaultPack`. */
	pack?: string;
	/** Variant. Wins over a shorthand variant and over the default of the pack. */
	variant?: string;
	/**
	 * Accessible name. With it the element is announced as an image; without it the element is hidden
	 * from screen readers.
	 */
	label?: string;
}

/** The props for the element that draws the icon. */
export interface HubIconElementProps<T extends HTMLElement> {
	/** Draws the icon into the element. */
	ref: RefCallback<T>;
	/** Base class of the icon. Join it to the classes of the element. */
	className: string;
	/** `img` when there is a label. */
	role: 'img' | undefined;
	/** The label. */
	'aria-label': string | undefined;
	/** Hides an icon without a label from screen readers. */
	'aria-hidden': 'true' | undefined;
}

/**
 * Draws an icon on an element of your own, which keeps its classes and attributes. The element has to
 * be empty, because the hook writes its content.
 *
 * ```tsx
 * const icon = useHubIcon('house');
 * return <i {...icon} />;
 * ```
 *
 * @param hubIcon Icon name, optionally as `pack:variant:name` or `pack:name`.
 * @param options Pack, variant, label and a name that wins over the first argument.
 */
export function useHubIcon<T extends HTMLElement = HTMLElement>(
	hubIcon = '',
	{ name, pack, variant, label }: UseHubIconOptions = {}
): HubIconElementProps<T> {
	const source = useHubIconRegistry();
	const onError = useContext(HubIconsErrorContext);
	const [element, setElement] = useState<T | null>(null);
	const applied = useRef(NOTHING_PAINTED);
	const reference = name || hubIcon;

	useHubLayoutEffect(() => {
		if (!element) return;
		applied.current = paintIcon(element, { source, reference, pack, variant, applied: applied.current, onError });
	}, [element, source, reference, pack, variant]);

	/* A new `className` on the element replaces the whole attribute, pack classes included. */
	useHubLayoutEffect(() => {
		element?.classList.add(...applied.current.classes);
	});

	return {
		ref: setElement,
		className: 'hub-icon',
		role: label ? 'img' : undefined,
		'aria-label': label || undefined,
		'aria-hidden': label ? undefined : 'true'
	};
}
