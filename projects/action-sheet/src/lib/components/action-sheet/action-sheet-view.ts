/**
 * What a sheet does with its options and its element, apart from how it is painted.
 */
import type {
	HubActionSheetButton,
	HubActionSheetConfig,
	HubActionSheetGroup,
	HubActionSheetOptions
} from '../../models/action-sheet.types';

/** Options once the caller's and the application's defaults have been merged. */
export type HubResolvedActionSheetOptions<D = unknown> = HubActionSheetOptions<D> & HubActionSheetConfig;

/** Smallest drag, in pixels, that can dismiss a sheet however short it is. */
export const MIN_DRAG_THRESHOLD = 64;

/** Share of the sheet's height that must be dragged away to dismiss it. */
const DRAG_THRESHOLD_RATIO = 0.25;

/** Movement, in pixels, before a press becomes a drag rather than a click. */
const DRAG_SLOP = 4;

/** Marks the sheet while its closing animation runs. */
const LEAVING_CLASS = 'hub-action-sheet--leaving';

/**
 * Longest the teardown waits for the closing animation. A sheet left mounted for
 * ever is worse than one that leaves abruptly, and an animation can stop
 * reporting (the tab goes to the background mid-close) without ever settling.
 */
const EXIT_FALLBACK_MS = 1000;

/** Variants with exact design-system token coverage via the SCSS `@each` loop. */
const BUILT_IN_VARIANTS = new Set<string>([
	'primary',
	'secondary',
	'success',
	'danger',
	'warning',
	'info',
	'neutral',
	'light',
	'dark'
]);

/**
 * Merges a call with the application defaults. Keys the caller left undefined are
 * dropped, so they inherit the default instead of overwriting it with `undefined`.
 */
export function resolveActionSheetOptions<D>(
	config: HubActionSheetConfig,
	options: HubActionSheetOptions<D>
): HubResolvedActionSheetOptions<D> {
	const defined = Object.fromEntries(Object.entries(options).filter(([, value]) => value !== undefined));
	return { ...config, ...defined } as HubResolvedActionSheetOptions<D>;
}

/** The single escape hatch, wherever it was declared. */
export function findCancelButton<D>(
	entries: readonly (HubActionSheetButton<D> | HubActionSheetGroup<D>)[]
): HubActionSheetButton<D> | null {
	for (const entry of entries) {
		const buttons = isGroup(entry) ? entry.buttons : [entry];
		const cancel = buttons.find((button) => button.role === 'cancel');
		if (cancel) {
			return cancel;
		}
	}
	return null;
}

/**
 * Actions in blocks, with the cancel action pulled out. Loose buttons collapse
 * into one untitled block so a flat list reads as a flat list.
 */
export function groupActions<D>(
	entries: readonly (HubActionSheetButton<D> | HubActionSheetGroup<D>)[],
	cancel: HubActionSheetButton<D> | null
): HubActionSheetGroup<D>[] {
	const groups: HubActionSheetGroup<D>[] = [];
	let loose: HubActionSheetButton<D>[] = [];

	const flush = () => {
		if (loose.length) {
			groups.push({ buttons: loose });
			loose = [];
		}
	};

	for (const entry of entries) {
		if (isGroup(entry)) {
			flush();
			const buttons = entry.buttons.filter((button) => button !== cancel);
			if (buttons.length) {
				groups.push({ ...entry, buttons });
			}
		} else if (entry !== cancel) {
			loose.push(entry);
		}
	}

	flush();
	return groups;
}

/** A class option as a list. */
export function toClassList(value: string | string[] | undefined): string[] {
	if (!value) {
		return [];
	}
	return Array.isArray(value) ? value : value.split(' ').filter(Boolean);
}

/**
 * Inline accent for a custom variant. The canonical ones are resolved by the
 * stylesheet, so this only carries what the `@each` loop cannot know about.
 */
export function customSheetAccent(variant: string | undefined): string | null {
	return variant && !BUILT_IN_VARIANTS.has(variant) ? `var(--hub-sys-color-${variant})` : null;
}

/**
 * Runs the handler of an action and then settles, unless the handler refuses by
 * returning `false`.
 */
