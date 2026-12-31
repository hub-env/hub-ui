/** How the Angular tests of this library find what they ask for in React, where the name does not say it. */
import type { Glue } from '../bench/stand-in';
import { HubStepper } from './src/index';

/** A step as the tests read it: every member of it is called. */
const step = (state: any) => ({
	index: () => state.index,
	title: () => state.title,
	disabled: () => state.disabled,
	valid: () => state.valid,
	visited: () => state.visited,
	inOrder: () => state.inOrder,
	isAccessible: () => !state.disabled
});

/** A template of the stepper is a render prop of it. */
const template = (prop: string, adapt: (context: any) => any = (context) => context): Glue => ({
	fill: (props, content) => {
		props[prop] = (context: any) => content(adapt(context));
	}
});

/*
 * A projected button, which the tests ask whether it is disabled. They find it by the attribute of
 * its Angular selector, which React does not write.
 */
const button = (attribute: string): Glue => ({
	props: (props) => ({ ...props, [attribute]: '' }),
	instance: (element) => ({ disabled: () => element.disabled, nativeElement: element })
});

const glue: Record<string, Glue> = {
	StepperComponent: {
		/* The bench finds the owner of a template by name, and a `forwardRef` has none. */
		react: Object.assign(HubStepper, { name: 'HubStepper' }),
		slots: {
			'button[previousButton]': 'previousButton',
			'button[backButton]': 'previousButton',
			'button[nextButton]': 'nextButton',
			'button[continueButton]': 'nextButton',
			'button[submitButton]': 'submitButton'
		},
		instance: (handle) => ({
			steps: () => handle.steps.map(step),
			/* The control of the controls row, and nothing buried in a step. */
			nextButton: () => handle.element.querySelector(':scope > .hub-stepper__controls > [nextbutton]') ?? undefined
		})
	},
	StepTriggerDirective: template('renderStepTrigger'),
	StepperNavDirective: template('renderNav', (context) => ({ ...context, steps: context.steps.map(step) })),
	NextButtonDirective: button('nextbutton'),
	PreviousButtonDirective: button('previousbutton'),
	SubmitButtonDirective: button('submitbutton')
};
export default glue;
