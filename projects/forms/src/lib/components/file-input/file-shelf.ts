import type { HubCurrentFile, HubFileItem, HubFileRejection } from '../../interfaces/file-input.interface';
import type { HubFileUploadEvent } from '../../interfaces/file-upload-event';
import { uuid } from '../../utils/common';
import { refuseFile } from '../../utils/file-drag';
import { fileKey } from '../../utils/file-key';
import { isPreviewableImage } from '../../utils/file-kind';
import type { HubFileValue } from '../../utils/file-value';
import type { FileFieldSettings, FileFieldState, FileFieldView, HubFileTile } from './file-view';

/** What an upload tells while it runs. */
export interface FileUploadObserver {
	next(event: HubFileUploadEvent): void;
	error(error: unknown): void;
	complete(): void;
}

/** The field a {@link FileShelf} works for, whichever framework paints it. */
export interface FileShelfHost {
	/** Whether there is a page, and so somewhere to paint an image. */
	readonly isBrowser: boolean;
	/** Starts sending a file and returns how to stop. `null` when the application has no uploader. */
	readonly send: ((file: File, id: string, observer: FileUploadObserver) => () => void) | null;
	settings(): FileFieldSettings;
	view(): FileFieldView;
	/** What the field remembers, `broken` images included. */
	state(): FileFieldState;
	remember(change: Partial<FileFieldState>): void;
	/** Reads a message to whoever cannot see the field. */
	announce(message: string): void;
	changed(value: HubFileValue): void;
	rejected(rejections: HubFileRejection[]): void;
	removed(file: File): void;
	storedRemoved(current: HubCurrentFile): void;
	uploadsChanged(items: HubFileItem[]): void;
}

/**
 * What a file field does with its files: it takes them, replaces them, removes them and sends them.
 *
 * It keeps nothing that is painted. That lives in the host, in the way its framework needs, and the
 * shelf only holds what has to be let go: the uploads that are running and the URLs of the files.
 */
export class FileShelf {
	private readonly _uploads = new Map<string, () => void>();

	/** URLs made to open a file that is not painted. They are made when somebody asks for them. */
	private readonly _openUrls = new Map<string, string>();

	/** The tile the next pick replaces. */
	private _target: string | null = null;

	/** Raised for the one click that a tile forwards to the native input. */
	private _isForwarding = false;

	constructor(private readonly _host: FileShelfHost) {}

	/** Puts the files of a new value in place of everything the field holds, without telling anybody. */
	load(files: readonly File[]): void {
		this.destroy();
		this._host.remember({ items: files.map((file) => this._itemOf(file)), anchors: new Map() });
	}

	/** Makes the held files the ones of the value, keeping what is known of those that were there. */
	match(files: readonly File[]): void {
		const { items, anchors } = this._host.state();

		if (items.length === files.length && items.every((item, index) => item.file === files[index])) {
			return;
		}

		const left = [...items];
		const next = files.map((file) => {
			const index = left.findIndex((item) => item.file === file);

			return index < 0 ? this._itemOf(file) : left.splice(index, 1)[0];
		});

		left.forEach((item) => this._release(item));
		this._host.remember({ items: next, anchors: without(anchors, left) });
	}

	/** Stops the uploads and releases the URLs. Otherwise each file would stay in memory with the page. */
	destroy(): void {
		this._host.state().items.forEach((item) => this._release(item));
	}

	/**
	 * Takes what comes from the dialog, a drop or a paste, and tells what has been refused.
	 *
	 * An inline field for one file has one tile, so a new file replaces it, even a stored one. In
	 * any other field for one file the new one takes the place of the one it has, so it is checked
	 * as if there were none.
	 */
	add(incoming: readonly File[]): void {
		const settings = this._host.settings();
		const { canChange, currents, tiles } = this._host.view();

		if (!canChange || incoming.length === 0) {
			return;
		}

		const { multiple, labels } = settings;
		const isInline = settings.preview === 'inline';

		if (isInline && !multiple && tiles[0]) {
			this.replace(tiles[0], incoming[0]);
			return;
		}

		const { items, anchors } = this._host.state();
		const kept = multiple ? items : [];
		const accepted: HubFileItem[] = [];
		const rejections: HubFileRejection[] = [];
		const keys = new Set(kept.map((item) => fileKey(item.file)));
		let count = kept.length + (isInline && multiple ? currents.length : 0);
		let total = sizeOf(kept);

		for (const file of incoming) {
			const rejection = this._refuse(file, count, total, keys);

			if (rejection) {
				rejections.push(rejection);
				continue;
			}

			keys.add(fileKey(file));
			count++;
			total += file.size;
			accepted.push(this._itemOf(file));
		}

		if (accepted.length > 0) {
			if (!multiple) {
				items.forEach((item) => this._release(item));
			}

			this._hold([...kept, ...accepted], multiple ? anchors : new Map());
			this._sendNew(accepted);
		}

		if (rejections.length > 0) {
			this._host.rejected(rejections);
		}

		const taken = accepted.length > 0 ? [labels.filesSelected(this._host.state().items.length)] : [];

		this._host.announce([...taken, ...rejections.map((rejection) => labels.rejection(rejection))].join(' '));
	}

