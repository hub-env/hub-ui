/**
 * What the tests get for `@angular/forms`: its controls, which work without a component, and the way
 * to join one to a field of React with `value` and `onValueChange`.
 */
import '@angular/compiler';
import type { RefObject } from 'react';
import type { View } from './context';

export * from '@angular/forms';

/** A control and how the template names it. */
export interface Bound {
	control: any;
	/** `ngModel` has no control of its own here: only a value. */
	model?: { value: any };
}

const groups = new WeakMap<Element, any>();
export const rememberGroup = (element: Element, group: any): void => void groups.set(element, group);

export function controlOf(_view: View, element: RefObject<HTMLElement | null>, values: Map<string, any>): Bound | null {
	if (values.get('formControl')) return { control: values.get('formControl') };
	if (values.has('ngModel')) return { control: null, model: { value: values.get('ngModel') } };
	void element;
	return null;
}

/** The props of one of our fields for a control. */
export function fieldProps({ control, model }: Bound, handlers: Map<string, (value: any) => void>): Record<string, any> {
	if (model) return { value: model.value, onValueChange: (value: any) => handlers.get('ngModelChange')?.(value) };
	return {
		value: control.value,
		disabled: control.disabled,
		onValueChange: (value: any) => {
			control.markAsDirty();
			control.setValue(value);
		},
		onBlur: () => control.markAsTouched()
	};
}

/** The same for a field of the browser. */
export function nativeFieldProps({ control, model }: Bound, element: RefObject<HTMLElement | null>) {
	const isBox = (node: any) => node?.type === 'checkbox';
	const change = (event: any) => {
		const value = isBox(event.target) ? event.target.checked : event.target.value;
		if (!control) return;
		control.markAsDirty();
		control.setValue(value);
	};
	const value = control ? control.value : model?.value;
	void element;
	return {
		properties: [['value', value ?? '']] as Array<[string, any]>,
		listeners: [
			['input', change],
			['blur', () => control?.markAsTouched()]
		] as Array<[string, (event: any) => void]>,
		disabled: Boolean(control?.disabled)
	};
}
