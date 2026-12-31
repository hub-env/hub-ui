import { forwardRef, useRef, useState, useEffect, type HTMLAttributes, type ReactNode } from 'react';
import { HubHost, hubClassNames, hubMergeRefs, useHubEvent, useHubHandle, useHubLayoutEffect } from 'react-hub-ui-utils';
import type { HubNavDropdownRenderMode } from '../../../projects/nav/src/models/nav-config.model';
import type { HubNavItem } from '../../../projects/nav/src/models/nav-item.model';
import type { HubNavItemTemplateContext } from '../../../projects/nav/src/models/nav-template-context.model';
import {
	NavIndicator,
	navIndicatorStyle,
	type NavIndicatorBox,
	type NavIndicatorHost
} from '../../../projects/nav/src/components/nav-item-list/nav-indicator';
import {
	hasNavChildren,
	isOverlayDropdown,
	navSiblingIds,
	onNavListKey
} from '../../../projects/nav/src/components/nav-item-list/nav-list-logic';
import { HubNavItemComponent } from './item';
import { NavOverlayDropdown } from './overlay';
import { NavRouteContext, useNavRoute } from './route';
import { HubNavSeparator } from './separator';
import { HubNavStateContext, useHubNavState, type HubNavStateStore } from './state';

/** What the `ref` of {@link HubNavItemList} holds. */
export interface HubNavItemListHandle {
	/** Root element of the list. */
	readonly element: HTMLElement;
	/** Whether the submenu of an entry is painted in the body. */
	shouldRenderDropdownInOverlay(item: HubNavItem): boolean;
}

export interface HubNavItemListProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
	/** Entries of this level. */
	items: HubNavItem[];
	/** Nesting depth, 0 at the root. @default 0 */
	depth?: number;
	/** Paints the content of each entry instead of the built-in markup. @default null */
	itemTemplate?: ((context: HubNavItemTemplateContext) => ReactNode) | null;
	/** Expands every level in place, as the mobile panel does. @default false */
	forceAccordionMode?: boolean;
	/** Where the submenus that are not side panels are painted. @default 'inline' */
	dropdownRenderMode?: HubNavDropdownRenderMode;
	/** Class that marks the overlays of one nav. @default '' */
	overlayOwnerClass?: string;
	/** Orientation class of the overlays. @default 'hub-nav--horizontal' */
	overlayOrientationClass?: 'hub-nav--horizontal' | 'hub-nav--vertical';
	/** Path of the current page, with query and fragment. That of the nav or the page by default. */
	url?: string;
	/** Whether the last change of `url` replaced the history entry. @default false */
	urlReplaced?: boolean;
	/** Called when an entry is pressed. */
	onItemClick?: (payload: { item: HubNavItem; event: Event }) => void;
	/** Called when a dropdown opens or closes. */
	onDropdownToggle?: (item: HubNavItem) => void;
	/** Called when an entry asks for a side panel. */
	onPanelOpen?: (item: HubNavItem) => void;
}

/** A value kept for React and readable at once by the code that is not React. */
function useLive<T>(initial: T): [() => T, (value: T) => void] {
	const [value, setValue] = useState(initial);
	const latest = useRef(value);
	const [set] = useState(() => (next: T) => {
		latest.current = next;
		setValue(() => next);
	});
	latest.current = value;
	return [() => latest.current, set];
}

/** The travelling mark of a list and the URL its entries are marked with. */
function useIndicator(
	state: HubNavStateStore,
	items: HubNavItem[],
	url: string,
	replaced: boolean,
	element: () => HTMLElement | null
) {
	const [followed, setFollowed] = useState(url);
	const [box, setBox] = useLive<NavIndicatorBox | null>(null);
	const [measured, setMeasured] = useLive<boolean>(false);
	const [snap, setSnap] = useState(false);
	const enabled = state.activeIndicator;

	const isActive = (item: HubNavItem) => state.isItemActiveAmongSiblings(item, items, followed);
	const host: NavIndicatorHost = {
		enabled: () => state.activeIndicator,
		items: () => items,
		isActive,
		wrapper: (index) => element()?.querySelectorAll<HTMLElement>(':scope > .hub-nav-item-wrapper')[index] ?? undefined,
		box,
		setBox,
		measured,
		setMeasured: () => setMeasured(true),
		setSnap,
		followReplacedUrls: () => state.followReplacedUrls,
		settleMs: () => state.replacedUrlSettleMs,
		setUrl: setFollowed
	};
	const latest = useRef(host);
	latest.current = host;
	const [indicator] = useState(
		() =>
			new NavIndicator(
				/* Each question goes to the values of the last paint. */
				new Proxy({} as NavIndicatorHost, { get: (_, name) => latest.current[name as keyof NavIndicatorHost] })
			)
	);

	const seen = useRef(url);
	useHubLayoutEffect(() => {
		if (seen.current === url) return;
		seen.current = url;
		indicator.navigating(replaced);
		indicator.applyUrl(url);
	}, [url, replaced, indicator]);

	useEffect(
		() => indicator.schedule(),
		[indicator, items, followed, state.activeItemId, state.orientation, state.railActive, state.collapsed, enabled]
	);

	useEffect(() => {
		const root = element();
		if (root) indicator.observe(root);
		return () => indicator.destroy();
	}, []);

	const current = box();

	return {
		isActive,
		style: enabled && current ? navIndicatorStyle(current) : null,
		snap,
		measured: measured()
	};
}

