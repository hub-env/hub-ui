import { isPlatformBrowser, KeyValuePipe, NgTemplateOutlet } from '@angular/common';
import {
	booleanAttribute,
	ChangeDetectionStrategy,
	Component,
	computed,
	contentChild,
	DestroyRef,
	ElementRef,
	inject,
	input,
	linkedSignal,
	output,
	PLATFORM_ID,
	signal,
	viewChild,
	ViewEncapsulation
} from '@angular/core';
import { HubFileIconDirective } from '../../directives/file-icon.directive';
import { HubFileDropzoneNoticeDirective } from '../../directives/file-dropzone-notice.directive';
import { HubFilePreviewContext, HubFilePreviewDirective } from '../../directives/file-preview.directive';
import { HubLabelType, HubLabelTypes } from '../../interfaces/common.interface';
import {
	HubCurrentFile,
	HubFileInputAppearance,
	HubFileItem,
	HubFilePreview,
	HubFileRejection
} from '../../interfaces/file-input.interface';
import { HUB_FILE_UPLOADER } from '../../services/file-uploader';
import { HUB_FORMS_CONFIG } from '../../services/forms-config';
import { HubFieldControl } from '../../shared/hub-field-control';
import { FileDrag, filesOf } from '../../utils/file-drag';
import { HubFileValue, toFileArray } from '../../utils/file-value';
import { HubTooltipDirective } from 'ng-hub-ui-utils';
import { FileShelf } from './file-shelf';
import {
	fileFieldDescription,
	type FileFieldSettings,
	type FileFieldState,
	fileFieldView,
	type FileFieldView,
	type HubDropzonePlacement,
	type HubFileTile,
	uploadErrorText
} from './file-view';

/**
 * Accessible file field with drag-and-drop, clipboard paste, per-file constraints, previews and
 * optional upload progress.
 *
 * A full `ng-hub-ui-forms` field: it extends {@link HubFieldControl}, so it binds with
 * `formControlName` / `ngModel` and shares the label, helper text and validation chrome with every
 * other control.
 *
 * The **form value stays native** — a `File` in single mode, a `File[]` in multiple mode, `null`
 * when empty — so it can be handed straight to a `FormData`. The rich per-file state (preview URL,
 * upload status, progress, error) lives in the {@link files} signal instead of contaminating the
 * control. Files the record already has (`currentFile`) are shown next to the picked ones but never
 * reach the value either.
 *
 * Constraints declared as inputs (`accept`, `maxSize`, `minSize`, `maxTotalSize`, `maxFiles`) act as
 * a **filter**: an offending file never reaches the value and surfaces through {@link rejected}.
 * They are enforced by hand rather than delegated to the native `accept` attribute, which only
 * filters the operating-system dialog and is bypassed entirely by a drop or a paste. To make the
 * *control itself* invalid — the right choice when a value can also be patched in programmatically —
 * add the matching validators (`hubAcceptedFiles`, `hubMaxFileSize`, …).
 *
 * Uploading is opt-in and transport-agnostic: register a {@link HubFileUploader} with
 * `provideHubFileUploader()` and the component drives progress, cancel and retry. With no uploader
 * registered it is a pure picker.
 *
 * @example
 * ```html
 * <hub-file-input
 *   formControlName="attachments"
 *   label="Attachments"
 *   [multiple]="true"
 *   accept="image/*,.pdf"
 *   [maxSize]="5 * 1024 * 1024"
 *   [maxFiles]="3"
 *   preview="grid"
 *   (rejected)="notify($event)"
 * />
 * ```
 */
@Component({
	selector: 'hub-file-input',
	imports: [NgTemplateOutlet, KeyValuePipe, HubTooltipDirective],
	templateUrl: './file-input.component.html',
	styleUrl: './file-input.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	host: {
		'[class]': 'classlist()',
		'[class.hub-file-input-host]': 'true',
		'(paste)': 'handlePaste($event)'
	}
})
export class HubFileInputComponent extends HubFieldControl {
	readonly #config = inject(HUB_FORMS_CONFIG);
	readonly #uploader = inject(HUB_FILE_UPLOADER, { optional: true });
	readonly #isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

	protected readonly _labelTypes = HubLabelTypes;

	protected readonly _items = signal<HubFileItem[]>([]);

	/** The control that opened the enlarged image, to give focus back when it closes. */
	#viewerOpener: HTMLElement | null = null;