export async function settleUnlessRefused(handler: HubActionSheetButton['handler'], settle: () => void): Promise<void> {
	if (handler) {
		const outcome = await handler();
		if (outcome === false) {
			return;
		}
	}

	settle();
}

/**
 * Keeps Tab inside the sheet. A dialog that lets focus wander behind its own
 * backdrop is a dialog a keyboard reader cannot get out of.
 */
export function wrapSheetTab(event: Event, host: HTMLElement): void {
	const { shiftKey } = event as KeyboardEvent;
	const focusable = focusableActions(host);
	if (!focusable.length) {
		return;
	}

	const first = focusable[0];
	const last = focusable[focusable.length - 1];
	const active = document.activeElement;

	if (shiftKey && (active === first || !host.contains(active))) {
		event.preventDefault();
		last.focus();
	} else if (!shiftKey && active === last) {
		event.preventDefault();
		first.focus();
	}
}

/** Puts focus on the first thing the reader can act on. */
export function focusFirstSheetAction(host: HTMLElement): void {
	(focusableActions(host)[0] ?? sheetElement(host))?.focus();
}

/**
 * Starts a drag from the grip.
 *
 * @returns How far the sheet has to travel to be dismissed.
 */
export function startSheetDrag(event: PointerEvent, host: HTMLElement): number {
	const sheet = sheetElement(host);
	const threshold = Math.max(MIN_DRAG_THRESHOLD, (sheet?.offsetHeight ?? 0) * DRAG_THRESHOLD_RATIO);

	// Capturing the pointer keeps the drag alive when the finger leaves the grip; it is
	// an improvement, not a requirement. It throws for a pointer the browser no longer
	// considers active (a tap released in the same frame, an event another tool
	// dispatched) and a drag is no reason to raise an error the application must handle.
	const target = event.target as HTMLElement;
	if (event.pointerId != null && typeof target.setPointerCapture === 'function') {
		try {
			target.setPointerCapture(event.pointerId);
		} catch {
			// Dragging still follows the pointer while it stays over the sheet.
		}
	}

	return threshold;
}

/** The offset to paint for a pointer this far below where it was pressed. */
export function sheetDragOffset(distance: number): number {
	return distance > DRAG_SLOP ? distance : 0;
}

/**
 * Plays the closing animation and calls back once it is over. When nothing is
 * actually animating (the option off, reduced motion, or a DOM without
 * animations) the callback runs straight away.
 *
 * @param host Root element of the sheet.
 * @param animate The `animation` option.
 * @param done Removes the sheet; invoked exactly once.
 */
export function playSheetExit(host: HTMLElement, animate: boolean, done: () => void): void {
	if (!animate) {
		done();
		return;
	}

	host.classList.add(LEAVING_CLASS);

	// Ask the element what is actually running rather than assuming: reduced
	// motion turns the keyframes off, and a non-browser DOM has no animations at
	// all. Either way there is nothing to wait for and the sheet leaves at once.
	const animations = host.getAnimations?.({ subtree: true }) ?? [];

	if (!animations.length) {
		done();
		return;
	}

	let settled = false;
	let timer: ReturnType<typeof setTimeout> | undefined;

	const finish = () => {
		if (settled) {
			return;
		}
		settled = true;
		if (timer !== undefined) {
			clearTimeout(timer);
		}
		done();
	};

	// A cancelled animation rejects, which is still a reason to take the sheet
	// down, and the timer covers the tab going to the background mid-close.
	Promise.all(animations.map((animation) => animation.finished.catch(() => undefined))).then(finish);
	timer = setTimeout(finish, EXIT_FALLBACK_MS);
}

function focusableActions(host: HTMLElement): HTMLElement[] {
	return Array.from(host.querySelectorAll<HTMLElement>('.hub-action-sheet__action:not([disabled])'));
}

function sheetElement(host: HTMLElement): HTMLElement | null {
	return host.querySelector('.hub-action-sheet__sheet');
}

function isGroup<D>(entry: HubActionSheetButton<D> | HubActionSheetGroup<D>): entry is HubActionSheetGroup<D> {
	return 'buttons' in entry;
}
