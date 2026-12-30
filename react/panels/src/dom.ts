/*
 * A `multiple` strip shows each open panel inside its own block, a removed panel leaves the page
 * and a routed one steps aside, all without being unmounted. React still believes the element is
 * where it rendered it, so a comment marks that place and the parent is taught to use the mark.
 */

const marks = new WeakMap<Node, ChildNode>();
const taught = new WeakSet<Node>();

/** The node that stands where React put an element: itself, or its mark while it is elsewhere. */
export function panelAnchor(node: Node): Node {
	return marks.get(node) ?? node;
}

function teach(home: Node): void {
	if (taught.has(home)) return;
	taught.add(home);
	const insert = home.insertBefore;
	const append = home.appendChild;
	const remove = home.removeChild;
	home.insertBefore = <T extends Node>(node: T, reference: Node | null): T => {
		insert.call(home, panelAnchor(node), reference && panelAnchor(reference));
		return node;
	};
	home.appendChild = <T extends Node>(node: T): T => {
		append.call(home, panelAnchor(node));
		return node;
	};
	home.removeChild = <T extends Node>(node: T): T => {
		const mark = marks.get(node);
		if (!mark) return remove.call(home, node) as T;
		marks.delete(node);
		mark.remove();
		(node as unknown as ChildNode).remove();
		return node;
	};
}

/**
 * Shows a panel element somewhere else.
 *
 * @param element The element React rendered.
 * @param target Where to show it: another box, `'home'` for its own place, or `null` for nowhere.
 * @param before Child of `target` to put it in front of. At the end when omitted.
 */
export function showPanelIn(element: HTMLElement, target: Node | 'home' | null, before: Node | null = null): void {
	let mark = marks.get(element);
	if (!mark) {
		const home = element.parentNode;
		if (!home || target === 'home' || target === home) return;
		teach(home);
		mark = element.ownerDocument.createComment('');
		Node.prototype.insertBefore.call(home, mark, element);
		marks.set(element, mark);
	}
	if (target === 'home' || target === mark.parentNode) {
		mark.replaceWith(element);
		marks.delete(element);
	} else if (target === null) {
		element.remove();
	} else if (element.parentNode !== target) {
		Node.prototype.insertBefore.call(target, element, before);
	}
}
