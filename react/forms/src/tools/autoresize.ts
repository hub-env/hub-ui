import { useCallback, useEffect, useMemo, useRef, type RefCallback } from 'react';
import { useHubLayoutEffect } from 'react-hub-ui-utils';
import { fitHeight } from '../../../../projects/forms/src/lib/directives/fit-height';

/** What {@link useHubAutoresize} gives. */
export interface HubAutoresize {
	/** Props for the `<textarea>`. Join them to your own with `hubMergeProps`. */
	props: {
		ref: RefCallback<HTMLTextAreaElement>;
		onFocus: () => void;
		onBlur: () => void;
		onInput: () => void;
	};
	/** Measures the text again. Only needed when something else changes its size. */
	resize(): void;
}

/**
 * Makes a `<textarea>` as tall as its text, also when its value changes from the code.
 *
 * ```tsx
 * const { props } = useHubAutoresize();
 * return <textarea {...props} />;
 * ```
 *
 * @param enabled Whether to do it.
 */
export function useHubAutoresize(enabled = true): HubAutoresize {
	const element = useRef<HTMLTextAreaElement | null>(null);
	const measured = useRef<string | null>(null);
	const resize = useCallback(() => {
		if (enabled && element.current) fitHeight(element.current);
	}, [enabled]);

	/* Turned on with the textarea already there, it is measured at once. */
	const latest = useRef(resize);
	useHubLayoutEffect(() => {
		if (latest.current === resize) return;
		latest.current = resize;
		resize();
	}, [resize]);
	/* After each paint, because the textarea may arrive later than the hook. */
	const arrived = useRef<HTMLTextAreaElement | null>(null);
	useEffect(() => {
		const node = element.current;
		if (node === arrived.current) return;
		arrived.current = node;
		if (node?.scrollHeight) setTimeout(() => latest.current(), 1);
	});
	useHubLayoutEffect(() => {
		const value = element.current?.value ?? null;
		if (measured.current !== null && measured.current !== value) resize();
		measured.current = value;
	});

	const ref = useCallback((node: HTMLTextAreaElement | null) => void (element.current = node), []);
	const props = useMemo(() => ({ ref, onFocus: resize, onBlur: resize, onInput: resize }), [ref, resize]);
	return { props, resize };
}
