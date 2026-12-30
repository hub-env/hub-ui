/**
 * Follows the mouse from a press on a resize handle until the button is released, and tells the width
 * the header cell around the handle would take.
 *
 * @param handle The element that is pressed, inside a `th`.
 * @param documentRef Where the movement and the release are heard.
 * @param onWidth Called with each new width in pixels.
 * @returns Stops listening.
 */
export function listenColumnResize(handle: HTMLElement, documentRef: Document, onWidth: (width: number) => void): () => void {
	let stop = () => {};

	const press = (down: MouseEvent) => {
		down.preventDefault();
		stop();
		const { width, right } = handle.closest('th')!.getBoundingClientRect();
		let last: number | undefined;
		const move = ({ clientX }: MouseEvent) => {
			const next = width + clientX - right;
			if (next !== last) {
				last = next;
				onWidth(next);
			}
		};
		stop = () => {
			documentRef.removeEventListener('mousemove', move);
			documentRef.removeEventListener('mouseup', stop);
		};
		documentRef.addEventListener('mousemove', move);
		documentRef.addEventListener('mouseup', stop);
	};

	handle.addEventListener('mousedown', press);
	return () => {
		handle.removeEventListener('mousedown', press);
		stop();
	};
}
