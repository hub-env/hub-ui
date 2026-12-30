import { useCallback, useMemo, useRef, useState, type RefCallback, type RefObject } from 'react';
import { useHubEvent } from 'react-hub-ui-utils';
import { ErrorWalk } from '../../../../projects/forms/src/lib/directives/error-walk';

/** Options of {@link useHubScrollToError}. */
export interface HubScrollToErrorOptions {
	/** More CSS selectors that read as an error, besides the ones of the fields. */
	selector?: string;
}

/** What {@link useHubScrollToError} gives. */
export interface HubScrollToError {
	/** Props for the button. Join them to your own with `hubMergeProps`. */
	props: { ref: RefCallback<HTMLElement>; onClick: () => void };
	/** Scrolls to the next error on screen and focuses it. Does nothing when there is none. */
	goToNextError(): void;
}

/**
 * Takes the person to what is wrong from the button that found it. Each press goes to the next error
 * and focuses its control; after the last one it starts again.
 *
 * It looks at the page once your own handler has had time to paint the errors, so put it on a submit
 * or «Next» button next to its `onClick`.
 *
 * ```tsx
 * const { props } = useHubScrollToError();
 * return <button type="submit" {...props}>Save</button>;
 * ```
 *
 * @param block Block of the page to look in. By default, the form of the button.
 * @param options More things that read as an error.
 */
export function useHubScrollToError(
	block?: HTMLElement | RefObject<HTMLElement | null> | '' | null,
	{ selector = '' }: HubScrollToErrorOptions = {}
): HubScrollToError {
	const button = useRef<HTMLElement | null>(null);
	const [walk] = useState(() => new ErrorWalk());
	const goToNextError = useHubEvent(() => {
		const own = (button.current as HTMLButtonElement | null)?.form ?? button.current?.closest('form');
		const root = (block && 'current' in block ? block.current : block) || own;
		if (root) walk.next(root, selector);
	});
	const ref = useCallback((node: HTMLElement | null) => void (button.current = node), []);
	const props = useMemo(
		() => ({
			ref,
			/* Two frames: the handler of the button sets the errors and the next frame paints them. */
			onClick: () => void requestAnimationFrame(() => requestAnimationFrame(goToNextError))
		}),
		[ref, goToNextError]
	);
	return { props, goToNextError };
}
