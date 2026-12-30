/** Class of a button the bar hides because it is listed in the menu. */
export const BAR_FOLDED = 'hub-button-bar__folded';
/** Class of the main button while a caret is joined to it. */
export const BAR_SPLIT_MAIN = 'hub-button-bar__split-main';

/**
 * Text of a folded button for its menu entry, read when the menu opens so it is current.
 * An icon-only button has no text of its own, so the entry falls back to what names it for
 * assistive tech (`aria-label`) and then to its tooltip. Icons are left out of the visible
 * text because a ligature icon font keeps its glyph name as text ("history").
 *
 * @param el The folded button.
 * @param tooltip Text of its tooltip, asked for only when nothing else names it.
 */
export function barButtonLabel(el: HTMLElement, tooltip: () => string): string {
	const clone = el.cloneNode(true) as HTMLElement;
	clone.querySelectorAll('hub-icon, i, svg').forEach((icon) => icon.remove());
	const text = (clone.textContent ?? '').trim();
	if (text) {
		return text;
	}
	return (el.getAttribute('aria-label') ?? '').trim() || tooltip().trim();
}

/**
 * Icon class of a folded button, the way a menu entry takes icons. An icon of a class-based
 * pack draws its glyph as an `<i>` with the pack's classes, so both forms resolve to the first
 * `<i>`; the icon component's own glyph class is dropped, the entry brings its own. Packs drawn
 * as SVG or image have no class to hand over and show no icon in the menu.
 */
export function barButtonIcon(el: HTMLElement): string | undefined {
	const glyph = el.querySelector('i');
	return glyph?.className.replace('hub-icon__glyph', '').trim() || undefined;
}

/** Whether a fold can be animated: there is a window, the Web Animations API and no request for less motion. */
export function canAnimateFold(): boolean {
	return (
		typeof document !== 'undefined' &&
		typeof window !== 'undefined' &&
		typeof Element.prototype.animate === 'function' &&
		!window.matchMedia('(prefers-reduced-motion: reduce)').matches
	);
}

interface Placed {
	el: HTMLElement;
	rect: DOMRect;
}

/**
 * Animates a collapse flip with FLIP (Web Animations API) so buttons look absorbed by, or
 * emerging from, the `⋮` trigger. View transitions are not used: the flip almost always
 * happens while the user drags the window edge, and browsers skip a same-document view
 * transition when the viewport resizes during it. `element.animate` is unaffected by
 * resizing. Everything is rect-based, so RTL needs no sign flips.
 */
export class ButtonBarFlip {
	private running: Animation[] = [];
	private ghosts: HTMLElement[] = [];

	/** @param root The bar, which holds the buttons and the `⋮` trigger. */
	constructor(private readonly root: () => HTMLElement) {}

