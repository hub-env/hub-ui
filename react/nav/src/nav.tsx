import {
	forwardRef,
	useEffect,
	useImperativeHandle,
	useRef,
	useState,
	useSyncExternalStore,
	type CSSProperties,
	type HTMLAttributes,
	type ReactNode
} from 'react';
import {
	HubHost,
	hubClassNames,
	hubMergeRefs,
	resolveHubAccent,
	useHubControlled,
	useHubEvent,
	useHubLayoutEffect,
	useHubTranslation
} from 'react-hub-ui-utils';
import type { HubNavConfig } from '../../../projects/nav/src/models/nav-config.model';
import type { HubNavPanelEvent } from '../../../projects/nav/src/models/nav-events.model';
import type { HubNavItem } from '../../../projects/nav/src/models/nav-item.model';
import { HUB_NAV_DEFAULT_LABELS } from '../../../projects/nav/src/models/nav-labels.model';
import type {
	HubNavEndTemplateContext,
	HubNavItemIconContext,
	HubNavItemTemplateContext,
	HubNavPanelHeaderContext,
	HubNavStartTemplateContext
} from '../../../projects/nav/src/models/nav-template-context.model';
import {
	focusAfterPanelClose,
	focusPanelFirstItem,
	isClickOutsideNav,
	navConfigSignature,
	NavRouteSync,
	panelOpenEvent,
	watchNavBreakpoint
} from '../../../projects/nav/src/components/nav/nav-logic';
import { HubNavActiveHint } from './active-hint';
import { useHubNavConfig } from './config';
import { HubNavItemList, type HubNavItemListHandle } from './item-list';
import { HubNavMobilePanel } from './mobile-panel';
import { HubNavPanelContainer } from './panel-container';
import { HubNavRailToggle } from './rail-toggle';
import { NavRouteContext, useNavRoute } from './route';
import { createHubNavState, HubNavStateContext, type HubNavStateStore } from './state';
import { HubNavToggler } from './toggler';

/** What the `ref` of {@link HubNav} holds. */
export interface HubNavHandle {
	/** Root element of the nav. */
	readonly element: HTMLElement;
	/** State of this nav: dropdowns, panels and mobile menu. */
	readonly state: HubNavStateStore;
	/** Marks an entry by its `id` or `fragment`, or gives the decision back to the URL. */
	setActiveItemId(id: string | null): void;
	/** Calls `listener` with every entry pressed. Returns the way to stop. */
	subscribeItemClick(listener: (item: HubNavItem) => void): () => void;
}

export interface HubNavProps extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'color'> {
	/** Entries of the menu. */
	items: HubNavItem[];
	/** Configuration of this nav, over the shared one. @default {} */
	config?: Partial<HubNavConfig>;
	/** Class of the inner `<nav>`. @default '' */
	navClass?: string;
	/** Icon rail of a vertical nav on desktop. */
	rail?: boolean;
	/** Initial rail when `rail` is not given. @default false */
	defaultRail?: boolean;
	/** Called when the built-in toggle turns the rail on or off. */
	onRailChange?: (rail: boolean) => void;
	/** Entry marked by the application, by `id` or `fragment`; `null` leaves it to the URL. */
	activeItemId?: string | null;
	/** Initial mark when `activeItemId` is not given. @default null */
	defaultActiveItemId?: string | null;
	/** Called when the mark is changed from inside, as a scroll spy does. */
	onActiveItemIdChange?: (id: string | null) => void;
	/** Paints the content of each entry instead of the built-in markup. @default null */
	itemTemplate?: ((context: HubNavItemTemplateContext) => ReactNode) | null;
	/** Paints the glyph of every entry that declares an `icon`. @default null */
	iconTemplate?: ((context: HubNavItemIconContext) => ReactNode) | null;
	/** Opens the dropdowns and panels of the current URL. @default false */
	autoOpenFromRoute?: boolean;
	/** Accent of the hover and active states: a semantic name or any CSS colour. */
	color?: 'primary' | 'success' | 'danger' | 'warning' | 'info' | (string & {});
	/** Block at the start of the bar, or at the top of a sidebar. */
	renderStart?: (context: HubNavStartTemplateContext) => ReactNode;
	/** Block at the end of the bar, or at the bottom of a sidebar. */
	renderEnd?: (context: HubNavEndTemplateContext) => ReactNode;
	/** Paints the header of every side panel instead of the title. */
	renderPanelHeader?: (context: HubNavPanelHeaderContext) => ReactNode;
	/** Path of the current page, with query and fragment. The address of the page by default. */
	url?: string;
	/** Whether the last change of `url` replaced the history entry. @default false */
	urlReplaced?: boolean;
	/** Called with every entry pressed, with a route or without it. */
	onItemClick?: (item: HubNavItem) => void;
	/** Called when a dropdown opens. */
	onDropdownOpen?: (item: HubNavItem) => void;
	/** Called when a dropdown closes. */
	onDropdownClose?: (item: HubNavItem) => void;
	/** Called when the mobile menu opens or closes. */
	onMobileToggle?: (open: boolean) => void;
	/** Called when a panel is opened, drilled into, gone back in or closed. */
	onPanelChange?: (event: HubNavPanelEvent) => void;
}

