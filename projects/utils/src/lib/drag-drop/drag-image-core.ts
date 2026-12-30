/**
 * A rendered drag image, plus a disposer to tear it down once the drag ends.
 */
export interface DragImageResult {
	/** The root element to pass to `dataTransfer.setDragImage`. */
	node: HTMLElement;
	/** Destroys the embedded view and removes the rendered nodes. */
	destroy(): void;
}

/**
 * Creates the holder a drag image is painted in: on the page, as browsers ask, and out of sight.
 */
export function createDragImageHolder(): HTMLElement {
	const holder = document.createElement('div');
	holder.style.position = 'fixed';
	holder.style.top = '-9999px';
	holder.style.left = '-9999px';
	holder.style.pointerEvents = 'none';
	document.body.appendChild(holder);
	return holder;
}