	/**
	 * Applies the change and animates from the old layout to the new one.
	 *
	 * @param folding Whether the bar is folding rather than unfolding.
	 * @param apply Changes the DOM. It has to be done when it returns, so the new rects can be read.
	 */
	play(folding: boolean, apply: () => void): void {
		this.cancel();
		const before = this.snapshot();
		const ghosts = new Map<string, HTMLElement>();
		// Clones are taken before the DOM update, while the old buttons are still visible.
		before.buttons.forEach((entry, id) => ghosts.set(id, entry.el.cloneNode(true) as HTMLElement));

		apply();
		const after = this.snapshot();

		const trigger = after.more ?? null;
		const hub = trigger ?? before.more;
		const center = (r: DOMRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
		const run = (el: Element, frames: Keyframe[], options: KeyframeAnimationOptions): Animation => {
			const animation = el.animate(frames, { fill: 'backwards', ...options });
			this.running.push(animation);
			return animation;
		};

		let order = 0;
		after.buttons.forEach((now, id) => {
			const old = before.buttons.get(id);
			if (old) {
				const dx = old.rect.left - now.rect.left;
				const dy = old.rect.top - now.rect.top;
				if (dx || dy) {
					run(now.el, [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], {
						duration: 260,
						easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)'
					});
				}
			} else if (hub) {
				const from = center(hub.rect);
				const to = center(now.rect);
				run(
					now.el,
					[
						{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(0.3)`, opacity: 0 },
						{ transform: 'none', opacity: 1 }
					],
					{ duration: 280, delay: order++ * 30, easing: 'cubic-bezier(0.34, 1.4, 0.64, 1)' }
				);
			}
		});

		const absorbed = [...before.buttons].filter(([id]) => !after.buttons.has(id));
		const target = trigger ? center(trigger.rect) : null;
		absorbed.forEach(([id, old]) => {
			const ghost = this.ghostOf(ghosts.get(id) as HTMLElement, old.rect, '1000');
			const from = center(old.rect);
			const to = target ?? from;
			const animation = run(
				ghost,
				[
					{ transform: 'none', opacity: 1 },
					{ transform: `translate(${to.x - from.x}px, ${to.y - from.y}px) scale(0.3)`, opacity: 0 }
				],
				{ duration: 240, easing: 'ease-in', fill: 'forwards' }
			);
			animation.onfinish = () => this.removeGhost(ghost);
		});

		if (before.more && after.more) {
			// Starts late so the pulse peaks as the ghosts arrive.
			const soft = folding ? 1.12 : 1.06;
			run(after.more.el, [{ transform: 'scale(1)' }, { transform: `scale(${soft})` }, { transform: 'scale(1)' }], {
				duration: 240,
				delay: folding ? 120 : 0,
				easing: 'ease-out'
			});
		} else if (after.more) {
			run(
				after.more.el,
				[
					{ transform: 'scale(0.3)', opacity: 0 },
					{ transform: 'none', opacity: 1 }
				],
				{ duration: 240, easing: 'ease-out' }
			);
		} else if (before.more) {
			const ghost = this.ghostOf(before.more.el.cloneNode(true) as HTMLElement, before.more.rect);
			const animation = run(
				ghost,
				[
					{ transform: 'none', opacity: 1 },
					{ transform: 'scale(0.3)', opacity: 0 }
				],
				{
					duration: 240,
					easing: 'ease-in',
					fill: 'forwards'
				}
			);
			animation.onfinish = () => this.removeGhost(ghost);
		}
	}

	/** Stops a flip still in flight and drops its ghosts, so a new flip starts from the real layout. */
	cancel(): void {
		this.running.forEach((animation) => animation.cancel());
		this.running = [];
		[...this.ghosts].forEach((ghost) => this.removeGhost(ghost));
	}

	/** Pins a clone over the place its original occupied, outside the bar, so it can fly off. */
	private ghostOf(clone: HTMLElement, rect: DOMRect, zIndex = ''): HTMLElement {
		clone.classList.remove(BAR_FOLDED);
		clone.removeAttribute('data-hub-button-bar-id');
		clone.removeAttribute('id');
		clone.setAttribute('aria-hidden', 'true');
		Object.assign(clone.style, {
			position: 'fixed',
			margin: '0',
			left: `${rect.left}px`,
			top: `${rect.top}px`,
			width: `${rect.width}px`,
			height: `${rect.height}px`,
			pointerEvents: 'none',
			zIndex
		});
		document.body.appendChild(clone);
		this.ghosts.push(clone);
		return clone;
	}

	/** Bounding rects of every visible button (by id) and of the `⋮` trigger. */
	private snapshot(): { buttons: Map<string, Placed>; more?: Placed } {
		const root = this.root();
		const read = (el: HTMLElement) => ({ el, rect: el.getBoundingClientRect() });
		const buttons = new Map<string, Placed>();
		root.querySelectorAll<HTMLElement>('[data-hub-button-bar-id]').forEach((el) => {
			if (!el.classList.contains(BAR_FOLDED)) {
				buttons.set(el.dataset['hubButtonBarId'] as string, read(el));
			}
		});
		const more = root.querySelector<HTMLElement>('[data-hub-button-bar-more]');
		return { buttons, more: more ? read(more) : undefined };
	}

	private removeGhost(ghost: HTMLElement): void {
		ghost.remove();
		this.ghosts = this.ghosts.filter((g) => g !== ghost);
	}
}
