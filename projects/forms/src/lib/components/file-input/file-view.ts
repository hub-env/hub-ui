import type { HubCurrentFile, HubFileInputLabels, HubFileItem, HubFilePreview } from '../../interfaces/file-input.interface';
import { resolveCurrentFile, urlFileName } from '../../utils/current-file';
import { describeLimits, type FileLimits } from '../../utils/file-drag';
import { acceptsOnlyImages, fileExtension, fileKind, HubFileKind, isPreviewableImage } from '../../utils/file-kind';

/**
 * One tile of `preview="inline"` or `preview="grid"`: a picked file or a stored one, drawn the same
 * way — its image, or its kind icon and its name.
 */
export interface HubFileTile {
	/** Stable identity in the list: `item:<id>` or `current:<url>`. */
	readonly key: string;
	/** The name shown and read out; the field's label, or the stand-in, when the name is unknown. */
	readonly name: string;
	/** The name without its extension, the part that gives way to an ellipsis when space runs out. */
	readonly stem: string;
	/** The extension with its dot, kept whole so a truncated name still says what the file is. */
	readonly ext: string;
	/** The family, which picks the icon when there is no image to paint. */
	readonly kind: HubFileKind;
	/** The image to paint, or `null` to draw the kind icon and the name instead. */
	readonly src: string | null;
	/** The held item, or `null` for a stored file. */
	readonly item: HubFileItem | null;
	/** The stored file, or `null` for a held item. */
	readonly current: HubCurrentFile | null;
}

/** Where the dropzone goes: the full box, the add tile at the end of the grid, or nowhere. */
export type HubDropzonePlacement = 'zone' | 'add' | 'none';

/** The options of a file field that decide what it holds and what it shows. */
export interface FileFieldSettings extends FileLimits {
	readonly label: string;
	readonly labels: HubFileInputLabels;
	readonly hint: string | null;
	readonly multiple: boolean;
	readonly allowDuplicates: boolean;
	readonly autoUpload: boolean;
	readonly disabled: boolean;
	readonly readonly: boolean;
	readonly clearable: boolean;
	readonly dragDrop: boolean;
	readonly preview: HubFilePreview;
	/** Whether the application draws each file by itself. */
	readonly drawsFiles: boolean;
	readonly imagePreview: boolean;
	readonly currentFile: string | HubCurrentFile | readonly (string | HubCurrentFile)[] | null;
}

/** What a file field remembers. */
export interface FileFieldState {
	/** The picked files, in the order of the value. */
	readonly items: HubFileItem[];
	/** Stored files removed or replaced, by URL. */
	readonly dismissed: ReadonlySet<string>;
	/** Stored file each picked one has replaced, by item id, so it takes its place in the grid. */
	readonly anchors: ReadonlyMap<string, string>;
	/** Images that failed to load; their tiles draw the image icon instead. */
	readonly broken: ReadonlySet<string>;
}

/** What a file field shows. */
export interface FileFieldView {
	readonly tiles: HubFileTile[];
	/** Stored files still in view. */
	readonly currents: HubCurrentFile[];
	/** Picked files, plus the stored ones of an inline grid. */
	readonly count: number;
	/** Whether an inline grid is full, which takes its add tile away. */
	readonly isFull: boolean;
	/** Whether the user may pick, drop, paste or replace a file. */
	readonly canChange: boolean;
	readonly canRemove: boolean;
	readonly canDrop: boolean;
	readonly dropzone: HubDropzonePlacement;
	/** Whether the "3 of 5 files" counter is shown. */
	readonly showsCount: boolean;
	/** The constraints, written out. */
	readonly hint: string;
}

/**
 * Builds a tile, splitting off the extension so that only the rest gives way to the ellipsis, and
 * leaving out the image when previews are off or it has failed to load.
 */
function tileOf(
	{ imagePreview }: FileFieldSettings,
	{ broken }: FileFieldState,
	tile: Pick<HubFileTile, 'key' | 'name' | 'kind' | 'src' | 'item' | 'current'>
): HubFileTile {
	const { name, src } = tile;
	const dot = fileExtension(name) ? name.lastIndexOf('.') : -1;

	return {
		...tile,
		stem: dot > 0 ? name.slice(0, dot) : name,
		ext: dot > 0 ? name.slice(dot) : '',
		src: src && imagePreview && !broken.has(src) ? src : null
	};
}

function itemTile(settings: FileFieldSettings, state: FileFieldState, item: HubFileItem): HubFileTile {
	const { name, type } = item.file;

	return tileOf(settings, state, {
		key: `item:${item.id}`,
		name,
		kind: fileKind(type, name),
		src: item.previewUrl,
		item,
		current: null
	});
}

