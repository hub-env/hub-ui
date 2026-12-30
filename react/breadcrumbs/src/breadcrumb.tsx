import { forwardRef, useContext, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { useHubLayoutEffect } from '../../utils/src/hooks';
import { HubHost } from '../../utils/src/host';
import { useHubLink } from '../../utils/src/link';
import { hubClassNames, hubMergeRefs } from '../../utils/src/props';
import type { BreadcrumbItem } from '../../../projects/breadcrumbs/src/lib/models/breadcrumb-item';
import type { BreadcrumbTemplateContext } from '../../../projects/breadcrumbs/src/lib/models/breadcrumb-template-context';
import {
	breadcrumbAccent,
	breadcrumbRows,
	focusRevealedCrumb,
	type BreadcrumbRow
} from '../../../projects/breadcrumbs/src/lib/models/breadcrumb-trail';
import { useHubBreadcrumbLabel } from './label';
import { TrailContext } from './trail';

export interface HubBreadcrumbProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
	/** Semantic accent of the links, or any name read as `--hub-sys-color-<variant>`. */
	variant?: string;
	/** Clips each label to `--hub-breadcrumb-max-item-width` and gives a tooltip to the cut ones. @default false */
	truncateItems?: boolean;
	/** Trail written by hand. With `null`, the one of `HubBreadcrumbsProvider`. @default null */
	items?: BreadcrumbItem[] | null;
	/** Length above which the trail collapses behind an indicator. Without it, it never does. */
	maxItems?: number;
	/** Crumbs kept at the head of a collapsed trail. @default 1 */
	itemsBeforeCollapse?: number;
	/** Crumbs kept at the tail of a collapsed trail, the current page included. @default 1 */
	itemsAfterCollapse?: number;
	/** Accessible name of the collapsed indicator. @default 'Show the hidden breadcrumb items' */
	collapsedAriaLabel?: string;
	/** Called when the collapsed indicator is activated. The trail opens by itself. */
	onCollapsedClick?: () => void;
	/** Paints each crumb instead of the built-in link or text. */
	renderItem?: (context: BreadcrumbTemplateContext) => ReactNode;
}

/** A trail of links to the levels above the current page. */
export const HubBreadcrumb = forwardRef<HTMLElement, HubBreadcrumbProps>(function HubBreadcrumb(
	{
		variant,
		truncateItems = false,
		items = null,
		maxItems,
		itemsBeforeCollapse = 1,
		itemsAfterCollapse = 1,
		collapsedAriaLabel = 'Show the hidden breadcrumb items',
		onCollapsedClick,
		renderItem,
		className,
		style,
		...rest
	},
	ref
) {
	const routed = useContext(TrailContext);
	const trail = items ?? routed;

	/*
	 * What was opened is remembered by the destinations it had, so a new trail is collapsed again and
	 * an array written inline, new on every render, stays open.
	 */
	const signature = JSON.stringify(trail.map((item) => [item.label, item.url, item.href]));
	const [opened, setOpened] = useState<string | null>(null);
	const expanded = opened === signature;
	if (opened !== null && !expanded) setOpened(null);

	const host = useRef<HTMLElement | null>(null);
	const focusPending = useRef(false);
	useHubLayoutEffect(() => {
		if (!focusPending.current || !host.current) return;
		focusPending.current = false;
		focusRevealedCrumb(host.current, itemsBeforeCollapse);
	});

	const rows = breadcrumbRows(trail, {
		max: maxItems,
		before: itemsBeforeCollapse,
		after: itemsAfterCollapse,
		expanded
	});
	const accent = breadcrumbAccent(variant);

	return (
		<HubHost
			data-variant={variant}
			{...rest}
			as="hub-breadcrumb"
			ref={hubMergeRefs(host, ref)}
			className={hubClassNames('hub-breadcrumb', truncateItems && 'hub-breadcrumb--truncate', className)}
			style={accent ? ({ ...style, '--hub-breadcrumb-accent': accent } as CSSProperties) : style}
		>
			<nav aria-label="breadcrumb" className="hub-breadcrumb__nav">
				<ol className="hub-breadcrumb__list">
					{rows.map((row, index) =>
						row.item ? (
							<li
								key={index}
								className={hubClassNames('hub-breadcrumb__item', row.isLast && 'hub-breadcrumb__item--active')}
								aria-current={row.isLast ? 'page' : undefined}
							>
								<Crumb row={row} item={row.item} renderItem={renderItem} />
							</li>
						) : (
							<li key="collapsed" className="hub-breadcrumb__item hub-breadcrumb__item--collapsed">
								<button
									type="button"
									className="hub-breadcrumb__collapsed"
									aria-label={collapsedAriaLabel}
									aria-expanded={expanded}
									onClick={() => {
										focusPending.current = true;
										setOpened(signature);
										onCollapsedClick?.();
									}}
								>
									…
								</button>
							</li>
						)
					)}
				</ol>
			</nav>
		</HubHost>
	);
});

/** What goes inside one position of the trail. */
function Crumb({
	row,
	item,
	renderItem
}: {
	row: BreadcrumbRow;
	item: BreadcrumbItem;
	renderItem: HubBreadcrumbProps['renderItem'];
}) {
	const { ref } = useHubBreadcrumbLabel();
	const Link = useHubLink();

	/* The stylesheet cannot reach what somebody else paints, so this box is what gets clipped. */
	if (renderItem)
		return (
			<span className="hub-breadcrumb__custom" ref={ref}>
				{renderItem({ $implicit: item, isLast: row.isLast })}
			</span>
		);

	/* The stylesheet counts on a space around the label of a link: it sets it apart from the divider. */
	const spaced = ` ${item.label} `;

	if (!row.isLast && item.href)
		return (
			<a
				className="hub-breadcrumb__link"
				ref={ref}
				href={item.href}
				target={item.target}
				rel={row.rel ?? undefined}
				download={item.download}
			>
				{spaced}
			</a>
		);

	if (!row.isLast && item.url)
		return (
			<Link href={item.url} className="hub-breadcrumb__link" {...{ ref }}>
				{spaced}
			</Link>
		);

	return (
		<span className="hub-breadcrumb__text" ref={ref}>
			{item.label}
		</span>
	);
}