	/** Releases every object URL and aborts every in-flight upload when the field goes away. */
	private readonly _cleanup = inject(DestroyRef).onDestroy(() => this.#shelf.destroy());

	/** Label text. */
	readonly label = input<string>('');

	/**
	 * How the label is presented.
	 *
	 * A dropzone has no floating or horizontal arrangement to offer — `floating` reuses the room
	 * an empty text control's value occupies, and this field has none — so those two render the
	 * stacked label they have always rendered. `visually-hidden` is the value that does something
	 * here: the label stays bound to the native input and keeps naming it, out of sight.
	 */
	readonly labelType = input<HubLabelType>(HubLabelTypes.Stacked);

	/** Whether more than one file can be held. Switches the control value to `File[]`. */
	readonly multiple = input(false, { transform: booleanAttribute });

	/** Accepted file types, e.g. `image/*,.pdf`. Enforced on drop and paste, not just in the dialog. */
	readonly accept = input<string>('*');

	/** Maximum size per file, in bytes. */
	readonly maxSize = input<number | null>(null);

	/** Minimum size per file, in bytes. Rejects the 0-byte files a failed export produces. */
	readonly minSize = input<number | null>(null);

	/** Maximum combined size of every held file, in bytes. */
	readonly maxTotalSize = input<number | null>(null);

	/**
	 * Maximum number of files. Only meaningful with `multiple`. With `preview="inline"` the stored
	 * files in view count too, a counter shows how many are taken, and the add tile goes away at
	 * the limit.
	 */
	readonly maxFiles = input<number | null>(null);

	/** Whether files can be dropped onto the field. */
	readonly dragDrop = input(true, { transform: booleanAttribute });

	/** Whether files can be pasted into the focused field (e.g. a screenshot). */
	readonly paste = input(true, { transform: booleanAttribute });

	/**
	 * How the held files are rendered: not at all, as a list, or as tiles — under the dropzone with
	 * `grid`, inside the field with `inline`. An `inline` tile alone fills the field; with `multiple`
	 * the tiles form a grid whose last tile adds more files.
	 */
	readonly preview = input<HubFilePreview>('list');

	/**
	 * How much room the empty field takes: the tall dropzone, or one row.
	 *
	 * `compact` is for the field that is not the point of the screen — a logo among four text
	 * inputs, where the panel and its glyph took half a dialog for one small file. It drops the
	 * glyph and the drag copy and keeps the browse control and the constraints; the drop still
	 * works, so the copy is what goes, not the behaviour. An inline grid's add tile is unaffected:
	 * it is already a tile and has no panel to shrink.
	 *
	 * It is the answer for a field that only picks. A field that has to SHOW what it holds gets
	 * its height from `preview="inline"` instead, which needs room for the picture and is sized
	 * through its own `--hub-file-input-inline-*` tokens — the avatar in the inline example is the
	 * compact version of that shape. Asking for both leaves the inline geometry in charge.
	 */
	readonly appearance = input<HubFileInputAppearance>('dropzone');

	/**
	 * The files the record already has, shown by `preview="inline"` among the picked ones: a URL,
	 * whose name and type are read from the URL itself, a {@link HubCurrentFile} when the URL does not
	 * reveal them, or a list of either with `multiple` (a single field shows the first). Display only:
	 * a stored file never reaches the form value, which stays a native `File`, `File[]` or `null`.
	 * Whenever one leaves the field — removed, or replaced by a picked file — {@link currentFileRemoved}
	 * emits it, and it stays hidden until this input changes.
	 */
	readonly currentFile = input<string | HubCurrentFile | readonly (string | HubCurrentFile)[] | null>(null);

	/**
	 * Whether images are painted as images. Off, every file is drawn as its kind icon and no object
	 * URL is minted for a thumbnail — the lighter choice for long lists of photos.
	 */
	readonly imagePreview = input(true, { transform: booleanAttribute });

	/**
	 * Whether the field is read-only: its files stay in view and can be opened, but none can be
	 * picked, dropped, pasted, replaced or removed. Unlike `disabled`, the field keeps its focus and
	 * is still submitted.
	 */
	readonly readonly = input(false, { transform: booleanAttribute });

	/** Whether the user may remove what the field holds — the picked files or the stored ones. */
	readonly clearable = input(true, { transform: booleanAttribute });

	/** Whether the same file can be selected twice (keyed on name, size and last-modified date). */
	readonly allowDuplicates = input(false, { transform: booleanAttribute });

	/** Opens the device camera instead of the file browser, on the platforms that support it. */
	readonly capture = input<'user' | 'environment' | null>(null);

	/** Whether a newly accepted file starts uploading immediately. Ignored with no uploader registered. */
	readonly autoUpload = input(true, { transform: booleanAttribute });

	/** Overrides the "browse" button text coming from the global labels. */
	readonly buttonLabel = input<string | null>(null);

	/** Overrides the dropzone invitation coming from the global labels. */
	readonly dropText = input<string | null>(null);

	/** Overrides the second invitation line coming from the global labels. Pass `''` to hide it. */
	readonly dropSubtext = input<string | null>(null);

	/** Overrides the auto-generated hint that summarizes the active constraints. Pass `''` to hide it. */
	readonly hint = input<string | null>(null);

	/** Extra CSS classes applied to the host element. */
	readonly classlist = input<string>('');

	/** Emits the native value whenever the selection changes. */
	readonly valueChange = output<HubFileValue>();

	/** Emits the files refused by the declared constraints, with the reason for each. */
	readonly rejected = output<HubFileRejection[]>();

	/** Emits a picked file that left the selection — removed, or replaced through its tile. */
	readonly fileRemoved = output<File>();

	/**
	 * Emits a stored file that left the field — removed, or replaced by a picked file. The form value
	 * never held it, so this is the application's cue to delete it on the server.
	 */
	readonly currentFileRemoved = output<HubCurrentFile>();

	/** Emits the full item list whenever an upload changes status or progress. */
	readonly uploadStateChange = output<readonly HubFileItem[]>();

	/** The hidden native file input, kept focusable so the dropzone label activates it. */
	protected readonly nativeInput = viewChild<ElementRef<HTMLInputElement>>('nativeInput');

	/** The dialog that shows a picked image enlarged. */
	protected readonly viewer = viewChild<ElementRef<HTMLDialogElement>>('viewer');

	/** Projected per-file icon template. */
	protected readonly iconTpt = contentChild(HubFileIconDirective);

	/** Projected per-file preview template, replacing the built-in item rendering. */
	protected readonly previewTpt = contentChild(HubFilePreviewDirective);

	/** Projected notice rendered between the glyph and the invitation. */
	protected readonly noticeTpt = contentChild(HubFileDropzoneNoticeDirective);

	/** Whether a drag is currently hovering the dropzone. */
	protected readonly isDragging = signal(false);

	/** Latest message for the screen-reader live region. */
	protected readonly announcement = signal('');

	/** The tile whose image the viewer shows, or `null` while it is closed. */
	protected readonly _viewing = signal<HubFileTile | null>(null);

	/** The rich, per-file state of the current selection. */
	readonly files = this._items.asReadonly();

	/** Whether at least one file is currently uploading. Gate a submit button on this. */
	readonly uploading = computed<boolean>(() => this._items().some((item) => item.status === 'uploading'));

	/** Whether an uploader is registered, which is what enables progress, cancel and retry. */
	protected readonly hasUploader = !!this.#uploader;

	/** The resolved, localizable labels. */
	protected readonly labels = computed(() => this.#config.fileInput);

	/** Text of the browse action. */
	protected readonly browseLabel = computed<string>(() => this.buttonLabel() ?? this.labels().browse);

	/** The dropzone invitation. */
	protected readonly dropTextLabel = computed<string>(() => this.dropText() ?? this.labels().dropHere);

	/** The second invitation line. Empty renders nothing. */
	protected readonly dropSubtextLabel = computed<string>(() => this.dropSubtext() ?? this.labels().dropSubtext);

	/** The hint summarizing the active constraints. */
	protected readonly constraintsHint = computed<string>(() => this.#view().hint);

	/** Whether the user may pick, drop, paste or replace a file. */
	protected readonly _canChange = computed<boolean>(() => this.#view().canChange);

	/** Whether the user may remove what the field holds. */
	protected readonly _canRemove = computed<boolean>(() => this.#view().canRemove);

	/** Whether the empty field is drawn as one row rather than as a panel. */
	protected readonly _isCompact = computed<boolean>(() => this.appearance() === 'compact');

	/** Whether the files sit inside the field (`preview="inline"`), single or multiple. */
	protected readonly _isInline = computed<boolean>(() => this.preview() === 'inline');

	/** One file filling the whole field. */
	protected readonly _inlineSingle = computed<boolean>(() => this._isInline() && !this.multiple());

	/** A grid of tiles inside the field, ending in the add tile. */
	protected readonly _inlineMultiple = computed<boolean>(() => this._isInline() && this.multiple());

	/**
	 * Which files a list renders: `list` always, and `grid` only when a projected `hubFilePreview`
	 * template asks for its own item rendering — otherwise `grid` draws tiles.
	 */
	protected readonly _listPreview = computed<'list' | 'grid' | null>(() => {
		const preview = this.preview();

		if (preview === 'list') {
			return 'list';
		}

		return preview === 'grid' && this.previewTpt() ? 'grid' : null;
	});

	/**
	 * Stored files the user removed or replaced, by URL. `linkedSignal` empties it whenever
	 * `currentFile` changes, so the next record's stored files come back into view on their own.
	 */
	readonly #dismissed = linkedSignal<unknown, ReadonlySet<string>>({
		source: this.currentFile,
		computation: () => new Set<string>()
	});

	/**
	 * Picked files that replaced a stored one, keyed by item id, so the new file takes the stored
	 * file's place in the grid instead of moving to the end.
	 */
	readonly #anchors = signal<ReadonlyMap<string, string>>(new Map());

	/** Images that failed to load; their tiles draw the image icon instead. */
	readonly #broken = signal<ReadonlySet<string>>(new Set());

	/** Everything the field shows, worked out from its inputs and from what it holds. */
	readonly #view = computed<FileFieldView>(() => fileFieldView(this.#settings(), this.#state()));

	/** The stored files still in view. A single field shows the first only. */
	protected readonly _currents = computed<HubCurrentFile[]>(() => this.#view().currents);

	/**
	 * The tiles, in the order they are shown. In an inline grid the stored files come first, in the
	 * input's order, and a picked file that replaced one of them takes its place; the other picked
	 * files follow in the value's order. A single field shows its held file, or else its stored one.
	 */
	protected readonly _tiles = computed<HubFileTile[]>(() => this.#view().tiles);

	/** How many files the field holds: the picked ones, plus the stored ones an inline grid shows. */
	protected readonly _heldCount = computed<number>(() => this.#view().count);

	/** Whether an inline grid is full, which takes its add tile away. */
	protected readonly _atLimit = computed<boolean>(() => this.#view().isFull);

	/** Whether the dropzone currently accepts a drop. */
	protected readonly dropEnabled = computed<boolean>(() => this.#view().canDrop);

	/**
	 * Where the dropzone goes. List and grid always keep it. Inline keeps it while the field is
	 * empty, turns it into the add tile at the end of a grid, and drops it for a filled single field,
	 * a full grid, or one that cannot take files.
	 */
	protected readonly _dropzone = computed<HubDropzonePlacement>(() => this.#view().dropzone);

	/** Whether the "3 of 5 files" counter is shown. */
	protected readonly _showCount = computed<boolean>(() => this.#view().showsCount);

	/** The ids the native input is described by: the constraints hint and the counter. */
	protected readonly _describedBy = computed<string | null>(() => fileFieldDescription(this.id, this.#view()));

	readonly #drag = new FileDrag({
		enabled: () => this.dropEnabled(),
		active: (dragging) => this.isDragging.set(dragging),
		dropped: (files) => {
			this.#shelf.add(files);
			this.handleBlur();
		}
	});

	/** What the field does with its files. The value, the outputs and the signals stay here. */
	readonly #shelf = new FileShelf({
		isBrowser: this.#isBrowser,
		send: this.#uploader
			? (file, id, observer) => {
					const subscription = this.#uploader!.upload(file, { id }).subscribe(observer);

					return () => subscription.unsubscribe();
				}
			: null,
		settings: () => this.#settings(),
		view: () => this.#view(),
		state: () => this.#state(),
		remember: ({ items, dismissed, anchors }) => {
			if (items) {
				this._items.set(items);
			}

			if (dismissed) {
				this.#dismissed.set(dismissed);
			}

			if (anchors) {
				this.#anchors.set(anchors);
			}
		},
		announce: (message) => this.#announce(message),
		changed: (value) => {
			this.onChange?.(value);
			this.valueChange.emit(value);
		},
		rejected: (rejections) => this.rejected.emit(rejections),
		removed: (file) => this.fileRemoved.emit(file),
		storedRemoved: (current) => this.currentFileRemoved.emit(current),
		uploadsChanged: (items) => this.uploadStateChange.emit(items)
	});

	/**
	 * Derives the native validation errors from the held files rather than from the DOM.
	 *
	 * The hidden native input is emptied after every `change` so the same file can be picked twice,
	 * and it never sees a dropped or pasted file at all. Its `validity` therefore reports
	 * `valueMissing` even when files are held — reading it would mark a satisfied field as required.
	 *
	 * @param _target - Ignored; the file state is the source of truth.
	 */
	protected override updateNativeErrors(_target?: EventTarget | null): void {
		if (this._control) {
			return;
		}

		this._nativeErrors.set(this.required() && this._items().length === 0 ? { required: true } : null);
	}

	/**
	 * Resolves a human-readable message for a failed upload.
	 *
	 * @param item - The item in the `error` state.
	 * @returns The error message.
	 */
	protected errorText(item: HubFileItem): string {
		return uploadErrorText(item);
	}

	writeValue(value: HubFileValue | FileList): void {
		this.#shelf.load(toFileArray(value));
	}

	/** Opens the native file dialog. */
	open(): void {
		if (this._canChange()) {
			this.nativeInput()?.nativeElement.click();
		}
	}

	/**
	 * Removes a file from the selection, aborting its upload and releasing its preview.
	 *
	 * @param id - The id of the item to remove.
	 */
	remove(id: string): void {
		this.#shelf.remove(id);
	}

	/** Removes every file, aborting any upload in flight. */
	clear(): void {
		this.#shelf.clear();
	}

	/** Uploads every file that has not been uploaded yet. No-op without a registered uploader. */
	upload(): void {
		this.#shelf.uploadAll();
	}

	/**
	 * Aborts an in-flight upload, returning the file to the `ready` state.
	 *
	 * @param id - The id of the uploading item.
	 */
	cancel(id: string): void {
		this.#shelf.cancel(id);
	}

	/**
	 * Re-runs the upload of a file, typically after a failure.
	 *
	 * @param id - The id of the item to upload again.
	 */
	retry(id: string): void {
		this.#shelf.upload(id);
	}

	/**
	 * Reads the files chosen through the native dialog. A pick started from a tile's "Replace" pill
	 * swaps that tile's file; any other pick adds.
	 *
	 * @param event - The `change` event of the hidden native input.
	 */
	protected handleNativeChange(event: Event): void {
		this.#shelf.take(event.target as HTMLInputElement);
	}

	/**
	 * Accepts files dropped onto the field.
	 *
	 * @param event - The drop event.
	 */
	protected handleDrop(event: DragEvent): void {
		this.#drag.drop(event);
	}

	/**
	 * Highlights the dropzone once a drag carrying files enters it.
	 *
	 * @param event - The dragenter event.
	 */
	protected handleDragEnter(event: DragEvent): void {
		this.#drag.enter(event);
	}

	/**
	 * Keeps the drop target alive. A `dragover` that does not call `preventDefault` refuses the drop.
	 *
	 * @param event - The dragover event.
	 */
	protected handleDragOver(event: DragEvent): void {
		this.#drag.over(event);
	}

	/**
	 * Un-highlights the dropzone, but only once the drag has left it *and* all of its children.
	 *
	 * @param event - The dragleave event.
	 */
	protected handleDragLeave(event: DragEvent): void {
		this.#drag.leave(event);
	}

	/**
	 * Accepts files pasted into the focused field, e.g. a screenshot from the clipboard.
	 *
	 * @param event - The paste event.
	 */
	protected handlePaste(event: ClipboardEvent): void {
		if (!this.paste() || !this._canChange() || this._atLimit()) {
			return;
		}

		const files = filesOf(event.clipboardData);

		if (files.length > 0) {
			event.preventDefault();
			this.#shelf.add(files);
		}
	}

	/**
	 * Builds the context handed to a projected `hubFilePreview` template.
	 *
	 * @param item - The item being rendered.
	 * @returns The template context, complete with the actions the item needs.
	 */
	protected previewContext(item: HubFileItem): HubFilePreviewContext {
		return {
			$implicit: item,
			remove: () => this.remove(item.id),
			retry: () => this.retry(item.id),
			cancel: () => this.cancel(item.id)
		};
	}

	/**
	 * Opens a picked file: an image enlarged in the viewer, anything else in a new tab. Stored files
	 * never come through here — their tile is a plain link to their URL.
	 *
	 * @param tile - The tile being opened.
	 * @param event - The click, whose target gets focus back when the viewer closes.
	 */
	protected openTile(tile: HubFileTile, event: Event): void {
		if (!tile.item) {
			return;
		}

		if (tile.src) {
			this.#viewerOpener = event.currentTarget as HTMLElement;
			this._viewing.set(tile);
			this.viewer()?.nativeElement.showModal();
			return;
		}

		this.#shelf.open(tile.item);
	}

	/** Closes the enlarged image. */
	protected closeViewer(): void {
		this.viewer()?.nativeElement.close();
	}

	/**
	 * Closes the viewer on a click on its backdrop, which lands on the `<dialog>` itself.
	 *
	 * @param event - The click inside the dialog.
	 */
	protected handleViewerClick(event: MouseEvent): void {
		if (event.target === this.viewer()?.nativeElement) {
			this.closeViewer();
		}
	}

	/**
	 * Clears the viewer and hands focus back to the tile that opened it. The `close` event covers
	 * every way out: the close button, the backdrop, and Escape.
	 */
	protected handleViewerClose(): void {
		this._viewing.set(null);
		this.#viewerOpener?.focus();
		this.#viewerOpener = null;
	}

	/**
	 * Starts replacing one tile's file: remembers the tile and opens the dialog. The next `change`
	 * swaps that file in place; a cancelled dialog forgets the tile.
	 *
	 * @param tile - The tile whose file is being replaced.
	 */
	protected replaceTile(tile: HubFileTile): void {
		this.#shelf.pickFor(tile, this.nativeInput()?.nativeElement);
	}

	/** Forgets the pending replacement when the file dialog is dismissed without a pick. */
	protected cancelReplace(): void {
		this.#shelf.forgetTarget();
	}

	/**
	 * Removes a tile's file — a picked one from the value, a stored one from view, announced through
	 * {@link currentFileRemoved} — and moves focus to the tile that takes its place, or to the field.
	 *
	 * @param tile - The tile to remove.
	 * @param index - Its position, to find the tile focus moves to.
	 */
	protected removeTile(tile: HubFileTile, index: number): void {
		this.#shelf.removeTile(tile, index, this._elementRef.nativeElement, this.nativeInput()?.nativeElement);
	}

	/**
	 * Delete and Backspace remove the focused tile, the way a chip or a tag is removed in a field.
	 *
	 * @param event - The keydown on the tile's open control.
	 * @param tile - The tile.
	 * @param index - Its position.
	 */
	protected handleTileKeydown(event: KeyboardEvent, tile: HubFileTile, index: number): void {
		if (event.key !== 'Delete' && event.key !== 'Backspace') {
			return;
		}

		event.preventDefault();
		this.removeTile(tile, index);
	}

	/**
	 * Falls back to the image icon when an image does not load — a stored URL that is gone, or a
	 * guess from `accept` that turned out wrong.
	 *
	 * @param src - The URL that failed.
	 */
	protected markBroken(src: string): void {
		this.#broken.update((broken) => new Set(broken).add(src));
	}

	/**
	 * Keeps a read-only field from opening the file dialog, and tells a plain pick from a replacing
	 * one. The native input stays enabled so it can still take focus, and a click on it — including
	 * the one a label forwards — is what opens the dialog.
	 *
	 * @param event - The click reaching the native input.
	 */
	protected guardNativeClick(event: Event): void {
		this.#shelf.nativeClicked(event);
	}

	#settings(): FileFieldSettings {
		return {
			label: this.label(),
			labels: this.labels(),
			hint: this.hint(),
			multiple: this.multiple(),
			accept: this.accept(),
			minSize: this.minSize(),
			maxSize: this.maxSize(),
			maxTotalSize: this.maxTotalSize(),
			maxFiles: this.maxFiles(),
			allowDuplicates: this.allowDuplicates(),
			autoUpload: this.autoUpload(),
			disabled: this.disabled(),
			readonly: this.readonly(),
			clearable: this.clearable(),
			dragDrop: this.dragDrop(),
			preview: this.preview(),
			drawsFiles: Boolean(this.previewTpt()),
			imagePreview: this.imagePreview(),
			currentFile: this.currentFile()
		};
	}

	#state(): FileFieldState {
		return {
			items: this._items(),
			dismissed: this.#dismissed(),
			anchors: this.#anchors(),
			broken: this.#broken()
		};
	}

	/**
	 * Publishes a message to the live region, forcing a re-announcement of identical text.
	 *
	 * @param message - The message to announce.
	 */
	#announce(message: string): void {
		if (!message) {
			return;
		}

		// A screen reader ignores a live region whose text did not change; the zero-width space makes
		// two consecutive identical messages differ.
		this.announcement.set(this.announcement() === message ? `${message}\u200b` : message);
	}
}
