import { forwardRef, useImperativeHandle, useReducer, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { HubHost, hubClassNames, useHubLayoutEffect, type OverlayRef } from 'react-hub-ui-utils';
import type { Cell, Emitter } from '../../../../projects/forms/src/lib/select/engine/lib/select-engine/select-core';
import { SelectPanelCore } from '../../../../projects/forms/src/lib/select/engine/lib/select-panel/panel-core';
import { PanelGeometry } from '../../../../projects/forms/src/lib/select/engine/lib/select-panel/panel-geometry';
import type {
	DropdownPosition,
	SelectEngineOption
} from '../../../../projects/forms/src/lib/select/engine/lib/types/select-engine.types';
import { cellOf } from './behaviour';

export interface SelectPanelProps {
	ariaLabelDropdown?: string;
	/** Options painted over and under the ones that are seen, with `virtualScroll`. */
	bufferAmount?: number;
	/** The rows to paint: the options told by `onUpdate`, and the messages. */
	children?: ReactNode;
	className?: string;
	closeOnScroll?: boolean;
	footer?: ReactNode;
	header?: ReactNode;
	/** Every option there is. */
	items: SelectEngineOption[];
	listboxId?: string;
	markedItem?: SelectEngineOption;
	/** What the panel lines up with. A click on it is not a click outside. */
	originElement?: HTMLElement | null;
	outsideClickEvent?: 'click' | 'mousedown' | null;
	overlayRef?: OverlayRef | null;
	/** Side to show when there is no overlay to choose it. */
	position?: DropdownPosition;
	/** Element of the select. By default, the one the panel is in. */
	selectElement?: HTMLElement | null;
	showAddTag?: boolean;
	virtualScroll?: boolean;
	/** Called when the panel is on the page, to give it its size and its place. */
	onAttach?: (root: HTMLElement) => void;
	onOutsideClick?: () => void;
	onOutsideScroll?: () => void;
	onScroll?: (range: { start: number; end: number }) => void;
	onScrollToEnd?: () => void;
	/** Called with the side the panel has ended up on. */
	onSideChange?: (side: DropdownPosition) => void;
	/** Called with the options that have to be painted now. */
	onUpdate?: (items: SelectEngineOption[]) => void;
}

/** The behaviour of the panel over the props of React. */
export class PanelBehaviour extends SelectPanelCore {
	root: HTMLElement | null = null;
	scroller: HTMLElement | null = null;
	content: HTMLElement | null = null;
	padding: HTMLElement | null = null;
	/** Side the panel is on, once it has one. */
	side: DropdownPosition | null = null;

	#isGone = true;
	/** Whether React is painting, when it cannot be asked to paint at once. It does so by itself right after. */
	#isPainting = false;
	#items: SelectEngineOption[] | null = null;
	#showedAddTag = false;

	readonly contentTransform: Cell<string | null>;
	readonly _panelService = new PanelGeometry();

	constructor(
		private props: SelectPanelProps,
		private readonly repaint: () => void
	) {
		super();
		this.contentTransform = cellOf<string | null>(null, repaint);
	}

	get element(): HTMLElement | null {
		return this.root;
	}

	readonly items = () => this.props.items;
	readonly showAddTag = () => this.props.showAddTag ?? false;
	readonly markedItem = () => this.props.markedItem;
	readonly position = () => this.props.position ?? 'auto';
	readonly bufferAmount = () => this.props.bufferAmount;
	readonly virtualScroll = () => this.props.virtualScroll ?? false;
	readonly outsideClickEvent = () => this.props.outsideClickEvent ?? 'click';
	readonly closeOnScroll = () => this.props.closeOnScroll ?? false;
	readonly overlayRef = () => this.props.overlayRef ?? null;
	readonly originElement = () => this.props.originElement ?? null;

	readonly update: Emitter<any[]> = { emit: (items) => this.props.onUpdate?.(items) };
	readonly scroll: Emitter<{ start: number; end: number }> = { emit: (range) => this.props.onScroll?.(range) };
	readonly scrollToEnd: Emitter = { emit: () => this.props.onScrollToEnd?.() };
	readonly outsideClick: Emitter = { emit: () => this.props.onOutsideClick?.() };
	readonly outsideScroll: Emitter = { emit: () => this.props.onOutsideScroll?.() };

	protected get _panel(): HTMLElement {
		return this.root!;
	}
	protected readonly _scrollablePanel = () => this.scroller ?? undefined;
	protected readonly _contentPanel = () => this.content ?? undefined;
	protected readonly _virtualPadding = () => this.padding ?? undefined;

	protected _isGone(): boolean {
		return this.#isGone;
	}

	protected _reflectPosition(position: DropdownPosition): void {
		if (this.side === position) return;
		this._run(() => {
			this.side = position;
			this.repaint();
			this.props.onSideChange?.(position);
		});
	}

	protected override _run(work: () => void): void {
		if (this.#isPainting) work();
		else flushSync(work);
	}

	/** Takes the props of a paint. */
	receive(props: SelectPanelProps): void {
		this.props = props;
	}

	/** Starts with the elements already on the page. */
	mount(): () => void {
		this.#isGone = false;
		this.#items = null;
		const stop = this._start(this.props.selectElement ?? this.root!.parentElement!);
		return () => {
			this.#isGone = true;
			stop();
		};
	}

	/** Looks at the options after each paint, and tells which ones have to be painted when they are others. */
	settle(): void {
		const items = this.items();
		const showAddTag = this.showAddTag();
		const isFirst = this.#items === null;
		if (this.#items === items && this.#showedAddTag === showAddTag) return;
		this.#items = items;
		this.#showedAddTag = showAddTag;
		this.#whilePainting(() => {
			this._onItemsOrShowAddTagChange(items, showAddTag, isFirst);
			if (isFirst) this.props.onAttach?.(this.root!);
		});
	}

	#whilePainting(work: () => void): void {
		this.#isPainting = true;
		work();
		this.#isPainting = false;
	}
}

