import type { HubFileInputLabels, HubFileRejection, HubFileRejectionReason } from '../interfaces/file-input.interface';
import { matchesAccept } from './file-accept';
import { fileKey } from './file-key';

/** What the drag is watched on: the element that takes the files, or the whole window. */
export type HubFileDropScope = 'element' | 'window';

/** What a drag needs to have, so that the events of any framework fit. */
export interface FileDragEvent {
	readonly dataTransfer: DataTransfer | null;
	preventDefault(): void;
}

/** Whether a drag carries files, as opposed to text or an element of the page. */
export function carriesFiles(event: FileDragEvent): boolean {
	return Array.from(event.dataTransfer?.types ?? []).includes('Files');
}

/**
 * The files of a drop or a paste. `items` goes first because it tells files from the text and the
 * HTML that can come with them.
 */
export function filesOf(transfer: DataTransfer | null): File[] {
	if (!transfer) {
		return [];
	}

	if (transfer.items?.length) {
		return Array.from(transfer.items)
			.filter((item) => item.kind === 'file')
			.map((item) => item.getAsFile())
			.filter((file): file is File => file !== null);
	}

	return Array.from(transfer.files ?? []);
}

/** Who wants to know about a drag. */
export interface FileDragHost {
	/** Whether files are taken at this moment. */
	enabled(): boolean;
	/** Called when a drag with files comes in and when it leaves. */
	active(dragging: boolean): void;
	/** Called with what is dropped, which may be nothing. */
	dropped(files: File[]): void;
}

/** Follows a drag with files over an element, or over the whole page. */
export class FileDrag {
	/**
	 * Enter and leave fire once per element the drag crosses. Counting them is what tells leaving
	 * from moving on to a child.
	 */
	private _depth = 0;

	constructor(private readonly _host: FileDragHost) {}

	enter(event: FileDragEvent): void {
		if (!this._host.enabled() || !carriesFiles(event)) {
			return;
		}

		event.preventDefault();
		this._depth++;
		this._host.active(true);
	}

	/** Without `preventDefault` here the browser refuses the drop, and opens the file instead of the page. */
	over(event: FileDragEvent): void {
		if (!this._host.enabled() || !carriesFiles(event)) {
			return;
		}

		event.preventDefault();

		if (event.dataTransfer) {
			event.dataTransfer.dropEffect = 'copy';
		}
	}

	leave(event: FileDragEvent): void {
		if (!this._host.enabled()) {
			return;
		}

		event.preventDefault();
		this._depth = Math.max(0, this._depth - 1);

		if (this._depth === 0) {
			this._host.active(false);
		}
	}

	drop(event: FileDragEvent): void {
		if (!this._host.enabled()) {
			return;
		}

		event.preventDefault();
		this._depth = 0;
		this._host.active(false);
		this._host.dropped(filesOf(event.dataTransfer));
	}
}

/** The constraints a file has to pass. */
export interface FileLimits {
	readonly accept: string;
	readonly minSize: number | null;
	readonly maxSize: number | null;
	readonly maxFiles: number | null;
	readonly maxTotalSize?: number | null;
}

/** What has already been taken when a file is checked. */
export interface FilesTaken {
	count: number;
	total?: number;
	/** Keys of the files, to refuse one that is already there. Without them, repeated files pass. */
	keys?: ReadonlySet<string>;
}

/** Checks a file against the constraints, in the order in which the first one broken is told. */
export function refuseFile(file: File, limits: FileLimits, taken: FilesTaken): HubFileRejection | null {
	const { accept, minSize, maxSize, maxFiles, maxTotalSize } = limits;
	const refuse = (reason: HubFileRejectionReason, limit: string | number | null): HubFileRejection => ({
		file,
		reason,
		limit
	});

	if (taken.keys?.has(fileKey(file))) {
		return refuse('duplicate', null);
	}

	if (!matchesAccept(file, accept)) {
		return refuse('accept', accept);
	}

	if (minSize != null && file.size < minSize) {
		return refuse('minSize', minSize);
	}

	if (maxSize != null && file.size > maxSize) {
		return refuse('maxSize', maxSize);
	}

	if (maxFiles != null && taken.count + 1 > maxFiles) {
		return refuse('maxFiles', maxFiles);
	}

	if (maxTotalSize != null && (taken.total ?? 0) + file.size > maxTotalSize) {
		return refuse('maxTotalSize', maxTotalSize);
	}

	return null;
}

/** Splits what one drop carries into the files that pass and the ones that do not. */
export function sortFiles(files: File[], limits: FileLimits): { accepted: File[]; rejections: HubFileRejection[] } {
	const accepted: File[] = [];
	const rejections: HubFileRejection[] = [];

	for (const file of files) {
		const rejection = refuseFile(file, limits, { count: accepted.length });

		if (rejection) {
			rejections.push(rejection);
		} else {
			accepted.push(file);
		}
	}

	return { accepted, rejections };
}

/** The constraints written out, as they go under a dropzone. */
export function describeLimits(
	labels: HubFileInputLabels,
	{ accept, maxSize, maxFiles }: Pick<FileLimits, 'accept' | 'maxSize' | 'maxFiles'>
): string {
	return labels.constraints({
		accept: !accept || accept === '*' || accept === '*/*' ? null : accept,
		maxSize,
		maxFiles
	});
}
