/**
 * What reads as an error out of the box: an invalid hub field, a control marked
 * `aria-invalid`, and the message a hub field shows under itself.
 */
const DEFAULT_ERROR_SELECTOR = [
	'.hub-field__control--invalid',
	'[aria-invalid="true"]',
	'.hub-field__feedback:not(.hub-field__feedback--valid)'
].join(',');

const FOCUSABLE =
	'input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Goes through the errors of a block of the page, one on each call, and starts again after the last. */
export class ErrorWalk {
	#next = 0;
	#last: Element | null = null;

	/**
	 * Scrolls to the next error and focuses its control. Does nothing when there is none.
	 *
	 * @param root - Block of the page to look in.
	 * @param extra - More CSS selectors that read as an error.
	 */
	next(root: HTMLElement, extra = ''): void {
		const errors = visibleErrors(root, extra.trim());

		if (errors.length === 0) {
			this.#next = 0;
			this.#last = null;

			return;
		}

		// A list that changed under the previous target starts again from the top.
		if (!this.#last || !errors.includes(this.#last)) {
			this.#next = 0;
		}

		const target = errors[this.#next % errors.length];
		const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

		target.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
		focusOf(target)?.focus({ preventScroll: true });

		this.#last = target;
		this.#next = (this.#next + 1) % errors.length;
	}
}

/** In page order, without those inside a closed branch or a hidden step. */
function visibleErrors(root: HTMLElement, extra: string): Element[] {
	const selector = extra ? `${DEFAULT_ERROR_SELECTOR},${extra}` : DEFAULT_ERROR_SELECTOR;
	const found = Array.from(root.querySelectorAll(selector)).filter(
		(element) => (element as HTMLElement).getClientRects().length > 0
	);

	// A field's control and its message are one error, not two, and so are the boxes of a code.
	const fields = new Set<Element>();

	return found.filter((element) => {
		if (found.some((other) => other !== element && other.contains(element))) {
			return false;
		}

		const field = element.closest('.hub-field') ?? element;
		const first = !fields.has(field);
		fields.add(field);

		return first;
	});
}

function focusOf(target: Element): HTMLElement | null {
	if (target.matches(FOCUSABLE)) {
		return target as HTMLElement;
	}

	// A grid cell that moves its own focus takes it even at tabindex -1.
	if (target.getAttribute('role') === 'gridcell' || target.hasAttribute('tabindex')) {
		return target as HTMLElement;
	}

	const field = target.closest('.hub-field') ?? target;

	return (field.matches(FOCUSABLE) ? field : field.querySelector(FOCUSABLE)) as HTMLElement | null;
}
