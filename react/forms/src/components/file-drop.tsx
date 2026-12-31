import { forwardRef, useContext, useRef, useState, type HTMLAttributes, type RefObject } from 'react';
import { HubHost, hubClassNames, useHubEvent, useHubLayoutEffect, useHubOutlet, type HubOutletEntry } from 'react-hub-ui-utils';
import type { HubFileRejection } from '../../../../projects/forms/src/lib/interfaces/file-input.interface';
import { describeLimits, FileDrag, sortFiles, type HubFileDropScope } from '../../../../projects/forms/src/lib/utils/file-drag';
import { HUB_FORMS_CONFIG } from '../shared/config';

/** Props of {@link HubFileDropOverlay}. */
export interface HubFileDropOverlayProps extends HTMLAttributes<HTMLElement> {
	/** Whether a drag is over the target. The card is always on the page, so it can fade in and out. */
	visible?: boolean;
	/** Whether the card covers the window instead of its container. */
	fixed?: boolean;
	/** The invitation. */
	text?: string;
	/** The second line, usually the restrictions. */
	subtext?: string;
}

/**
 * The card {@link useHubFileDrop} raises while files are dragged over its target. A screen reader
 * does not hear of it: only a pointer drags, and the file field is there for the keyboard.
 */
export const HubFileDropOverlay = forwardRef<HTMLElement, HubFileDropOverlayProps>(function HubFileDropOverlay(
	{ visible = false, fixed = false, text = '', subtext = '', className, ...props },
	ref
) {
	return (
		<HubHost
			as="hub-file-drop-overlay"
			aria-hidden="true"
			{...props}
			ref={ref}
			className={hubClassNames(
				'hub-file-drop__overlay',
				fixed && 'hub-file-drop__overlay--fixed',
				visible && 'hub-file-drop__overlay--visible',
				className
			)}
		>
			<div className="hub-file-drop__card">
				<span className="hub-file-drop__icon" aria-hidden="true" />
				<span className="hub-file-drop__text">{text}</span>
				{subtext && <span className="hub-file-drop__subtext">{subtext}</span>}
			</div>
		</HubHost>
	);
});

/** Options of {@link useHubFileDrop}. */
export interface HubFileDropOptions {
	/** Accepted types, as in the `accept` of a file field. */
	accept?: string;
	/** Largest accepted file, in bytes. */
	maxSize?: number | null;
	/** Smallest accepted file, in bytes. */
	minSize?: number | null;
	/** How many files one drop may carry. The rest are refused, and `onRejected` tells which. */
	maxFiles?: number | null;
	/** Whether the zone takes nothing for now. */
	dropDisabled?: boolean;
	/** Whether the card is drawn. Without it the zone works the same and you draw your own. */
	overlay?: boolean;
	/** Invitation of the card. By default, the one of the file fields. */
	dropText?: string | null;
	/** Second line of the card. By default, the restrictions written out. */
	dropSubtext?: string | null;
	/** Receives the files that pass, when there is any. */
	onFilesDropped?: (files: File[]) => void;
	/** Receives the files that do not, each with its reason and the limit it broke. */
	onRejected?: (rejections: HubFileRejection[]) => void;
}

/** What {@link useHubFileDrop} gives. */
export interface HubFileDropResult {
	/** For the element that takes the files. */
	props: { ref: RefObject<any>; className: string };
	/** Whether files are being dragged over the target. */
	dragActive: boolean;
}

/**
 * Makes a container, or the whole window, take the files dropped on it, with the same restrictions
 * as a file field and its own card. With `window`, a file dropped beside the target does not make
 * the browser open it and lose the page.
 *
 * It goes along with a file field, because the keyboard cannot drag.
 *
 * ```tsx
 * const { props } = useHubFileDrop('window', { accept: 'image/*', onFilesDropped: attach });
 * return <section {...props}>…</section>;
 * ```
 */
export function useHubFileDrop(scope: HubFileDropScope = 'element', options: HubFileDropOptions = {}): HubFileDropResult {
	const { accept = '*', maxSize = null, minSize = null, maxFiles = null, overlay = true } = options;
	const { dropText, dropSubtext } = options;
	const { fileInput: labels } = useContext(HUB_FORMS_CONFIG);
	const outlet = useHubOutlet();
	const element = useRef<HTMLElement | null>(null);
	const card = useRef<HubOutletEntry | null>(null);
	const [dragActive, setDragActive] = useState(false);

	const enabled = useHubEvent(() => !options.dropDisabled);
	const dropped = useHubEvent((files: File[]) => {
		const { accepted, rejections } = sortFiles(files, { accept, minSize, maxSize, maxFiles });
		if (accepted.length) options.onFilesDropped?.(accepted);
		if (rejections.length) options.onRejected?.(rejections);
	});
	const [drag] = useState(() => new FileDrag({ enabled: () => !!enabled(), active: setDragActive, dropped }));

	/* The target may be painted later than the hook, after something like a spinner. */
	const [painted, setPainted] = useState<HTMLElement | null>(null);
	useHubLayoutEffect(() => {
		if (element.current !== painted) setPainted(element.current);
	});
	const own = scope === 'window' ? null : painted;

	useHubLayoutEffect(() => {
		const target: EventTarget | null = scope === 'window' ? document : own;
		const listeners = {
			dragenter: (event: Event) => drag.enter(event as DragEvent),
			dragover: (event: Event) => drag.over(event as DragEvent),
			dragleave: (event: Event) => drag.leave(event as DragEvent),
			drop: (event: Event) => drag.drop(event as DragEvent)
		};
		Object.entries(listeners).forEach(([name, listener]) => target?.addEventListener(name, listener));
		return () => Object.entries(listeners).forEach(([name, listener]) => target?.removeEventListener(name, listener));
	}, [scope, own, drag]);

	const content = (
		<HubFileDropOverlay
			visible={dragActive}
			fixed={scope === 'window'}
			text={dropText ?? labels.dropHere}
			subtext={dropSubtext ?? describeLimits(labels, { accept, maxSize, maxFiles })}
		/>
	);
	const latest = useRef(content);
	useHubLayoutEffect(() => {
		latest.current = content;
		card.current?.update(content);
	});
	/* On the body when it covers the window: inside a container that scrolls it would go with it. */
	useHubLayoutEffect(() => {
		const parent = scope === 'window' ? document.body : own;
		if (!overlay || !parent) return;
		const entry = (card.current = outlet().open(latest.current, parent));
		return () => {
			card.current = null;
			entry.close();
		};
	}, [overlay, scope, own, outlet]);

	return {
		props: { ref: element, className: dragActive ? 'hub-file-drop hub-file-drop--active' : 'hub-file-drop' },
		dragActive
	};
}
