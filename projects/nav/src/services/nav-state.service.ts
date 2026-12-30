import { Injectable, Signal, TemplateRef, signal, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { HubTranslationService } from 'ng-hub-ui-utils';
import { HubNavItem } from '../models/nav-item.model';
import { HubNavItemIconContext } from '../models/nav-template-context.model';
import { HubNavConfig, HubNavVerticalExpandMode } from '../models/nav-config.model';
import { HubNavPanelState } from '../models/nav-panel-state.model';
import { HubNavLabels } from '../models/nav-labels.model';
import { NAV_STATE_INITIAL_CONFIG, NavStateCore } from './nav-state-core';

/**
 * Internal state management service for a single `hub-nav` instance.
 * Scoped per component — provided at the component level, not root.
 *
 * Manages:
 * - Resolved configuration.
 * - Open dropdown tracking.
 * - Mobile menu state.
 * - Active route propagation.
 * - Panel stack for drill-down navigation.
 */
@Injectable()
export class HubNavStateService {
	/** Currently resolved configuration. */
	private _config = signal<HubNavConfig>(NAV_STATE_INITIAL_CONFIG);

	/** Set of dropdown item IDs that are currently open. */
	private _openDropdowns = signal<Set<string>>(new Set());

	/** Whether the mobile panel is open. */
	private _mobileOpen = signal(false);

	/** Whether the viewport is below the collapse breakpoint. */
	private _collapsed = signal(false);

	/** Whether the desktop icon rail is requested by the host. */
	private _rail = signal(false);

	/**
	 * Where the host-declared mark is read from.
	 *
	 * The host's own signal, held and read live, rather than a value copied into one here:
	 * a copy made in an effect lands a change-detection pass after the change, so the render
	 * that follows a moved mark still paints the entry it moved off. For a scroll spy that is
	 * every mark it ever reports.
	 */
	private _activeItemIdSource = signal<Signal<string | null>>(signal(null));

	/**
	 * Optional bridge to the shared Hub UI dictionary. Absent when the app
	 * does not register `provideHubTranslationAdapter()`.
	 */
	private readonly translationSvc = inject(HubTranslationService, { optional: true });

	/**
	 * Re-evaluates the label resolution whenever the external dictionary emits
	 * a new language. The emitted value itself is unused; reading the signal
	 * inside `labels` is what creates the dependency.
	 */
	private readonly translationSnapshot = this.translationSvc
		? toSignal(this.translationSvc.translationObserver, { initialValue: null })
		: signal(null).asReadonly();

	/**
	 * Template the owning nav wants drawn in place of an entry's icon class, if any.
	 *
	 * Carried here rather than passed down as an input: the item lists, the panels, the panel
	 * container and the mobile drawer would each need one more `TemplateRef` input to forward,
	 * and the flyouts rendered into `document.body` would need it forwarded by hand as well.
	 * Every one of those views already injects this scoped service, so this is the channel the
	 * component tree actually shares.
	 */
	private _iconTemplateSource = signal<Signal<TemplateRef<HubNavItemIconContext> | null>>(signal(null));

	/** Stack of open panels for panel expand mode. */
	private _panelStack = signal<HubNavPanelState[]>([]);

	/** The rules of this state, shared with the other renderers of the nav. */
	private readonly core = new NavStateCore(
		{
			config: this._config,
			openDropdowns: this._openDropdowns,
			mobileOpen: this._mobileOpen,
			collapsed: this._collapsed,
			rail: this._rail,
			panelStack: this._panelStack
		},
		() => this.activeItemId()
	);

	/** Readonly config signal. */
	readonly config = this._config.asReadonly();

	/** Readonly mobile-open signal. */
	readonly mobileOpen = this._mobileOpen.asReadonly();

	/** Readonly collapsed signal. */
	readonly collapsed = this._collapsed.asReadonly();

	/** Readonly rail request signal (the raw host input, before gating). */
	readonly rail = this._rail.asReadonly();

	/** Readonly host-declared active entry. Null while the route owns the mark. */
	readonly activeItemId = computed(() => this._activeItemIdSource()());

	/** Readonly icon template declared on the owning nav. Null when entries draw their icon class. */
	readonly iconTemplate = computed(() => this._iconTemplateSource()());

	/**
	 * Whether the icon rail is effectively active. The rail is desktop-only
	 * and vertical-only: below the collapse breakpoint the offcanvas behavior
	 * always wins, and a horizontal nav has no rail at all.
	 */
	readonly railActive = computed(() => this.core.computeRailActive());

	/**
	 * Accessible labels for the nav's built-in controls. Per label the
	 * resolution order is: instance override (`config.labels`), shared
	 * `HUBUI.NAV.*` dictionary key, English fallback.
	 */
	readonly labels = computed<HubNavLabels>(() => {
		this.translationSnapshot();
		return this.core.resolveLabels((key) => this.translationSvc?.getTranslation(key));
	});

	/** Readonly panel stack signal. */
	readonly panelStack = this._panelStack.asReadonly();

	/** Number of currently open panels. */
	readonly panelCount = computed(() => this._panelStack().length);

	/** Computed orientation shortcut. */
	readonly orientation = computed(() => this._config().orientation);

	/** Whether the active mark is a single travelling element rather than one per item. */
	readonly activeIndicator = computed(() => this._config().activeIndicator ?? false);

	/** How a replaced URL — what a scroll spy writes — reaches the active mark. */
	readonly followReplacedUrls = computed(() => this._config().followReplacedUrls ?? true);

	/** Quiet period a stream of position reports must clear, or 0 to follow each one. */
	readonly replacedUrlSettleMs = computed(() => this.core.computeReplacedUrlSettleMs());

	/** Computed vertical expand mode shortcut. */
	readonly verticalExpandMode = computed(() => this._config().verticalExpandMode);

	/**
	 * Computed dropdown trigger shortcut. The rail forces the click trigger:
	 * hover-triggered overlay flyouts need pointer hand-off between separate
	 * DOM trees and are explicitly out of the rail's scope.
	 */
	readonly dropdownTrigger = computed(() => this.core.computeDropdownTrigger());

	/**
	 * Builds the section-toggle label for an item, replacing the `{label}`
	 * placeholder with the item's own label.
	 *
	 * @param itemLabel - Visible label of the section item.
	 * @returns Resolved accessible label for the caret/toggle control.
	 */
	toggleSectionLabel(itemLabel: string): string {
		return this.labels().toggleSection.replace('{label}', itemLabel);
	}

	/**
	 * Sets the desktop rail request from the host component. Flipping the
	 * state closes every open dropdown: an inline accordion expanded before
	 * the switch would otherwise reappear as an unexpected open flyout.
	 *
	 * @param rail - Whether the icon rail is requested.
	 */
	setRail(rail: boolean): void {
		this.core.setRail(rail);
	}

	/**
	 * Points the mark at the host's own signal, naming the entry to mark by `id` or
	 * `fragment`. Whatever it carries takes the decision off the router; `null` hands
	 * it back.
	 *
	 * @param source - The nav's `activeItemId` model.
	 */
	bindActiveItemId(source: Signal<string | null>): void {
		this._activeItemIdSource.set(source);
	}

	/**
	 * Points every entry of this nav at the glyph template the host resolved, held live for the
	 * same reason {@link bindActiveItemId} holds its source: a content child only lands after
	 * the first render, and copying it into a signal here would paint the class glyph once
	 * before the projected one takes over.
	 *
	 * @param source - The nav's resolved icon template.
	 */
	bindIconTemplate(source: Signal<TemplateRef<HubNavItemIconContext> | null>): void {
		this._iconTemplateSource.set(source);
	}

	/**
	 * Updates the resolved configuration.
	 *
	 * @param config - Full resolved configuration.
	 */
	setConfig(config: HubNavConfig): void {
		this.core.setConfig(config);
	}

	/** Whether any dropdown is open, at any depth. */
	hasOpenDropdowns(): boolean {
		return this.core.hasOpenDropdowns();
	}

	/**
	 * Checks whether a dropdown with the given item ID is open.
	 *
	 * @param id - Item ID to check.
	 * @returns `true` if the dropdown is open.
	 */
	isDropdownOpen(id: string): boolean {
		return this.core.isDropdownOpen(id);
	}

	/**
	 * Opens a dropdown by item ID.
	 * In accordion mode, closes sibling dropdowns at the same level.
	 *
	 * @param id - Item ID to open.
	 * @param siblings - Optional array of sibling item IDs to close when opening this one.
	 */
	openDropdown(id: string, siblings?: string[]): void {
		this.core.openDropdown(id, siblings);
	}

	/**
	 * Closes a dropdown by item ID.
	 *
	 * @param id - Item ID to close.
	 */
	closeDropdown(id: string): void {
		this.core.closeDropdown(id);
	}

	/**
	 * Toggles a dropdown open/closed by item ID.
	 *
	 * @param id - Item ID to toggle.
	 * @returns `true` if the dropdown is now open.
	 */
	toggleDropdown(id: string): boolean {
		return this.core.toggleDropdown(id);
	}

	/**
	 * Closes all open dropdowns.
	 *
	 * Writing an empty set over an empty set is not free: the signal has no value equality, so
	 * every reader re-runs. Route synchronisation calls this on each navigation, and this nav
	 * has already been observed generating state churn by the million in a single SSR pass.
	 */
	closeAllDropdowns(): void {
		this.core.closeAllDropdowns();
	}

	/**
	 * Synchronizes the open dropdown set with the current active route.
	 * Only ancestor items in the active trail remain open.
	 *
	 * @param items - Root navigation items to inspect.
	 * @param activeRoute - Current router URL including optional fragment.
	 */
	syncDropdownsWithRoute(items: HubNavItem[], activeRoute: string): void {
		this.core.syncDropdownsWithRoute(items, activeRoute);
	}

	/**
	 * Sets the mobile panel open state.
	 *
	 * @param open - Whether the mobile panel should be open.
	 */
	setMobileOpen(open: boolean): void {
		this.core.setMobileOpen(open);
	}

	/** Toggles the mobile panel. */
	toggleMobile(): void {
		this.core.toggleMobile();
	}

	/**
	 * Sets the collapsed state (below breakpoint).
	 *
	 * @param collapsed - Whether the viewport is below the collapse breakpoint.
	 */
	setCollapsed(collapsed: boolean): void {
		this.core.setCollapsed(collapsed);
	}

	/**
	 * How many levels of this chain of parents the open panels already show, from the top.
	 *
	 * A route change that stays inside them can then keep the panels instead of rebuilding
	 * them: a rebuilt panel gets a new id, the container tracks panels by id, and the panel
	 * is mounted again with its entrance animation. A route that goes deeper only has to open
	 * the levels past the answer.
	 *
	 * The chain is read through drill-downs too. Once it is deeper than the visible limit,
	 * the last panel holds its earlier levels in `history`, and that is the very shape a
	 * rebuild would produce. Refusing it made every route change under a drilled panel
	 * remount it, so the panel flashed right after the click that opened it.
	 *
	 * @param parents - The items whose panels the current route calls for, outermost first.
	 * @returns The number of levels shown, or 0 when the panels show anything else.
	 */
	heldPanelChainLength(parents: HubNavItem[]): number {
		return this.core.heldPanelChainLength(parents);
	}

	/**
	 * Steps the last panel back until the open chain is this one, when the route only moved
	 * up inside levels that panel drilled into (from a library's examples back to its API).
	 *
	 * Going back in place keeps the panel's id, so it is not mounted again. Anything else,
	 * a different branch or a level held by another panel, is left for a rebuild.
	 *
	 * @param parents - The items whose panels the current route calls for, outermost first.
	 */
	climbPanelChainTo(parents: HubNavItem[]): void {
		this.core.climbPanelChainTo(parents);
	}

	/**
	 * Re-reads the open panels in place, history included, keeping each panel's id.
	 *
	 * The route-driven counterpart of {@link openPanel} for panels that are already open:
	 * their parents may have been rebuilt with different children (an item added, a badge
	 * changed), and the panel has to show them without being mounted again. Levels are
	 * matched in the same order {@link heldPanelChainLength} read them.
	 *
	 * @param parents - The same parents {@link heldPanelChainLength} was asked about.
	 */
	refreshPanelItems(parents: HubNavItem[]): void {
		this.core.refreshPanelItems(parents);
	}

	/**
	 * Re-reads every open panel against the current item tree.
	 *
	 * What a panel holds is a snapshot: the children its owning entry had the moment it was
	 * opened. A consumer that hands the nav a new `items` array — a menu that finished loading,
	 * a section that grew an entry, a badge that changed — was leaving the open panel painting
	 * that snapshot, and only a route change with `autoOpenFromRoute` ever went back for the
	 * real thing.
	 *
	 * Panels are matched to the menu by the id of their owning entry, which is sound because
	 * every panel shows exactly that entry's children. Their ids survive, so the container does
	 * not mount them again and no entrance animation replays. An owner that has left the tree
	 * takes its panel with it, and with it every panel opened from inside it: there is nothing
	 * left for those to be about.
	 *
	 * @param items - The current root item tree.
	 */
	syncPanelsWithItems(items: HubNavItem[]): void {
		this.core.syncPanelsWithItems(items);
	}

	/**
	 * Opens a new panel for the given parent item's children.
	 * If the panel count has reached `panelMaxVisible`, drills down within the last panel instead.
	 *
	 * @param parentItem - The item whose children should be displayed in the panel.
	 * @param rootItems - The root-level navigation items (to determine if parentItem is at root level).
	 */
	openPanel(parentItem: HubNavItem, rootItems?: HubNavItem[]): void {
		this.core.openPanel(parentItem, rootItems);
	}

	/**
	 * Closes a panel by its ID and all panels opened after it.
	 *
	 * @param panelId - ID of the panel to close.
	 */
	closePanel(panelId: string): void {
		this.core.closePanel(panelId);
	}

	/**
	 * Closes all panels from the given index onward.
	 *
	 * @param index - Zero-based index from which to start closing.
	 */
	closePanelsFromIndex(index: number): void {
		this.core.closePanelsFromIndex(index);
	}

	/** Closes all open panels. Skips the write when the stack is already empty, as {@link closeAllDropdowns} does. */
	closeAllPanels(): void {
		this.core.closeAllPanels();
	}

	/**
	 * Performs a drill-down within an existing panel: pushes current items to history
	 * and replaces them with the new item's children.
	 *
	 * @param panelId - ID of the panel to drill down in.
	 * @param parentItem - The item whose children will replace the panel content.
	 * @param items - The new items to display.
	 */
	drillDownInPanel(panelId: string, parentItem: HubNavItem, items: HubNavItem[]): void {
		this.core.drillDownInPanel(panelId, parentItem, items);
	}

	/**
	 * Navigates back one level in a panel's drill-down history.
	 * If there is no history, the panel is closed.
	 *
	 * @param panelId - ID of the panel to navigate back in.
	 */
	navigateBackInPanel(panelId: string): void {
		this.core.navigateBackInPanel(panelId);
	}

	/**
	 * Retrieves a panel by its ID.
	 *
	 * @param panelId - ID of the panel to find.
	 * @returns The panel state, or `undefined` if not found.
	 */
	getPanelById(panelId: string): HubNavPanelState | undefined {
		return this.core.getPanelById(panelId);
	}

	/**
	 * Checks whether there is an open panel whose parent item matches the given ID.
	 *
	 * @param itemId - Parent item ID to match against the panel stack.
	 * @returns `true` when a panel for the given item is currently open.
	 */
	isPanelOpenForItem(itemId: string): boolean {
		return this.core.isPanelOpenForItem(itemId);
	}

	/**
	 * Resolves the effective expand mode for an item, considering:
	 * 1. Per-item `expandMode` override.
	 * 2. Global `verticalExpandMode` from config.
	 * 3. Fallback to `'accordion'` when collapsed (mobile).
	 *
	 * @param item - The item to resolve the expand mode for.
	 * @returns The effective expand mode.
	 */
	getEffectiveExpandMode(item: HubNavItem): HubNavVerticalExpandMode {
		return this.core.getEffectiveExpandMode(item);
	}

	/**
	 * Whether this is the item to mark among the ones it sits with.
	 *
	 * `isItemOrDescendantActive` keeps a section marked on everything below it,
	 * which is what stops a detail page from clearing the rail. The cost shows up
	 * between siblings: when one sits under another's path — `/products` and
	 * `/products/categories` — the shorter one matches the longer one's route too
	 * and both light up, so the rail claims you are in two places at once.
	 *
	 * The longest matching route wins. On `/products/categories` only the
	 * catalogue is marked; on `/products/42/edit` the list still is, because
	 * nothing more specific matches. An exact match is never overridden, and an
	 * item that matched through a descendant — a dropdown with no route of its
	 * own — keeps its mark: it is the section, not a competitor.
	 *
	 * @param item - Item being considered.
	 * @param siblings - The items rendered alongside it, itself included.
	 * @param activeRoute - Currently active route.
	 * @returns `true` when this item is the one to mark.
	 */
	isItemActiveAmongSiblings(item: HubNavItem, siblings: HubNavItem[], activeRoute: string): boolean {
		return this.core.isItemActiveAmongSiblings(item, siblings, activeRoute);
	}

	/**
	 * Recursively checks whether the given item or any of its descendants
	 * match the provided active route.
	 *
	 * An item matches its own route and, unless it opts out with
	 * `routerLinkActiveOptions.exact`, anything below it: a rail that loses its
	 * mark the moment somebody opens a record leaves them with no idea where
	 * they are, which is the one question navigation exists to answer. The match
	 * is by whole segments, so `/products` is not marked by `/products-archive`.
	 *
	 * Marks every ancestor of the active route. To mark only the most specific
	 * of a set of siblings, use {@link isItemActiveAmongSiblings}.
	 *
	 * @param item - Item to check.
	 * @param activeRoute - Currently active route, optionally carrying a query
	 *   string and a fragment.
	 * @returns `true` if the item or a descendant is active.
	 */
	isItemOrDescendantActive(item: HubNavItem, activeRoute: string): boolean {
		return this.core.isItemOrDescendantActive(item, activeRoute);
	}

	/**
	 * Whether something other than the router has already settled this item's mark.
	 *
	 * Two sources, in this order. `item.active` is the item's own statement and is read
	 * as written, `false` included — an item can refuse the mark on its own route.
	 * `activeItemId`, once the host sets it, answers for the whole menu: it is the
	 * mechanism for a mark that moves, and letting the route still light entries beside
	 * it is how a nav ends up claiming the reader is in two places.
	 *
	 * An item is named by its `id` or by its `fragment`, so a menu whose entries are
	 * in-page anchors can be driven by the section ids a scroll spy reports.
	 *
	 * @param item - Item being considered.
	 * @returns The settled answer, or `null` when the route still decides.
	 */
	explicitMark(item: HubNavItem): boolean | null {
		return this.core.explicitMark(item);
	}
}
