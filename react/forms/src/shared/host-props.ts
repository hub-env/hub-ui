import type { HTMLAttributes, RefCallback } from 'react';
import { hubClassNames } from 'react-hub-ui-utils';
import type { HubFieldControl, HubFieldProps } from './field-control';

/** What the field uses for itself. Anything else that it is given is for its root element. */
const OWN: Record<Exclude<keyof HubFieldProps<unknown>, keyof HTMLAttributes<HTMLElement>>, true> &
	Partial<Record<keyof HTMLAttributes<HTMLElement>, true>> = {
	name: true,
	disabled: true,
	required: true,
	errors: true,
	invalid: true,
	touched: true,
	defaultTouched: true,
	onTouchedChange: true,
	formText: true,
	formTextType: true,
	showValid: true,
	validFeedback: true,
	invalidFeedbackTemplateFn: true,
	renderErrors: true,
	value: true,
	defaultValue: true,
	onValueChange: true,
	label: true,
	labelType: true,
	classlist: true,
	className: true,
	onBlur: true
};

/**
 * Props of the root element of a field.
 *
 * @param props What is left of the props of the component after taking out the ones that only it has.
 * @param name Class of the root element.
 */
export function hostPropsOf(
	props: HubFieldProps<any>,
	field: HubFieldControl,
	name: string
): HTMLAttributes<HTMLElement> & { ref: RefCallback<HTMLElement> } {
	const others = Object.entries(props).filter(([key]) => !(key in OWN));
	return {
		...Object.fromEntries(others),
		...field.hostProps,
		className: hubClassNames(name, props.classlist, props.className, field.hostProps.className)
	};
}
