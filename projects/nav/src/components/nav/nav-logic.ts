import type { HubNavConfig, HubNavVerticalExpandMode } from '../../models/nav-config.model';
import type { HubNavPanelEvent } from '../../models/nav-events.model';
import type { HubNavItem } from '../../models/nav-item.model';
import type { HubNavPanelState } from '../../models/nav-panel-state.model';

/** What keeping a menu in step with the route needs from its state. */
export interface NavRouteState {
	closeAllDropdowns(): void;
	closeAllPanels(): void;
	syncDropdownsWithRoute(items: HubNavItem[], url: string): void;
	isItemActiveAmongSiblings(item: HubNavItem, siblings: HubNavItem[], url: string): boolean;
	isItemOrDescendantActive(item: HubNavItem, url: string): boolean;
	getEffectiveExpandMode(item: HubNavItem): HubNavVerticalExpandMode;
	climbPanelChainTo(parents: HubNavItem[]): void;
	heldPanelChainLength(parents: HubNavItem[]): number;
	refreshPanelItems(parents: HubNavItem[]): void;
	openPanel(parent: HubNavItem, rootItems?: HubNavItem[]): void;
}

/** The path of a URL, without query nor fragment. */
const pathOf = (url: string): string => url.split('?')[0].split('#')[0];

/** Keeps the dropdowns and drill-down panels of one nav synchronized with the current URL. */
export class NavRouteSync {
	/**
	 * Last route path used to synchronize panel state. Prevents unnecessary panel rebuilds on
	 * fragment-only navigations, e.g. scroll-spy updates in documentation pages.
	 */
	private lastSyncedPath = '';

	constructor(
		private readonly state: NavRouteState,
		private readonly panelCount: () => number
	) {}

	/**
	 * Applies the route to the dropdown and panel state.
	 *
	 * @param items - Current menu tree.
	 * @param url - Router URL, fragment included.
	 * @param collapsed - Whether the nav is below its collapse breakpoint.
	 */
	sync(items: HubNavItem[], url: string, collapsed: boolean): void {
		const currentPath = pathOf(url);

		if (items.length === 0) {
			this.state.closeAllDropdowns();
			this.state.closeAllPanels();
			this.lastSyncedPath = '';
			return;
		}

		if (collapsed) {
			this.state.syncDropdownsWithRoute(items, url);
			this.lastSyncedPath = currentPath;
			return;
		}

		// Which root the reader is now inside, resolved by the most specific match rather than
		// the first one. A root parked on the language prefix (`/en/`) matches every URL in the
		// site, and taking it as the answer handed an accordion section's navigation to the
		// panel stack.
		const activeRootItem = items.find((item) => this.state.isItemActiveAmongSiblings(item, items, url));

		// Nowhere in the menu: whatever is open describes the page just left.
		if (!activeRootItem) {
			this.state.closeAllDropdowns();
			this.state.closeAllPanels();
			this.lastSyncedPath = currentPath;
			return;
		}

		// An accordion opens in place, so what the route has to open is its dropdown state, not
		// the panel stack. In a mixed nav a panel left by another root has no owner any more.
		if (this.state.getEffectiveExpandMode(activeRootItem) === 'accordion') {
			this.state.syncDropdownsWithRoute(items, url);
			this.state.closeAllPanels();
			this.lastSyncedPath = currentPath;
			return;
		}

		// This root does not expand in place, so any dropdown still open belongs to the section
		// left behind.
		this.state.closeAllDropdowns();

		if (currentPath === this.lastSyncedPath && this.panelCount() > 0) {
			return;
		}

		this.openPanelsFromRoute(items, url);
	}

	/**
	 * Rebuilds the panels after the viewport comes back above the breakpoint. The last synced
	 * path is forgotten first: a stack built for another URL would otherwise look in sync.
	 */
	restore(items: HubNavItem[], url: string, collapsed: boolean): void {
		this.lastSyncedPath = '';
		this.sync(items, url, collapsed);
	}

	/**
	 * Opens the panels that correspond to the active route, keeping those already open when
	 * they show the same chain of parents.
	 */
	private openPanelsFromRoute(rootItems: HubNavItem[], url: string): void {
		const path = pathOf(url);
		const rootItem = rootItems.find((item) => this.state.isItemActiveAmongSiblings(item, rootItems, url));

		this.lastSyncedPath = path;
		if (!rootItem?.children?.length) {
			this.state.closeAllPanels();
			return;
		}

		// Every level under the root that leads to the active route, outermost first.
		const wanted: HubNavItem[] = [rootItem];
		for (let level: HubNavItem | undefined = rootItem; level;) {
			level = level.children?.find((child) => child.children?.length && this.state.isItemOrDescendantActive(child, url));
			if (level) {
				wanted.push(level);
			}
		}

		// Moving between entries of the panels already open keeps them: a rebuilt panel gets a
		// new id, so it is mounted again and its entrance animation replays.
		this.state.climbPanelChainTo(wanted);
		const held = this.state.heldPanelChainLength(wanted);
		if (held > 0) {
			this.state.refreshPanelItems(wanted.slice(0, held));
			for (const parent of wanted.slice(held)) {
				this.state.openPanel(parent, rootItems);
			}
			return;
		}

		this.state.closeAllPanels();
		for (const parent of wanted) {
			this.state.openPanel(parent, rootItems);
		}
	}
}

