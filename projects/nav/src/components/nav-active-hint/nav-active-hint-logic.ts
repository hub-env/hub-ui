import type { HubNavItem } from '../../models/nav-item.model';

/** Side of the scroll container the active item has left through. */
export type NavHintSide = 'before' | 'after';

/** Where the pill is docked. */
export interface NavHintVerdict {
	side: NavHintSide | null;
	/** Container box in the coordinates of the positioned parent both elements share. */
	box: { top: number; left: number; width: number; height: number } | null;
}

/** The deepest active entry under a list, or its active row when `descend` is off. */
export function findNavHintItem(
	items: HubNavItem[],
	descend: boolean,
	isActive: (item: HubNavItem, siblings: HubNavItem[]) => boolean
): HubNavItem | null {
	let level = items;
	let found: HubNavItem | null = null;

	while (level.length) {
		const siblings = level;
		const hit = siblings.find((item) => item.type !== 'separator' && isActive(item, siblings));
		if (!hit) {
			break;
		}
		found = hit;
		level = descend ? (hit.children ?? []) : [];
	}

	return found;
}

/**
 * The innermost rendered active row. Ancestors of the active entry carry the mark too, so a
 * collapsed section leaves its own row as the last visible one.
 */
function activeRow(container: HTMLElement): HTMLElement | null {
	const marked = Array.from(container.querySelectorAll<HTMLElement>('hub-nav-item.hub-nav-item--active'));

	return marked.reverse().find((element) => element.getClientRects().length > 0) ?? null;
}

/**
 * Height the sticky entries of the container take along the edge the pill docks on. A pill on the
 * raw edge would cover them and swallow their clicks. A side panel scrolls its body, which holds
 * the item list, so the rows of the list count too.
 *
 * Vertical lists only, with sticky entries directly on the container or on its item list.
 */
function pinnedExtent(container: HTMLElement, side: NavHintSide): number {
	const box = container.getBoundingClientRect();
	const edge = side === 'after' ? 'bottom' : 'top';
	const list = container.querySelector(':scope > hub-nav-item-list');
	const rows = [...Array.from(container.children), ...Array.from(list?.children ?? [])] as HTMLElement[];
	let extent = 0;

	for (const row of rows) {
		const style = getComputedStyle(row);
		if (style.position !== 'sticky' || style[edge] === 'auto') {
			continue;
		}
		const rect = row.getBoundingClientRect();
		if (rect.bottom <= box.top || rect.top >= box.bottom) {
			continue;
		}
		extent = Math.max(extent, side === 'after' ? box.bottom - rect.top : rect.bottom - box.top);
	}

	return extent;
}

/** Whether the active row is out of view and on which side, or `null` while there is no row. */
function measure(container: HTMLElement, horizontal: boolean): NavHintVerdict | null {
	const target = activeRow(container);
	if (!target) {
		return null;
	}

	const box = container.getBoundingClientRect();
	const rect = target.getBoundingClientRect();
	// Half the row hidden counts as out of view.
	const centre = horizontal ? rect.left + rect.width / 2 : rect.top + rect.height / 2;
	const start = horizontal ? box.left : box.top;
	const end = horizontal ? box.right : box.bottom;
	const side = centre < start ? 'before' : centre > end ? 'after' : null;
	const reserved = side && !horizontal ? pinnedExtent(container, side) : 0;

	return {
		side,
		box: {
			top: container.offsetTop + (side === 'before' ? reserved : 0),
			left: container.offsetLeft,
			width: container.offsetWidth,
			height: container.offsetHeight - reserved
		}
	};
}

/**
 * Recomputes the verdict after a scroll of the container, a resize of it or a class change under
 * it, coalesced into one animation frame.
 *
 * @param onVerdict - Told the verdict; `null` box keeps the last one.
 * @returns The way to stop watching.
 */
export function watchNavHint(
	container: HTMLElement,
	horizontal: () => boolean,
	onVerdict: (verdict: NavHintVerdict) => void
): () => void {
	let frame = 0;
	const schedule = (): void => {
		if (!frame) {
			frame = requestAnimationFrame(() => {
				frame = 0;
				onVerdict(measure(container, horizontal()) ?? { side: null, box: null });
			});
		}
	};

	container.addEventListener('scroll', schedule, { passive: true });
	const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
	resize?.observe(container);
	const mutation = typeof MutationObserver === 'function' ? new MutationObserver(schedule) : null;
	mutation?.observe(container, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
	schedule();

	return () => {
		container.removeEventListener('scroll', schedule);
		resize?.disconnect();
		mutation?.disconnect();
		cancelAnimationFrame(frame);
		frame = 0;
	};
}

/**
 * Scrolls the container, and only it, until the active row is centred on its axis, and moves
 * focus onto it so a keyboard user lands where the pill pointed.
 */
export function revealNavHint(container: HTMLElement, horizontal: boolean, view: Window | null): void {
	const target = activeRow(container);
	if (!target) {
		return;
	}

	const box = container.getBoundingClientRect();
	const rect = target.getBoundingClientRect();
	const behavior: ScrollBehavior = view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

	if (horizontal) {
		container.scrollBy({ left: rect.left - box.left - (box.width - rect.width) / 2, behavior });
	} else {
		container.scrollBy({ top: rect.top - box.top - (box.height - rect.height) / 2, behavior });
	}

	target.querySelector<HTMLElement>('a, button, [tabindex]')?.focus({ preventScroll: true });
}
