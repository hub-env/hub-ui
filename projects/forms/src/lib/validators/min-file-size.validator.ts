import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { minSizeError } from './file-errors';

/**
 * Validates that no file held by the control falls below a minimum size.
 *
 * Useful to reject empty or truncated uploads (a 0-byte file is a common symptom of a failed export).
 * Sets the `fileMinSize` error with `{ min, actual, files }`, where `actual` is the size of the
 * smallest offending file. An empty control is valid.
 *
 * @param minBytes - The minimum size per file, in bytes.
 * @returns A validator function for a file-valued control.
 *
 * @example
 * ```ts
 * new FormControl<File | null>(null, [hubMinFileSize(1)]);
 * ```
 */
export function hubMinFileSize(minBytes: number): ValidatorFn {
	return (control: AbstractControl): ValidationErrors | null => minSizeError(control.value, minBytes);
}