	/**
	 * Swaps the file of a tile for another, in its place. It tells what a removal tells, and the new
	 * file is checked as if the old one were gone.
	 */
	replace(tile: HubFileTile, file: File): void {
		const { labels, multiple } = this._host.settings();
		const { items, anchors, dismissed } = this._host.state();
		const { item: old, current } = tile;
		const others = old ? items.filter((item) => item.id !== old.id) : items;
		const count = multiple ? this._host.view().count - 1 : 0;
		const rejection = this._refuse(file, count, sizeOf(others), new Set(others.map((item) => fileKey(item.file))));

		if (rejection) {
			this._host.rejected([rejection]);
			this._host.announce(labels.rejection(rejection));
			return;
		}

		const next = this._itemOf(file);

		if (old) {
			const place = anchors.get(old.id);
			const places = without(anchors, [old]);

			this._release(old);
			this._hold(
				items.map((item) => (item.id === old.id ? next : item)),
				place ? places.set(next.id, place) : places
			);
			this._host.removed(old.file);
		} else if (current) {
			this._host.remember({ dismissed: new Set(dismissed).add(current.url) });
			this._hold(multiple ? [...items, next] : [next], multiple ? new Map(anchors).set(next.id, current.url) : anchors);
			this._host.storedRemoved(current);
		}

		this._sendNew([next]);
		this._host.announce(labels.filesSelected(this._host.state().items.length));
	}

	/** Removes a picked file. */
	remove(id: string): void {
		const { disabled, labels } = this._host.settings();
		const { items, anchors } = this._host.state();
		const item = items.find((candidate) => candidate.id === id);

		if (!item || disabled) {
			return;
		}

		const left = items.filter((candidate) => candidate.id !== id);

		this._release(item);
		this._hold(left, without(anchors, [item]));
		this._host.removed(item.file);
		this._host.announce(labels.filesSelected(left.length));
	}

	/** Removes every picked file. */
	clear(): void {
		const { disabled, labels } = this._host.settings();

		if (disabled) {
			return;
		}

		this.destroy();
		this._hold([], new Map());
		this._host.announce(labels.filesSelected(0));
	}

	/**
	 * Removes what a tile shows, a stored file only from view, and moves the focus to the tile that
	 * takes its place, or to the field.
	 *
	 * @param root - Root element of the field.
	 * @param field - Where the focus goes when no tile is left.
	 */
	removeTile(tile: HubFileTile, index: number, root: ParentNode, field: HTMLElement | null | undefined): void {
		if (!this._host.view().canRemove || tile.item?.status === 'uploading') {
			return;
		}

		// The other tiles keep their elements, so the one to focus next can be found before the removal.
		const opens = Array.from(root.querySelectorAll<HTMLElement>('.hub-file-input__tile-open'));
		const next = opens[index + 1] ?? opens[index - 1] ?? field;

		if (tile.item) {
			this.remove(tile.item.id);
		} else if (tile.current) {
			this._host.remember({ dismissed: new Set(this._host.state().dismissed).add(tile.current.url) });
			this._host.storedRemoved(tile.current);
		}

		next?.focus();
	}

	/** Opens the dialog of the browser so that what is chosen takes the place of a tile. */
	pickFor(tile: HubFileTile, native: HTMLElement | null | undefined): void {
		if (!this._host.view().canChange) {
			return;
		}

		this._target = tile.key;
		this._isForwarding = true;
		native?.click();
		this._isForwarding = false;
	}

	/** Forgets the tile when the dialog is closed without choosing anything. */
	forgetTarget(): void {
		this._target = null;
	}

	/**
	 * A click on the native input, which is what opens the dialog. The input stays enabled in a
	 * read-only field so it can take the focus, and the dialog is stopped here. A click that no tile
	 * has sent is a plain pick.
	 */
	nativeClicked(event: { preventDefault(): void }): void {
		if (this._host.settings().readonly) {
			event.preventDefault();
		}

		if (!this._isForwarding) {
			this._target = null;
		}
	}

	/** Takes the files chosen in the dialog, for the tile that asked for them if there is one. */
	take(native: HTMLInputElement): void {
		const files = Array.from(native.files ?? []);
		const target = this._target ? this._host.view().tiles.find((tile) => tile.key === this._target) : null;

		this._target = null;

		if (target && files[0]) {
			this.replace(target, files[0]);
		} else {
			this.add(files);
		}

		// Without this, choosing the very same file again fires no second `change` event.
		native.value = '';
	}

