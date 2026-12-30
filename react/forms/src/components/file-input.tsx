import {
	forwardRef,
	useCallback,
	useContext,
	useEffect,
	useImperativeHandle,
	useRef,
	useState,
	type ClipboardEvent,
	type MouseEvent,
	type ReactElement,
	type ReactNode,
	type Ref,
	type RefObject
} from 'react';
import { HubHost, hubClassNames, useHubEvent, useHubLayoutEffect } from 'react-hub-ui-utils';
import { FileShelf, type FileUploadObserver } from '../../../../projects/forms/src/lib/components/file-input/file-shelf';
import {
	fileFieldDescription,
	fileFieldView,
	storedFiles,
	type FileFieldSettings,
	type FileFieldState,
	type HubFileTile
} from '../../../../projects/forms/src/lib/components/file-input/file-view';
import type {
	HubCurrentFile,
	HubFileInputAppearance,
	HubFileItem,
	HubFilePreview,
	HubFileRejection
} from '../../../../projects/forms/src/lib/interfaces/file-input.interface';
import type { HubFileIconContext, HubFilePreviewContext } from '../../../../projects/forms/src/lib/interfaces/file-templates';
import { FileDrag, filesOf } from '../../../../projects/forms/src/lib/utils/file-drag';
import { toFileArray, type HubFileValue } from '../../../../projects/forms/src/lib/utils/file-value';
import { HUB_FORMS_CONFIG } from '../shared/config';
import { useFieldValue, useHubFieldControl, type HubFieldProps } from '../shared/field-control';
import { FieldFeedback, FieldLabel, FieldText } from '../shared/field-parts';
import type { HubFieldHandle } from '../shared/form-control';
import { hostPropsOf } from '../shared/host-props';
import { Row, Tile } from './file-input-parts';
import { HUB_FILE_UPLOADER, sendFile } from './file-uploader';

/** Type of the value of a {@link HubFileInput}: a list with `multiple`, and one file without it. */
export type HubFileInputValueOf<Multiple extends boolean> = Multiple extends true ? File[] : File | null;

export interface HubFileInputProps<Multiple extends boolean = false> extends Omit<
	HubFieldProps<HubFileInputValueOf<Multiple>>,
	'value' | 'defaultValue'
> {
	/** The files, as the browser gives them. Without it the field keeps its own. */
	value?: HubFileInputValueOf<Multiple> | null;
	/** Files to start with, and the ones a `reset` of the form goes back to. */
	defaultValue?: HubFileInputValueOf<Multiple> | null;
	/** Takes several files, and then the value is a list. @default false */
	multiple?: Multiple;
	/** Files it takes, such as `image/*,.pdf`. What is dropped or pasted is checked too. @default '*' */
	accept?: string;
	/** Largest size of each file, in bytes. */
	maxSize?: number | null;
	/** Smallest size of each file, in bytes. It leaves out the empty files of an export gone wrong. */
	minSize?: number | null;
	/** Largest size of all the files together, in bytes. */
	maxTotalSize?: number | null;
	/**
	 * How many files it takes, with `multiple`. With `preview="inline"` the stored files in view
	 * count too, a counter shows how many there are, and the tile that adds more goes at the limit.
	 */
	maxFiles?: number | null;
	/** Lets files be dropped on the field. @default true */
	dragDrop?: boolean;
	/** Lets files be pasted while the focus is in the field, such as a screenshot. @default true */
	paste?: boolean;
	/**
	 * How the files are shown: not at all, in a list, or as tiles, under the dropzone with `grid` and
	 * inside the field with `inline`. @default 'list'
	 */
	preview?: HubFilePreview;
	/**
	 * Room the empty field takes: the tall dropzone, or a single row with `compact`, which still
	 * takes a drop but does not say so. With `preview="inline"` the tiles decide. @default 'dropzone'
	 */
	appearance?: HubFileInputAppearance;
	/**
	 * Files the record already has, shown by `preview="inline"` next to the picked ones: an address,
	 * a {@link HubCurrentFile} when the address does not tell the name or the type, or a list of
	 * them with `multiple`. They are never part of the value. One that is removed or replaced stays
	 * out of sight until this changes, and `onCurrentFileRemoved` tells which one it was.
	 */
	currentFile?: string | HubCurrentFile | readonly (string | HubCurrentFile)[] | null;
	/** Shows the images as images. Without it each file has its icon, which is lighter for many photos. @default true */
	imagePreview?: boolean;
	/** Lets the files be seen and opened, but not changed. The field keeps the focus. @default false */
	readonly?: boolean;
	/** Lets the files be removed. @default true */
	clearable?: boolean;
	/** Takes the same file twice: same name, size and date. @default false */
	allowDuplicates?: boolean;
	/** Opens the camera instead of the files, on a phone. */
	capture?: 'user' | 'environment' | null;
	/** Sends each file as soon as it is taken, when there is a `HubFileUploaderProvider`. @default true */
	autoUpload?: boolean;
	/** Text of the button that opens the files. By default, the one of `HubFormsProvider`. */
	buttonLabel?: string | null;
	/** Invitation of the dropzone. By default, the one of `HubFormsProvider`. */
	dropText?: string | null;
	/** Second line of the invitation. With `''` there is none. */
	dropSubtext?: string | null;
	/** Text under the dropzone. By default it tells the constraints, and with `''` there is none. */
	hint?: string | null;
	/** A notice inside the dropzone, between the icon and the invitation. */
	dropzoneNotice?: ReactNode;
	/** Paints the icon of a file that is not an image. */
	renderIcon?: (context: HubFileIconContext) => ReactNode;
	/** Paints the whole file, in the list and in the grid. The context has what its buttons need. */
	renderPreview?: (context: HubFilePreviewContext) => ReactNode;
	/** Called with the files that have not passed, each with the reason. */
	onRejected?: (rejections: HubFileRejection[]) => void;
	/** Called with a picked file that has been removed or replaced. */
	onFileRemoved?: (file: File) => void;
	/** Called with a stored file that has been removed or replaced, which is when to delete it on the server. */
	onCurrentFileRemoved?: (file: HubCurrentFile) => void;
	/** Called with all the files when the upload of one of them moves on. */
	onUploadStateChange?: (items: readonly HubFileItem[]) => void;
}

