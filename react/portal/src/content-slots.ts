import { listenPortalTriggers, splitIntoSlots } from '../../../projects/portal/src/lib/portal-slots';
import type { PortalSlotOptions } from './types';

/** The parts of a window that content can be moved to. */
export interface SlotElements {
	content: Element;
	header: Element | null;
	body: Element | null;
	footer: Element | null;
}

/**
 * Sends what React later adds to or takes from an element to where its children were moved.
 *
 * React keeps treating that element as the parent of nodes that are somewhere else now, and would
 * fail when removing one of them or put a new one out of sight.
 *
 * @param parent - Element React believes it is painting into.
 * @param add - Places a new node.
 * @param moved - Nodes that left each element taken out of the page.
 */
function redirect(parent: Node, add: (node: Node) => void, moved: Map<Node, Node[]>): void {
	const { insertBefore, removeChild } = parent;
	/* What goes in later has to leave with the element too. */
	const note = (node: Node) => moved.get(parent)?.push(node);
	parent.appendChild = <T extends Node>(node: T): T => {
		note(node);
		add(node);
		return node;
	};
	parent.insertBefore = <T extends Node>(node: T, next: Node | null): T => {
		note(node);
		if (next?.parentNode === parent) insertBefore.call(parent, node, next);
		else if (next?.parentNode) next.parentNode.insertBefore(node, next);
		else add(node);
		return node;
	};
	parent.removeChild = <T extends Node>(child: T): T => {
		moved.get(child)?.forEach((node) => node.parentNode?.removeChild(node));
		if (child.parentNode === parent) removeChild.call(parent, child);
		else child.parentNode?.removeChild(child);
		return child;
	};
}

/**
 * Binds the triggers of the content of a window and moves its header and footer to their places.
 * It has to run once, when React has painted the content.
 *
 * @param slots - Parts of the window.
 * @param options - Selectors of the slots and of the triggers.
 * @param portal - What the triggers dismiss or close.
 */
export function arrangePortalContent(
	slots: SlotElements,
	options: PortalSlotOptions,
	portal: { close(result?: any): void; dismiss(reason?: any): void }
): void {
	const { content, header, body, footer } = slots;
	if (!header || !body || !footer) {
		listenPortalTriggers(content, options, portal);
		return;
	}

	/* The content is looked at on its own, so a selector cannot match the frame of the window. */
	const host = content.ownerDocument.createElement('div');
	host.append(...Array.from(content.childNodes).filter((node) => node !== header && node !== body && node !== footer));
	listenPortalTriggers(host, options, portal);

	const slotOf = (selector: string | undefined, element: Element) => Boolean(selector) && element.matches(selector!);
	const markers = [options.headerSelector, options.footerSelector].flatMap((selector) =>
		selector ? Array.from(host.querySelectorAll(selector), (marker) => [marker, marker.parentNode!] as const) : []
	);
	const moved = new Map<Node, Node[]>(markers.map(([marker]) => [marker, Array.from(marker.childNodes)]));
	const [headerNodes, bodyNodes, footerNodes] = splitIntoSlots(host, options);
	const button = header.lastChild;
	header.prepend(...headerNodes);
	body.append(...bodyNodes);
	footer.append(...footerNodes);

	/* The element stays out of the page, and what React does with it happens where its children are. */
	const follow = (marker: Element, slot: Element) => {
		const [first] = moved.get(marker)!;
		redirect(marker, (node) => slot.insertBefore(node, slot === header ? button : null), moved);
		/* React writes a lone text straight into its element, which is no longer where the text is. */
		if (first?.nodeType === Node.TEXT_NODE)
			Object.defineProperty(marker, 'textContent', { set: (text: string) => (first.nodeValue = text) });
	};

	/* A header or a footer that the content paints later goes to its place too. */
	const place = (node: Node) => {
		const element = node instanceof Element ? node : null;
		const slot =
			element && slotOf(options.headerSelector, element)
				? header
				: element && slotOf(options.footerSelector, element)
					? footer
					: null;
		if (!element || !slot) return void body.appendChild(node);
		const children = Array.from(element.childNodes);
		moved.set(element, children);
		children.forEach((child) => slot.insertBefore(child, slot === header ? button : null));
		follow(element, slot);
	};

	redirect(content, place, moved);
	for (const [marker, parent] of markers) {
		const slot = options.headerSelector && marker.matches(options.headerSelector) ? header : footer;
		follow(marker, slot);
		if (parent !== host) redirect(parent, (node) => parent.append(node), moved);
	}
}
