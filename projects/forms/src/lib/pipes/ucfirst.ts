/** Matches a single letter, including accented and special Latin characters. */
const LETTERS_REGEXP = /^[a-zA-ZáéíóúüñçÁÉÍÓÚÜÑÇ]$/;

/**
 * Capitalizes the first letter of a string, skipping leading non-letter characters.
 *
 * @param value - Input string.
 * @returns The string with its first letter uppercased.
 */
export function ucfirst(value: string = ''): string {
	if (typeof value !== 'string') {
		return '';
	}

	const stringArray = value.split('');

	for (let i = 0; i < stringArray.length; i++) {
		if (LETTERS_REGEXP.test(stringArray[i])) {
			stringArray[i] = stringArray[i].toUpperCase();
			break;
		}
	}

	return stringArray.join('');
}
