import { HubEmitter } from './stream';

export { hubGet, hubIsObject, hubIsString, ucfirst } from '../../../projects/utils/src/lib/pipes/pipe-functions';

/**
 * Tells whether a value is an Observable, of rxjs or of these packages. Something that only has
 * `subscribe` is not one.
 */
export function hubIsObservable(value: any): boolean {
	return value instanceof HubEmitter || (typeof value?.lift === 'function' && typeof value.subscribe === 'function');
}