/** Tells the dropdowns of one nav, which hang from the body, from those of another. */
let overlayOwners = 0;

/**
 * What the route has to open depends on in a menu. An array written inline is a new one in every paint, and reading
 * the route again for it would undo what the reader has just opened or closed.
 */
function menuShape(items: HubNavItem[]): string {
	const shape = (list: HubNavItem[]): unknown[] =>
		list.map((item) => [
			item.id,
			item.type,
			item.route,
			item.queryParams,
			item.fragment,
			item.active,
			item.expandMode,
			item.routerLinkActiveOptions,
			item.children && shape(item.children)
		]);
	return JSON.stringify(shape(items));
}

/** Everything a nav keeps from one paint to the next. */
function createNav() {
	const state = createHubNavState();
	const listeners = new Set<(item: HubNavItem) => void>();
	const declared = {
		activeItemId: null as string | null,
		iconTemplate: null as HubNavProps['iconTemplate'] | null
	};
	state.bindActiveItemId(() => declared.activeItemId);
	state.bindIconTemplate(() => declared.iconTemplate ?? null);

	return {
		state,
		listeners,
		declared,
		routeSync: new NavRouteSync(state, () => state.panelCount),
		config: '',
		rail: false,
		/* Whether the route has been read while painting, and whether the width still has to confirm what it opened. */
		seeded: false,
		unconfirmed: false
	};
}

