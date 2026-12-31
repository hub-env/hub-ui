import type { HubNavItem } from '../../models/nav-item.model';

/** Box of the active item, in the coordinates of its list. */
export interface NavIndicatorBox {
	x: number;
	y: number;
	width: number;
	height: number;
}

/** What the travelling mark of one list reads and writes. */
export interface NavIndicatorHost {
	/** Whether the application asked for the travelling mark. */
	enabled(): boolean;
	items(): HubNavItem[];
	isActive(item: HubNavItem): boolean;
	/** The element that wraps the item at an index; separators have none. */
	wrapper(index: number): HTMLElement | undefined;
	box(): NavIndicatorBox | null;
	setBox(box: NavIndicatorBox | null): void;
	measured(): boolean;
	setMeasured(): void;
	setSnap(snap: boolean): void;
	/** `false` to ignore replaced URLs, or the quiet period they must clear. */
	followReplacedUrls(): boolean | number;
	settleMs(): number;
	setUrl(url: string): void;
}

/**
 * The one mark of a list, parked over whichever sibling is active.
 *
 * Travelling says "you chose to go here", and not every move is that: a scroll spy REPLACES the
 * URL to say where the reader already is, and a relayout moves the item under a selection that
 * never changed. Those moves arrive instead of travelling.
 */
export class NavIndicator {
	/** Whether the next move is a report rather than a choice. Read once. */
	private reported = false;
	private timer?: ReturnType<typeof setTimeout>;
	private observer?: ResizeObserver;
	private element?: Element;

	constructor(private readonly host: NavIndicatorHost) {}

	/** Says, before a navigation settles, whether it replaces the current URL. */
	navigating(replaced: boolean): void {
		this.reported = replaced;
	}

	/** Takes a new URL into the active state, at the eagerness the application asked for. */
	applyUrl(url: string): void {
		const reported = this.reported;
		this.reported = false;

		if (!reported) {
			clearTimeout(this.timer);
			this.host.setUrl(url);
			return;
		}

		if (this.host.followReplacedUrls() === false) {
			return;
		}

		const follow = () => {
			this.reported = true;
			this.host.setUrl(url);
		};
		const settle = this.host.settleMs();

		if (settle === 0) {
			follow();
			return;
		}

		clearTimeout(this.timer);
		this.timer = setTimeout(follow, settle);
	}

	/** Measures after the browser has laid the list out, never during the same frame. */
	schedule(): void {
		// The application can turn the mark on or off with the list already painted.
		this.watch();

		if (!this.host.enabled() || typeof requestAnimationFrame !== 'function') {
			return;
		}

		requestAnimationFrame(() => {
			this.measure();
			// A second frame before the transition is armed, or the first jump is animated.
			requestAnimationFrame(() => this.host.setMeasured());
		});
	}

	/** Re-measures when the list is resized: the rail, an accordion above or a reflow. */
	observe(element: Element): void {
		this.element = element;
		this.watch();
	}

	destroy(): void {
		clearTimeout(this.timer);
		this.element = undefined;
		this.unwatch();
	}

	/** Follows the size of the list only while there is a mark to park on it. */
	private watch(): void {
		if (!this.host.enabled()) {
			this.unwatch();
			return;
		}

		if (this.observer || !this.element || typeof ResizeObserver !== 'function') {
			return;
		}

		this.observer = new ResizeObserver(() => {
			// The geometry moved, the selection did not: nothing to narrate.
			this.reported = true;
			this.measure();
		});
		this.observer.observe(this.element);
	}

	private unwatch(): void {
		this.observer?.disconnect();
		this.observer = undefined;
	}

	/**
	 * Parks the mark on the active item. Offset geometry is already relative to the positioned
	 * list and survives it being scrolled.
	 */
	private measure(): void {
		if (!this.host.enabled()) {
			return;
		}

		const items = this.host.items();
		const index = items.findIndex((item) => item.type !== 'separator' && this.host.isActive(item));

		if (index < 0) {
			this.host.setBox(null);
			return;
		}

		const element = this.host.wrapper(items.slice(0, index).filter((item) => item.type !== 'separator').length);

		if (!element) {
			return;
		}

		// A group opened in place holds its children inside this wrapper, and the list below
		// marks the current entry. A mark here too would stack one tinted box per level.
		if (element.querySelector('hub-nav-item-list')) {
			this.host.setBox(null);
			return;
		}

		const next = { x: element.offsetLeft, y: element.offsetTop, width: element.offsetWidth, height: element.offsetHeight };
		const current = this.host.box();

		// A resize that did not touch the item is not a move.
		if (
			!current ||
			current.x !== next.x ||
			current.y !== next.y ||
			current.width !== next.width ||
			current.height !== next.height
		) {
			this.host.setSnap(this.host.measured() && this.reported);
			this.reported = false;
		}

		this.host.setBox(next);
	}
}

/** Inline geometry of the mark. Transform only, so the move stays off the layout path. */
export function navIndicatorStyle(box: NavIndicatorBox | null): { transform: string; width: string; height: string } | null {
	return box ? { transform: `translate(${box.x}px, ${box.y}px)`, width: `${box.width}px`, height: `${box.height}px` } : null;
}
