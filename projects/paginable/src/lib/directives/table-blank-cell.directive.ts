import { Directive, ElementRef, afterRenderEffect, inject, input } from '@angular/core';
import { watchBlankCell } from './blank-cell';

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
			if (this.hubTableBlankCell()) {
				onCleanup(watchBlankCell(this.#cell));
			}
		});
	}
}