/**
 * Whether the pointer seems to enter an entry only because the submenu it rested on is gone. The browser says it
 * enters again, and that would open what the reader has just closed with Escape.
 */
const comesFromClosedMenu = ({ relatedTarget }: { relatedTarget: EventTarget | null }) =>
	relatedTarget instanceof Element && !relatedTarget.isConnected && relatedTarget.closest('.hub-nav-item-list') !== null;

/** One entry of a list, with its submenu. */
function NavEntry({
	item,
	list,
	state,
	active,
	handlers
}: {
	item: HubNavItem;
	list: Required<
		Pick<
			HubNavItemListProps,
			'depth' | 'forceAccordionMode' | 'dropdownRenderMode' | 'overlayOwnerClass' | 'overlayOrientationClass'
		>
	> &
		Pick<HubNavItemListProps, 'itemTemplate'> & { items: HubNavItem[] };
	state: HubNavStateStore;
	active: boolean;
	handlers: Required<Pick<HubNavItemListProps, 'onItemClick' | 'onDropdownToggle' | 'onPanelOpen'>>;
}) {
	const { depth, forceAccordionMode, dropdownRenderMode } = list;
	const [wrapper, setWrapper] = useState<HTMLElement | null>(null);
	const children = hasNavChildren(item);
	const mode = forceAccordionMode ? 'accordion' : state.getEffectiveExpandMode(item);
	const expanded = mode === 'panel' ? state.isPanelOpenForItem(item.id) : state.isDropdownOpen(item.id);
	const inOverlay = isOverlayDropdown(forceAccordionMode, dropdownRenderMode, state.dropdownTrigger, mode);
	const inline = forceAccordionMode || (state.orientation === 'vertical' && state.verticalExpandMode === 'accordion');

	const toggle = () => {
		if (mode === 'panel') {
			handlers.onPanelOpen(item);
			return;
		}
		if (state.isDropdownOpen(item.id)) state.closeDropdown(item.id);
		/* In accordion mode the siblings close too. */
		else state.openDropdown(item.id, navSiblingIds(list.items));
		handlers.onDropdownToggle(item);
	};

	const hover = (entering: boolean) => {
		const trigger = state.dropdownTrigger;
		if (forceAccordionMode || !children || (trigger !== 'hover' && trigger !== 'both')) return;
		if (entering) state.openDropdown(item.id, navSiblingIds(list.items));
		else state.closeDropdown(item.id);
	};

	const submenu = () => (
		<HubNavItemList
			items={item.children ?? []}
			depth={depth + 1}
			itemTemplate={list.itemTemplate}
			forceAccordionMode={forceAccordionMode}
			dropdownRenderMode={dropdownRenderMode}
			overlayOwnerClass={list.overlayOwnerClass}
			overlayOrientationClass={list.overlayOrientationClass}
			onItemClick={handlers.onItemClick}
			onDropdownToggle={handlers.onDropdownToggle}
			onPanelOpen={handlers.onPanelOpen}
		/>
	);

	return (
		<div
			ref={setWrapper}
			className={hubClassNames('hub-nav-item-wrapper', children && 'hub-nav-item-wrapper--has-dropdown')}
			onMouseEnter={(event) => !comesFromClosedMenu(event.nativeEvent) && hover(true)}
			onMouseLeave={() => hover(false)}
		>
			<HubNavItemComponent
				item={item}
				depth={depth}
				isActive={active}
				isExpanded={expanded}
				itemTemplate={list.itemTemplate}
				forceAccordionMode={forceAccordionMode}
				className={inline ? 'hub-nav-item--inline-children' : undefined}
				onClicked={handlers.onItemClick}
				onToggleDropdown={toggle}
			/>
			{children && expanded && inOverlay && wrapper && (
				<NavOverlayDropdown
					origin={wrapper}
					placement={state.orientation === 'horizontal' && depth === 0 ? 'root-dropdown' : 'flyout'}
					panelClass={`hub-nav-overlay-container ${list.overlayOwnerClass} ${list.overlayOrientationClass}`}
					ownerId={item.id}
				>
					{submenu()}
				</NavOverlayDropdown>
			)}
			{children &&
				expanded &&
				mode !== 'panel' &&
				!inOverlay &&
				(mode === 'accordion' ? (
					<div
						className="hub-nav-accordion"
						role="group"
						style={{ paddingLeft: 'var(--hub-nav-accordion-indent, 1rem)' }}
					>
						{submenu()}
					</div>
				) : (
					<div className="hub-nav-dropdown" role="menu" aria-orientation="vertical">
						{submenu()}
					</div>
				))}
		</div>
	);
}