/** What the `ref` of a {@link HubFileInput} holds. */
export interface HubFileInputHandle extends HubFieldHandle {
	/** The files with their image and the state of their upload. */
	readonly files: readonly HubFileItem[];
	/** Whether some file is being sent. Wait for it before you send the form. */
	readonly uploading: boolean;
	/** Opens the dialog of the browser to pick files. */
	open(): void;
	/** Removes a file, by the `id` of its item, and stops its upload. */
	remove(id: string): void;
	/** Removes every file. */
	clear(): void;
	/** Sends every file that has not been sent. */
	upload(): void;
	/** Stops an upload. The file stays, ready to be sent again. */
	cancel(id: string): void;
	/** Sends a file again, by the `id` of its item. */
	retry(id: string): void;
}

/** What the field remembers. The stored files out of sight count only for the `currentFile` they come from. */
interface Kept extends FileFieldState {
	from: string;
}

const NOTHING: ReadonlySet<string> = new Set();
const EMPTY: Kept = { items: [], dismissed: NOTHING, anchors: new Map(), broken: NOTHING, from: '' };

/** Adds the files to what a form sends. A script cannot give them to a hidden control. */
function useFormFiles(element: RefObject<HTMLElement | null>, name: string | undefined, files: () => File[]): void {
	const append = useHubEvent((event: FormDataEvent) => files().forEach((file) => event.formData.append(name!, file)));
	useEffect(() => {
		const form = name ? element.current?.closest('form') : null;
		if (!form) return;
		form.addEventListener('formdata', append);
		return () => form.removeEventListener('formdata', append);
	}, [element, name, append]);
}

