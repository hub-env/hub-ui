/** A control of the browser that knows whether its value is valid. */
export type HubNativeControl = HTMLInputElement | HTMLTextAreaElement;

/** Whether an element has a validity of its own to read. */
export function hasNativeValidity(element: EventTarget | null | undefined): element is HubNativeControl {
	return !!element && 'validity' in element;
}

/**
 * What the browser finds wrong in a control, with the keys and the payloads a validator would give,
 * so the same messages serve for both. `null` when nothing is.
 */
export function nativeErrorsOf(el: HubNativeControl): Record<string, any> | null {
	const validity = el.validity;
	const errors: Record<string, any> = {};
	const valueLength = (el.value ?? '').length;

	if (validity.valueMissing) errors['required'] = true;
	if (validity.typeMismatch) errors[el.type || 'type'] = true;
	if (validity.patternMismatch) errors['pattern'] = true;
	if (validity.tooShort) errors['minlength'] = { requiredLength: el.minLength, actualLength: valueLength };
	if (validity.tooLong) errors['maxlength'] = { requiredLength: el.maxLength, actualLength: valueLength };
	if (validity.rangeUnderflow && 'min' in el) errors['min'] = { min: (el as HTMLInputElement).min, actual: el.value };
	if (validity.rangeOverflow && 'max' in el) errors['max'] = { max: (el as HTMLInputElement).max, actual: el.value };
	if (validity.stepMismatch && 'step' in el) errors['step'] = { step: (el as HTMLInputElement).step, actual: el.value };
	if (validity.badInput) errors['badInput'] = true;

	return Object.keys(errors).length ? errors : null;
}
