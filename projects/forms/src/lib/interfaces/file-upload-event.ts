/**
 * An event emitted while a single file is being uploaded.
 *
 * `progress` carries the raw `loaded`/`total` byte counts rather than a percentage, so a transport
 * that does not know the total (`HttpClient` emits `total: undefined` when the request body is
 * streamed) can say so with `total: null` instead of pretending the upload sits at 0%.
 */
export type HubFileUploadEvent =
	| { status: 'progress'; loaded: number; total: number | null }
	| { status: 'done'; response?: unknown }
	| { status: 'error'; error: unknown };
