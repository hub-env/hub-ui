/**
 * Two things the sheet needs from its fields that React's own props do not give: the browser's
 * events as they are, and properties written only when the value behind them changes.
 */
import { useCallback, useRef } from 'react';
import { useHubLayoutEffect } from 'react-hub-ui-utils';
import type { SheetKeyEvent } from '../../../projects/spreadsheet/src/lib/components/spreadsheet/sheet-types';

/**
 * Sets properties of an element and listens to its events.
 *
 * A property is written when the value given changes, not on every paint: what the reader has typed
 * or ticked stays until the sheet has something else to say. The listeners are the browser's, so
 * `change` is the native one and an event that does not bubble is heard too.
 *
 * @param bound Properties to write on the element.
 * @param on Listeners by event name.
 * @returns The ref of the element.
 */
export function useNative<E extends Element>(
	bound: Partial<Record<string, unknown>>,
	on: Record<string, (event: Event) => void> = {}
): (element: E | null) => void {
	const element = useRef<E | null>(null);
	const written = useRef(new Map<string, unknown>());
	const handlers = useRef(on);

	handlers.current = on;

	useHubLayoutEffect(() => {
		const node = element.current;

		if (!node) {
			return;
		}

		for (const [name, value] of Object.entries(bound)) {
			if (!written.current.has(name) || !Object.is(written.current.get(name), value)) {
				written.current.set(name, value);
				(node as unknown as Record<string, unknown>)[name] = value;
			}
		}
	});

	useHubLayoutEffect(() => {
		const node = element.current;

		if (!node) {
			return;
		}

		const listening = Object.keys(handlers.current).map((type) => {
			const listener = (event: Event) => handlers.current[type]?.(event);

			node.addEventListener(type, listener);

			return () => node.removeEventListener(type, listener);
		});

		return () => listening.forEach((stop) => stop());
	}, []);

	return useCallback((node: E | null) => {
		element.current = node;
	}, []);
}

/** A key press of React as the logic of the sheet reads it, with the composing flag of the browser. */
export function keyEventOf(event: {
	readonly key: string;
	readonly nativeEvent: KeyboardEvent;
	readonly altKey: boolean;
	readonly ctrlKey: boolean;
	readonly metaKey: boolean;
	readonly shiftKey: boolean;
	readonly target: EventTarget;
	readonly currentTarget: EventTarget;
	preventDefault(): void;
	stopPropagation(): void;
}): SheetKeyEvent {
	const native = event.nativeEvent;

	return {
		key: event.key,
		keyCode: native.keyCode,
		isComposing: native.isComposing,
		altKey: event.altKey,
		ctrlKey: event.ctrlKey,
		metaKey: event.metaKey,
		shiftKey: event.shiftKey,
		target: event.target,
		currentTarget: event.currentTarget,
		get defaultPrevented() {
			return native.defaultPrevented;
		},
		preventDefault: () => event.preventDefault(),
		stopPropagation: () => event.stopPropagation()
	};
}
