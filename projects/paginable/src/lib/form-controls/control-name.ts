/** What an adapter may have built that a user can focus and type into. */
const FOCUSABLE = 'input, select, textarea, [role="combobox"], [role="listbox"], [contenteditable="true"]';

/** Whether `element` already answers to a name a screen reader can read out. */
function hasAccessibleName(element: HTMLElement): boolean {
	if (element.getAttribute('aria-label')?.trim()) {
		return true;
	}

	const labelledBy = element.getAttribute('aria-labelledby');
	if (labelledBy?.split(/\s+/).some((id) => element.ownerDocument.getElementById(id)?.textContent?.trim())) {
		return true;
	}

	return ((element as HTMLInputElement).labels?.length ?? 0) > 0;
}

/**
 * Makes sure the control an adapter built answers to a name.
 *
 * The adapter is optional and structurally typed, so the table hands its label over and has
 * no way to be told it arrived — the implementation shipped by the forms library reads
 * `kind`, `value`, `placeholder` and `cssClass` and drops everything else, which left the
 * search box and the rows-per-page select with nothing a screen reader could announce. Only
 * the table knows what its own controls are for, so the name is its promise to keep and is
 * verified here rather than assumed. A no-op whenever the adapter named the control itself,
 * which is the better outcome: an associated `<label>` survives translation and answers to
 * voice control, and an `aria-label` string does neither.
 *
 * @param roots The elements the adapter inserted.
 * @param name The name to give the first control among them.
 * @returns Whether there was a control among them.
 */
export function nameAdapterControl(roots: ReadonlyArray<Element>, name: string): boolean {
	for (const root of roots) {
		const control = (root.matches(FOCUSABLE) ? root : root.querySelector(FOCUSABLE)) as HTMLElement | null;
		if (!control) {
			continue;
		}
		if (!hasAccessibleName(control)) {
			control.setAttribute('aria-label', name);
		}
		return true;
	}
	return false;
}

/** Puts the focus on the control an adapter built inside `root`, if there is one. */
export function focusControl(root: Element): void {
	((root.matches(FOCUSABLE) ? root : root.querySelector(FOCUSABLE)) as HTMLElement | null)?.focus();
}