function HubFileInputInner<Multiple extends boolean>(
	given: HubFileInputProps<Multiple>,
	ref: Ref<HubFileInputHandle>
): ReactElement {
	const {
		multiple = false,
		accept = '*',
		maxSize = null,
		minSize = null,
		maxTotalSize = null,
		maxFiles = null,
		dragDrop = true,
		paste = true,
		preview = 'list',
		appearance = 'dropzone',
		currentFile = null,
		imagePreview = true,
		readonly = false,
		clearable = true,
		allowDuplicates = false,
		capture = null,
		autoUpload = true,
		buttonLabel,
		dropText,
		dropSubtext,
		hint = null,
		dropzoneNotice,
		renderIcon,
		renderPreview,
		onRejected,
		onFileRemoved,
		onCurrentFileRemoved,
		onUploadStateChange,
		...props
	} = given as unknown as HubFileInputProps<boolean>;
	const { label = '', labelType, disabled = false, name } = props;
	const { fileInput: labels } = useContext(HUB_FORMS_CONFIG);
	const uploader = useContext(HUB_FILE_UPLOADER);

	/* The methods need what has just changed, before React paints it. */
	const held = useRef(EMPTY);
	const [kept, keep] = useState(EMPTY);
	const native = useRef<HTMLInputElement | null>(null);
	const viewer = useRef<HTMLDialogElement | null>(null);
	const opener = useRef<HTMLElement | null>(null);
	const [viewing, setViewing] = useState<HubFileTile | null>(null);
	const [isDragging, setDragging] = useState(false);
	const [announcement, setAnnouncement] = useState('');

	/* The native input is emptied after each pick and never sees a drop, so it cannot tell if a file is missing. */
	const field = useHubFieldControl(props as HubFieldProps<HubFileValue>, () =>
		props.required && held.current.items.length === 0 ? { required: true } : null
	);
	const [value, change] = useFieldValue<HubFileValue>(props as HubFieldProps<HubFileValue>, null, field);

	const settings: FileFieldSettings = {
		label,
		labels,
		hint,
		multiple,
		accept,
		minSize,
		maxSize,
		maxTotalSize,
		maxFiles,
		allowDuplicates,
		autoUpload,
		disabled,
		readonly,
		clearable,
		dragDrop,
		preview,
		drawsFiles: Boolean(renderPreview),
		imagePreview,
		currentFile
	};
	/* Compared by what it says, because a list written in the JSX is another one each time. */
	const from = JSON.stringify(storedFiles(settings));
	const stateOf = (state: Kept): FileFieldState => (state.from === from ? state : { ...state, dismissed: NOTHING });
	const view = fileFieldView(settings, stateOf(kept));
	const { tiles, dropzone } = view;

	const latest = useRef({ settings, stateOf, from, uploader });
	useHubLayoutEffect(() => {
		latest.current = { settings, stateOf, from, uploader };
	});
	const events = {
		changed: useHubEvent(change),
		rejected: useHubEvent(onRejected),
		removed: useHubEvent(onFileRemoved),
		storedRemoved: useHubEvent(onCurrentFileRemoved),
		uploadsChanged: useHubEvent(onUploadStateChange)
	};
	const [shelf] = useState(() => {
		const state = () => latest.current.stateOf(held.current);
		return new FileShelf({
			...events,
			isBrowser: true,
			get send() {
				const { uploader } = latest.current;
				if (!uploader) return null;
				return (file: File, id: string, observer: FileUploadObserver) => sendFile(uploader, file, id, observer);
			},
			settings: () => latest.current.settings,
			view: () => fileFieldView(latest.current.settings, state()),
			state,
			remember: (changes) => {
				held.current = { ...held.current, ...state(), ...changes, from: latest.current.from };
				keep(held.current);
			},
			/* A screen reader keeps quiet when the text is the same, and an invisible space makes it another. */
			announce: (message) => message && setAnnouncement((before) => (before === message ? `${message}\u200b` : message))
		});
	});
	const touch = useHubEvent(field.touch);
	const [drag] = useState(
		() =>
			new FileDrag({
				enabled: () => fileFieldView(latest.current.settings, latest.current.stateOf(held.current)).canDrop,
				active: setDragging,
				dropped: (files) => {
					shelf.add(files);
					touch();
				}
			})
	);

	/* The files are those of the value. The ones that were already there keep their upload and their image. */
	useHubLayoutEffect(() => shelf.match(toFileArray(value)));
	useHubLayoutEffect(
		() => () => {
			shelf.destroy();
			held.current = EMPTY;
		},
		[shelf]
	);
	useFormFiles(field.element, disabled ? undefined : name, () => toFileArray(value));

	const attachNative = useCallback(
		(node: HTMLInputElement | null) => {
			native.current = node;
			/* React does not listen to the `cancel` of an input, only to the one of a dialog. */
			node?.addEventListener('cancel', () => shelf.forgetTarget());
		},
		[shelf]
	);

	const { handle } = field;
	useImperativeHandle(
		ref,
		() => ({
			get element() {
				return handle.element;
			},
			show: handle.show,
			hide: handle.hide,
			toggle: handle.toggle,
			get files() {
				return held.current.items;
			},
			get uploading() {
				return held.current.items.some((item) => item.status === 'uploading');
			},
			open: () => {
				const { disabled, readonly } = latest.current.settings;
				if (!disabled && !readonly) native.current?.click();
			},
			remove: (id) => shelf.remove(id),
			clear: () => shelf.clear(),
			upload: () => shelf.uploadAll(),
			cancel: (id) => shelf.cancel(id),
			retry: (id) => shelf.upload(id)
		}),
		[handle, shelf]
	);

	const onPaste = (event: ClipboardEvent<HTMLElement>) => {
		props.onPaste?.(event);
		if (!paste || !view.canChange || view.isFull) return;
		const files = filesOf(event.clipboardData);
		if (!files.length) return;
		event.preventDefault();
		shelf.add(files);
	};
	const openTile = (tile: HubFileTile, event: MouseEvent<HTMLElement>) => {
		if (tile.src) {
			opener.current = event.currentTarget;
			setViewing(tile);
			viewer.current?.showModal();
		} else if (tile.item) shelf.open(tile.item);
	};
	const closeViewer = () => viewer.current?.close();

	const isInline = preview === 'inline';
	const isCompact = appearance === 'compact';
	const browse = <span className="hub-file-input__browse">{buttonLabel ?? labels.browse}</span>;
	const subtext = dropSubtext ?? labels.dropSubtext;
	const input = (
		<input
			ref={attachNative}
			type="file"
			className="hub-file-input__native"
			id={field.id}
			accept={accept}
			multiple={multiple}
			disabled={disabled}
			capture={capture ?? undefined}
			tabIndex={dropzone === 'none' ? -1 : undefined}
			aria-required={field.required || undefined}
			aria-invalid={field.isInvalid}
			aria-describedby={fileFieldDescription(field.id, view) ?? undefined}
			onClick={(event) => shelf.nativeClicked(event)}
			onChange={(event) => shelf.take(event.currentTarget)}
		/>
	);
	/*
	 * A label for the native input: pressing it opens the dialog without any role nor key of ours. The
	 * text to browse is not a button, because inside a label it would open the dialog twice.
	 */
	const dropArea = (isAdd: boolean) => (
		<label
			className={hubClassNames(
				'hub-file-input__dropzone',
				isAdd && 'hub-file-input__dropzone--add',
				isCompact && !isAdd && 'hub-file-input__dropzone--compact',
				isDragging && 'hub-file-input__dropzone--dragover',
				!dragDrop && 'hub-file-input__dropzone--no-drop',
				field.isInvalid && 'hub-file-input__dropzone--invalid',
				readonly && 'hub-file-input__dropzone--readonly'
			)}
			htmlFor={field.id}
		>
			{!isInline && input}
			{(!isCompact || isAdd) && <span className="hub-file-input__icon" aria-hidden="true" />}
			{isAdd ? (
				browse
			) : (
				<>
					{dropzoneNotice}
					<span className="hub-file-input__prompt">
						{/* A row is there to be pressed. What the application writes stays in it. */}
						{dragDrop && !isCompact && (
							<span className="hub-file-input__drop-text">{dropText ?? labels.dropHere}</span>
						)}
						{subtext && (!isCompact || dropSubtext) && (
							<span className="hub-file-input__drop-subtext">{subtext}</span>
						)}
						{browse}
					</span>
				</>
			)}
			{view.hint && (
				<span
					className={hubClassNames('hub-file-input__hint', isAdd && 'hub-file-input__hint--hidden')}
					id={`${field.id}-hint`}
				>
					{view.hint}
				</span>
			)}
		</label>
	);
	const listed = preview === 'list' || (preview === 'grid' && renderPreview) ? kept.items : [];

	return (
		<HubHost as="hub-file-input" {...hostPropsOf(props, field, 'hub-file-input-host')} onPaste={onPaste}>
			<div
				className={hubClassNames(
					'hub-field hub-file-input',
					disabled && 'hub-field--disabled',
					field.isInvalid && 'hub-field--invalid',
					field.showsValid && 'hub-field--valid'
				)}
			>
				<FieldLabel field={field} label={label} labelType={labelType} htmlFor={field.id} />
				<div
					className={hubClassNames(
						'hub-field__body',
						isInline && (multiple ? 'hub-file-input__body--inline-multiple' : 'hub-file-input__body--inline')
					)}
				>
					{/* The frame takes the drop, so it can be anywhere in the field, on a tile too. */}
					<div
						className={hubClassNames('hub-file-input__frame', isDragging && 'hub-file-input__frame--dragover')}
						onDragEnter={(event) => drag.enter(event)}
						onDragOver={(event) => drag.over(event)}
						onDragLeave={(event) => drag.leave(event)}
						onDrop={(event) => drag.drop(event)}
					>
						{dropzone === 'zone' && dropArea(false)}
						{tiles.length > 0 && (
							<ul
								className={hubClassNames(
									'hub-file-input__tiles',
									isInline && !multiple && 'hub-file-input__tiles--single'
								)}
							>
								{tiles.map((tile, index) => (
									<Tile
										key={tile.key}
										{...{ tile, index, labels, view, shelf }}
										sends={Boolean(uploader)}
										onOpen={openTile}
										onReplace={(one) => shelf.pickFor(one, native.current)}
										onRemove={(one, at) =>
											shelf.removeTile(one, at, field.element.current!, native.current)
										}
										onBroken={(src) => {
											held.current = { ...held.current, broken: new Set(held.current.broken).add(src) };
											keep(held.current);
										}}
									/>
								))}
								{dropzone === 'add' && (
									<li className="hub-file-input__tile hub-file-input__tile--add">{dropArea(true)}</li>
								)}
							</ul>
						)}
						{/* Here the native input outlives the dropzone, so the focus can always go back to it. */}
						{isInline && input}
						{view.showsCount && (
							<p className="hub-file-input__count" id={`${field.id}-count`}>
								{labels.count(view.count, maxFiles!)}
							</p>
						)}
					</div>
					{listed.length > 0 && (
						<>
							<ul
								className={hubClassNames(
									'hub-file-input__list',
									preview === 'grid' && 'hub-file-input__list--grid'
								)}
							>
								{listed.map((item) => (
									<Row
										key={item.id}
										{...{ item, labels, shelf, renderIcon, renderPreview }}
										canRemove={view.canRemove}
									/>
								))}
							</ul>
							{listed.length > 1 && view.canRemove && (
								<button type="button" className="hub-file-input__clear" onClick={() => shelf.clear()}>
									{labels.clear}
								</button>
							)}
						</>
					)}
				</div>
				<FieldText field={field} />
				<FieldFeedback field={field} />
				<span className="hub-file-input__live" aria-live="polite">
					{announcement}
				</span>
				{/* A dialog of the browser closes with Escape, keeps the focus inside and stays on top of everything. */}
				<dialog
					ref={viewer}
					className="hub-file-input__viewer"
					aria-label={viewing?.name}
					onClose={() => {
						setViewing(null);
						opener.current?.focus();
						opener.current = null;
					}}
					onClick={(event) => {
						if (event.target === viewer.current) closeViewer();
					}}
				>
					{viewing && (
						<figure className="hub-file-input__viewer-figure">
							<img className="hub-file-input__viewer-image" src={viewing.src!} alt={viewing.name} />
							<figcaption className="hub-file-input__viewer-caption">{viewing.name}</figcaption>
						</figure>
					)}
					<button
						/* `autoFocus` would move the focus here when the field is painted, with the dialog still closed. */
						ref={(node) => node?.setAttribute('autofocus', '')}
						type="button"
						className="hub-file-input__chip hub-file-input__chip--close"
						aria-label={labels.close}
						onClick={closeViewer}
					/>
				</dialog>
			</div>
		</HubHost>
	);
}

/**
 * A field to pick files, drop them or paste them, with its constraints, its previews and, inside a
 * `HubFileUploaderProvider`, the progress of each upload.
 *
 * The value is what the browser gives: a `File`, or a `File[]` with `multiple`. What does not pass
 * `accept`, the sizes or `maxFiles` never gets to it. In a form the files go under `name`.
 *
 * ```tsx
 * <HubFileInput name="logo" label="Logo" accept="image/*" preview="inline" currentFile={company.logoUrl} />
 * <HubFileInput multiple value={files} onValueChange={setFiles} accept="image/*,.pdf" maxFiles={3} preview="grid" />
 * ```
 */
export const HubFileInput = forwardRef(HubFileInputInner) as <Multiple extends boolean = false>(
	props: HubFileInputProps<Multiple> & { ref?: Ref<HubFileInputHandle> }
) => ReactElement;
