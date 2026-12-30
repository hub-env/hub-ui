import type { OverlayRef } from 'ng-hub-ui-utils';
import type { Cell, Emitter } from '../select-engine/select-core';
import { DropdownPosition, SelectEngineOption } from '../types/select-engine.types';
import { isDefined } from '../utils/value-utils';
import { oncePerFrame } from './once-per-frame';
import { SelectPanelDomEvents } from './panel-dom-events';
import type { PanelDimensions, PanelGeometry } from './panel-geometry';
import { connectionPairToDropdownPosition, DROPDOWN_CSS_POSITIONS } from './panel-position';

/**
 * Behaviour of the panel with the options: which rows it paints when it scrolls virtually, where it
 * scrolls to, the side it opens to and what closes it.
 *
 * It paints nothing and depends on no framework. Whoever extends it gives the options and the
 * elements, and paints the rows told by `update`.
 */
export abstract class SelectPanelCore {
	abstract readonly items: () => SelectEngineOption[];
	abstract readonly showAddTag: () => boolean;
	abstract readonly markedItem: () => SelectEngineOption | undefined;
	abstract readonly position: () => DropdownPosition;
	abstract readonly bufferAmount: () => number | undefined;
	abstract readonly virtualScroll: () => boolean;
	abstract readonly outsideClickEvent: () => 'click' | 'mousedown';
	abstract readonly closeOnScroll: () => boolean;
	abstract readonly overlayRef: () => OverlayRef | null;
	abstract readonly originElement: () => HTMLElement | null;

	abstract readonly update: Emitter<any[]>;
	abstract readonly scroll: Emitter<{ start: number; end: number }>;
	abstract readonly scrollToEnd: Emitter;
	abstract readonly outsideClick: Emitter;
	abstract readonly outsideScroll: Emitter;

	/** Offset of the painted rows. It is painted in the same pass as them (#2899). */
	protected abstract readonly contentTransform: Cell<string | null>;
	protected abstract readonly _panelService: PanelGeometry;
	/** Root element of the panel. */
	protected abstract readonly _panel: HTMLElement;
	/** Element that scrolls. */
	protected abstract readonly _scrollablePanel: () => HTMLElement | undefined;
	/** Element with the rows. */
	protected abstract readonly _contentPanel: () => HTMLElement | undefined;
	/** Element as tall as all the rows, painted or not. */
	protected abstract readonly _virtualPadding: () => HTMLElement | undefined;

	/** Whether the panel has already been taken away. */
	protected abstract _isGone(): boolean;
	/** Shows the side in the panel and in the select. */
	protected abstract _reflectPosition(position: DropdownPosition, select: HTMLElement): void;

	/**
	 * Does something that changes what is painted, from a place the framework does not know about.
	 *
	 * @param work - What to do. It has to be painted before the next microtask.
	 */
	protected _run(work: () => void): void {
		work();
	}

	private _select!: HTMLElement;

	private _scrollToEndFired = false;

	private _updateScrollHeight = false;

	private _lastScrollPosition = 0;

	private _currentPosition: DropdownPosition | undefined;

	/**
	 * Gets the panel position selected by the overlay strategy.
	 *
	 * @returns The current position.
	 *
	 * @since 3.0.0
	 */
	get currentPosition(): DropdownPosition | undefined {
		return this._currentPosition;
	}

	// -1 never equals a real length, so the first assignment always counts as a change.
	private _itemsLength = -1;

	/**
	 * Gets the number of rows available to the panel.
	 *
	 * @returns The items length.
	 *
	 * @since 3.0.0
	 */
	private get itemsLength() {
		return this._itemsLength;
	}

	/**
	 * Updates the cached item count and resets dependent virtual-scroll state.
	 *
	 * @param value - The value to process.
	 *
	 * @since 3.0.0
	 */
	private set itemsLength(value: number) {
		if (value !== this._itemsLength) {
			this._itemsLength = value;
			this._onItemsLengthChanged();
		}
	}

	/**
	 * Gets the rendered range’s starting vertical offset.
	 *
	 * @returns The start offset.
	 *
	 * @since 3.0.0
	 */
	private get _startOffset() {
		if (this.markedItem()) {
			const { panelHeight } = this._panelService.dimensions;
			const offset = this._panelService.getItemOffset(this.items(), this.markedItem()?.index ?? 0);
			return panelHeight > offset ? 0 : offset;
		}
		return 0;
	}

