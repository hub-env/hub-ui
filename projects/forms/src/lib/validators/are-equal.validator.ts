import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { equalError } from './equal-error';

/**
 * Cross-field validator that checks whether two controls of a `FormGroup` hold equal values.
 *
 * Sets the `equal` error on the group when the values differ. Returns `null` (valid) when either
 * control is empty, so the requirement is only enforced once both have a value.
 *
 * @param primaryControlName - Name of the first control.
 * @param secondaryControlName - Name of the second control.
 * @returns A validator function for use on a `FormGroup`.
 *
 * @example
 * ```ts
 * new FormGroup({
 *   password: new FormControl(''),
 *   confirm: new FormControl('')
 * }, { validators: hubAreEqual('password', 'confirm') });
 * ```
 */
export function hubAreEqual(primaryControlName: string, secondaryControlName: string): ValidatorFn {
	return (group: AbstractControl): ValidationErrors | null => {
		return equalError(group.get(primaryControlName)?.value, group.get(secondaryControlName)?.value);
	};
}
