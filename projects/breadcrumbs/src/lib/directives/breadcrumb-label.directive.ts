import { afterNextRender, Directive, effect, ElementRef, inject, input, OnDestroy } from '@angular/core';
import { HUB_BREADCRUMB_TOOLTIP_ADAPTER } from '../breadcrumb-tooltip/breadcrumb-tooltip.token';
import { BreadcrumbLabelTracker } from './breadcrumb-label-tracker';

/**
 * Adds an overflow-aware tooltip to a breadcrumb label element.
 *
 * When the label is truncated (its rendered text is wider than its box — typically
 * because `hub-breadcrumb` truncation is enabled), the directive exposes the full
 * text as a tooltip: the native `title` attribute by default, or the richer hub-ui
 * tooltip when a {@link HUB_BREADCRUMB_TOOLTIP_ADAPTER} is provided. When the
 * label fits, no tooltip is shown.
 *
 * `hub-breadcrumb` already applies it to the labels it renders and to the box it
 * wraps a `hubBreadcrumbItem` template in, so applying `[hubBreadcrumbLabel]` by
 * hand is for saying something other than the label — a full path, a spelled-out
 * date — through the directive's own input.
 */
@Directive({
	selector: '[hubBreadcrumbLabel]'
})
export class HubBreadcrumbLabelDirective implements OnDestroy {
	/**
	 * Explicit tooltip text. When empty, the host's own text content is used, but
	 * only while it is truncated.
	 */
	readonly tooltip = input('', { alias: 'hubBreadcrumbLabel' });

	/** The tracking, shared with every framework. */
	private readonly tracker = new BreadcrumbLabelTracker(
		inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
		// Optional hub-ui tooltip adapter; absent means native `title` fallback.
		inject(HUB_BREADCRUMB_TOOLTIP_ADAPTER, { optional: true })
	);

	constructor() {
		afterNextRender(() => this.tracker.start());
		effect(() => this.tracker.setText(this.tooltip()));
	}

	ngOnDestroy(): void {
		this.tracker.destroy();
	}
}