	/**
	 * Scrolls until the requested option is visible.
	 *
	 * @param option - The option to process.
	 * @param startFromOption - The start from option.
	 *
	 * @since 3.0.0
	 */
	scrollTo(option: SelectEngineOption | undefined, startFromOption = false) {
		if (!option || this._isGone()) {
			return;
		}

		const index = this.items().indexOf(option);
		if (index < 0 || index >= this.itemsLength) {
			return;
		}

		let scrollTo: number | null;
		if (this.virtualScroll()) {
			const items = this.items();
			const itemHeight = this._panelService.getItemHeight(option);
			const itemTop = this._panelService.getItemOffset(items, index);
			scrollTo = this._panelService.getScrollTo(itemTop, itemHeight, this._lastScrollPosition);
		} else {
			const item = this._panel.querySelector<HTMLElement>(`#${option.htmlId}`);
			if (!item) {
				return;
			}
			const lastScroll = startFromOption ? item.offsetTop : this._lastScrollPosition;
			scrollTo = this._panelService.getScrollTo(item.offsetTop, item.clientHeight, lastScroll);
		}

		if (isDefined(scrollTo)) {
			const panel = this._scrollablePanel();
			if (panel) {
				panel.scrollTop = scrollTo;
			}
			// Programmatic scrollTop may not emit `scroll` in time; sync the range now (#2744)
			if (this.virtualScroll()) {
				this._onContentScrolled(scrollTo);
			} else {
				this._lastScrollPosition = scrollTo;
			}
		}
	}

	/**
	 * Scrolls to the add-tag row.
	 *
	 * @since 3.0.0
	 */
	scrollToTag() {
		const panel = this._scrollablePanel();
		if (!panel) {
			return;
		}
		panel.scrollTop = panel.scrollHeight - panel.clientHeight;
	}

	/**
	 * Requests that the overlay strategy recalculate the panel position.
	 *
	 * @since 3.0.0
	 */
	adjustPosition() {
		this.overlayRef()?.updatePosition();
	}

	/**
	 * Keeps the position chosen by the overlay's position strategy and shows it in the panel and
	 * the select, for the borders, the radius and the spacing.
	 *
	 * @since 23.7.0
	 */
	private _setCurrentPosition(position: DropdownPosition) {
		this._currentPosition = position;
		this._reflectPosition(DROPDOWN_CSS_POSITIONS.includes(position) ? position : 'bottom', this._select);
	}

	/**
	 * Positions the freshly rendered panel. The overlay measures the real DOM, so header and
	 * footer templates and the actual item count are part of the auto placement decision
	 * (#2575). Only then is the panel made visible to avoid a flash at a stale position.
	 *
	 * @since 23.7.0
	 */
	private _positionDropdown() {
		const overlayRef = this.overlayRef();
		if (overlayRef) {
			// Apply position and emit positionChanges before the panel is visible
			overlayRef.updatePosition();
		} else if (!isDefined(this._currentPosition)) {
			// Standalone usage without an overlay: reflect the configured side directly
			this._setCurrentPosition(this.position() === 'auto' ? 'bottom' : this.position());
		}

		this._panel.style.opacity = '1';
	}

	/**
	 * Starts listening to the page, to the scrolling of the panel and to its overlay. The panel has
	 * to be on the page.
	 *
	 * @param select - Host of the select. The panel lives in the overlay, so it cannot be found from it.
	 * @returns Stops listening.
	 */
	protected _start(select: HTMLElement): () => void {
		this._select = select;
		const stopScroll = this._handleScroll();
		const stopEvents = new SelectPanelDomEvents({
			closeOnScroll: this.closeOnScroll(),
			document: select.ownerDocument,
			dropdown: this._panel,
			onOutsideClick: () => this._run(() => this.outsideClick.emit()),
			onOutsideScroll: () => this._run(() => this.outsideScroll.emit()),
			outsideClickEvent: this.outsideClickEvent() ?? 'click',
			origin: this.originElement(),
			overlayRef: this.overlayRef(),
			select
		}).start();
		// The overlay is disposed together with this panel, so the callback never outlives it.
		this.overlayRef()
			?.getConfig()
			.positionStrategy?.onPositionChange((position) =>
				this._setCurrentPosition(connectionPairToDropdownPosition(position))
			);
		return () => {
			stopScroll();
			stopEvents();
		};
	}

	/**
	 * Follows the scrolling of the panel, once a frame at most.
	 *
	 * @returns Stops following it.
	 *
	 * @since 3.0.0
	 */
	private _handleScroll(): () => void {
		const scrollablePanel = this._scrollablePanel();
		if (!scrollablePanel) {
			return () => {};
		}
		const { run, cancel } = oncePerFrame(() => this._onContentScrolled(scrollablePanel.scrollTop));
		scrollablePanel.addEventListener('scroll', run);
		return () => {
			scrollablePanel.removeEventListener('scroll', run);
			cancel();
		};
	}

