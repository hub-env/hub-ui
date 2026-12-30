import { listenModalTriggers, splitModalSlots, type ModalContentSelectors } from '../../../projects/modal/src/lib/modal-slots';

/** The boxes of a window that content can be moved to. Without slots there is only the body. */
export interface ModalBoxes {
	heading: Element | null;
	body: Element;
	footer: Element | null;
}

/** An element of the content whose children went to a box of the window. */
interface Marker {
	element: Element;
	parent: Node;
	/** Stands where the element was, inside `parent`. */
	place: Comment;
	/** Delimit its children, wherever they are now. */
	first: Comment;
	last: Comment;
}

/** Removes everything a marker sent away. */
function discard({ first, last, place }: Marker): void {
	while (first.nextSibling && first.nextSibling !== last) first.nextSibling.remove();
	first.remove();
	last.remove();
	place.remove();
}

/**
 * React still treats a marker as the parent of its children, which are in a box of the window now.
 * This sends what React adds there to where they went.
 */
function followChildren({ element, first, last }: Marker): void {
	const add = <T extends Node>(node: T, before: Node | null): T => {
		const next = before?.parentNode ? before : last;
		next.parentNode?.insertBefore(node, next);
		return node;
	};
	element.appendChild = <T extends Node>(node: T) => add(node, null);
	element.insertBefore = <T extends Node>(node: T, before: Node | null) => add(node, before);
	element.removeChild = <T extends Node>(child: T): T => {
		child.parentNode?.removeChild(child);
		return child;
	};
	/* React writes a lone text straight into its element. */
	Object.defineProperty(element, 'textContent', {
		configurable: true,
		set: (text: string) => {
			while (first.nextSibling && first.nextSibling !== last) first.nextSibling.remove();
			add(element.ownerDocument.createTextNode(text), null);
		}
	});
}

/** Keeps the parent of the markers able to remove them and to insert next to where they were. */
function followMarkers(parent: Node, markers: Marker[]): void {
	const insertBefore = parent.insertBefore.bind(parent);
	const removeChild = parent.removeChild.bind(parent);

	parent.insertBefore = <T extends Node>(node: T, before: Node | null): T => {
		const marker = markers.find((one) => one.element === before);
		insertBefore(node, marker ? marker.place : before);
		return node;
	};
	parent.removeChild = <T extends Node>(child: T): T => {
		const gone = markers.filter((one) => child.contains(one.element) || child.contains(one.place));
		gone.forEach(discard);
		if (child.parentNode === parent) removeChild(child);
		return child;
	};
}

/**
 * Binds the triggers of the content of a window and moves what the selectors match to the header,
 * the top of the body and the footer. It runs once, when React has painted the content.
 *
 * @param boxes - Boxes of the window.
 * @param options - Selectors of the slots and of the triggers.
 * @param modal - What the triggers dismiss or close.
 */
export function arrangeModalContent(
	boxes: ModalBoxes,
	options: ModalContentSelectors,
	modal: { close(result?: any): void; dismiss(reason?: any): void }
): void {
	const { heading, body, footer } = boxes;
	listenModalTriggers(body, options, modal);

	const document = body.ownerDocument;
	const selectors = [options.headerSelector, options.footerSelector, options.bodySelector].filter(Boolean) as string[];
	const markers = selectors
		.flatMap((selector) => Array.from(body.querySelectorAll(selector)))
		.map((element): Marker => {
			const marker = {
				element,
				parent: element.parentNode!,
				place: document.createComment(''),
				first: document.createComment(''),
				last: document.createComment('')
			};
			element.before(marker.place);
			element.prepend(marker.first);
			element.append(marker.last);
			return marker;
		});

	const [headerNodes, bodyNodes, footerNodes] = splitModalSlots(body, options);
	heading?.append(...headerNodes);
	body.append(...bodyNodes);
	footer?.append(...footerNodes);

	markers.forEach(followChildren);
	const parents = new Set([body, ...markers.map((marker) => marker.parent)]);
	parents.forEach((parent) => followMarkers(parent, markers));
}
