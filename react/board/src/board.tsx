import {
	forwardRef,
	Fragment,
	useContext,
	useEffect,
	useReducer,
	useRef,
	useState,
	type CSSProperties,
	type DragEvent,
	type HTMLAttributes,
	type KeyboardEvent,
	type ReactElement,
	type ReactNode,
	type Ref,
	type UIEvent
} from 'react';
import {
	createNativeDragImage,
	HubHost,
	hubClassNames,
	resolveHubAccent,
	useHubHandle,
	useHubId,
	useHubLayoutEffect,
	useHubOutlet,
	useHubTranslation,
	type DragImageResult
} from 'react-hub-ui-utils';
import type { HubBoardHeadingLevel } from '../../../projects/board/src/lib/board-config.types';
import {
	acceptsCard,
	boardText,
	cardDropIndex,
	columnDropIndex,
	columnKey,
	dropCard,
	dropColumn,
	grabCard,
	isScrolledToEnd,
	keyboardStep,
	type DragBehavior,
	type DragState,
	type KeyboardMoveState,
	type KeyboardStep
} from '../../../projects/board/src/lib/components/board/board.logic';
import type { Board } from '../../../projects/board/src/lib/models/board';
import type { BoardCard } from '../../../projects/board/src/lib/models/board-card';
import type { BoardColumn } from '../../../projects/board/src/lib/models/board-column';
import type { CardDragDropEvent, ColumnDragDropEvent } from '../../../projects/board/src/lib/models/drag-drop-event';
import type { ReachedEndEvent } from '../../../projects/board/src/lib/models/reached-end-event';
import { HUB_BOARD_CONFIG } from './config';
import { useLiveState } from './use-live-state';

/** What a card template receives. */
export interface HubBoardCardContext<T = any> {
	/** The card to paint. */
	item: BoardCard<T>;
	/** The column that holds it. */
	column: BoardColumn<T>;
}

/** What the header, footer and empty templates receive. */
export interface HubBoardColumnContext<T = any> {
	/** The column the content belongs to. */
	column: BoardColumn<T>;
}

/** What the drop layer, the card placeholder and the card drag preview receive. */
export interface HubBoardCardDragContext<T = any> {
	/** The column under the pointer, or the source column in the drag preview. */
	column: BoardColumn<T>;
	/** The card being dragged. */
	card: BoardCard<T>;
}

/** What the column placeholder and the column drag preview receive. */
export interface HubBoardColumnDragContext<T = any> {
	/** The column being dragged. */
	column: BoardColumn<T>;
}

export interface HubBoardProps<T = any> extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
	/** Columns and cards. A move rearranges its arrays in place. */
	board?: Board<T>;
	/** Name of the board landmark, read by screen readers. @default 'Board' */
	boardLabel?: string;
	/** Level of the column titles of the default header. By default, the one of `HubBoardProvider`, itself 2. */
	headingLevel?: HubBoardHeadingLevel;
	/** Accent of the drop placeholders: a variant name or any CSS color. */
	variant?: 'primary' | 'success' | 'danger' | 'warning' | 'info' | (string & {});
	/** Stops the columns from being reordered. @default false */
	columnSortingDisabled?: boolean;
	/** How the dragged element looks while it is dragged. @default 'collapse' */
	dragBehavior?: DragBehavior;
	/** Content of each card, instead of its title and description. */
	renderCard?: (context: HubBoardCardContext<T>) => ReactNode;
	/** Header of each column, instead of its title and description. */
	renderColumnHeader?: (context: HubBoardColumnContext<T>) => ReactNode;
	/** Footer of each column. */
	renderColumnFooter?: (context: HubBoardColumnContext<T>) => ReactNode;
	/** Content of a column without cards. */
	renderColumnEmpty?: (context: HubBoardColumnContext<T>) => ReactNode;
	/** Layer over a column while a card it accepts is dragged over it. */
	renderColumnDrop?: (context: HubBoardCardDragContext<T>) => ReactNode;
	/** Content of the slot where a dragged card would land. */
	renderCardPlaceholder?: (context: HubBoardCardDragContext<T>) => ReactNode;
	/** Content of the slot where a dragged column would land. */
	renderColumnPlaceholder?: (context: HubBoardColumnDragContext<T>) => ReactNode;
	/** Image that follows the pointer while a card is dragged. */
	renderCardDragPreview?: (context: HubBoardCardDragContext<T>) => ReactNode;
	/** Image that follows the pointer while a column is dragged. */
	renderColumnDragPreview?: (context: HubBoardColumnDragContext<T>) => ReactNode;
	/** A card was clicked. */
	onCardClick?: (card: BoardCard<T>) => void;
	/** A card changed place, by pointer or by keyboard. */
	onCardMoved?: (event: CardDragDropEvent<T>) => void;
	/** A column changed place. */
	onColumnMoved?: (event: ColumnDragDropEvent<T>) => void;
	/** A column body was scrolled to its bottom. */
	onReachedEnd?: (event: ReachedEndEvent<BoardColumn<T>>) => void;
}