	/**
	 * Refreshes rendered items when options or add-tag visibility changes.
	 *
	 * @param items - The options to process.
	 * @param showAddTag - The show add tag.
	 * @param firstChange - The first change.
	 *
	 * @since 20.6.2
	 */
	protected _onItemsOrShowAddTagChange(items: SelectEngineOption[] = [], showAddTag: boolean, firstChange: boolean) {
		this._scrollToEndFired = false;
		this.itemsLength = items.length;
		if (showAddTag && items.length) {
			this.itemsLength++;
		}

		if (this.virtualScroll()) {
			this._updateItemsRange(firstChange);
		} else {
			this._setVirtualHeight();
			this._updateItems(firstChange);
		}
	}

	/**
	 * Rebuilds the rendered option collection and virtual-scroll measurements.
	 *
	 * @param firstChange - The first change.
	 *
	 * @since 3.0.0
	 */
	private _updateItems(firstChange: boolean) {
		this.update.emit(this.items());

		Promise.resolve().then(() => {
			if (this._isGone()) {
				return;
			}
			// Panel may have opened empty; refresh height for scrollTo math (#2744)
			this._syncPanelHeightFromDom();
			if (!firstChange) {
				// Re-anchor so a top-placed panel grows upward and `auto` can flip (#2092)
				this.overlayRef()?.updatePosition();
				return;
			}
			this._positionDropdown();
			this.scrollTo(this.markedItem(), firstChange);
		});
	}

	/**
	 * Recalculates the rendered virtual-scroll range.
	 *
	 * @param firstChange - The first change.
	 *
	 * @since 3.0.0
	 */
	private _updateItemsRange(firstChange: boolean) {
		this._measureDimensions().then(() => {
			if (this._isGone()) {
				return;
			}
			const scrollTop = firstChange ? this._startOffset : (this._scrollablePanel()?.scrollTop ?? 0);
			if (!firstChange) {
				// Items changed at an unchanged scrollTop; bypass the same-position guard (#2880)
				this._lastScrollPosition = -1;
			}
			this._renderItemsRange(scrollTop);
			if (!firstChange) {
				this._lastScrollPosition = scrollTop;
			}

			// Sync panelHeight after the first paint; re-render if viewport capacity grew (#2744)
			const itemsPerViewportBefore = this._panelService.dimensions.itemsPerViewport;
			this._syncPanelHeightFromDom();
			if (this._panelService.dimensions.itemsPerViewport !== itemsPerViewportBefore) {
				const currentScrollTop = this._scrollablePanel()?.scrollTop ?? scrollTop;
				this._lastScrollPosition = -1;
				this._renderItemsRange(currentScrollTop);
				this._lastScrollPosition = currentScrollTop;
			}

			if (firstChange) {
				this._positionDropdown();
			} else {
				this.overlayRef()?.updatePosition();
			}
		});
	}

	/**
	 * Updates cached panelHeight from the live scrollport, preserving row-height measurements.
	 *
	 * @since 23.9.0
	 */
	private _syncPanelHeightFromDom() {
		const panel = this._scrollablePanel();
		if (!panel) {
			return;
		}
		const panelHeight = panel.clientHeight;
		if (panelHeight <= 0) {
			return;
		}
		const { itemHeight, groupHeight } = this._panelService.dimensions;
		this._panelService.setDimensions(itemHeight, panelHeight, groupHeight);
	}

	/**
	 * Updates virtual-scroll state for a new scroll position.
	 *
	 * @param scrollTop - The scroll top.
	 *
	 * @since 3.0.0
	 */
	private _onContentScrolled(scrollTop: number) {
		if (this.virtualScroll()) {
			this._renderItemsRange(scrollTop);
		}
		this._lastScrollPosition = scrollTop;
		this._fireScrollToEnd(scrollTop);
	}

	/**
	 * Updates the virtual-scroll spacer height.
	 *
	 * @param height - The height.
	 *
	 * @since 3.0.0
	 */
	private _updateVirtualHeight(height: number) {
		if (this._updateScrollHeight) {
			const padding = this._virtualPadding();
			if (padding) {
				padding.style.height = `${height}px`;
			}
			this._updateScrollHeight = false;
		}
	}

	/**
	 * Measures and applies the virtual-scroll spacer height.
	 *
	 * @since 5.0.1
	 */
	private _setVirtualHeight() {
		const padding = this._virtualPadding();
		if (!padding) {
			return;
		}

		padding.style.height = `0px`;
	}

	/**
	 * Resets virtual-scroll state after the item count changes.
	 *
	 * @since 3.0.0
	 */
	private _onItemsLengthChanged() {
		this._updateScrollHeight = true;
	}

