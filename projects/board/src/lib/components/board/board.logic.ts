import { BoardCard } from '../../models/board-card';
import { BoardColumn } from '../../models/board-column';
import { moveItemInArray, transferArrayItem } from '../../models/array-helpers';
import { BoardDragItem, CardDragDropEvent, ColumnDragDropEvent } from '../../models/drag-drop-event';

/**
 * Defines how the dragged element behaves visually during drag operations.
 * - 'ghost': Element becomes semi-transparent but remains visible and occupies space
 * - 'hide': Element is hidden but still occupies space (invisible placeholder)
 * - 'collapse': Element is completely hidden and its space is collapsed
 * @publicApi
 */
export type DragBehavior = 'ghost' | 'hide' | 'collapse';

/** What is being dragged with the pointer. */
export interface DragState {
	type: 'column' | 'card';
	sourceColumnIndex: number;
	sourceCardIndex?: number;
	item: BoardColumn | BoardCard;
	element?: HTMLElement;
}

/**
 * An in-progress keyboard move of a card. Captured when the card is grabbed and
 * updated on every arrow-key move, so the original position can be restored.
 */
export interface KeyboardMoveState {
	/** The card currently grabbed for a keyboard move. */
	card: BoardCard;
	/** Column index the card occupied when it was grabbed. */
	sourceColumnIndex: number;
	/** Card index the card occupied when it was grabbed. */
	sourceCardIndex: number;
	/** Column index the card currently occupies. */
	currentColumnIndex: number;
	/** Card index the card currently occupies. */
	currentCardIndex: number;
}

/** What one key press does to a keyboard move. */
export interface KeyboardStep {
	/** The move after the key, or `null` once it is dropped or cancelled. */
	state: KeyboardMoveState | null;
	/** Whether the cards of some column changed places. */
	moved?: boolean;
	/** Text for the live region. */
	message?: string;
	/** The card that has to take the focus once it is painted. */
	focus?: { columnIndex: number; cardIndex: number };
	/** The move to report to the application. */
	event?: CardDragDropEvent;
}

/**
 * What a board says to screen readers: the key of each sentence in the translations of the
 * application, and the English it uses when there is none.
 */
const TEXTS = {
	keyboardHint: [
		'HUBUI.BOARD.KEYBOARD_HINT',
		'Press Space or Enter to grab the card, use the arrow keys to move it, Space or Enter to drop it, Escape to cancel the move.'
	],
	grabbed: [
		'HUBUI.BOARD.GRABBED',
		'Card "{{card}}" grabbed. Position {{position}} of {{total}} in "{{column}}". Use the arrow keys to move, Space or Enter to drop, Escape to cancel.'
	],
	moved: ['HUBUI.BOARD.MOVED', 'Card "{{card}}" moved to "{{column}}", position {{position}} of {{total}}.'],
	refused: ['HUBUI.BOARD.REFUSED', 'Card "{{card}}" cannot be moved to "{{column}}".'],
	dropped: ['HUBUI.BOARD.DROPPED', 'Card "{{card}}" dropped in "{{column}}", position {{position}} of {{total}}.'],
	cancelled: ['HUBUI.BOARD.CANCELLED', 'Move cancelled. Card "{{card}}" returned to its original position.']
} as const;

/** Reads a label of the application by its key. */
export type BoardTranslate = (key: string) => unknown;

/** One sentence of the board, with its `{{name}}` placeholders filled. */
export function boardText(
	translate: BoardTranslate | undefined,
	name: keyof typeof TEXTS,
	values: Record<string, unknown> = {}
): string {
	const [key, english] = TEXTS[name];
	const own = translate?.(key);
	const text = typeof own === 'string' && own ? own : english;
	return text.replace(/{{\s?(\w+)\s?}}/g, (placeholder, value: string) => String(values[value] ?? placeholder));
}

/** Fractional scroll values differ between browsers, so the end is reached one pixel early. */
const SCROLL_DETECTION_PADDING = 1;

/** Tells whether a column body is scrolled to its bottom. */
export function isScrolledToEnd(element: HTMLElement): boolean {
	return element.scrollTop + element.clientHeight >= element.scrollHeight - SCROLL_DETECTION_PADDING;
}

/** Tells a column apart from the others: by its id, or by its position when it has none. */
export function columnKey(index: number, column: BoardColumn): string | number {
	return (column as any).id ?? index;
}

