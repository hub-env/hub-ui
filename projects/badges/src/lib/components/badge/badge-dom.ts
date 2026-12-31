import { HubBadgeTooltipAdapter, HubBadgeTooltipHandle } from '../../badge-tooltip/badge-tooltip.types';
import { HubBadgeOverlayPlacement, HubBadgeShape, HubBadgeSize, HubBadgeVariant } from '../../models/badge.types';

/** The state of a badge that shows up in its classes. */
export interface BadgeLook {
	variant: HubBadgeVariant;
	size: HubBadgeSize;
	shape: HubBadgeShape;
	dot: boolean;
	removable: boolean;
	disabled: boolean;
	interactive: boolean;
	active: boolean;
	dotOverlay: boolean;
	dotPlacement: HubBadgeOverlayPlacement;
}

/** The modifier classes of the badge root. */
export function badgeModifiers(look: BadgeLook): string {
	return [
		`hub-badge--${look.variant}`,
		`hub-badge--${look.size}`,
		`hub-badge--${look.shape}`,
		look.dot ? 'hub-badge--dot' : '',
		look.removable ? 'hub-badge--removable' : '',
		look.disabled ? 'hub-badge--disabled' : '',
		look.interactive ? 'hub-badge--interactive' : '',
		look.interactive && look.active ? 'hub-badge--active' : '',
		look.dotOverlay ? 'hub-badge--dot-overlay' : '',
		look.dotOverlay ? `hub-badge--overlay-${look.dotPlacement}` : ''
	]
		.filter(Boolean)
		.join(' ');
}

/**
 * Follows the text of a badge and whether it is cut, both now and after each change of size or content.
 *
 * @returns Stops following.
 */
export function watchBadgeContent(
	host: HTMLElement,
	content: HTMLElement,
	report: (text: string, overflowing: boolean) => void
): () => void {
	const measure = () => report((content.textContent ?? '').trim(), content.scrollWidth > content.clientWidth + 1);
	let resizeObserver: ResizeObserver | null = null;
	let mutationObserver: MutationObserver | null = null;

	measure();

	if (typeof ResizeObserver !== 'undefined') {
		resizeObserver = new ResizeObserver(measure);
		resizeObserver.observe(content);
		resizeObserver.observe(host);
	}

	if (typeof MutationObserver !== 'undefined') {
		mutationObserver = new MutationObserver(measure);
		mutationObserver.observe(content, { childList: true, characterData: true, subtree: true });
	}

	return () => {
		resizeObserver?.disconnect();
		mutationObserver?.disconnect();
	};
}

/**
 * The tooltip of one badge: the one of the adapter when there is one, or the native `title`
 * attribute otherwise. A `title` the page has written on the badge gives way while there is a text
 * to show, and is put back when there is none.
 */
export function badgeTooltip(host: HTMLElement, adapter: HubBadgeTooltipAdapter | null) {
	let handle: HubBadgeTooltipHandle | null = null;
	/** The `title` of the page, while the tooltip of the badge is in its place. */
	let replaced: { readonly title: string | null } | null = null;
	const write = (title: string | null) =>
		title === null ? host.removeAttribute('title') : host.setAttribute('title', title);
	const giveBack = () => {
		if (replaced) {
			write(replaced.title);
			replaced = null;
		}
	};
	const destroy = () => {
		handle?.destroy();
		handle = null;
		giveBack();
	};

	return {
		show(text: string): void {
			if (!text) {
				destroy();
				return;
			}

			replaced ??= { title: host.getAttribute('title') };

			if (!adapter) {
				write(text);
				return;
			}

			// The native title on top of the richer tooltip would say it twice.
			write(null);

			if (handle) {
				handle.update(text);
			} else {
				handle = adapter.attach(host, text);
			}
		},
		destroy
	};
}
