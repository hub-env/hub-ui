import type { HubSidePanelMode } from './side-panel.types';

/** Elements that can take keyboard focus, in the order a first-focus search should try them. */
const TABBABLE =
	'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), ' +
	'textarea:not([disabled]), [contenteditable="true"], [tabindex]:not([tabindex="-1"])';

/** The mode to render: a `side` panel floats when its measured container is below the breakpoint. */
export function sidePanelMode(
	mode: HubSidePanelMode,
	inlineSize: number | null | undefined,
	breakpoint: number
): HubSidePanelMode {
	if (mode === 'over') {
		return 'over';
	}
	return inlineSize != null && breakpoint > 0 && inlineSize < breakpoint ? 'over' : 'side';
}

/** The element focus has to go back to later: the focused one, when it is outside the panel. */
export function sidePanelReturnTarget(host: HTMLElement): HTMLElement | null {
	const active = host.ownerDocument.activeElement as HTMLElement | null;
	return active && active !== host.ownerDocument.body && !host.contains(active) ? active : null;
}

/** Hands focus back to `target`, only when it is inside the panel that is closing. */
export function restoreSidePanelFocus(host: HTMLElement, target: HTMLElement | null): void {
	const active = host.ownerDocument.activeElement;
	if (active && host.contains(active) && target?.isConnected) {
		target.focus();
	}
}

/**
 * Focuses the first `autofocus` element, else the first tabbable one, else the panel. The
 * scroll is prevented because the container clips a panel that is still sliding in, and a
 * focus-driven scroll would shift the whole row sideways.
 *
 * @param marked Selector of the element that asks for focus.
 */
export function focusSidePanel(host: HTMLElement, marked = '[autofocus]'): void {
	const target = host.querySelector<HTMLElement>(marked) ?? host.querySelector<HTMLElement>(TABBABLE) ?? host;
	target.focus({ preventScroll: true });
}

/** Reports the inline size of an element while it lives. Does nothing where it cannot be measured. */
export function observeInlineSize(element: HTMLElement, report: (size: number) => void): () => void {
	if (typeof ResizeObserver === 'undefined') {
		return () => undefined;
	}
	// `borderBoxSize` is logical, so the value stays the inline size in vertical writing
	// modes too; `contentRect.width` is only the fallback for engines that lack it.
	const observer = new ResizeObserver(([entry]) => {
		report(entry.borderBoxSize?.[0]?.inlineSize ?? entry.contentRect.width);
	});
	observer.observe(element);
	return () => observer.disconnect();
}
