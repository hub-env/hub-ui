import path from 'node:path';

/**
 * Runs the tests of an Angular file against the React code, so they are not written twice.
 *
 * It serves when a test only needs functions or plain classes. The test file says first, with
 * `vi.mock`, what stands in for the Angular module that the tests import:
 *
 * ```ts
 * vi.mock('../../../projects/utils/src/lib/util', () => import('./index'));
 * await runAngularSpec('utils/src/lib/util.spec.ts');
 * ```
 *
 * @param file Path of the test file inside `projects`.
 */
export const runAngularSpec = (file: string): Promise<unknown> =>
	import(/* @vite-ignore */ path.join(import.meta.dirname, '../projects', file));