/** What the `ref` of a board gives. */
export interface HubBoardHandle<T = any> {
	/** The root element of the board. */
	element: HTMLElement;
	/** DOM id of the group of a column. */
	columnGroupId(index: number, column: BoardColumn<T>): string;
	/** Whether the column placeholder shows before the column at `columnIndex`. */
	shouldShowColumnDropIndicator(columnIndex: number): boolean;
	/** Whether a dragged card is over an accepting column. */
	shouldShowColumnDropOverlay(columnIndex: number): boolean;
	/** Whether the card placeholder shows before the card at `cardIndex`. */
	shouldShowCardDropIndicator(columnIndex: number, cardIndex: number): boolean;
}

/** `classlist` in any of the forms a board model accepts. */
function classesOf(classlist: string[] | string | undefined): string | undefined {
	return Array.isArray(classlist) ? hubClassNames(...classlist) : classlist;
}

/** A `style` of the model, whose names may be written as in CSS. */
function styleOf(style: Record<string, any> | undefined): CSSProperties | undefined {
	if (!style) return undefined;
	const named = Object.entries(style).map(([name, value]) => [
		name.startsWith('--') ? name : name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase()),
		value
	]);
	return Object.fromEntries(named);
}

/** Key of each card: two cards may look alike, so the object itself tells them apart. */
function useCardKeys(): (card: BoardCard) => number {
	const [keys] = useState(() => {
		const known = new WeakMap<BoardCard, number>();
		let last = 0;
		return (card: BoardCard) => known.get(card) ?? (known.set(card, ++last), last);
	});
	return keys;
}