/** The tile of a stored file, whose kind is guessed from its type, its name or its URL. */
function currentTile(settings: FileFieldSettings, state: FileFieldState, current: HubCurrentFile): HubFileTile {
	// An explicit name without an extension ("Signed contract") says nothing about the type; the
	// URL may still end in one.
	const hint = fileExtension(current.name) ? current.name : urlFileName(current.url);
	let kind = fileKind(current.type, hint);
	let previewable = isPreviewableImage(current.type, hint);

	// `/api/companies/1/logo` reveals nothing, but in a field that only accepts images the stored
	// file is one. If the guess is wrong the `<img>` fails and the image icon takes its place.
	if (kind === 'generic' && acceptsOnlyImages(settings.accept)) {
		kind = 'image';
		previewable = true;
	}

	return tileOf(settings, state, {
		key: `current:${current.url}`,
		// A stored file with no name — a bare `data:` URL, an opaque API path — is the field's own value,
		// so it takes the field's label ("Remove Logo"); the generic stand-in is for a field with none.
		name: current.name || settings.label || settings.labels.currentFile,
		kind,
		src: previewable ? current.url : null,
		item: null,
		current
	});
}

/** Every stored file the field names, in its order, the dismissed ones included. */
export function storedFiles({ preview, currentFile }: Pick<FileFieldSettings, 'preview' | 'currentFile'>): HubCurrentFile[] {
	return preview === 'inline'
		? [currentFile]
				.flat()
				.map((value) => resolveCurrentFile(value))
				.filter((current): current is HubCurrentFile => current !== null)
		: [];
}

/**
 * The tiles, in the order they are shown. In an inline grid the stored files come first, and a
 * picked file that replaced one of them takes its place; the other picked files follow in the
 * order of the value. A single field shows its picked file, or else its stored one.
 */
function tilesOf(settings: FileFieldSettings, state: FileFieldState, currents: HubCurrentFile[]): HubFileTile[] {
	const { items, dismissed, anchors } = state;
	const ofItem = (item: HubFileItem) => itemTile(settings, state, item);
	const ofCurrent = (current: HubCurrentFile) => currentTile(settings, state, current);

	if (settings.preview === 'grid') {
		return settings.drawsFiles ? [] : items.map(ofItem);
	}

	if (settings.preview !== 'inline') {
		return [];
	}

	if (!settings.multiple) {
		return items[0] ? [ofItem(items[0])] : currents.map(ofCurrent);
	}

	const tiles: HubFileTile[] = [];
	const placed = new Set<string>();
	const byAnchor = new Map(items.map((item) => [anchors.get(item.id), item]));

	for (const current of storedFiles(settings)) {
		if (!dismissed.has(current.url)) {
			tiles.push(ofCurrent(current));
			continue;
		}

		const replacement = byAnchor.get(current.url);

		if (replacement) {
			tiles.push(ofItem(replacement));
			placed.add(replacement.id);
		}
	}

	return [...tiles, ...items.filter((item) => !placed.has(item.id)).map(ofItem)];
}

/** Works out what a file field shows, from its options and what it holds. */
export function fileFieldView(settings: FileFieldSettings, state: FileFieldState): FileFieldView {
	const { multiple, maxFiles } = settings;
	const isInline = settings.preview === 'inline';
	const isGrid = isInline && multiple;
	const visible = storedFiles(settings).filter((current) => !state.dismissed.has(current.url));
	const currents = multiple ? visible : visible.slice(0, 1);
	const tiles = tilesOf(settings, state, currents);
	const count = state.items.length + (isGrid ? currents.length : 0);
	const isFull = isGrid && maxFiles != null && count >= maxFiles;
	const canChange = !settings.disabled && !settings.readonly;
	let dropzone: HubDropzonePlacement = 'zone';

	if (isInline && tiles.length > 0) {
		dropzone = isGrid && canChange && !isFull ? 'add' : 'none';
	}

	return {
		tiles,
		currents,
		count,
		isFull,
		canChange,
		canRemove: canChange && settings.clearable,
		canDrop: settings.dragDrop && canChange && !isFull,
		dropzone,
		showsCount: isGrid && maxFiles != null,
		hint: settings.hint ?? describeLimits(settings.labels, { ...settings, maxFiles: multiple ? maxFiles : null })
	};
}

/** The ids the native input is described by: the hint and the counter. */
export function fileFieldDescription(id: string, { hint, dropzone, showsCount }: FileFieldView): string | null {
	const ids = [hint && dropzone !== 'none' ? `${id}-hint` : null, showsCount ? `${id}-count` : null].filter(
		(one): one is string => one !== null
	);

	return ids.length ? ids.join(' ') : null;
}

/** A readable message for a failed upload. */
export function uploadErrorText({ error }: HubFileItem): string {
	return (error as { message?: string } | null)?.message ?? String(error ?? '');
}
