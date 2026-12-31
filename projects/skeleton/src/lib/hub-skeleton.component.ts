import { DOCUMENT, NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
	ChangeDetectionStrategy,
	Component,
	OnDestroy,
	OnInit,
	PLATFORM_ID,
	computed,
	inject,
	input,
	signal
} from '@angular/core';
import {
	HubSkeletonAppearance,
	HubSkeletonParams,
	HubSkeletonRenderNode,
	HubSkeletonTemplateInput
} from './models/hub-skeleton.types';
import { HubSkeletonPresetRegistryService } from './services/hub-skeleton-preset-registry.service';
import { resolveBreakpointFromWidth } from './utils/hub-skeleton-dsl';
import { hubSkeletonNodeStyles, resolveHubSkeletonView } from './utils/hub-skeleton-view';

/**
 * Dynamic skeleton component that renders bundled presets or compact inline DSL templates.
 */
@Component({
	selector: 'hub-skeleton',
	standalone: true,
	imports: [NgTemplateOutlet],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			class="hub-skeleton"
			[class.hub-skeleton--animated]="animated()"
			[class.hub-skeleton--subtle]="appearance() === 'subtle'"
			[class.hub-skeleton--contrast]="appearance() === 'contrast'"
			[attr.aria-label]="ariaLabel()"
			role="status"
			aria-live="polite"
			aria-busy="true"
		>
			<ng-container *ngTemplateOutlet="renderNodes; context: { $implicit: resolvedNodes() }"></ng-container>
		</div>

		<ng-template #renderNodes let-nodes>
			@for (node of nodes; track node.id) {
				<div
					class="hub-skeleton__node"
					[class.hub-skeleton__node--surface]="node.isSurface"
					[class.hub-skeleton__node--line]="node.type === 'line'"
					[class.hub-skeleton__node--block]="node.type === 'block'"
					[class.hub-skeleton__node--circle]="node.type === 'circle'"
					[class.hub-skeleton__node--stack]="node.type === 'stack'"
					[class.hub-skeleton__node--grid]="node.type === 'grid'"
					[class.hub-skeleton__node--row]="node.type === 'stack' && node.props['direction'] === 'row'"
					[class.hub-skeleton__node--grow]="node.props['grow'] === 'true'"
					[style]="buildStyles(node)"
					aria-hidden="true"
				>
					@if (node.children.length > 0) {
						<ng-container *ngTemplateOutlet="renderNodes; context: { $implicit: node.children }"></ng-container>
					}
				</div>
			}
		</ng-template>
	`,
	styles: [
		`
			:host {
				display: block;
			}

			.hub-skeleton {
				/* The public variables are read and never declared here, so one set on the element, or on
				 * anything around it, wins over the tone. */
				--hub-skeleton-tone-bg: rgba(148, 163, 184, 0.18);
				--hub-skeleton-tone-highlight: rgba(255, 255, 255, 0.52);
				display: block;
				width: 100%;
			}

			.hub-skeleton--subtle {
				--hub-skeleton-tone-bg: rgba(148, 163, 184, 0.12);
				--hub-skeleton-tone-highlight: rgba(255, 255, 255, 0.38);
			}

			.hub-skeleton--contrast {
				--hub-skeleton-tone-bg: rgba(71, 85, 105, 0.28);
				--hub-skeleton-tone-highlight: rgba(255, 255, 255, 0.28);
			}

			.hub-skeleton__node {
				box-sizing: border-box;
				min-width: 0;
			}

			.hub-skeleton__node--surface {
				background: linear-gradient(
					90deg,
					var(--hub-skeleton-bg, var(--hub-skeleton-tone-bg)) 0%,
					var(--hub-skeleton-bg, var(--hub-skeleton-tone-bg)) 32%,
					var(--hub-skeleton-highlight, var(--hub-skeleton-tone-highlight)) 50%,
					var(--hub-skeleton-bg, var(--hub-skeleton-tone-bg)) 68%,
					var(--hub-skeleton-bg, var(--hub-skeleton-tone-bg)) 100%
				);
				background-size: 220% 100%;
				border-radius: var(--hub-skeleton-node-radius, var(--hub-skeleton-radius, 12px));
			}

			.hub-skeleton--animated .hub-skeleton__node--surface {
				animation: hub-skeleton-shimmer var(--hub-skeleton-animation-duration, 1.35s) ease-in-out infinite;
			}

			.hub-skeleton__node--line,
			.hub-skeleton__node--block,
			.hub-skeleton__node--circle {
				width: var(--hub-skeleton-node-width, 100%);
				height: var(--hub-skeleton-node-height, 12px);
			}

			.hub-skeleton__node--circle {
				width: var(--hub-skeleton-node-size, var(--hub-skeleton-node-width, 40px));
				height: var(--hub-skeleton-node-size, var(--hub-skeleton-node-height, 40px));
				border-radius: 999px;
			}

			.hub-skeleton__node--stack {
				display: flex;
				flex-direction: column;
				gap: var(--hub-skeleton-node-gap, var(--hub-skeleton-gap, 12px));
				align-items: var(--hub-skeleton-node-align, stretch);
				justify-content: var(--hub-skeleton-node-justify, flex-start);
			}

			.hub-skeleton__node--row {
				flex-direction: row;
			}

			.hub-skeleton__node--grid {
				display: grid;
				grid-template-columns: repeat(var(--hub-skeleton-node-columns, 2), minmax(0, 1fr));
				gap: var(--hub-skeleton-node-gap, var(--hub-skeleton-gap, 12px));
				align-items: var(--hub-skeleton-node-align, stretch);
			}

			.hub-skeleton__node--grow {
				flex: 1 1 auto;
			}

			@keyframes hub-skeleton-shimmer {
				from {
					background-position: 100% 0;
				}
				to {
					background-position: -100% 0;
				}
			}
		`
	]
})
export class HubSkeletonComponent implements OnInit, OnDestroy {
	/** Built-in or registered preset name. */
	readonly preset = input<string | null>(null);

	/** Inline compact DSL template or template definition object. */
	readonly template = input<HubSkeletonTemplateInput | null>(null);

	/** Serializable params interpolated before parsing. */
	readonly params = input<HubSkeletonParams>({});

	/** Optional named variant. */
	readonly variant = input<string | null>(null);

	/** Toggles shimmer animation. */
	readonly animated = input(true);

	/** Visual appearance preset. */
	readonly appearance = input<HubSkeletonAppearance>('default');

	/**
	 * Accessible name of the container. The placeholder shapes are all `aria-hidden`,
	 * so this label is the only thing assistive technology can perceive while loading.
	 */
	readonly ariaLabel = input('Loading placeholder');

	private readonly document = inject(DOCUMENT);
	private readonly platformId = inject(PLATFORM_ID);
	private readonly registry = inject(HubSkeletonPresetRegistryService);

	private resizeCleanup: (() => void) | null = null;
	private readonly viewportWidth = signal(1200);
	readonly activeBreakpoint = computed(() => resolveBreakpointFromWidth(this.viewportWidth()));

	/** Resolved render nodes after preset expansion and breakpoint evaluation. */
	readonly resolvedNodes = computed<readonly HubSkeletonRenderNode[]>(() =>
		resolveHubSkeletonView(
			{ preset: this.preset(), template: this.template(), params: this.params(), variant: this.variant() },
			this.registry,
			this.activeBreakpoint()
		)
	);

	ngOnInit(): void {
		if (!isPlatformBrowser(this.platformId) || !this.document.defaultView) {
			return;
		}

		const win = this.document.defaultView;
		this.viewportWidth.set(win.innerWidth);

		const listener = () => this.viewportWidth.set(win.innerWidth);
		win.addEventListener('resize', listener, { passive: true });
		this.resizeCleanup = () => win.removeEventListener('resize', listener);
	}

	ngOnDestroy(): void {
		this.resizeCleanup?.();
	}

	/**
	 * Converts node props into CSS custom properties consumed by the template.
	 *
	 * @param node Render node.
	 * @returns Style object.
	 */
	buildStyles(node: HubSkeletonRenderNode): Record<string, string | null> {
		return hubSkeletonNodeStyles(node);
	}
}