/**
 * The event an attempt to open a panel announces, or `null` when the stack did not change
 * (pressed again with `panelCloseOnReclick` off).
 */
export function panelOpenEvent(
	before: HubNavPanelState[],
	after: HubNavPanelState[],
	item: HubNavItem
): HubNavPanelEvent | null {
	if (after === before) {
		return null;
	}

	return { item, panelIndex: after.length - 1, action: after.length > before.length ? 'open' : 'drill-down' };
}

/** Controls of the items of a panel, in the order focus prefers them. */
const PANEL_ITEM = '.hub-nav-item__link, .hub-nav-item__dropdown-toggle';

/** The control that opened something, looked for inside `root` by the id of its item. */
function triggerIn(root: Element, itemId: string): HTMLElement | null {
	return root.querySelector<HTMLElement>(
		`hub-nav-item[data-item-id="${itemId}"] .hub-nav-item__link,` +
			`hub-nav-item[data-item-id="${itemId}"] .hub-nav-item__dropdown-toggle`
	);
}

/** Runs some work once the change just made is on the page. */
type WhenPainted = (work: () => void) => void;
const nextFrame: WhenPainted = (work) => void requestAnimationFrame(work);

/** Focuses, once painted, the first item of the panel at an index of the nav. */
export function focusPanelFirstItem(host: Element, panelIndex: number, whenPainted = nextFrame): void {
	whenPainted(() => {
		host.querySelectorAll('hub-nav-panel')[panelIndex]?.querySelector<HTMLElement>(PANEL_ITEM)?.focus();
	});
}

/** Returns focus, once a panel is gone, to the control that had opened it. */
export function focusAfterPanelClose(host: Element, closedIndex: number, parentItemId: string, whenPainted = nextFrame): void {
	whenPainted(() => {
		const previous = closedIndex > 0 ? host.querySelectorAll('hub-nav-panel')[closedIndex - 1] : undefined;
		triggerIn(previous ?? host, parentItemId)?.focus();
	});
}

/** Whether a click landed outside the nav and outside the dropdowns it has put in the body. */
export function isClickOutsideNav(event: Event, host: Element, overlayOwnerClass: string): boolean {
	const target = event.target as HTMLElement;

	return !host.contains(target) && !target.closest(`.${overlayOwnerClass}`);
}

/**
 * Follows the collapse breakpoint.
 *
 * @param breakpoint - Width in pixels under which the nav collapses; 0 never does.
 * @param onChange - Told whether the viewport is below it.
 * @param never - Called instead when there is nothing to follow.
 * @returns The way to stop following.
 */
export function watchNavBreakpoint(breakpoint: number, onChange: (below: boolean) => void, never: () => void): () => void {
	if (breakpoint <= 0 || typeof window === 'undefined') {
		never();
		return () => undefined;
	}

	// Resize complements `matchMedia`, which can miss a change when devtools resize the view.
	const refresh = () => onChange(window.innerWidth < breakpoint);
	const query = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
	refresh();
	query.addEventListener('change', refresh);
	window.addEventListener('resize', refresh, { passive: true });

	return () => {
		query.removeEventListener('change', refresh);
		window.removeEventListener('resize', refresh);
	};
}

/** Identifies a config by value, so identical values do not trigger work. */
export function navConfigSignature(config: HubNavConfig): string {
	return JSON.stringify({
		orientation: config.orientation,
		verticalExpandMode: config.verticalExpandMode,
		dropdownTrigger: config.dropdownTrigger,
		position: config.position,
		stickyTop: config.stickyTop,
		collapseMode: config.collapseMode,
		collapseBreakpoint: config.collapseBreakpoint,
		offcanvasPosition: config.offcanvasPosition,
		ariaLabel: config.ariaLabel,
		panelMaxVisible: config.panelMaxVisible,
		sidebarSide: config.sidebarSide,
		panelWidth: config.panelWidth,
		panelCloseOnReclick: config.panelCloseOnReclick,
		activeIndicator: config.activeIndicator,
		followReplacedUrls: config.followReplacedUrls,
		labels: config.labels ?? null
	});
}
