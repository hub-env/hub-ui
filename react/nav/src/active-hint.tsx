import { forwardRef, useEffect, useRef, useState, type ForwardedRef } from 'react';
import { HubHost, hubClassNames } from 'react-hub-ui-utils';
import type { HubNavOutOfViewHint } from '../../../projects/nav/src/models/nav-config.model';
import type { HubNavItem } from '../../../projects/nav/src/models/nav-item.model';
import {
	findNavHintItem,
	revealNavHint,
	watchNavHint,
	type NavHintVerdict
} from '../../../projects/nav/src/components/nav-active-hint/nav-active-hint-logic';
import { useHubNavState } from './state';

/**
 * Pill docked to the edge of a list while its active entry is scrolled out of it, pointing the way
 * back. Pressing it scrolls the list, and only the list, and focuses the entry.
 */
export const HubNavActiveHint = forwardRef(function HubNavActiveHint(
	{
		container = null,
		items = [],
		descend = true,
		url = '',
		mode = 'always'
	}: {
		/** Element that scrolls the entries. */
		container?: HTMLElement | null;
		/** Entries of the watched list. */
		items?: HubNavItem[];
		/** Names the deepest active entry, or the active row of this list when off. */
		descend?: boolean;
		/** Path the active entry is resolved against. */
		url?: string;
		/** With `'hover'` the pill shows only while the pointer or the focus is in the nav. */
		mode?: HubNavOutOfViewHint;
	},
	ref: ForwardedRef<HTMLElement>
) {
	const state = useHubNavState();
	const horizontal = state.orientation === 'horizontal';
	/* The rail leaves room for a glyph only. */
	const compact = state.railActive;
	const [{ side, box }, setVerdict] = useState<NavHintVerdict>({ side: null, box: null });
	const item = findNavHintItem(items, descend, (entry, siblings) => state.isItemActiveAmongSiblings(entry, siblings, url));
	const axis = useRef(horizontal);
	axis.current = horizontal;

	useEffect(() => {
		if (!container) {
			setVerdict((last) => ({ ...last, side: null }));
			return;
		}
		return watchNavHint(
			container,
			() => axis.current,
			(next) => setVerdict((last) => ({ side: next.side, box: next.box ?? last.box }))
		);
	}, [container, item]);

	return (
		<HubHost
			ref={ref}
			as="hub-nav-active-hint"
			className={hubClassNames(
				'hub-nav-active-hint',
				side === 'before' && 'hub-nav-active-hint--before',
				side === 'after' && 'hub-nav-active-hint--after',
				horizontal && 'hub-nav-active-hint--horizontal',
				mode === 'hover' && 'hub-nav-active-hint--hover'
			)}
			style={box ?? undefined}
		>
			{side && item && (
				<button
					type="button"
					className="hub-nav-active-hint__button"
					aria-label={state.labels.scrollToActive.replace('{label}', item.label)}
					onClick={(event) =>
						container && revealNavHint(container, horizontal, event.currentTarget.ownerDocument.defaultView)
					}
				>
					<span className="hub-nav-active-hint__arrow" aria-hidden="true" />
					{item.icon &&
						(state.iconTemplate ? (
							<span className="hub-nav-active-hint__icon" aria-hidden="true">
								{state.iconTemplate({ $implicit: item, rail: compact })}
							</span>
						) : (
							<span className={hubClassNames('hub-nav-active-hint__icon', item.icon)} aria-hidden="true" />
						))}
					{(!compact || !item.icon) && (
						<span className="hub-nav-active-hint__label" aria-hidden="true">
							{compact ? item.label.charAt(0) : item.label}
						</span>
					)}
				</button>
			)}
		</HubHost>
	);
});
