import type { HubTableTooltipAdapter, HubTableTooltipHandle } from './table-tooltip.types';

/**
 * The label of one control of the table. It draws it with the adapter, or as a native `title`
 * without one, and names a control that shows no text of its own.
 */
export class TableTooltip {
	private handle: HubTableTooltipHandle | null = null;

	constructor(private readonly adapter: HubTableTooltipAdapter | null) {}

	apply(element: HTMLElement, text: string): void {
		this.applyTooltip(element, text);
		this.applyAccessibleName(element, text);
	}

	destroy(): void {
		this.handle?.destroy();
		this.handle = null;
	}

	private applyTooltip(element: HTMLElement, text: string): void {
		if (!this.adapter) {
			if (text) {
				element.setAttribute('title', text);
			} else {
				element.removeAttribute('title');
			}
			return;
		}

		if (!text) {
			this.destroy();
		} else if (this.handle) {
			this.handle.update(text);
		} else {
			this.handle = this.adapter.attach(element, text);
		}
	}

	/*
	 * A visible label is left alone: naming the control with other words would break
	 * WCAG 2.5.3 (Label in Name).
	 */
	private applyAccessibleName(element: HTMLElement, text: string): void {
		if (!text || element.textContent?.trim()) {
			element.removeAttribute('aria-label');
		} else {
			element.setAttribute('aria-label', text);
		}
	}
}
