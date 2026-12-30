/**
 * An object whose properties ask their source every time they are read.
 *
 * It is what lets the functions of a sheet take plain objects and still depend only on what they
 * actually read.
 */
export function liveRecord<T extends object>(sources: { readonly [K in keyof T]: () => T[K] }): T {
	const record = {} as T;

	for (const key of Object.keys(sources) as (keyof T)[]) {
		Object.defineProperty(record, key, { get: sources[key], enumerable: true });
	}

	return record;
}