/** Navigation bar or sidebar with dropdowns, side panels and a mobile menu. */
export const HubNav = forwardRef<HubNavHandle, HubNavProps>(function HubNav(
	{
		items,
		config = {},
		navClass = '',
		rail,
		defaultRail = false,
		onRailChange,
		activeItemId,
		defaultActiveItemId = null,
		onActiveItemIdChange,
		itemTemplate = null,
		iconTemplate = null,
		autoOpenFromRoute = false,
		color,
		renderStart,
		renderEnd,
		renderPanelHeader,
		url,
		urlReplaced,
		onItemClick,
		onDropdownOpen,
		onDropdownClose,
		onMobileToggle,
		onPanelChange,
		className,
		style,
		...rest
	},
	ref
) {
	const [nav] = useState(createNav);
	const { state } = nav;
	useSyncExternalStore(state.subscribe, state.snapshot, state.snapshot);
	state.translate = useHubTranslation().getTranslation;
	const resolved = useHubNavConfig().resolve(config);
	const route = useNavRoute(url, urlReplaced);
	const [isRail, setRail] = useHubControlled<boolean>(rail, defaultRail, onRailChange);
	const [marked, setMarked] = useHubControlled<string | null>(activeItemId, defaultActiveItemId, onActiveItemIdChange);
	nav.declared.activeItemId = marked;
	nav.declared.iconTemplate = iconTemplate;

	/* What the entries read has to be there when they are painted, on the server too. */
	state.silently(() => {
		const signature = navConfigSignature(resolved);
		if (signature !== nav.config) {
			nav.config = signature;
			state.setConfig(resolved);
		}
		if (isRail !== nav.rail) {
			nav.rail = isRail;
			state.setRail(isRail);
		}
		state.syncPanelsWithItems(items);
		/* With a `url` the server and the browser paint the section of the page already open. */
		if (!nav.seeded) {
			nav.seeded = true;
			if (autoOpenFromRoute && url !== undefined) {
				nav.routeSync.sync(items, url, false);
				nav.unconfirmed = true;
			}
		}
	});

	const { orientation, collapseBreakpoint } = resolved;
	const horizontal = orientation === 'horizontal';
	const collapsed = state.collapsed;
	const host = useRef<HTMLElement | null>(null);
	const [rootScroll, setRootScroll] = useState<HTMLElement | null>(null);
	const list = useRef<HubNavItemListHandle | null>(null);
	/* Numbered as in Angular. Overlays only exist in the browser, so it never has to match the server. */
	const [ownerClass] = useState(() => `hub-nav-overlay-owner-${++overlayOwners}`);
	const orientationClass = horizontal ? 'hub-nav--horizontal' : 'hub-nav--vertical';
	const dropdownRenderMode = state.railActive ? 'overlay' : resolved.dropdownRenderMode;

	const onBreakpoint = useHubEvent((below: boolean) => {
		if (below === state.collapsed) return;
		state.setCollapsed(below);
		if (below) return;
		state.closeAllDropdowns();
		onMobileToggle?.(false);
		if (autoOpenFromRoute) nav.routeSync.restore(items, route.url, false);
	});
	useHubLayoutEffect(
		() => watchNavBreakpoint(collapseBreakpoint, onBreakpoint, () => state.setCollapsed(false)),
		[collapseBreakpoint, orientation]
	);

	const shape = autoOpenFromRoute ? menuShape(items) : '';
	useHubLayoutEffect(() => {
		/* A narrow screen has no side panels, and the ones opened while painting could not know it. */
		if (nav.unconfirmed && state.collapsed) state.closeAllPanels();
		nav.unconfirmed = false;
		if (autoOpenFromRoute) nav.routeSync.sync(items, route.url, state.collapsed);
	}, [autoOpenFromRoute, shape, route.url]);

	useEffect(() => {
		const onClick = (event: MouseEvent) => {
			if (host.current && isClickOutsideNav(event, host.current, ownerClass)) state.closeAllDropdowns();
		};
		document.addEventListener('click', onClick);
		return () => document.removeEventListener('click', onClick);
	}, [state, ownerClass]);

	/* The vertical list is what scrolls its own entries. */
	useHubLayoutEffect(() => {
		if (!horizontal) setRootScroll(list.current?.element ?? null);
	}, [horizontal, collapsed]);

	const setActiveItemId = useHubEvent((id: string | null) => {
		if (id !== nav.declared.activeItemId) setMarked(id);
	});
	useImperativeHandle(
		ref,
		() => ({
			get element() {
				return host.current!;
			},
			state,
			setActiveItemId,
			subscribeItemClick: (listener) => {
				nav.listeners.add(listener);
				return () => void nav.listeners.delete(listener);
			}
		}),
		[nav, state, setActiveItemId]
	);

	/*
	 * The focus moves as soon as the panel is painted. A frame later the pointer would already have entered what is
	 * now under it, and leaving with the focus would close the tooltip that had just opened.
	 */
	const painted = useRef<(() => void) | null>(null);
	const whenPainted = (work: () => void) => void (painted.current = work);
	useHubLayoutEffect(() => {
		const work = painted.current;
		painted.current = null;
		work?.();
	});

	const itemClick = ({ item }: { item: HubNavItem }) => {
		onItemClick?.(item);
		[...nav.listeners].forEach((listener) => listener(item));
		/* A flyout closes on a press; an accordion opened from the URL is left to the URL. */
		const routeDecides = autoOpenFromRoute && state.getEffectiveExpandMode(item) === 'accordion';
		if (!item.children?.length && !routeDecides) state.closeAllDropdowns();
	};
	const dropdownToggle = (item: HubNavItem) =>
		state.isDropdownOpen(item.id) ? onDropdownOpen?.(item) : onDropdownClose?.(item);

	const panelOpen = (item: HubNavItem) => {
		const previous = state.panelStack;
		state.openPanel(item, items);
		const event = panelOpenEvent(previous, state.panelStack, item);
		if (!event) return;
		onPanelChange?.(event);
		focusPanelFirstItem(host.current!, event.panelIndex, whenPainted);
	};
	const panelClose = (panelId: string) => {
		const panel = state.getPanelById(panelId);
		if (!panel || !host.current) return;
		const panelIndex = state.panelStack.indexOf(panel);
		state.closePanel(panelId);
		onPanelChange?.({ item: panel.parentItem, panelIndex, action: 'close' });
		focusAfterPanelClose(host.current, panelIndex, panel.parentItem.id, whenPainted);
	};
	const panelBack = (panelId: string) => {
		const panel = state.getPanelById(panelId);
		if (!panel) return;
		const panelIndex = state.panelStack.indexOf(panel);
		state.navigateBackInPanel(panelId);
		onPanelChange?.({ item: panel.parentItem, panelIndex, action: 'drill-back' });
		focusPanelFirstItem(host.current!, panelIndex, whenPainted);
	};

	const mobileToggle = () => {
		state.toggleMobile();
		if (state.mobileOpen && autoOpenFromRoute) state.syncDropdownsWithRoute(items, route.url);
		onMobileToggle?.(state.mobileOpen);
	};
	const mobileClose = () => {
		state.setMobileOpen(false);
		onMobileToggle?.(false);
	};

	const slot = { collapsed, rail: state.railActive };
	const start = renderStart && <div className="hub-nav-slot hub-nav-slot--start">{renderStart(slot)}</div>;
	const end = renderEnd && <div className="hub-nav-slot hub-nav-slot--end">{renderEnd(slot)}</div>;
	const hint = resolved.outOfViewHint ?? 'off';
	const rootList = {
		items,
		depth: 0,
		itemTemplate,
		dropdownRenderMode,
		overlayOwnerClass: ownerClass,
		overlayOrientationClass: orientationClass,
		onItemClick: itemClick,
		onDropdownToggle: dropdownToggle,
		onPanelOpen: panelOpen
	} as const;
	const panels = state.panelCount > 0 && (
		<HubNavPanelContainer
			panels={state.panelStack}
			headerTemplate={renderPanelHeader ?? null}
			sidebarSide={resolved.sidebarSide}
			panelWidth={resolved.panelWidth}
			hideFirstPanelHeader
			outOfViewHint={hint}
			url={route.url}
			itemTemplate={itemTemplate}
			dropdownRenderMode={dropdownRenderMode}
			overlayOwnerClass={ownerClass}
			overlayOrientationClass={orientationClass}
			/* Escape closes a tooltip too, and the pointer enters what was under it before Angular takes the panel away. */
			onPanelClose={(panelId) => setTimeout(() => panelClose(panelId))}
			onPanelBack={panelBack}
			onItemClick={itemClick}
			onDropdownToggle={dropdownToggle}
			onPanelOpen={panelOpen}
		/>
	);

	/* `ariaLabel` always carries the English default, so only another value is a choice. */
	const ariaLabel = resolved.ariaLabel === HUB_NAV_DEFAULT_LABELS.navigation ? state.labels.navigation : resolved.ariaLabel;
	const accent = resolveHubAccent(color);

	return (
		<HubNavStateContext.Provider value={state}>
			<NavRouteContext.Provider value={route}>
				<HubHost
					data-variant={color}
					{...rest}
					as="hub-nav"
					ref={hubMergeRefs(host)}
					className={hubClassNames(
						'hub-nav',
						orientationClass,
						collapsed && 'hub-nav--collapsed',
						state.railActive && 'hub-nav--rail',
						resolved.position === 'sticky' && !horizontal && 'hub-nav--sticky',
						resolved.position === 'fixed' && 'hub-nav--fixed',
						`hub-nav--sidebar-${resolved.sidebarSide}`,
						state.panelCount > 0 && 'hub-nav--has-panels',
						className
					)}
					style={
						{
							...style,
							...(accent ? { '--hub-nav-accent': accent } : null),
							'--hub-nav-sticky-top': resolved.stickyTop,
							...(horizontal ? null : { alignSelf: 'stretch', display: 'flex', flexDirection: 'column' })
						} as CSSProperties
					}
				>
					<nav className={hubClassNames('hub-glass-surface', navClass)} aria-label={ariaLabel}>
						{collapsed && (
							<>
								{start}
								{end}
								<HubNavToggler isOpen={state.mobileOpen} onToggle={mobileToggle} />
							</>
						)}
						{!collapsed && horizontal && (
							<>
								<div className="hub-nav__horizontal-top-row">
									{start}
									<div ref={setRootScroll} className="hub-nav__horizontal-root-scroll">
										<HubNavItemList {...rootList} className="hub-nav__horizontal-root-list" />
									</div>
									{hint !== 'off' && (
										<HubNavActiveHint container={rootScroll} items={items} url={route.url} mode={hint} />
									)}
									{end}
								</div>
								{panels && <div className="hub-nav__horizontal-panel-row">{panels}</div>}
							</>
						)}
						{!collapsed && !horizontal && (
							<div className="hub-nav__main-and-panels">
								<div className="hub-nav__primary-column">
									{(resolved.railToggle ?? true) && <HubNavRailToggle onToggle={() => setRail(!isRail)} />}
									{start}
									<HubNavItemList
										{...rootList}
										ref={list}
										className={state.railActive ? 'hub-nav-item-list--rail' : undefined}
									/>
									{hint !== 'off' && (
										<HubNavActiveHint
											container={rootScroll}
											items={items}
											url={route.url}
											mode={hint}
											/* In panel mode the children have their own pill, in their panel. */
											descend={resolved.verticalExpandMode !== 'panel'}
										/>
									)}
									{end}
								</div>
								{panels}
							</div>
						)}
						{collapsed && (
							<HubNavMobilePanel
								items={items}
								isOpen={state.mobileOpen}
								mode={resolved.collapseMode}
								offcanvasPosition={resolved.offcanvasPosition}
								itemTemplate={itemTemplate}
								renderStart={renderStart}
								renderEnd={renderEnd}
								onClosePanel={mobileClose}
								onItemClick={itemClick}
								onDropdownToggle={dropdownToggle}
							/>
						)}
					</nav>
				</HubHost>
			</NavRouteContext.Provider>
		</HubNavStateContext.Provider>
	);
});