function HubBoardInner<T>(
	{
		board,
		boardLabel = 'Board',
		headingLevel,
		variant,
		columnSortingDisabled = false,
		dragBehavior = 'collapse',
		renderCard,
		renderColumnHeader,
		renderColumnFooter,
		renderColumnEmpty,
		renderColumnDrop,
		renderCardPlaceholder,
		renderColumnPlaceholder,
		renderCardDragPreview,
		renderColumnDragPreview,
		onCardClick,
		onCardMoved,
		onColumnMoved,
		onReachedEnd,
		className,
		style,
		...rest
	}: HubBoardProps<T>,
	ref: Ref<HubBoardHandle<T>>
) {
	const config = useContext(HUB_BOARD_CONFIG);
	const { getTranslation } = useHubTranslation();
	const level = headingLevel ?? config.headingLevel;
	const instanceId = useHubId('hub-board');
	const hintId = `${instanceId}-keyboard-hint`;
	const keyOf = useCardKeys();
	const outlet = useHubOutlet();

	const host = useRef<HTMLElement>(null);
	const previewContainer = useRef<HTMLDivElement>(null);
	const preview = useRef<DragImageResult | null>(null);
	const frame = useRef(0);
	const pendingFocus = useRef<KeyboardStep['focus']>(undefined);
	const toggle = useRef(false);

	const [drag, liveDrag, setDrag] = useLiveState<DragState | null>(null);
	const [hovered, liveHovered, setHovered] = useLiveState<number | null>(null);
	const [dropIndex, liveDropIndex, setDropIndex] = useLiveState<number | null>(null);
	const [columnDrop, liveColumnDrop, setColumnDrop] = useLiveState<number | null>(null);
	const [move, liveMove, setMove] = useLiveState<KeyboardMoveState | null>(null);
	const [announcement, setAnnouncement] = useState('');
	/* Moves rearrange the arrays of the board, which React cannot see. */
	const [, repaint] = useReducer((version: number) => version + 1, 0);

	const columns: BoardColumn<T>[] = board?.columns ?? [];
	const draggedCard = drag?.type === 'card' ? (drag.item as BoardCard<T>) : null;
	const draggedColumn = drag?.type === 'column' ? (drag.item as BoardColumn<T>) : null;

	const groupId = (index: number, column: BoardColumn<T>) => `${instanceId}-column-${columnKey(index, column)}`;
	const showsColumnSlot = (index: number) => liveDrag.current?.type === 'column' && liveColumnDrop.current === index;
	const showsDropLayer = (index: number) => liveDrag.current?.type === 'card' && liveHovered.current === index;
	const showsCardSlot = (column: number, card: number) => showsDropLayer(column) && liveDropIndex.current === card;

	useHubHandle(ref, {
		get element() {
			return host.current!;
		},
		columnGroupId: groupId,
		shouldShowColumnDropIndicator: showsColumnSlot,
		shouldShowColumnDropOverlay: showsDropLayer,
		shouldShowCardDropIndicator: showsCardSlot
	});

	const destroyPreview = () => {
		preview.current?.destroy();
		preview.current = null;
	};

	useEffect(
		() => () => {
			cancelAnimationFrame(frame.current);
			destroyPreview();
		},
		[]
	);

	/* Another board lets go of the card held with the keyboard, which belongs to the previous one. */
	useHubLayoutEffect(() => setMove(null), [board]);

	/* A moved card is a new or a relocated element, and the browser takes the focus away from it. */
	useHubLayoutEffect(() => {
		const target = pendingFocus.current;
		if (!target) return;
		pendingFocus.current = undefined;
		host.current
			?.querySelector<HTMLElement>(
				`[data-column-index="${target.columnIndex}"] .hub-board__card[data-card-index="${target.cardIndex}"]`
			)
			?.focus();
	});

	/** Sets the drag image and hides the element once the browser has taken its picture. */
	function startDrag<C extends object>(
		event: DragEvent<HTMLElement>,
		state: DragState,
		data: string,
		render: ((context: C) => ReactNode) | undefined,
		context: C
	) {
		const transfer = event.dataTransfer;
		if (transfer) {
			transfer.effectAllowed = 'move';
			transfer.setData('text/plain', data);
			if (render && previewContainer.current) {
				destroyPreview();
				preview.current = createNativeDragImage(
					render as (values: Record<string, unknown>) => ReactNode,
					context as Record<string, unknown>,
					previewContainer.current,
					outlet()
				);
				if (preview.current) transfer.setDragImage(preview.current.node, 0, 0);
			}
		}
		const element = event.currentTarget;
		frame.current = requestAnimationFrame(() => setDrag({ ...state, element }));
	}

	function onColumnDragStart(event: DragEvent<HTMLElement>, column: BoardColumn<T>, index: number) {
		if (columnSortingDisabled || column.disabled) {
			event.preventDefault();
			return;
		}
		startDrag(
			event,
			{ type: 'column', sourceColumnIndex: index, item: column },
			`column:${index}`,
			renderColumnDragPreview,
			{ column }
		);
	}

	function onColumnDragEnd() {
		destroyPreview();
		setColumnDrop(null);
		setDrag(null);
	}

	function onBoardDragOver(event: DragEvent<HTMLElement>) {
		if (liveDrag.current?.type !== 'column') return;
		event.preventDefault();
		if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
		const containers = event.currentTarget.querySelectorAll('.hub-board__column-container');
		setColumnDrop(columnDropIndex(containers, event.clientX, columns.length));
	}

	function onBoardDrop(event: DragEvent<HTMLElement>) {
		event.preventDefault();
		const state = liveDrag.current;
		if (state?.type !== 'column') return;
		const indicator = liveColumnDrop.current;
		const moved = indicator === null ? null : dropColumn(columns, state, indicator);
		if (moved) {
			repaint();
			onColumnMoved?.(moved as ColumnDragDropEvent<T>);
		}
		setColumnDrop(null);
		setDrag(null);
	}

	function onCardDragStart(event: DragEvent<HTMLElement>, card: BoardCard<T>, column: number, index: number) {
		if (card.disabled) {
			event.preventDefault();
			return;
		}
		event.stopPropagation();
		startDrag(
			event,
			{ type: 'card', sourceColumnIndex: column, sourceCardIndex: index, item: card },
			`card:${column}:${index}`,
			renderCardDragPreview,
			{ card, column: columns[column] }
		);
	}

	function onCardDragEnd() {
		destroyPreview();
		setHovered(null);
		setDropIndex(null);
		setDrag(null);
	}

	function onCardDragOver(event: DragEvent<HTMLElement>, column: BoardColumn<T>, index: number) {
		const state = liveDrag.current;
		if (state?.type !== 'card') return;
		if (!acceptsCard(column, { data: state.item as BoardCard, element: state.element })) return;
		event.preventDefault();
		event.stopPropagation();
		if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
		setHovered(index);
		const cards = event.currentTarget.querySelectorAll('.hub-board__card');
		setDropIndex(cardDropIndex(cards, event.clientY, column.cards.length));
	}

	function onCardDragLeave(event: DragEvent<HTMLElement>, index: number) {
		const entered = event.relatedTarget as Node | null;
		if (entered && event.currentTarget.contains(entered)) return;
		if (liveHovered.current !== index) return;
		setHovered(null);
		setDropIndex(null);
	}

	function onCardDrop(event: DragEvent<HTMLElement>, column: BoardColumn<T>, index: number) {
		const state = liveDrag.current;
		// A dragged column goes on to the board, which is what moves it.
		if (state?.type !== 'card' || state.sourceCardIndex === undefined) return;
		event.preventDefault();
		event.stopPropagation();
		const moved = dropCard(columns, state, column, index, liveDropIndex.current);
		repaint();
		onCardMoved?.(moved as CardDragDropEvent<T>);
		// A card that changed column is painted anew, and the old element never gets its `dragend`.
		destroyPreview();
		setHovered(null);
		setDropIndex(null);
		setDrag(null);
	}

	function applyKeyboardStep(step: KeyboardStep) {
		if (step.moved) repaint();
		setMove(step.state);
		if (step.event) onCardMoved?.(step.event as CardDragDropEvent<T>);
		if (step.message) {
			/* A live region ignores the same text twice, so every other message ends with a space. */
			toggle.current = !toggle.current;
			setAnnouncement(toggle.current ? step.message : `${step.message}\u00A0`);
		}
		pendingFocus.current = step.focus;
	}

	function onCardKeyDown(event: KeyboardEvent<HTMLElement>, card: BoardCard<T>, column: number, index: number) {
		// A key pressed on a button or a field inside the card belongs to that control.
		if (card.disabled || event.target !== event.currentTarget) return;
		const state = liveMove.current;
		let step: KeyboardStep | null = null;
		if (!state) {
			if (event.key === ' ' || event.key === 'Enter') step = grabCard(columns, card, column, index, getTranslation);
		} else if (state.card === card) {
			step = keyboardStep(columns, state, event.key, undefined, getTranslation);
		}
		if (!step) return;
		event.preventDefault();
		applyKeyboardStep(step);
	}

	function onScroll(event: UIEvent<HTMLElement>, index: number) {
		if (!isScrolledToEnd(event.target as HTMLElement)) return;
		const column = board?.columns?.[index];
		if (column) onReachedEnd?.({ index, data: column });
	}

	/** Classes of an element that is being dragged. */
	const draggingClass = (block: string, dragged: boolean) => dragged && `${block}--dragging-${dragBehavior}`;

	const columnSlot = (index: number) =>
		showsColumnSlot(index) && (
			<div key="slot" className="hub-board__column-placeholder">
				{renderColumnPlaceholder?.({ column: draggedColumn! })}
			</div>
		);

	const cardSlot = (column: BoardColumn<T>, columnIndex: number, cardIndex: number) =>
		showsCardSlot(columnIndex, cardIndex) && (
			<div className="hub-board__card-placeholder">{renderCardPlaceholder?.({ card: draggedCard!, column })}</div>
		);

	function cardElement(column: BoardColumn<T>, columnIndex: number, card: BoardCard<T>, index: number): ReactElement {
		return (
			<Fragment key={keyOf(card)}>
				{cardSlot(column, columnIndex, index)}
				<div
					className={hubClassNames(
						'hub-board__card',
						'hub-glass-surface',
						card.disabled && 'hub-board__card--disabled',
						move?.card === card && 'hub-board__card--grabbed',
						draggingClass('hub-board__card', draggedCard === card),
						classesOf(card.classlist)
					)}
					style={styleOf(card.style)}
					role="listitem"
					draggable={!card.disabled && !column.cardSortingDisabled}
					tabIndex={card.disabled ? undefined : 0}
					aria-describedby={card.disabled ? undefined : hintId}
					data-card-index={index}
					onDragStart={(event) => onCardDragStart(event, card, columnIndex, index)}
					onDragEnd={onCardDragEnd}
					onClick={() => onCardClick?.(card)}
					onKeyDown={(event) => onCardKeyDown(event, card, columnIndex, index)}
					onMouseDown={card.disabled ? (event) => event.stopPropagation() : undefined}
				>
					<div className="hub-board__card-body">
						{renderCard ? (
							renderCard({ item: card, column })
						) : (
							<>
								{/* Not a heading: cards are list items already. The tag stays for the page styles. */}
								<h6 className="hub-board__card-title" role="presentation">
									{card.title}
								</h6>
								<p className="hub-board__card-subtitle">{card.description}</p>
							</>
						)}
					</div>
				</div>
			</Fragment>
		);
	}

	function columnElement(column: BoardColumn<T>, index: number): ReactElement {
		const empty = !column.cards.length && !!renderColumnEmpty;
		return (
			// A column without id must not take the key of the one whose id is its position.
			<Fragment key={column.id ?? `at-${index}`}>
				{columnSlot(index)}
				<div
					className={hubClassNames(
						'hub-board__column-container',
						column.disabled && 'hub-board__column-container--disabled',
						draggingClass('hub-board__column-container', draggedColumn === column)
					)}
					role="listitem"
					draggable={!columnSortingDisabled && !column.disabled}
					data-column-index={index}
					onDragStart={(event) => onColumnDragStart(event, column, index)}
					onDragEnd={onColumnDragEnd}
				>
					<div
						className={hubClassNames('hub-board__column', 'hub-glass-surface', classesOf(column.classlist))}
						style={styleOf(column.style)}
						role="group"
						id={groupId(index, column)}
						aria-label={column.title}
					>
						<div className="hub-board__column-header">
							{renderColumnHeader ? (
								renderColumnHeader({ column })
							) : (
								<div className="d-flex flex-column">
									<h5 className="hub-board__column-header-title" aria-level={level}>
										{column.title}
									</h5>
									{/* A description, often empty: it must not be announced as a heading. */}
									<h6 className="hub-board__column-header-subtitle" role="presentation">
										{column.description}
									</h6>
								</div>
							)}
						</div>
						{/* The empty content is arbitrary, which a list may not contain. */}
						<div
							className={hubClassNames(
								'hub-board__column-body',
								hovered === index && 'hub-board__column-body--drag-over'
							)}
							role={empty ? undefined : 'list'}
							onScroll={(event) => onScroll(event, index)}
							onDragOver={(event) => onCardDragOver(event, column, index)}
							onDragLeave={(event) => onCardDragLeave(event, index)}
							onDrop={(event) => onCardDrop(event, column, index)}
						>
							{empty && <div className="hub-board__column-empty">{renderColumnEmpty!({ column })}</div>}
							{column.cards.map((card, cardIndex) => cardElement(column, index, card, cardIndex))}
							{cardSlot(column, index, column.cards.length)}
						</div>
						{renderColumnDrop && showsDropLayer(index) && (
							<div className="hub-board__column-drop" aria-hidden="true">
								{renderColumnDrop({ column, card: draggedCard! })}
							</div>
						)}
						{renderColumnFooter && <div className="hub-board__column-footer">{renderColumnFooter({ column })}</div>}
					</div>
				</div>
			</Fragment>
		);
	}

	const accent = resolveHubAccent(variant);

	return (
		<HubHost
			as="hub-board"
			role="region"
			aria-label={boardLabel}
			data-variant={variant}
			{...rest}
			ref={host}
			className={hubClassNames('hub-board', className)}
			style={accent ? ({ '--hub-board-accent': accent, ...style } as CSSProperties) : style}
		>
			{columns.length > 0 && (
				<div className="hub-board__drop-list" onDragOver={onBoardDragOver} onDrop={onBoardDrop}>
					<div className="hub-board__columns" role="list">
						{columns.map(columnElement)}
						{columnSlot(columns.length)}
					</div>
				</div>
			)}
			<span className="hub-board__visually-hidden" id={hintId}>
				{boardText(getTranslation, 'keyboardHint')}
			</span>
			<div className="hub-board__visually-hidden" aria-live="polite" aria-atomic="true">
				{announcement}
			</div>
			<div ref={previewContainer} className="hub-board__drag-preview-container" aria-hidden="true" />
		</HubHost>
	);
}

/**
 * Kanban board: columns of cards that move by drag and drop or by keyboard. The `ref` gives a
 * {@link HubBoardHandle}.
 */
export const HubBoard = forwardRef(HubBoardInner) as <T = any>(
	props: HubBoardProps<T> & { ref?: Ref<HubBoardHandle<T>> }
) => ReactElement;
