import { createContext, type ReactNode } from 'react';
import type { FileUploadObserver } from '../../../../projects/forms/src/lib/components/file-input/file-shelf';
import type { HubFileUploadEvent } from '../../../../projects/forms/src/lib/interfaces/file-upload-event';

/** An upload that tells how it goes. An Observable of rxjs is one. */
export interface HubFileUpload {
	/** Starts sending. To cancel, the field unsubscribes. */
	subscribe(
		next: (event: HubFileUploadEvent) => void,
		error?: (error: unknown) => void,
		complete?: () => void
	): { unsubscribe(): void };
}

/** What an uploader knows about the file it sends. */
export interface HubFileUploadContext {
	/** Identifier of its {@link HubFileItem}. */
	id: string;
	/** Aborted when somebody cancels the upload, removes the file or leaves the page. */
	signal: AbortSignal;
}

/**
 * Sends the files of `HubFileInput`. The package gives the progress, the cancel and the retry; the
 * address, the headers and the name of the field belong to the application.
 *
 * ```ts
 * const uploader: HubFileUploader = {
 *   async upload(file, { signal }) {
 *     const body = new FormData();
 *     body.append('file', file);
 *     const response = await fetch('/api/files', { method: 'POST', body, signal });
 *     if (!response.ok) throw new Error(response.statusText);
 *     return response.json();
 *   }
 * };
 * ```
 */
export interface HubFileUploader {
	/**
	 * Sends one file. A promise ends the upload with its value as the response, or with its error.
	 * For a progress bar, return something with `subscribe` that starts a request for each
	 * subscription: that is how an upload is retried.
	 */
	upload(file: File, context: HubFileUploadContext): HubFileUpload | Promise<unknown>;
}

/** The uploader of the file fields below, or `null` when they only pick files. */
export const HUB_FILE_UPLOADER = createContext<HubFileUploader | null>(null);

export interface HubFileUploaderProviderProps {
	/** What sends the files. */
	uploader: HubFileUploader;
	/** The part of the application whose file fields use it. */
	children?: ReactNode;
}

/** Makes the file fields inside it send what they take. */
export function HubFileUploaderProvider({ uploader, children }: HubFileUploaderProviderProps) {
	return <HUB_FILE_UPLOADER.Provider value={uploader}>{children}</HUB_FILE_UPLOADER.Provider>;
}

/** Starts an upload, whichever shape the uploader gives it, and returns how to stop it. */
export function sendFile(uploader: HubFileUploader, file: File, id: string, observer: FileUploadObserver): () => void {
	const controller = new AbortController();
	const { signal } = controller;
	const upload = uploader.upload(file, { id, signal });
	if ('subscribe' in upload) {
		const subscription = upload.subscribe(
			(event) => observer.next(event),
			(error) => observer.error(error),
			() => observer.complete()
		);
		return () => {
			subscription.unsubscribe();
			controller.abort();
		};
	}
	upload.then(
		(response) => {
			if (!signal.aborted) observer.next({ status: 'done', response });
		},
		(error: unknown) => {
			if (!signal.aborted) observer.error(error);
		}
	);
	return () => controller.abort();
}
