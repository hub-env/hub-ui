import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, input, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { HubNavOutOfViewHint } from '../../models/nav-config.model';
import { HubNavItem } from '../../models/nav-item.model';
import { HubNavStateService } from '../../services/nav-state.service';
import { findNavHintItem, NavHintSide, revealNavHint, watchNavHint } from './nav-active-hint-logic';

/** Side of the scroll container the active item has left through. */
export type HubNavActiveHintSide = NavHintSide;

/**
 * Pill docked to the edge of a list's scroll container (the root list, or the body of a
 * side panel) while the active item sits outside it, pointing the way back. Activating it
 * scrolls the container — and only the container — until the item is centred, then hands focus
 * to the item itself.
 *
 * Nothing is tracked per frame. The verdict is recomputed after a scroll of the
 * container, a resize of it, or a class change under it (the active mark moving, a
 * section opening), coalesced into one animation frame.
 *
 * @internal Rendered by `HubNavComponent` when `config.outOfViewHint` is not `'off'`.
 */
@Component({
	selector: 'hub-nav-active-hint',
	standalone: true,
	imports: [NgTemplateOutlet],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'hub-nav-active-hint',
		'[class.hub-nav-active-hint--before]': 'side() === "before"',
		'[class.hub-nav-active-hint--after]': 'side() === "after"',
		'[class.hub-nav-active-hint--horizontal]': 'horizontal()',
		'[class.hub-nav-active-hint--hover]': 'mode() === "hover"',
		'[style.top.px]': 'box()?.top ?? null',
		'[style.left.px]': 'box()?.left ?? null',
		'[style.width.px]': 'box()?.width ?? null',
		'[style.height.px]': 'box()?.height ?? null'
	},
	template: `
		@if (side() && activeItem(); as item) {
			<button type="button" class="hub-nav-active-hint__button" [attr.aria-label]="label()" (click)="reveal()">
				<span class="hub-nav-active-hint__arrow" aria-hidden="true"></span>
				@if (item.icon) {
					@if (state.iconTemplate(); as projected) {
						<span class="hub-nav-active-hint__icon" aria-hidden="true">
							<ng-container
								[ngTemplateOutlet]="projected"
								[ngTemplateOutletContext]="{ $implicit: item, rail: compact() }"
							/>
						</span>
					} @else {
						<span class="hub-nav-active-hint__icon" [class]="item.icon" aria-hidden="true"></span>
					}
				}
				@if (!compact() || !item.icon) {
					<span class="hub-nav-active-hint__label" aria-hidden="true">{{
						compact() ? item.label.charAt(0) : item.label
					}}</span>
				}
			</button>
		}
	`,
	styleUrl: './nav-active-hint.component.scss'
})
export class HubNavActiveHintComponent {
	/** Element that scrolls the items. Null while the nav renders no list to watch. */
	readonly container = input<HTMLElement | null>(null);

	/** Items of the watched list, used to name the active entry inside the pill. */
	readonly items = input<HubNavItem[]>([]);

	/**
	 * Whether the pill names the deepest active entry under the list (the default, for a root list
	 * whose sections open in place). A side panel turns it off: what lies under one of its rows opens in
	 * the next panel, so the row itself is the entry the pill points at.
	 */
	readonly descend = input<boolean>(true);

	/** Router URL the active state is resolved against. */
	readonly url = input<string>('');

	/** `'hover'` shows the pill only while the pointer or focus is inside the nav. */
	readonly mode = input<HubNavOutOfViewHint>('always');

	protected readonly state = inject(HubNavStateService);
	private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	/** Edge the active item has left through, or null while it is in view. */
	readonly side = signal<HubNavActiveHintSide | null>(null);

	/** Container box in the coordinates of the positioned parent both elements share. */
	readonly box = signal<{ top: number; left: number; width: number; height: number } | null>(null);

	readonly horizontal = computed(() => this.state.orientation() === 'horizontal');

	/** The rail leaves room for a glyph only. */
	readonly compact = computed(() => this.state.railActive());

	/**
	 * Deepest active entry of the menu. Inside a collapsed section the pill points at the
	 * section's row but names the entry the reader is actually on.
	 */
	readonly activeItem = computed(() => {
		const url = this.url();

		return findNavHintItem(this.items(), this.descend(), (item, siblings) =>
			this.state.isItemActiveAmongSiblings(item, siblings, url)
		);
	});

	readonly label = computed(() => this.state.labels().scrollToActive.replace('{label}', this.activeItem()?.label ?? ''));

	constructor() {
		effect((onCleanup) => {
			const container = this.container();
			// Re-measure when the active entry changes even if no class under the container does.
			this.activeItem();
			// No container, or no layout to measure (server rendering): nothing to point at.
			if (!container || typeof requestAnimationFrame !== 'function') {
				this.side.set(null);
				return;
			}

			onCleanup(
				watchNavHint(
					container,
					() => this.horizontal(),
					({ side, box }) => {
						this.side.set(side);
						if (box) {
							this.box.set(box);
						}
					}
				)
			);
		});
	}

	/**
	 * Scrolls the container until the active item is centred on its axis and moves focus
	 * onto it, so a keyboard user lands where the pill pointed instead of on the body.
	 */
	reveal(): void {
		const container = this.container();
		if (container) {
			revealNavHint(container, this.horizontal(), this.host.ownerDocument.defaultView);
		}
	}
}
