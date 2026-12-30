/**
 * Moves an element to another parent and back to where it was, which is how a fullscreen indicator
 * escapes ancestors that would clip it or paint over it.
 */
export class HubLoadingPlacement {
	/** Where the element was before its first move. */
	private home: { parent: Node; before: Node | null } | null = null;

	constructor(private readonly element: HTMLElement) {}

	/** Moves it to the first match of the selector; with `null`, or no match, back home. */
	moveTo(document: Document, selector: string | null): void {
		const target = selector ? document.querySelector(selector) : null;
		const home = this.home;

		if (!target) {
			if (home) {
				// The anchor may be gone if the surrounding view was rebuilt, and inserting before
				// a node that moved throws; appending still lands it in the block it came from.
				home.parent.insertBefore(this.element, home.before?.parentNode === home.parent ? home.before : null);
				this.home = null;
			}
			return;
		}

		if (target === this.element.parentNode) {
			return;
		}

		if (this.element.parentNode) {
			this.home ??= { parent: this.element.parentNode, before: this.element.nextSibling };
		}
		target.appendChild(this.element);
	}

	/** Removes the element if it is away, because whoever removes its old view will not find it. */
	release(): void {
		if (this.home) {
			this.element.remove();
		}
	}
}
