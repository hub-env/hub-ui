import type { KeyboardEvent, MouseEvent, ReactNode } from 'react';
import { hubClassNames } from 'react-hub-ui-utils';
import type { FileShelf } from '../../../../projects/forms/src/lib/components/file-input/file-shelf';
import {
	uploadErrorText,
	type FileFieldView,
	type HubFileTile
} from '../../../../projects/forms/src/lib/components/file-input/file-view';
import type { HubFileInputLabels, HubFileItem } from '../../../../projects/forms/src/lib/interfaces/file-input.interface';
import type { HubFileIconContext, HubFilePreviewContext } from '../../../../projects/forms/src/lib/interfaces/file-templates';

/** How much of a file has been sent. Without a percentage, the bar has no end. */
function Progress({ item, className }: { item: HubFileItem; className?: string }) {
	return (
		<span
			className={hubClassNames(
				'hub-file-input__progress',
				className,
				item.progress === null && 'hub-file-input__progress--indeterminate'
			)}
			role="progressbar"
			aria-valuemin={0}
			aria-valuemax={100}
			aria-valuenow={item.progress ?? undefined}
		>
			<span
				className="hub-file-input__progress-bar"
				style={{ '--hub-file-input-progress-value': item.progress ?? 0 } as object}
			/>
		</span>
	);
}

interface TileProps {
	tile: HubFileTile;
	index: number;
	labels: HubFileInputLabels;
	view: FileFieldView;
	shelf: FileShelf;
	/** Whether something sends the files, and so an upload can be cancelled. */
	sends: boolean;
	onOpen: (tile: HubFileTile, event: MouseEvent<HTMLElement>) => void;
	onReplace: (tile: HubFileTile) => void;
	onRemove: (tile: HubFileTile, index: number) => void;
	/** Called with an image that has not loaded. */
	onBroken: (src: string) => void;
}

/**
 * A file as a tile. Pressing it opens the file: a stored one is a link, a picked image is shown
 * larger and any other picked file goes to another tab. Replacing it has a button of its own.
 */
export function Tile(props: TileProps) {
	const { tile, index, labels, view, shelf, sends, onOpen, onReplace, onRemove, onBroken } = props;
	const { item, current, name, src } = tile;
	const isUploading = item?.status === 'uploading';
	const opener = {
		className: 'hub-file-input__tile-open',
		'aria-label': labels.open(name),
		onKeyDown: (event: KeyboardEvent) => {
			if (event.key !== 'Delete' && event.key !== 'Backspace') return;
			event.preventDefault();
			onRemove(tile, index);
		}
	};
	const body = src ? (
		<img className="hub-file-input__tile-image" src={src} alt="" onError={() => onBroken(src)} />
	) : (
		<span className="hub-file-input__tile-file">
			<span className="hub-file-input__kind-icon" aria-hidden="true" />
			<span className="hub-file-input__tile-name">
				<span className="hub-file-input__tile-stem">{tile.stem}</span>
				{tile.ext && <span className="hub-file-input__tile-ext">{tile.ext}</span>}
			</span>
		</span>
	);
	return (
		<li
			className={hubClassNames(
				'hub-file-input__tile',
				view.canChange && !isUploading && 'hub-file-input__tile--changeable'
			)}
			data-file-kind={tile.kind}
			data-status={item?.status}
			title={name}
		>
			{current ? (
				<a {...opener} href={current.url} target="_blank" rel="noopener noreferrer">
					{body}
				</a>
			) : (
				<button {...opener} type="button" onClick={(event) => onOpen(tile, event)}>
					{body}
				</button>
			)}
			{view.canChange && !isUploading && (
				<>
					<span className="hub-file-input__tile-veil" aria-hidden="true" />
					<button
						type="button"
						className="hub-file-input__tile-replace"
						aria-label={labels.replaceFile(name)}
						onClick={() => onReplace(tile)}
					>
						{labels.replace}
					</button>
				</>
			)}
			{item && isUploading && <Progress item={item} className="hub-file-input__tile-progress" />}
			{item?.status === 'error' && <span className="hub-file-input__tile-error">{uploadErrorText(item)}</span>}
			<span className="hub-file-input__tile-actions">
				{item && isUploading && sends && (
					<button
						type="button"
						className="hub-file-input__chip hub-file-input__chip--cancel"
						aria-label={labels.cancel}
						onClick={() => shelf.cancel(item.id)}
					/>
				)}
				{item?.status === 'error' && (
					<button
						type="button"
						className="hub-file-input__chip hub-file-input__chip--retry"
						aria-label={labels.retry}
						onClick={() => shelf.upload(item.id)}
					/>
				)}
				{!isUploading && view.canRemove && (
					<button
						type="button"
						className="hub-file-input__chip hub-file-input__chip--remove"
						aria-label={labels.removeFile(name)}
						onClick={() => onRemove(tile, index)}
					/>
				)}
			</span>
		</li>
	);
}

interface RowProps {
	item: HubFileItem;
	labels: HubFileInputLabels;
	canRemove: boolean;
	shelf: FileShelf;
	renderIcon?: (context: HubFileIconContext) => ReactNode;
	renderPreview?: (context: HubFilePreviewContext) => ReactNode;
}

/** A file as a row of the list, or as the application paints it. */
export function Row({ item, labels, canRemove, shelf, renderIcon, renderPreview }: RowProps) {
	const { id, file, status, previewUrl } = item;
	const remove = () => shelf.remove(id);
	const retry = () => shelf.upload(id);
	const cancel = () => shelf.cancel(id);
	const isUploading = status === 'uploading';
	return (
		<li className="hub-file-input__item" data-status={status}>
			{renderPreview ? (
				renderPreview({ $implicit: item, remove, retry, cancel })
			) : (
				<>
					<span className="hub-file-input__thumb" aria-hidden="true">
						{previewUrl ? (
							<img className="hub-file-input__image" src={previewUrl} alt="" />
						) : renderIcon ? (
							renderIcon({ $implicit: item })
						) : (
							<span className="hub-file-input__file-icon" />
						)}
					</span>
					<span className="hub-file-input__meta">
						<span className="hub-file-input__name" title={file.name}>
							{file.name}
						</span>
						<span className="hub-file-input__size">{labels.formatSize(file.size)}</span>
						{isUploading && <Progress item={item} />}
						{status === 'error' && <span className="hub-file-input__error">{uploadErrorText(item)}</span>}
					</span>
					<span className="hub-file-input__actions">
						{isUploading && (
							<button
								type="button"
								className="hub-file-input__action hub-file-input__action--cancel"
								aria-label={labels.cancel}
								onClick={cancel}
							/>
						)}
						{status === 'error' && (
							<button
								type="button"
								className="hub-file-input__action hub-file-input__action--retry"
								aria-label={labels.retry}
								onClick={retry}
							/>
						)}
						{canRemove && !isUploading && (
							<button
								type="button"
								className="hub-file-input__action hub-file-input__action--remove"
								aria-label={labels.remove}
								onClick={remove}
							/>
						)}
					</span>
				</>
			)}
		</li>
	);
}
