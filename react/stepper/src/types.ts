import type { ReactNode } from 'react';

/** A step as the rail and the templates see it. */
export interface HubStepState {
	/** Position in the stepper, from zero. */
	index: number;
	/** Title given to the step. */
	title: string | undefined;
	/** The step cannot be activated. */
	disabled: boolean;
	/** What the application says about the data of the step, or `null`. */
	valid: boolean | null;
	/** The step has been the active one at least once. */
	visited: boolean;
	/** `valid` when it is stated, otherwise `visited`. */
	inOrder: boolean;
}

/** What `renderStepTrigger` receives. */
export interface HubStepTriggerContext {
	/** The step the trigger belongs to. */
	step: HubStepState;
	/** Title of the step. */
	title: string | undefined;
	/** Position of the step, from zero. */
	index: number;
	/** The step is the active one. */
	isCurrent: boolean;
	/** The step comes before the active one. */
	isCompleted: boolean;
	/** The step cannot be activated. */
	disabled: boolean;
	/** The step has been the active one at least once. */
	visited: boolean;
	/** What the application says about the data of the step, or `null`. */
	valid: boolean | null;
	/** `valid` when it is stated, otherwise `visited`. */
	inOrder: boolean;
	/** A forward jump to the step is allowed by the order of the steps before it. */
	reachable: boolean;
}

/** What `renderNav` receives. */
export interface HubStepperNavContext {
	/** Every step, in order. */
	steps: HubStepState[];
	/** Position of the active step. */
	currentIndex: number;
}

/** A render function of the stepper. */
export type HubStepperRender<Context> = (context: Context) => ReactNode;
