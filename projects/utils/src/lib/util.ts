import { effect, NgZone, Signal, signal } from '@angular/core';
import { Observable, OperatorFunction } from 'rxjs';

export * from './util-core';

/**
 * Creates an observable where all callbacks are executed inside a given zone
 *
 * @param zone
 */
export function runInZone<T>(zone: NgZone): OperatorFunction<T, T> {
	return (source) => {
		return new Observable((observer) => {
			const next = (value: T) => zone.run(() => observer.next(value));
			const error = (e: any) => zone.run(() => observer.error(e));
			const complete = () => zone.run(() => observer.complete());
			return source.subscribe({ next, error, complete });
		});
	};
}

/**
 * Creates a read-only signal that mirrors sourceSignal but only updates
 * after debounceDelay ms have elapsed since the last emission.
 * Cleans up the pending timer via the Angular effect cleanup mechanism.
 *
 * @template T Type of the signal value.
 * @param sourceSignal Signal to debounce.
 * @param debounceDelay Milliseconds to wait, or a signal that provides the delay.
 * @returns Debounced read-only signal.
 */
export function debouncedSignal<T>(sourceSignal: Signal<T>, debounceDelay: number | Signal<number> = 0): Signal<T> {
	const debounced = signal(sourceSignal());

	effect((onCleanup) => {
		const delay = typeof debounceDelay === 'number' ? debounceDelay : debounceDelay();
		const value = sourceSignal();

		const timeout = setTimeout(() => {
			debounced.set(value);
		}, delay);

		onCleanup(() => clearTimeout(timeout));
	});

	return debounced;
}
