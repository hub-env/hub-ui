import { matchesAccept } from '../utils/file-accept';
import { toFileArray } from '../utils/file-value';

/** What is wrong with a value, by the name of each error. `null` when nothing is. */
type FileErrors = Record<string, any> | null;

const namesOf = (files: File[]): string[] => files.map((file) => file.name);

/** The error of the files that do not match an `accept` list. */
export function acceptError(value: unknown, accept: string): FileErrors {
	const offending = toFileArray(value).filter((file) => !matchesAccept(file, accept));

	return offending.length ? { fileAccept: { accept, files: namesOf(offending) } } : null;
}

/** The error of the files that weigh more than `max` bytes, with the size of the largest one. */
export function maxSizeError(value: unknown, max: number): FileErrors {
	const offending = toFileArray(value).filter((file) => file.size > max);

	return offending.length
		? { fileMaxSize: { max, actual: Math.max(...offending.map((file) => file.size)), files: namesOf(offending) } }
		: null;
}

/** The error of the files that weigh less than `min` bytes, with the size of the smallest one. */
export function minSizeError(value: unknown, min: number): FileErrors {
	const offending = toFileArray(value).filter((file) => file.size < min);

	return offending.length
		? { fileMinSize: { min, actual: Math.min(...offending.map((file) => file.size)), files: namesOf(offending) } }
		: null;
}

/** The error of files that together weigh more than `max` bytes. */
export function maxTotalSizeError(value: unknown, max: number): FileErrors {
	const total = toFileArray(value).reduce((sum, file) => sum + file.size, 0);

	return total > max && total > 0 ? { fileMaxTotalSize: { max, actual: total } } : null;
}

/** The error of holding more than `max` files. */
export function maxFilesError(value: unknown, max: number): FileErrors {
	const count = toFileArray(value).length;

	return count > max ? { fileMaxFiles: { max, actual: count } } : null;
}

/** The error of holding fewer than `min` files, none included. */
export function minFilesError(value: unknown, min: number): FileErrors {
	const count = toFileArray(value).length;

	return count < min ? { fileMinFiles: { min, actual: count } } : null;
}
