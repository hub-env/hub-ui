import {
	listenModalTriggers,
	splitModalSlots,
	watchModalFooter,
	type ModalContentSelectors
} from '../../../projects/modal/src/lib/modal-slots';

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
 * Whether an element is a piece of a component of the house, such as the buttons row of a stepper. The
 * header and body selectors share out what the content writes, and those pieces stay in their component.
 */
function isPiece(element: Element, body: Element): boolean {
	for (let up = element.parentElement; up && up !== body; up = up.parentElement) {
		const prefix = `${up.localName}__`;
		if (prefix.startsWith('hub-') && [...element.classList].some((name) => name.startsWith(prefix))) return true;
	}
	return false;
}

/** Marks where the children of each element go, and leaves in its place a comment. */
function mark(elements: Element[]): Marker[] {
	const document = elements[0]?.ownerDocument;
	return elements.map((element): Marker => {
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
}

/** Lets React go on painting what has been sent to other boxes. */
function follow(body: Element, markers: Marker[]): void {
	markers.forEach(followChildren);
	const parents = new Set([body, ...markers.map((marker) => marker.parent)]);
	parents.forEach((parent) => followMarkers(parent, markers));
}

/**
 * Binds the triggers of the content of a window and moves what the selectors match to the header,
 * the top of the body and the footer. It runs once, when React has painted the content; a footer that
 * is painted later is waited for.
 *
 * As in Angular, the buttons that a component of the house draws can go to the footer, because
 * Angular has not drawn them yet when it shares out the rest.
 *
 * @param boxes - Boxes of the window.
 * @param options - Selectors of the slots and of the triggers.
 * @param modal - What the triggers dismiss or close.
 * @returns Function that stops waiting for the footer.
 */
export function arrangeModalContent(
	boxes: ModalBoxes,
	options: ModalContentSelectors,
	modal: { close(result?: any): void; dismiss(reason?: any): void }
): () => void {
	const { heading, body, footer } = boxes;
	listenModalTriggers(body, options, modal);

	const document = body.ownerDocument;
	const { footerSelector } = options;
	const find = (selector: string | undefined) => (selector ? Array.from(body.querySelectorAll(selector)) : []);
	const footerMatches = find(footerSelector);
	const others = [...find(options.headerSelector), ...find(options.bodySelector)];
	/* Out of the way while the content is shared out, and back in its place after. */
	const pieces = others
		.filter((element) => !footerMatches.includes(element) && isPiece(element, body))
		.map((element) => ({ element, place: document.createComment('') }));
	pieces.forEach(({ element, place }) => element.replaceWith(place));
	const markers = mark([...others, ...footerMatches].filter((element) => !pieces.some((one) => one.element === element)));

	const [headerNodes, bodyNodes, footerNodes] = splitModalSlots(body, options);
	heading?.append(...headerNodes);
	body.append(...bodyNodes);
	footer?.append(...footerNodes);
	pieces.forEach(({ element, place }) => place.replaceWith(element));
	follow(body, markers);

	const window = body.closest('hub-modal-window');
	if (!window || !footerSelector || footerMatches.length) return () => undefined;
	return watchModalFooter(window, footerSelector, () => {
		const late = mark(Array.from(body.querySelectorAll(footerSelector)));
		footer?.append(...splitModalSlots(body, { footerSelector })[2]);
		follow(body, late);
	});
}
