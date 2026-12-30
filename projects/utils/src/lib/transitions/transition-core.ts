import { getTransitionDurationMs } from './util';

const transitionTimerDelayMs = 5;

export type TransitionStartFn<T = any> = (element: HTMLElement, animation: boolean, context: T) => TransitionEndFn | void;
export type TransitionEndFn = () => void;

export interface TransitionOptions<T> {
	animation: boolean;
	runningTransition: 'continue' | 'stop';
	context?: T;
}

/** What the framework around a transition wants to hear, and how it wants the work run. */
export interface TransitionHooks {
	/** The transition reached its end by itself or by {@link completeTransition}. */
	ended(): void;
	/** Another transition took its place before it could end. */
	stopped(): void;
	/** Wraps every call that reaches the consumer; Angular re-enters its zone here. */
	notify?(work: () => void): void;
	/** Wraps the listeners and the timer; Angular leaves its zone here. */
	listen?(work: () => void): void;
}

interface RunningTransition {
	stop(): void;
	complete(): void;
	context: any;
}

const noopFn: TransitionEndFn = () => {};
const call = (work: () => void) => work();

const runningTransitions = new Map<HTMLElement, RunningTransition>();

/**
 * Starts a CSS transition on an element and follows it to its end.
 *
 * @returns `'skipped'` when one was running and it was told to continue, `'finished'` when there was
 * nothing to wait for (the end function has already run), or `'running'`, and then the hooks tell the rest.
 */
export function startTransition<T>(
	element: HTMLElement,
	startFn: TransitionStartFn<T>,
	options: TransitionOptions<T>,
	hooks: TransitionHooks
): 'skipped' | 'finished' | 'running' {
	const notify = hooks.notify ?? call;
	const listen = hooks.listen ?? call;

	// Getting initial context from options
	let context = options.context || <T>{};

	// Checking if there are already running transitions on the given element.
	const running = runningTransitions.get(element);
	if (running) {
		// If there is one running and we want for it to 'continue' to run, we have to cancel the new one.
		if (options.runningTransition === 'continue') {
			return 'skipped';
		}

		// If there is one running and we want for it to 'stop', we have to complete the running one and
		// merge the newly provided context with the one coming from it.
		notify(() => running.stop());
		context = Object.assign(running.context, context);
		runningTransitions.delete(element);
	}

	// Running the start function
	const endFn = startFn(element, options.animation, context) || noopFn;

	// If 'prefer-reduced-motion' is enabled, the 'transition' will be set to 'none'.
	// In this case, and when animations are disabled, the end function runs at once.
	// The view is read off the element, not off the global `window`: on a server render there is
	// none, and a transition that cannot be measured is a transition that does not run — which is
	// the same branch a consumer who disabled animations takes.
	const view = element.ownerDocument?.defaultView;

	if (!options.animation || !view || view.getComputedStyle(element).transitionProperty === 'none') {
		notify(() => endFn());
		return 'finished';
	}

	let timer: ReturnType<typeof setTimeout> | undefined;

	const release = () => {
		clearTimeout(timer);
		element.removeEventListener('transitionend', onTransitionEnd);
	};

	const finish = () => {
		release();
		runningTransitions.delete(element);
		notify(() => {
			endFn();
			hooks.ended();
		});
	};

	// Transition end events have to be filtered, because they might bubble from shorter transitions
	// on inner DOM elements. We're only interested in the transition on the 'element' itself.
	const onTransitionEnd = (event: Event) => {
		if (event.target === element) {
			finish();
		}
	};

	runningTransitions.set(element, {
		stop: () => {
			release();
			hooks.stopped();
		},
		complete: finish,
		context
	});

	const transitionDurationMs = getTransitionDurationMs(element);

	// We have to both listen for the 'transitionend' event and have a 'just-in-case' timer,
	// because 'transitionend' event might not be fired in some browsers, if the transitioning
	// element becomes invisible (ex. when scrolling, making browser tab inactive, etc.). The timer
	// guarantees, that we'll release the DOM element.
	listen(() => {
		element.addEventListener('transitionend', onTransitionEnd);
		timer = setTimeout(finish, transitionDurationMs + transitionTimerDelayMs);
	});

	return 'running';
}

/** Ends the transition running on an element, if there is one, as if it had reached its end. */
export function completeTransition(element: HTMLElement): void {
	runningTransitions.get(element)?.complete();
}
