import { forwardRef, type ButtonHTMLAttributes, type ElementType, type Ref } from 'react';
import { hubClassNames } from 'react-hub-ui-utils';
import { useStepper, type StepperContextValue } from './context';

/** Props shared by the three buttons of a stepper. */
export interface HubStepperButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	/** Component or tag to paint instead of `button`. It receives `disabled` and `onClick`. */
	as?: ElementType;
}

/** A button wired to one move of the stepper around it. */
function stepperButton(
	name: string,
	modifier: string,
	disabledIn: (stepper: StepperContextValue) => boolean,
	move: (stepper: StepperContextValue) => void
) {
	const Button = forwardRef(function Button(
		{ as: Tag = 'button', className, disabled, onClick, ...rest }: HubStepperButtonProps,
		ref: Ref<HTMLButtonElement>
	) {
		const stepper = useStepper(name);
		const off = disabled || disabledIn(stepper);
		return (
			<Tag
				/* A button without a type would submit the form around the stepper. Another tag has no use for it. */
				type={typeof Tag === 'string' && Tag !== 'button' ? undefined : 'button'}
				{...rest}
				ref={ref}
				className={hubClassNames(
					`hub-stepper__button hub-stepper__button--${modifier} stepper__button stepper__button--${modifier}`,
					className
				)}
				/* A link or another tag given in `as` has no disabled state of its own. */
				aria-disabled={Tag !== 'button' && off ? true : undefined}
				disabled={off}
				onClick={(event: Parameters<NonNullable<typeof onClick>>[0]) => {
					onClick?.(event);
					if (!off) move(stepper);
				}}
			/>
		);
	});
	Button.displayName = name;
	return Button;
}

/** Moves to the next step. Disabled when that step cannot be reached. Give it to `nextButton`. */
export const HubNextButton = stepperButton(
	'HubNextButton',
	'next',
	(stepper) => !stepper.isReachable(stepper.current + 1),
	(stepper) => stepper.goToNext()
);

/** Moves to the previous step. Disabled when there is none or it is disabled. Give it to `previousButton`. */
export const HubPreviousButton = stepperButton(
	'HubPreviousButton',
	'back',
	(stepper) => {
		const previous = stepper.steps[stepper.current - 1];
		return !previous || previous.disabled;
	},
	(stepper) => stepper.goToPrevious()
);

/** Completes the stepper. Disabled while the active step is disabled or out of order. Give it to `submitButton`. */
export const HubSubmitButton = stepperButton(
	'HubSubmitButton',
	'submit',
	(stepper) => {
		const step = stepper.steps[stepper.current];
		return step ? step.disabled || !step.inOrder : false;
	},
	(stepper) => stepper.complete()
);
