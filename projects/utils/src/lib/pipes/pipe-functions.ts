import { interpolateString, isDefined } from '../util-core';

/**
 * Reads a nested property by its path.
 *
 * @param value The object to retrieve the property from.
 * @param path The dot-separated path string to the property.
 * @param defaultValue The value to return if the property is not found.
 */
export function hubGet(value: any, path: string, defaultValue?: any): any {
	if (typeof path !== 'string') {
		return value;
	}
	return path.split('.').reduce((a, c) => (a && a[c] !== null && a[c] !== undefined ? a[c] : defaultValue || null), value);
}

/** Tells whether a value is an object. An array and `null` are objects here, as `typeof` has it. */
export function hubIsObject(value: any): boolean {
	return typeof value === 'object';
}

/** Tells whether a value is text. */
export function hubIsString(value: any): boolean {
	return typeof value === 'string';
}

/** Uppercases the first character of a string and leaves the rest as it is. */
export function ucfirst(value: string = ''): string {
	return value.charAt(0).toUpperCase() + value.slice(1);
}

/**
 * Reads the parameters of a translation, which may come as an object or as one written in text.
 *
 * @throws SyntaxError When the text is not an object.
 */
export function readTranslationParams(param: unknown): Object | undefined {
	if (!isDefined(param)) {
		return undefined;
	}
	if (typeof param === 'string' && param.length) {
		// We accept objects written in the template such as {n:1}, {'n':1}, {n:'v'}.
		// This converts them to valid JSON.
		const validArgs: string = param
			.replace(/(\')?([a-zA-Z0-9_]+)(\')?(\s)?:/g, '"$2":')
			.replace(/:(\s)?(\')(.*?)(\')/g, ':"$3"');
		try {
			return JSON.parse(validArgs);
		} catch (e) {
			throw new SyntaxError(`Wrong parameter in HubTranslatePipe. Expected a valid Object, received: ${param}`);
		}
	}
	return typeof param === 'object' && !Array.isArray(param) ? (param as Object) : undefined;
}

/**
 * Looks a key up, first inside the namespace of the library that asks and then without it.
 *
 * @param lookup Reads a key of the current dictionary.
 * @param key Key of the label.
 * @param params Values for the placeholders of the label.
 * @param prefix Namespace of the library that asks.
 */
export function translateKey(lookup: (key: string) => any, key: string, params?: Object, prefix?: string | null): any {
	const translated = lookup(prefix ? `${prefix}.${key}` : key) ?? lookup(key);
	const value = interpolateString(translated, params);
	return value !== undefined ? value : key;
}