/** The entries of one level, with the keyboard of a menubar or a menu. */
export const HubNavItemList = forwardRef<HubNavItemListHandle, HubNavItemListProps>(function HubNavItemList(
	{
		items,
		depth = 0,
		itemTemplate = null,
		forceAccordionMode = false,
		dropdownRenderMode = 'inline',
		overlayOwnerClass = '',
		overlayOrientationClass = 'hub-nav--horizontal',
		url,
		urlReplaced,
		onItemClick,
		onDropdownToggle,
		onPanelOpen,
		className,
		...rest
	},
	ref
) {
	const state = useHubNavState();
	const route = useNavRoute(url, urlReplaced);
	const host = useRef<HTMLElement | null>(null);
	const indicator = useIndicator(state, items, route.url, route.replaced, () => host.current);

	const onKey = useHubEvent((event: KeyboardEvent) =>
		onNavListKey(event, {
			host: host.current!,
			items,
			depth,
			horizontalRoot: !forceAccordionMode && state.orientation === 'horizontal' && depth === 0,
			state
		})
	);
	/* A listener of the element, so the key stops where the page says and not where React does. */
	useHubLayoutEffect(() => {
		const element = host.current;
		element?.addEventListener('keydown', onKey);
		return () => element?.removeEventListener('keydown', onKey);
	}, [onKey]);

	useHubHandle(ref, {
		get element() {
			return host.current!;
		},
		shouldRenderDropdownInOverlay: (item) =>
			isOverlayDropdown(
				forceAccordionMode,
				dropdownRenderMode,
				state.dropdownTrigger,
				forceAccordionMode ? 'accordion' : state.getEffectiveExpandMode(item)
			)
	});

	const list = {
		items,
		depth,
		itemTemplate,
		forceAccordionMode,
		dropdownRenderMode,
		overlayOwnerClass,
		overlayOrientationClass
	};
	const handlers = {
		onItemClick: useHubEvent(onItemClick),
		onDropdownToggle: useHubEvent(onDropdownToggle),
		onPanelOpen: useHubEvent(onPanelOpen)
	};

	return (
		<HubNavStateContext.Provider value={state}>
			<NavRouteContext.Provider value={route}>
				<HubHost
					role={depth === 0 ? 'menubar' : 'menu'}
					/* A menubar is horizontal unless it says otherwise; a submenu always stacks. */
					aria-orientation={depth === 0 && state.orientation !== 'vertical' ? 'horizontal' : 'vertical'}
					{...rest}
					as="hub-nav-item-list"
					ref={hubMergeRefs(host)}
					className={hubClassNames(
						'hub-nav-item-list',
						forceAccordionMode && 'hub-nav-item-list--force-accordion',
						state.activeIndicator && 'hub-nav-item-list--animated-indicator',
						indicator.snap && 'hub-nav-item-list--indicator-snap',
						indicator.measured && 'hub-nav-item-list--indicator-ready',
						className
					)}
				>
					{indicator.style && (
						<span className="hub-nav-item-list__indicator" aria-hidden="true" style={indicator.style} />
					)}
					{items.map((item) =>
						item.type === 'separator' ? (
							<HubNavSeparator key={item.id} />
						) : (
							<NavEntry
								key={item.id}
								item={item}
								list={list}
								state={state}
								active={indicator.isActive(item)}
								handlers={handlers}
							/>
						)
					)}
				</HubHost>
			</NavRouteContext.Provider>
		</HubNavStateContext.Provider>
	);
});
