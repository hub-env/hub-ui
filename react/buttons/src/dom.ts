import { useRef, useState } from 'react';
import { useHubEvent, useHubLayoutEffect } from 'react-hub-ui-utils';

/**
 * Listens on the element itself. Some events the components answer to do not bubble, and the
 * ones that block a click have to run before any handler of who uses them, so React's delegated
 * handlers are not enough.
 *
 * @returns The ref of the element.
 */
export function useHubElementEvents<T extends HTMLElement>(
	listeners: Partial<Record<keyof HTMLElementEventMap, (event: any) => void>>,
	capture: ReadonlyArray<keyof HTMLElementEventMap> = []
): (element: T | null) => void {
	const [element, setElement] = useState<T | null>(null);
	const latest = useRef(listeners);
	latest.current = listeners;
	const captured = useRef(capture);

	useHubLayoutEffect(() => {
		if (!element) return;
		const removers = Object.keys(latest.current).map((name) => {
			const type = name as keyof HTMLElementEventMap;
			const useCapture = captured.current.includes(type);
			const listener = (event: Event) => latest.current[type]?.(event);
			element.addEventListener(type, listener, useCapture);
			return () => element.removeEventListener(type, listener, useCapture);
		});
		return () => removers.forEach((remove) => remove());
	}, [element]);

	return setElement;
}

/** Calls the handler on Escape, anywhere on the page, while `active` gives true. */
export function useHubEscape(active: () => boolean, handler: () => void): void {
	const onKeydown = useHubEvent((event: KeyboardEvent) => {
		if (event.key === 'Escape' && active()) handler();
	});
	useHubLayoutEffect(() => {
		document.addEventListener('keydown', onKeydown);
		return () => document.removeEventListener('keydown', onKeydown);
	}, [onKeydown]);
}
