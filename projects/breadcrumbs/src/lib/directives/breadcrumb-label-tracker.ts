import type { HubBreadcrumbTooltipAdapter, HubBreadcrumbTooltipHandle } from '../breadcrumb-tooltip/breadcrumb-tooltip.types';

/**
 * Keeps the tooltip of a label in step with its truncation: the text given by hand or, while the
 * label is cut, its own content. It goes to the adapter when there is one, and to `title` otherwise.
 */
export class BreadcrumbLabelTracker {
	private explicit = '';
	private started = false;
	private applied = '';
	private resizeObserver: ResizeObserver | null = null;
	private mutationObserver: MutationObserver | null = null;
	private handle: HubBreadcrumbTooltipHandle | null = null;

	constructor(
		private readonly element: HTMLElement,
		private readonly adapter: HubBreadcrumbTooltipAdapter | null
	) {}

	/** Sets the text that replaces the content of the label. An empty one goes back to it. */
	setText(text: string): void {
		this.explicit = text.trim();
		this.refresh();
	}

	/** Starts following the size and the content of the label. Needs a painted element. */
	start(): void {
		this.started = true;
		const refresh = () => this.refresh();

		if (typeof ResizeObserver !== 'undefined') {
			this.resizeObserver = new ResizeObserver(refresh);
			this.resizeObserver.observe(this.element);
		}
		if (typeof MutationObserver !== 'undefined') {
			this.mutationObserver = new MutationObserver(refresh);
			this.mutationObserver.observe(this.element, { childList: true, characterData: true, subtree: true });
		}
		refresh();
	}

	destroy(): void {
		this.resizeObserver?.disconnect();
		this.mutationObserver?.disconnect();
		this.handle?.destroy();
		this.handle = null;
		this.started = false;
		this.applied = '';
	}

	private refresh(): void {
		if (!this.started) {
			return;
		}
		const el = this.element;
		const overflows = el.scrollWidth > el.clientWidth + 1;
		const text = this.explicit || (overflows ? (el.textContent ?? '').trim() : '');
		if (text === this.applied) {
			return;
		}
		this.applied = text;

		if (this.adapter) {
			el.removeAttribute('title');
			if (!text) {
				this.handle?.destroy();
				this.handle = null;
			} else if (this.handle) {
				this.handle.update(text);
			} else {
				this.handle = this.adapter.attach(el, text);
			}
		} else if (text) {
			el.setAttribute('title', text);
		} else {
			el.removeAttribute('title');
		}
	}
}
