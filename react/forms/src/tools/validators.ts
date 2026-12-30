import { equalError } from '../../../../projects/forms/src/lib/validators/equal-error';
import {
	acceptError,
	maxFilesError,
	maxSizeError,
	maxTotalSizeError,
	minFilesError,
	minSizeError
} from '../../../../projects/forms/src/lib/validators/file-errors';
import { get } from '../../../../projects/forms/src/lib/utils/common';
import type { HubFieldErrors } from '../shared/group-context';

/** Looks at a value and gives its errors, ready for the `errors` of a field, or `null`. */
export type HubValidator = (control: { value: any }) => HubFieldErrors | null;

/**
 * Checks that two values of a form are the same. Gives `equal` when they differ, and nothing while
 * one of them is empty.
 *
 * ```tsx
 * <HubForm group={{ errors: hubAreEqual('password', 'confirm')({ value: values }) }}>…</HubForm>
 * ```
 *
 * @param first Name of a value. `'user.email'` goes further in.
 * @param second Name of the other one.
 */
export const hubAreEqual =
	(first: string, second: string): HubValidator =>
	({ value }) =>
		equalError(get(value, first), get(value, second));

/**
 * Checks that every file matches an `accept` list. Gives `fileAccept` with the names of the ones that
 * do not. The `accept` of the file field leaves those out before; this is for files that come from
 * somewhere else.
 *
 * @param accept Such as `'image/*,.pdf'`.
 */
export const hubAcceptedFiles =
	(accept: string): HubValidator =>
	({ value }) =>
		acceptError(value, accept);

/** Checks that no file weighs more than some bytes. Gives `fileMaxSize` with the size of the largest. */
export const hubMaxFileSize =
	(maxBytes: number): HubValidator =>
	({ value }) =>
		maxSizeError(value, maxBytes);

/** Checks that no file weighs less than some bytes, as an empty one does. Gives `fileMinSize`. */
export const hubMinFileSize =
	(minBytes: number): HubValidator =>
	({ value }) =>
		minSizeError(value, minBytes);

/** Checks that all the files together do not weigh more than some bytes. Gives `fileMaxTotalSize`. */
export const hubMaxTotalSize =
	(maxBytes: number): HubValidator =>
	({ value }) =>
		maxTotalSizeError(value, maxBytes);

/** Checks that there are at most some files. Gives `fileMaxFiles`. */
export const hubMaxFiles =
	(max: number): HubValidator =>
	({ value }) =>
		maxFilesError(value, max);

/** Checks that there are at least some files. Unlike the others, it rejects an empty value. Gives `fileMinFiles`. */
export const hubMinFiles =
	(min: number): HubValidator =>
	({ value }) =>
		minFilesError(value, min);
