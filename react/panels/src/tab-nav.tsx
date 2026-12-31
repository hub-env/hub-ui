import { forwardRef, useRef, type HTMLAttributes, type KeyboardEvent } from 'react';
import { HubHost, hubMergeRefs, useHubControlled, useHubHandle, useHubId } from 'react-hub-ui-utils';
import { classes } from './classes';
import { headerKeyTarget } from '../../../projects/panels/src/lib/utils/roving-index';
import type { HubTabNavAppearance, HubTabNavItem } from './types';

/** Props of {@link HubTabNav}. */
export interface HubTabNavProps extends HTMLAttributes<HTMLElement> {
	/** The tabs, in order. */
	items?: HubTabNavItem[];
	/** Value of the selected tab. */
	active?: unknown;
	/** Initial selection while nobody controls `active`. */
	defaultActive?: unknown;
	/** Called with the value of the tab the user picks. */
	onActiveChange?: (value: unknown) => void;
	/** Underlined tabs or rounded pills. @default 'tabs' */
	appearance?: HubTabNavAppearance;
	/** Stretches the tabs to share the width. @default false */
	justified?: boolean;
	/** Stacks the tabs. @default false */
	vertical?: boolean;
}

/** What the `ref` of a {@link HubTabNav} gives. */
export interface HubTabNavHandle {
	readonly element: HTMLElement;
	/** Selects a tab as a click does. */
	select: (item: HubTabNavItem) => void;
}

/*
 * A tab keeps its button when the list is reordered. An object has no text of its own to tell it
 * apart, and one written in the JSX is new on every render, so those go by position.
 */
const tabKey = (value: unknown, index: number) =>
	typeof value === 'object' && value !== null ? index : `${typeof value}:${String(value)}`;

/** A strip of tabs with no content of its own: you draw the view from the selected value. */
export const HubTabNav = forwardRef<HubTabNavHandle, HubTabNavProps>(function HubTabNav(
	{
		items = [],
		active: activeProp,
		defaultActive,
		onActiveChange,
		appearance = 'tabs',
		justified = false,
		vertical = false,
		className,
		...rest
	},
	ref
) {
	const [active, setActive] = useHubControlled<unknown>(activeProp, defaultActive, onActiveChange);
	const host = useRef<HTMLElement | null>(null);
	const ownId = useHubId('hub-tab-nav');
	const activeIndex = items.findIndex((item) => item.value === active);
	const firstStop = activeIndex >= 0 ? activeIndex : items.findIndex((item) => !item.disabled);

	const select = (item: HubTabNavItem) => {
		if (!item.disabled && item.value !== active) setActive(item.value);
	};

	useHubHandle(ref, {
		get element() {
			return host.current!;
		},
		select
	});

	const onKeyDown = (event: KeyboardEvent, index: number) => {
		const enabled = (at: number) => !items[at].disabled;
		const target = headerKeyTarget(event.key, index, items.length, enabled, { horizontal: true, vertical: true });
		if (target === null || target < 0) return;
		event.preventDefault();
		const item = items[target];
		if (!item || item.disabled) return;
		select(item);
		host.current?.querySelectorAll<HTMLElement>('.hub-tab-nav__nav-link')[target]?.focus();
	};

	return (
		<HubHost
			{...rest}
			as="hub-tab-nav"
			ref={hubMergeRefs(host)}
			className={classes('hub-tab-nav', { 'hub-tab-nav--vertical': vertical }, className)}
		>
			<ul
				className={classes('hub-tab-nav__nav', {
					'hub-tab-nav__nav--tabs': appearance === 'tabs',
					'hub-tab-nav__nav--pills': appearance === 'pills',
					'hub-tab-nav__nav--vertical': vertical,
					'hub-tab-nav__nav--justified': justified
				})}
				role="tablist"
				aria-orientation={vertical ? 'vertical' : 'horizontal'}
			>
				{items.map((item, index) => {
					const selected = item.value === active;
					const off = Boolean(item.disabled);
					return (
						<li
							key={tabKey(item.value, index)}
							className={classes('hub-tab-nav__nav-item', {
								'hub-tab-nav__nav-item--active': selected,
								'hub-tab-nav__nav-item--disabled': off
							})}
						>
							<button
								type="button"
								className={classes('hub-tab-nav__nav-link', {
									'hub-tab-nav__nav-link--active': selected,
									'hub-tab-nav__nav-link--disabled': off
								})}
								role="tab"
								id={item.id ?? `${ownId}-${index}`}
								disabled={off}
								aria-selected={selected}
								tabIndex={index === firstStop ? 0 : -1}
								onClick={() => select(item)}
								onKeyDown={(event) => onKeyDown(event, index)}
							>
								<span className="hub-tab-nav__nav-label">{item.label}</span>
							</button>
						</li>
					);
				})}
			</ul>
		</HubHost>
	);
});
