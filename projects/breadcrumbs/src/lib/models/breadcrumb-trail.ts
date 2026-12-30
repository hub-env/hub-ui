import type { BreadcrumbItem, BreadcrumbRouteData } from './breadcrumb-item';

/**
 * Variants with exact design-system token coverage in the stylesheet. Kept in step with its loop by
 * hand: a name missing here is only paid for twice, once inline and once by the stylesheet.
 */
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
 * One rendered position of the trail. A `null` item is the collapsed indicator, which takes a
 * position of its own so the separators fall around it as they do around a crumb.
 */
export interface BreadcrumbRow {
	item: BreadcrumbItem | null;
	isLast: boolean;
	/** Anchor `rel`, already defended for `_blank` targets. */
	rel: string | null;
}

/**
 * Builds the crumb of a route from what it declares. The anchor fields that come with `label` in the
 * object form travel to the item untouched, and `{key}` placeholders are filled from
 * `data.resolvedData`.
 */
export function toBreadcrumbItem(config: BreadcrumbRouteData, data: any, url: string): BreadcrumbItem {
	if (typeof config === 'object' && config !== null) {
		const { label: source, ...anchor } = config;
		return { label: resolveLabel(source, data), url, data, ...anchor };
	}
	return { label: resolveLabel(config, data), url, data };
}

function resolveLabel(source: string | ((data: any) => string), data: any): string {
	const label = typeof source === 'function' ? source(data) : source;
	const resolved = data['resolvedData'];

	return resolved ? label.replace(/\{([^}]+)\}/g, (match, key) => resolved[key] || match) : label;
}

/**
 * The positions to render: the whole trail or, when it is longer than `max` and not opened, its ends
 * around one indicator.
 */
export function breadcrumbRows(
	items: BreadcrumbItem[],
	{ max, before, after, expanded }: { max: number | undefined; before: number; after: number; expanded: boolean }
): BreadcrumbRow[] {
	const head = Math.max(0, before);
	const tail = Math.max(0, after);
	const rowAt = (item: BreadcrumbItem, index: number): BreadcrumbRow => ({
		item,
		isLast: index === items.length - 1,
		// A crumb opening in a new tab hands the opener to the destination unless it says otherwise.
		rel: item.rel ?? (item.target === '_blank' ? 'noopener noreferrer' : null)
	});

	const collapses = max !== undefined && max > 0 && items.length > max && head + tail < items.length;
	if (!collapses || expanded) {
		return items.map(rowAt);
	}

	const tailStart = items.length - tail;
	return [
		...items.slice(0, head).map(rowAt),
		{ item: null, isLast: false, rel: null },
		...items.slice(tailStart).map((item, index) => rowAt(item, tailStart + index))
	];
}

/** Inline accent for a variant the stylesheet does not cover, or `null`. */
export function breadcrumbAccent(variant: string | undefined): string | null {
	return variant && !BUILT_IN_VARIANTS.has(variant) ? `var(--hub-sys-color-${variant})` : null;
}

/**
 * After a collapsed trail opens, moves focus to the first revealed crumb: the indicator that had it
 * is gone, and the browser would answer by focusing `<body>`.
 *
 * @param host - Root of the breadcrumb.
 * @param before - Crumbs kept ahead of the indicator, so also the position of the first revealed one.
 */
export function focusRevealedCrumb(host: HTMLElement, before: number): void {
	const crumbs = host.querySelectorAll<HTMLElement>('.hub-breadcrumb__item');
	const revealed = crumbs[Math.max(0, before)];
	if (!revealed) {
		return;
	}

	// Plain text takes no focus, so the crumb itself is made focusable.
	const target = revealed.querySelector<HTMLElement>('a, button, [tabindex]') ?? revealed;
	if (target === revealed) {
		revealed.tabIndex = -1;
	}
	target.focus();
}
