import { createContext, useContext } from 'react';
import type { HubStepState } from './types';

/** What a step says about itself to the stepper around it. */
export interface StepRegistration {
	slot: number;
	title: string | undefined;
	disabled: boolean;
	valid: boolean | null;
}

/** What the steps and the buttons read from the stepper. */
export interface StepperContextValue {
	steps: HubStepState[];
	/** Ids of the steps, in the order of `steps`. */
	ids: string[];
	current: number;
	/** Where the active step is painted. */
	panel: HTMLElement | null;
	register(id: string, registration: StepRegistration): void;
	unregister(id: string): void;
	goToNext(): void;
	goToPrevious(): void;
	complete(): void;
	isReachable(index: number): boolean;
}

/** The stepper around a step or a button. */
export const StepperContext = createContext<StepperContextValue | null>(null);

/** Position among the children of a stepper, which orders the steps. */
export const StepSlotContext = createContext(0);

/** The stepper around the component, which cannot work without one. */
export function useStepper(component: string): StepperContextValue {
	const stepper = useContext(StepperContext);
	if (!stepper) throw new Error(`<${component}> has to be inside a <HubStepper>`);
	return stepper;
}