/**
 * The list of the select, without its rows. It says which options have to be painted, scrolls to
 * them, chooses the side it opens to and tells what should close it.
 */
export const SelectPanel = forwardRef<PanelBehaviour, SelectPanelProps>(function SelectPanel(props, ref) {
	const [, repaint] = useReducer((count: number) => count + 1, 0);
	const [panel] = useState(() => new PanelBehaviour(props, repaint));
	panel.receive(props);
	useImperativeHandle(ref, () => panel, [panel]);
	useHubLayoutEffect(() => panel.mount(), [panel]);
	useHubLayoutEffect(() => panel.settle());

	const { side } = panel;
	const isVirtual = panel.virtualScroll();
	return (
		<HubHost
			as="hub-select-panel"
			/* It is still asked about when it has just been taken away. */
			ref={(element) => void (panel.root = element ?? panel.root)}
			className={hubClassNames(
				'ng-dropdown-panel hub-select__panel',
				side && `ng-select-${side} hub-select__panel--${side}`,
				props.className
			)}
		>
			{props.header !== undefined && <div className="ng-dropdown-header hub-select__panel-header">{props.header}</div>}
			<div
				ref={(element) => void (panel.scroller = element)}
				role="listbox"
				className="ng-dropdown-panel-items hub-select__panel-items scroll-host"
				id={props.listboxId}
				aria-label={props.ariaLabelDropdown}
			>
				<div ref={(element) => void (panel.padding = element)} className={isVirtual ? 'total-padding' : undefined} />
				<div
					ref={(element) => void (panel.content = element)}
					className={isVirtual && props.items.length > 0 ? 'scrollable-content' : undefined}
					style={{ transform: panel.contentTransform() ?? undefined }}
				>
					{props.children}
				</div>
			</div>
			{props.footer !== undefined && <div className="ng-dropdown-footer hub-select__panel-footer">{props.footer}</div>}
		</HubHost>
	);
});
