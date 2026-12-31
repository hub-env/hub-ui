/** A control of the browser that knows whether its value is valid. */
export type HubNativeControl = HTMLInputElement | HTMLTextAreaElement;

/** Whether an element has a validity of its own to read. */
export function hasNativeValidity(element: EventTarget | null | undefined): element is HubNativeControl {
	return !!element && 'validity' in element;
}

/** Whether a value counts as missing for a required field: nothing, an empty text or an empty list. */
export function isEmptyValue(value: unknown): boolean {
	return value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0);
}

const missingValueChecks = new WeakMap<object, () => boolean>();

/**
 * Lets a field that holds its value in something the browser cannot check say when that value is
 * missing, so `required` can report it. The check runs inside the field's error reading, so the
 * signals it reads are tracked. A field that cannot be changed should answer `false`.
 */
export function reportMissingValue(field: object, isMissing: () => boolean): void {
	missingValueChecks.set(field, isMissing);
}

/** Whether a field registered with `reportMissingValue` is missing its value. */
export function isMissingValue(field: object): boolean {
	return missingValueChecks.get(field)?.() ?? false;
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