	/**
	 * Renders the virtual-scroll range for the current scroll position.
	 *
	 * @param scrollTop - The scroll top.
	 *
	 * @since 3.0.0
	 */
	private _renderItemsRange(scrollTop: number | null = null) {
		if (scrollTop && this._lastScrollPosition === scrollTop) {
			return;
		}

		const scrollablePanel = this._scrollablePanel();
		const contentPanel = this._contentPanel();
		if (!scrollablePanel || !contentPanel) {
			return;
		}

		scrollTop = scrollTop || scrollablePanel.scrollTop;
		const range = this._panelService.calculateItems(scrollTop, this.itemsLength, this.bufferAmount() ?? 0, this.items());
		this._updateVirtualHeight(range.scrollHeight);
		this.contentTransform.set(`translateY(${range.topPadding}px)`);

		this._run(() => {
			this.update.emit(this.items().slice(range.start, range.end));
			this.scroll.emit({ start: range.start, end: range.end });
		});

		if (isDefined(scrollTop) && this._lastScrollPosition === 0) {
			scrollablePanel.scrollTop = scrollTop;
			this._lastScrollPosition = scrollTop;
		}
	}

	/**
	 * Measures option, group, and viewport dimensions after rendering.
	 *
	 * @returns The measure dimensions result.
	 *
	 * @since 3.0.0
	 */
	private _measureDimensions(): Promise<PanelDimensions> {
		if (this._panelService.dimensions.itemHeight > 0 || this.itemsLength === 0) {
			return Promise.resolve(this._panelService.dimensions);
		}

		const items = this.items();
		const firstGroup = items.find((item) => !!item.children);
		const firstOption = items.find((item) => !item.children);
		const toMeasure = [firstGroup, firstOption].filter((item): item is SelectEngineOption => !!item);
		if (toMeasure.length === 0) {
			return Promise.resolve(this._panelService.dimensions);
		}

		// What is told here is painted before the next microtask; measure both a group and an option (#2762)
		this._run(() => this.update.emit(toMeasure));

		return Promise.resolve()
			.then(() => this._readMeasuredDimensions(items, firstOption, firstGroup))
			.then((dims) => {
				if (dims.itemHeight > 0) {
					return dims;
				}
				// Options may not have painted yet; retry once next frame (#2744)
				return new Promise<PanelDimensions>((resolve) => {
					requestAnimationFrame(() => {
						if (this._isGone()) {
							resolve(this._panelService.dimensions);
							return;
						}
						this._run(() => this.update.emit(toMeasure));
						Promise.resolve().then(() => resolve(this._readMeasuredDimensions(items, firstOption, firstGroup)));
					});
				});
			});
	}

	/**
	 * Reads option, group, and viewport dimensions from rendered elements.
	 *
	 * @param items - The options to process.
	 * @param firstOption - The first option.
	 * @param firstGroup - The first group.
	 * @returns The read measured dimensions result.
	 *
	 * @since 23.9.0
	 */
	private _readMeasuredDimensions(
		items: SelectEngineOption[],
		firstOption: SelectEngineOption | undefined,
		firstGroup: SelectEngineOption | undefined
	): PanelDimensions {
		const optionEl = firstOption ? this._panel.querySelector<HTMLElement>(`#${firstOption.htmlId}`) : null;
		const groupEl = firstGroup ? this._panel.querySelector<HTMLElement>(`#${firstGroup.htmlId}`) : null;
		if (!optionEl && !groupEl) {
			return this._panelService.dimensions;
		}

		const measuredOptionHeight = optionEl?.offsetHeight ?? 0;
		const measuredGroupHeight = groupEl?.offsetHeight ?? 0;
		const optionHeight = measuredOptionHeight || measuredGroupHeight;
		const groupHeight = measuredGroupHeight || measuredOptionHeight;

		const panelHeight = this._scrollablePanel()?.clientHeight ?? 0;
		this._panelService.setDimensions(optionHeight, panelHeight, groupHeight);
		const padding = this._virtualPadding();
		if (padding) {
			padding.style.height = `${this._panelService.getScrollHeight(items)}px`;
		}

		return this._panelService.dimensions;
	}

	/**
	 * Emits `scrollToEnd` once the viewport reaches the end of the content.
	 *
	 * @param scrollTop - The scroll top.
	 *
	 * @since 3.0.0
	 */
	private _fireScrollToEnd(scrollTop: number) {
		if (this._scrollToEndFired || scrollTop === 0) {
			return;
		}

		const padding = this.virtualScroll() ? this._virtualPadding() : this._contentPanel();

		if (padding && scrollTop + this._panel.clientHeight >= padding.clientHeight - 1) {
			this._run(() => this.scrollToEnd.emit());
			this._scrollToEndFired = true;
		}
	}
}
