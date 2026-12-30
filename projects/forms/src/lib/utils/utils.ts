import { NgZone } from '@angular/core';
import { AbstractControl, FormControl } from '@angular/forms';
import { Observable, OperatorFunction } from 'rxjs';

export * from './common';

/**
 * Operator that runs the source observable within a specified Angular zone.
 *
 * @param zone - The `NgZone` instance used to run emissions.
 * @returns An `OperatorFunction` that re-enters the given zone for every notification.
 */
export function runInZone<T>(zone: NgZone): OperatorFunction<T, T> {
	return (source) => {
		return new Observable((observer) => {
			const onNext = (value: T) => zone.run(() => observer.next(value));
			const onError = (e: any) => zone.run(() => observer.error(e));
			const onComplete = () => zone.run(() => observer.complete());

			return source.subscribe(onNext, onError, onComplete);
		});
	};
}

/**
 * Checks whether a control declares a `min` or `max` validator.
 *
 * @param control - The control to inspect.
 * @param type - Either `'min'` or `'max'`.
 * @returns `true` when the validator is present.
 */
export function controlHasMinOrMaxValidator(control: AbstractControl, type: 'min' | 'max'): boolean {
	const validator = control.validator;

	if (validator === null) {
		return false;
	}

	const value = type === 'max' ? Infinity : -Infinity;
	const errors = validator(new FormControl(value)) ?? {};

	return type in errors;
}

/**
 * Reads the configured `min`/`max` value from a control's validator.
 *
 * @param control - The control to inspect.
 * @param type - Either `'min'` or `'max'`.
 * @returns The configured bound, or `null` when not present.
 */
export function getMinOrMaxValueFromValidator(control: AbstractControl, type: 'min' | 'max'): number | null {
	const validator = control.validator;

	if (validator === null) {
		return null;
	}

	const value = type === 'max' ? Infinity : -Infinity;
	const errors = validator(new FormControl(value)) ?? {};

	return type in errors ? errors[type][type] : null;
}
