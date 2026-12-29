import { Directive, ElementRef, afterRenderEffect, inject, input } from '@angular/core';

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

/**
 * Marks a card's cell whose value shows nothing, so the stylesheet can draw a dash after its title.
 *
 * It looks at what was rendered and not at the row's data, because a cell template may compute its
 * text from other fields or fill it in later. Anything visible counts as a value: a `0`, a "No", an
 * icon or a component.
 */
@Directive({
	selector: 'td[hubTableBlankCell]',
	standalone: true
})
export class HubTableBlankCellDirective {
	/** Whether the cell is a titled line of a card. Off, the cell is neither watched nor marked. */
	readonly hubTableBlankCell = input.required<boolean>();

	readonly #cell = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	constructor() {
		// After render, so the cell's template is already in place; it never runs on the server.
		afterRenderEffect((onCleanup) => {
			if (!this.hubTableBlankCell()) {
				return;
			}
			this.#mark();
			const observer = new MutationObserver(() => this.#mark());
			observer.observe(this.#cell, { childList: true, characterData: true, subtree: true });
			onCleanup(() => {
				observer.disconnect();
				this.#cell.classList.remove('hub-table__cell--blank');
			});
		});
	}

	#mark(): void {
		const nodes = Array.from(this.#cell.childNodes).filter(
			(node) => !(node instanceof Element && node.classList.contains('hub-table__cell-label'))
		);
		const blank = nodes.every((node) => {
			if (!(node instanceof Element)) {
				return node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim();
			}
			return !node.textContent?.trim() && ![node, ...Array.from(node.querySelectorAll('*'))].some(drawsWithoutText);
		});
		this.#cell.classList.toggle('hub-table__cell--blank', blank);
	}
}
