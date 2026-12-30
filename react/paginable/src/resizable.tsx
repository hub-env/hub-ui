import { forwardRef, useImperativeHandle, useRef, useState, type Ref, type RefCallback, type ThHTMLAttributes } from 'react';
import { HubHost, useHubEvent, useHubLayoutEffect } from 'react-hub-ui-utils';
import { listenColumnResize } from '../../../projects/paginable/src/lib/directives/column-resize-drag';

/** Options of {@link useHubResizable}. */
export interface HubResizableOptions {
	/** Called with the width, in pixels, the header cell takes while the handle is dragged. */
	onResizable?: (width: number) => void;
}

/**
 * Turns an element inside a `th` into the handle that resizes its column with the mouse.
 *
 * @returns Props for the handle.
 */
export function useHubResizable<E extends HTMLElement = HTMLElement>({ onResizable }: HubResizableOptions = {}): {
	ref: RefCallback<E>;
} {
	const [handle, ref] = useState<E | null>(null);
	const report = useHubEvent(onResizable);
	const listens = !!onResizable;

	useHubLayoutEffect(() => {
		if (handle && listens) return listenColumnResize(handle, handle.ownerDocument, report);
		return undefined;
	}, [handle, listens, report]);

	return { ref };
}

/** Props of {@link HubResizable}. */
export interface HubResizableProps extends ThHTMLAttributes<HTMLTableCellElement> {}

/** What the `ref` of a resizable header cell gives. */
export interface HubResizableHandle {
	element: HTMLTableCellElement | null;
	/** Sets the width of the cell, in pixels. */
	onResize(width: number): void;
}

/** A header cell the person widens by dragging its edge. */
export const HubResizable = forwardRef(function HubResizable(
	{ children, style, ...rest }: HubResizableProps,
	ref: Ref<HubResizableHandle>
) {
	const element = useRef<HTMLTableCellElement>(null);
	const [width, setWidth] = useState<number | null>(null);
	const bar = useHubResizable<HTMLDivElement>({ onResizable: setWidth });

	useImperativeHandle(ref, () => ({
		get element() {
			return element.current;
		},
		onResize: setWidth
	}));

	const marker = { resizable: '' };

	return (
		<HubHost as="th" {...rest} {...marker} ref={element} style={{ ...style, ...(width !== null && { width }) }}>
			<div className="resizable">
				<div className="resizable__content">{children}</div>
				<div className="resizable__bar" ref={bar.ref} />
			</div>
		</HubHost>
	);
});