/** Applies the acceptance rules of a column: its `predicate` and `cardSortingDisabled`. */
export function acceptsCard(column: BoardColumn, item: BoardDragItem<BoardCard>, fallback = () => true): boolean {
	const predicate = column.predicate ?? fallback;
	return predicate(item) && !column.cardSortingDisabled;
}

/** Position among the columns that a column dragged to `pointerX` would take. */
export function columnDropIndex(columns: ArrayLike<Element>, pointerX: number, end: number): number {
	for (let i = 0; i < columns.length; i++) {
		const rect = columns[i].getBoundingClientRect();
		if (pointerX < rect.left + rect.width / 2) {
			return i;
		}
		if (pointerX < rect.right) {
			return i + 1;
		}
	}
	return end;
}

/** Position among the cards of a column that a card dragged to `pointerY` would take. */
export function cardDropIndex(cards: ArrayLike<Element>, pointerY: number, end: number): number {
	for (let i = 0; i < cards.length; i++) {
		const rect = cards[i].getBoundingClientRect();
		if (pointerY < rect.top + rect.height / 2) {
			return i;
		}
	}
	return end;
}

/**
 * Moves a dragged column to the indicated position.
 *
 * @returns The event to report, or `null` when the column stays where it was.
 */
export function dropColumn(columns: BoardColumn[], drag: DragState, indicator: number): ColumnDragDropEvent | null {
	const previousIndex = drag.sourceColumnIndex;
	// The source is removed first, so every position after it moves one back.
	const currentIndex = indicator > previousIndex ? indicator - 1 : indicator;
	if (previousIndex === currentIndex) {
		return null;
	}
	moveItemInArray(columns, previousIndex, currentIndex);
	return {
		previousIndex,
		currentIndex,
		container: { data: columns },
		previousContainer: { data: columns },
		item: { data: drag.item as BoardColumn },
		isPointerOverContainer: true
	};
}

/** The event of a card move, the same for a pointer drop and for the keyboard. */
function cardMoved(
	source: BoardColumn,
	target: BoardColumn,
	card: BoardCard,
	previousIndex: number,
	currentIndex: number
): CardDragDropEvent {
	return {
		previousIndex,
		currentIndex,
		container: { data: target },
		previousContainer: { data: source },
		item: { data: card },
		isPointerOverContainer: true
	};
}

/**
 * Moves a dragged card into a column.
 *
 * @param indicator Position the placeholder shows, or `null` to add the card at the end.
 */
export function dropCard(
	columns: BoardColumn[],
	drag: DragState,
	target: BoardColumn,
	targetColumnIndex: number,
	indicator: number | null
): CardDragDropEvent {
	const source = columns[drag.sourceColumnIndex];
	const previousIndex = drag.sourceCardIndex!;
	const sameColumn = drag.sourceColumnIndex === targetColumnIndex;
	let currentIndex = indicator ?? target.cards.length;
	if (sameColumn && previousIndex < currentIndex) {
		currentIndex--;
	}
	if (!sameColumn) {
		transferArrayItem(source.cards, target.cards, previousIndex, currentIndex);
	} else if (previousIndex !== currentIndex) {
		moveItemInArray(target.cards, previousIndex, currentIndex);
	}
	return cardMoved(source, target, drag.item as BoardCard, previousIndex, currentIndex);
}

/**
 * Starts a keyboard move, with the same restrictions as dragging.
 *
 * @returns The first step, or `null` when the column does not let its cards move.
 */
export function grabCard(
	columns: BoardColumn[],
	card: BoardCard,
	columnIndex: number,
	cardIndex: number,
	translate?: BoardTranslate
): KeyboardStep | null {
	const column = columns[columnIndex];
	if (!column || column.cardSortingDisabled) {
		return null;
	}
	return {
		state: {
			card,
			sourceColumnIndex: columnIndex,
			sourceCardIndex: cardIndex,
			currentColumnIndex: columnIndex,
			currentCardIndex: cardIndex
		},
		message: boardText(translate, 'grabbed', {
			card: card.title,
			column: column.title,
			position: cardIndex + 1,
			total: column.cards.length
		})
	};
}