	/** Opens a picked file in another tab. */
	open(item: HubFileItem): void {
		if (!this._host.isBrowser) {
			return;
		}

		let url = item.previewUrl ?? this._openUrls.get(item.id);

		if (!url) {
			url = URL.createObjectURL(item.file);
			this._openUrls.set(item.id, url);
		}

		window.open(url, '_blank', 'noopener');
	}

	/** Sends every file that has not been sent yet. */
	uploadAll(): void {
		this._host
			.state()
			.items.filter((item) => item.status === 'ready' || item.status === 'error')
			.forEach((item) => this.upload(item.id));
	}

	/** Sends a file, again if it was sent before. */
	upload(id: string): void {
		const item = this._host.state().items.find((candidate) => candidate.id === id);

		if (!this._host.send || !item) {
			return;
		}

		this._abort(id);
		this._patch(id, { status: 'uploading', progress: null, error: null, response: null });

		const stop = this._host.send(item.file, id, {
			next: (event) => this._received(id, event),
			error: (error) => this._patch(id, { status: 'error', error }),
			complete: () => {
				// An uploader that ends without saying `done` has also finished well.
				if (this._host.state().items.find((candidate) => candidate.id === id)?.status === 'uploading') {
					this._patch(id, { status: 'done', progress: 100, error: null });
				}
			}
		});

		this._uploads.set(id, stop);
	}

	/** Stops an upload and leaves the file ready to be sent again. */
	cancel(id: string): void {
		if (this._uploads.has(id)) {
			this._abort(id);
			this._patch(id, { status: 'ready', progress: null, error: null, response: null });
		}
	}

	private _received(id: string, event: HubFileUploadEvent): void {
		if (event.status === 'progress') {
			// Without a total there is no percentage, and `null` is what draws a bar with no end.
			const progress = event.total ? Math.round((event.loaded / event.total) * 100) : null;

			this._patch(id, { status: 'uploading', progress });
		} else if (event.status === 'done') {
			// The response is what identifies the file on the server.
			this._patch(id, { status: 'done', progress: 100, error: null, response: event.response ?? null });
		} else {
			this._patch(id, { status: 'error', error: event.error });
		}
	}

	private _sendNew(items: readonly HubFileItem[]): void {
		if (this._host.settings().autoUpload) {
			items.forEach((item) => this.upload(item.id));
		}
	}

	/** Keeps the files and tells the new value, which is a `File` or a list of them. */
	private _hold(items: HubFileItem[], anchors: ReadonlyMap<string, string>): void {
		const files = items.map((item) => item.file);

		this._host.remember({ items, anchors });
		this._host.changed(this._host.settings().multiple ? files : (files[0] ?? null));
	}

	private _refuse(file: File, count: number, total: number, keys: ReadonlySet<string>): HubFileRejection | null {
		const settings = this._host.settings();

		return refuseFile(
			file,
			{ ...settings, maxFiles: settings.multiple ? settings.maxFiles : 1 },
			{ count, total, keys: settings.allowDuplicates ? undefined : keys }
		);
	}

	/**
	 * Wraps a file, with a URL for its image when a browser can paint it and previews are on. HEIC,
	 * TIFF and the like go without one: an `<img>` with them is a broken frame.
	 */
	private _itemOf(file: File): HubFileItem {
		const { preview, imagePreview } = this._host.settings();
		const isPainted =
			this._host.isBrowser && preview !== 'none' && imagePreview && isPreviewableImage(file.type, file.name);

		return {
			id: uuid(),
			file,
			previewUrl: isPainted ? URL.createObjectURL(file) : null,
			status: 'ready',
			progress: null,
			error: null,
			response: null
		};
	}

	private _release(item: HubFileItem): void {
		this._abort(item.id);

		for (const url of [item.previewUrl, this._openUrls.get(item.id)]) {
			if (url) {
				URL.revokeObjectURL(url);
			}
		}

		this._openUrls.delete(item.id);
	}

	private _abort(id: string): void {
		this._uploads.get(id)?.();
		this._uploads.delete(id);
	}

	private _patch(id: string, change: Partial<HubFileItem>): void {
		const { items } = this._host.state();

		if (!items.some((item) => item.id === id)) {
			return;
		}

		this._host.remember({ items: items.map((item) => (item.id === id ? { ...item, ...change } : item)) });
		this._host.uploadsChanged(this._host.state().items);
	}
}

const sizeOf = (items: readonly HubFileItem[]): number => items.reduce((sum, item) => sum + item.file.size, 0);

/** The places of the picked files, without those of some of them. */
function without(anchors: ReadonlyMap<string, string>, items: readonly HubFileItem[]): Map<string, string> {
	const next = new Map(anchors);

	items.forEach((item) => next.delete(item.id));

	return next;
}
