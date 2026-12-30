/** Elements that only group or format text: with no text inside they show nothing. */
const TEXT_WRAPPERS = new Set(['A', 'B', 'BR', 'DIV', 'EM', 'P', 'SMALL', 'SPAN', 'STRONG', 'TIME']);

/** Marks that a wrapper without text still draws or says something, such as an icon font or a status dot. */
const MEANINGFUL_ATTRIBUTES = ['aria-label', 'role', 'style', 'title'];

/** Whether an element shows something without holding any text. */
function drawsWithoutText(element: Element): boolean {
	return (
		!TEXT_WRAPPERS.has(element.tagName) ||
		MEANINGFUL_ATTRIBUTES.some((name) => !!element.getAttribute(name)) ||
		/(^|\s|-)(icon|ph|fa|bi|dot|badge)(-|\s|$)/.test(element.getAttribute('class') ?? '')
	);
}

/** Marks a cell as blank when nothing but its title is drawn in it. */
function mark(cell: HTMLElement): void {
	const nodes = Array.from(cell.childNodes).filter(
		(node) => !(node instanceof Element && node.classList.contains('hub-table__cell-label'))
	);
	const blank = nodes.every((node) => {
		if (!(node instanceof Element)) {
			return node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim();
		}
		return !node.textContent?.trim() && ![node, ...Array.from(node.querySelectorAll('*'))].some(drawsWithoutText);
	});
	cell.classList.toggle('hub-table__cell--blank', blank);
}

/**
 * Keeps the blank mark of a card's cell up to date with what is drawn in it.
 *
 * @returns Stops watching and removes the mark.
 */
export function watchBlankCell(cell: HTMLElement): () => void {
	mark(cell);
	const observer = new MutationObserver(() => mark(cell));
	observer.observe(cell, { childList: true, characterData: true, subtree: true });
	return () => {
		observer.disconnect();
		cell.classList.remove('hub-table__cell--blank');
	};
}
