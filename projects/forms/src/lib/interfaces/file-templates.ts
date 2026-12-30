import type { HubFileItem } from './file-input.interface';

/** Context handed to a projected `hubFileIcon` template. */
export interface HubFileIconContext {
	/** The item whose icon is being rendered. */
	$implicit: HubFileItem;
}

/** Context handed to a projected `hubFilePreview` template. */
export interface HubFilePreviewContext {
	/** The item being rendered. */
	$implicit: HubFileItem;
	/** Removes this item from the selection (and cancels its upload, if any). */
	remove: () => void;
	/** Re-runs the upload of this item. No-op when no uploader is registered. */
	retry: () => void;
	/** Aborts the in-flight upload of this item. No-op when it is not uploading. */
	cancel: () => void;
}