/** Moves the grabbed card one position up or down within its column. */
function moveWithinColumn(
	columns: BoardColumn[],
	state: KeyboardMoveState,
	delta: -1 | 1,
	translate?: BoardTranslate
): KeyboardStep {
	const column = columns[state.currentColumnIndex];
	const target = state.currentCardIndex + delta;
	if (!column || target < 0 || target >= column.cards.length) {
		return { state };
	}
	moveItemInArray(column.cards, state.currentCardIndex, target);
	return {
		state: { ...state, currentCardIndex: target },
		moved: true,
		message: boardText(translate, 'moved', {
			card: state.card.title,
			column: column.title,
			position: target + 1,
			total: column.cards.length
		}),
		focus: { columnIndex: state.currentColumnIndex, cardIndex: target }
	};
}

/** Moves the grabbed card to the adjacent column, if that column accepts it. */
function moveToColumn(
	columns: BoardColumn[],
	state: KeyboardMoveState,
	delta: -1 | 1,
	fallback?: () => boolean,
	translate?: BoardTranslate
): KeyboardStep {
	const columnIndex = state.currentColumnIndex + delta;
	const column = columns[columnIndex];
	if (!column) {
		return { state };
	}
	if (!acceptsCard(column, { data: state.card }, fallback)) {
		return { state, message: boardText(translate, 'refused', { card: state.card.title, column: column.title }) };
	}
	const cardIndex = Math.min(state.currentCardIndex, column.cards.length);
	transferArrayItem(columns[state.currentColumnIndex].cards, column.cards, state.currentCardIndex, cardIndex);
	return {
		state: { ...state, currentColumnIndex: columnIndex, currentCardIndex: cardIndex },
		moved: true,
		message: boardText(translate, 'moved', {
			card: state.card.title,
			column: column.title,
			position: cardIndex + 1,
			total: column.cards.length
		}),
		focus: { columnIndex, cardIndex }
	};
}

/** Commits the move. A card left where it was is only released. */
function release(columns: BoardColumn[], state: KeyboardMoveState, translate?: BoardTranslate): KeyboardStep {
	const source = columns[state.sourceColumnIndex];
	const target = columns[state.currentColumnIndex];
	if (!source || !target) {
		return { state: null };
	}
	const changed = state.sourceColumnIndex !== state.currentColumnIndex || state.sourceCardIndex !== state.currentCardIndex;
	return {
		state: null,
		event: changed ? cardMoved(source, target, state.card, state.sourceCardIndex, state.currentCardIndex) : undefined,
		message: boardText(translate, 'dropped', {
			card: state.card.title,
			column: target.title,
			position: state.currentCardIndex + 1,
			total: target.cards.length
		})
	};
}

/** Puts the card back where it was grabbed, without reporting any move. */
function cancel(columns: BoardColumn[], state: KeyboardMoveState, translate?: BoardTranslate): KeyboardStep {
	const current = columns[state.currentColumnIndex];
	const source = columns[state.sourceColumnIndex];
	if (current && source) {
		if (state.currentColumnIndex !== state.sourceColumnIndex) {
			const position = Math.min(state.sourceCardIndex, source.cards.length);
			transferArrayItem(current.cards, source.cards, state.currentCardIndex, position);
		} else if (state.currentCardIndex !== state.sourceCardIndex) {
			moveItemInArray(current.cards, state.currentCardIndex, state.sourceCardIndex);
		}
	}
	return {
		state: null,
		moved: !!(current && source),
		message: boardText(translate, 'cancelled', { card: state.card.title }),
		focus: { columnIndex: state.sourceColumnIndex, cardIndex: state.sourceCardIndex }
	};
}

/**
 * Applies a key to the grabbed card: the arrows move it, Space or Enter drop it and Escape cancels.
 *
 * @param fallback Acceptance rule of the columns that have no `predicate`.
 * @param translate Reads the labels of the application, when there are any.
 * @returns The step, or `null` for a key the move has no use for.
 */
export function keyboardStep(
	columns: BoardColumn[],
	state: KeyboardMoveState,
	key: string,
	fallback?: () => boolean,
	translate?: BoardTranslate
): KeyboardStep | null {
	switch (key) {
		case ' ':
		case 'Enter':
			return release(columns, state, translate);
		case 'Escape':
			return cancel(columns, state, translate);
		case 'ArrowUp':
			return moveWithinColumn(columns, state, -1, translate);
		case 'ArrowDown':
			return moveWithinColumn(columns, state, 1, translate);
		case 'ArrowLeft':
			return moveToColumn(columns, state, -1, fallback, translate);
		case 'ArrowRight':
			return moveToColumn(columns, state, 1, fallback, translate);
		default:
			return null;
	}
}
