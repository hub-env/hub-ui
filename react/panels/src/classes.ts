import { hubClassNames } from 'react-hub-ui-utils';

/** Class names, where a map adds each of its keys that holds `true`. */
export function classes(...names: Array<string | false | undefined | Record<string, boolean>>): string | undefined {
	return hubClassNames(
		...names.flatMap((name) => (typeof name === 'object' ? Object.keys(name).filter((key) => name[key]) : [name]))
	);
}
