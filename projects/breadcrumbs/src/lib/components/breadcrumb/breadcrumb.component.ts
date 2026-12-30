import { NgTemplateOutlet } from '@angular/common';
import {
	afterNextRender,
	ChangeDetectionStrategy,
	Component,
	computed,
	contentChild,
	ElementRef,
	inject,
	Injector,
	input,
	linkedSignal,
	output,
	TemplateRef
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { HubBreadcrumbItemDirective } from '../../directives/breadcrumb-item.directive';
import { HubBreadcrumbLabelDirective } from '../../directives/breadcrumb-label.directive';
import { BreadcrumbItem } from '../../models/breadcrumb-item';
import { breadcrumbAccent, breadcrumbRows, focusRevealedCrumb } from '../../models/breadcrumb-trail';
import { HubBreadcrumbsService } from '../../services/breadcrumbs.service';

@Component({
	selector: 'hub-breadcrumb',
	imports: [RouterLink, NgTemplateOutlet, HubBreadcrumbLabelDirective],
	templateUrl: './breadcrumb.component.html',
	styleUrl: './breadcrumb.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'hub-breadcrumb',
		'[class.hub-breadcrumb--truncate]': 'truncateItems()',
		'[attr.data-variant]': 'variant() ?? null',
		'[style.--hub-breadcrumb-accent]': 'customAccent()'
	}
})
export class HubBreadcrumbComponent {
	#breadcrumbsSvc = inject(HubBreadcrumbsService);
	#host = inject<ElementRef<HTMLElement>>(ElementRef);
	#injector = inject(Injector);

	readonly itemTemplate = contentChild(HubBreadcrumbItemDirective, { read: TemplateRef });

	/**
	 * Semantic accent for the breadcrumb links: `'primary'` · `'secondary'` ·
	 * `'success'` · `'danger'` · `'warning'` · `'info'` · `'neutral'` · `'light'` ·
	 * `'dark'`, or any custom string (read as `--hub-sys-color-<variant>`).
	 * Re-bases `--hub-breadcrumb-accent`; the current (last) item stays muted.
	 * Defaults to the standard link colour.
	 */
	readonly variant = input<string>();

	/**
	 * Opt-in per-item truncation. When `true`, each label is clipped to
	 * `--hub-breadcrumb-max-item-width` with an ellipsis and, if it overflows,
	 * exposes its full text as a tooltip (native `title`, or the hub-ui tooltip
	 * when {@link provideHubBreadcrumbTooltip} is wired). Off by default, so the
	 * standard breadcrumb layout is unchanged.
	 *
	 * It reaches a `hubBreadcrumbItem` template as well: the projected elements
	 * belong to the consuming component, so the template wraps them in a
	 * `span.hub-breadcrumb__custom` of its own and clips that instead.
	 */
	readonly truncateItems = input(false);

	/**
	 * Trail supplied by the consumer, replacing the one derived from the router.
	 * It is the way in for crumbs the route tree cannot express — an ancestor
	 * served by another application, or a trail assembled by hand. Left `null`,
	 * the component keeps reading {@link HubBreadcrumbsService}.
	 */
	readonly items = input<BreadcrumbItem[] | null>(null);

	/**
	 * Length above which the trail collapses behind an indicator. Undefined (the
	 * default) never collapses, however long the trail grows.
	 */
	readonly maxItems = input<number | undefined>(undefined);

	/** Crumbs kept at the head of a collapsed trail. */
	readonly itemsBeforeCollapse = input(1);

	/** Crumbs kept at the tail of a collapsed trail, the current page included. */
	readonly itemsAfterCollapse = input(1);

	/**
	 * Accessible name of the collapsed indicator. It is an input rather than a
	 * literal because it is the one string of this component a screen reader
	 * announces, and the library carries no translations of its own.
	 */
	readonly collapsedAriaLabel = input('Show the hidden breadcrumb items');

	/**
	 * Fires when the collapsed indicator is activated. The trail expands in place
	 * on its own; the event is there for consumers who want to react as well —
	 * open a menu of the hidden crumbs, log the interaction.
	 */
	readonly collapsedClick = output<void>();

	/** Effective trail: the manual one when supplied, the router's otherwise. */
	protected readonly trail = computed(() => this.items() ?? this.#breadcrumbsSvc.breadcrumbs());

	/**
	 * Whether the reader has opened a collapsed trail. Derived from the trail so a
	 * new navigation collapses it again — an expansion answers one trail, not the
	 * component's whole lifetime.
	 */
	protected readonly expanded = linkedSignal<BreadcrumbItem[], boolean>({
		source: this.trail,
		computation: () => false
	});

	/** Rendered positions, with the collapsed range folded into one indicator. */
	protected readonly rows = computed(() =>
		breadcrumbRows(this.trail(), {
			max: this.maxItems(),
			before: this.itemsBeforeCollapse(),
			after: this.itemsAfterCollapse(),
			expanded: this.expanded()
		})
	);

	/** Inline accent for custom variants; `null` for the built-in ones, which the stylesheet covers. */
	protected readonly customAccent = computed(() => breadcrumbAccent(this.variant()));

	/** Opens a collapsed trail and lets the consumer act on the same gesture. */
	protected expand(): void {
		this.expanded.set(true);
		this.collapsedClick.emit();
		afterNextRender(() => focusRevealedCrumb(this.#host.nativeElement, this.itemsBeforeCollapse()), {
			injector: this.#injector
		});
	}
}
