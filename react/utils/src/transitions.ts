import {
	completeTransition,
	startTransition,
	type TransitionOptions,
	type TransitionStartFn
} from '../../../projects/utils/src/lib/transitions/transition-core';
import { HubEmitter, hubStreamOf, type HubStream } from './stream';

export type {
	TransitionEndFn,
	TransitionOptions,
	TransitionStartFn
} from '../../../projects/utils/src/lib/transitions/transition-core';

/** What is known of a transition while it runs. */
export interface TransitionCtx<T> {
	/** Ends it now, as if it had reached its end. */
	complete: () => void;
	/** Data shared by the transitions that replace one another on the same element. */
	context: T;
}

/**
 * Runs a CSS transition on an element and tells when it ends, so what fades out can be removed
 * afterwards.
 *
 * @param element Element whose own transition is waited for.
 * @param startFn Starts it, usually by changing a class. What it returns runs at the end.
 * @param options Whether to animate, and what to do when another one is running on the element.
 * @returns A stream that gives one value at the end. It ends without any when the transition was
 * skipped or another one took its place.
 */
export function hubRunTransition<T>(
	element: HTMLElement,
	startFn: TransitionStartFn<T>,
	options: TransitionOptions<T>
): HubStream<void> {
	const stream = new HubEmitter<void>();
	const state = startTransition(element, startFn, options, {
		ended: () => {
			stream.next();
			stream.complete();
		},
		stopped: () => stream.complete()
	});
	if (state === 'finished') return hubStreamOf(undefined);
	if (state === 'skipped') stream.complete();
	return stream.asStream();
}

/** Ends the transition running on an element, if there is one, as if it had reached its end. */
export const hubCompleteTransition = (element: HTMLElement): void => completeTransition(element);
