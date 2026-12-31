import { NgClass, NgTemplateOutlet } from '@angular/common';
import {
	ChangeDetectionStrategy,
	Component,
	ElementRef,
	Signal,
	TemplateRef,
	computed,
	contentChild,
	effect,
	inject,
	input,
	linkedSignal,
	output,
	signal,
	viewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HUB_BOARD_CONFIG, HubBoardHeadingLevel } from '../../board-config';
import { HubBoardColumnDropDirective } from '../../directives/board-column-drop.directive';
import { HubBoardColumnEmptyDirective } from '../../directives/board-column-empty.directive';
import { HubBoardColumnFooterDirective } from '../../directives/board-column-footer.directive';
import { HubBoardColumnHeaderDirective } from '../../directives/board-column-header.directive';
import { HubCardDragPreviewDirective } from '../../directives/card-drag-preview.directive';
import { HubCardPlaceholderDirective } from '../../directives/card-placeholder.directive';
import { HubCardTemplateDirective } from '../../directives/card-template.directive';
import { HubColumnDragPreviewDirective } from '../../directives/column-drag-preview.directive';
import { HubColumnPlaceholderDirective } from '../../directives/column-placeholder.directive';
import { Board } from '../../models/board';
import { BoardCard } from '../../models/board-card';
import { BoardColumn } from '../../models/board-column';
import { createNativeDragImage, HubTranslationService, resolveHubAccent } from 'ng-hub-ui-utils';
import { BoardDragItem, CardDragDropEvent, ColumnDragDropEvent } from '../../models/drag-drop-event';
import { ReachedEndEvent } from '../../models/reached-end-event';
import {
	DragBehavior,
	DragState,
	KeyboardMoveState,
	KeyboardStep,
	acceptsCard,
	boardText,
	cardDropIndex,
	columnDropIndex,
	columnKey,
	dropCard,
	dropColumn,
	grabCard,
	isScrolledToEnd,
	keyboardStep
} from './board.logic';

/**
 * Monotonic counter used to derive unique, SSR-safe ids per board instance.
 */
let nextHubBoardInstanceId = 0;

export type { DragBehavior };

/**
 * Standalone Kanban-style board component that provides column-based drag-and-drop,
 * custom templates and infinite-scroll detection.
 *
 * @publicApi
 */
@Component({
	selector: 'hub-board, hub-ui-board',
	templateUrl: './board.component.html',
	styleUrl: './board.component.scss',
	imports: [NgClass, NgTemplateOutlet],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'hub-board',
		role: 'region',
		'[attr.aria-label]': 'boardLabel()',
		'[attr.data-variant]': 'variant() ?? null',
		'[style.--hub-board-accent]': 'groupAccent()'
	}
})
export class HubBoardComponent {
	/**
	 * Reference to the host element, used to relocate keyboard focus after
	 * Angular re-renders a moved card.
	 */
	private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

	/** Labels of the application, when it provides `HubTranslationService`. */
	private readonly translationSvc = inject(HubTranslationService, { optional: true });

	/** Counts the changes of those labels, so the hint in the view follows the language. */
	private readonly translationsVersion = signal(0);

	private readonly translate = (key: string) => this.translationSvc?.getTranslation(key);

	private readonly translationsSubscription = this.translationSvc?.translationObserver
		.pipe(takeUntilDestroyed())
		.subscribe(() => this.translationsVersion.update((version) => version + 1));

	/** The element every focusable card is described by. */
	private readonly keyboardHint = viewChild<ElementRef<HTMLElement>>('keyboardHint');

	/** Written here and not bound in the template, which could only read a member of the public surface. */
	private readonly keyboardHintText = effect(() => {
		this.translationsVersion();
		const hint = this.keyboardHint();
		if (hint) {
			hint.nativeElement.textContent = boardText(this.translate, 'keyboardHint');
		}
	});

	/**
	 * Reactive input containing the full board definition (columns and cards).
	 */
	readonly board = input<Board>();

	/**
	 * Accessible label exposed on the board container through `aria-label`.
	 * It names the host landmark, so a screen-reader user can reach the board
	 * without the consumer having to add a heading of their own.
	 * Defaults to `'Board'`.
	 */
	readonly boardLabel = input<string>('Board');

	/**
	 * Heading level announced for the column titles of the default header. Set it to one more
	 * than the heading the board sits under. It only changes what assistive technology reads,
	 * never how the titles look. A custom header brings its own heading and ignores it.
	 * Defaults to `provideHubBoard()`, itself 2.
	 */
	readonly headingLevel = input<HubBoardHeadingLevel>(inject(HUB_BOARD_CONFIG).headingLevel);

	/**
	 * Unique, SSR-safe id prefix for this board instance. Used to build stable
	 * element ids (column groups, keyboard hint) that never collide when several
	 * boards coexist on the same page.
	 */
	readonly boardInstanceId = `hub-board-${nextHubBoardInstanceId++}`;

	/**
	 * Id of the visually hidden keyboard usage hint referenced by every
	 * focusable card through `aria-describedby`.
	 */
	readonly keyboardHintId = `${this.boardInstanceId}-keyboard-hint`;

	/**
	 * Semantic accent applied to the drag/drop placeholder. The built-in values
	 * (`primary` / `success` / `danger` / `warning` / `info`) render with the
	 * design-system tints; any other string is also accepted — the board reads
	 * `--hub-sys-color-<variant>` from the host application, so a custom accent
	 * palette interconnects with no changes to this library. Defaults to `primary`.
	 */
	readonly variant = input<'primary' | 'success' | 'danger' | 'warning' | 'info' | (string & {}) | undefined>(undefined);

	/**
	 * Inline accent fed to the board styles through the single `--hub-board-accent`
	 * slot. A bareword — a built-in variant, a registered accent or a CSS named
	 * colour — resolves to `var(--hub-sys-color-<variant>, <variant>)`, so the
	 * design-system token drives the colour when present and the raw word is the
	 * fallback. A literal `#hex` / `rgb()` / `oklch()` / `var()` is passed through
	 * unchanged. Returns `null` when no variant is set, keeping the `primary` default.
	 */
	readonly groupAccent = computed(() => resolveHubAccent(this.variant()));

	/**
	 * Internal signal to track column updates and force re-renders.
	 */
	private readonly _columnsVersion = signal(0);

	/**
	 * Derived list of board columns exposed as a signal to the template.
	 * Depends on both the board input and internal version counter to ensure
	 * re-renders after in-place array mutations.
	 */
	columns: Signal<Array<BoardColumn>> = computed(() => {
		// Subscribe to version changes to force re-computation after mutations
		this._columnsVersion();
		return this.board()?.columns ?? [];
	});

	/**
	 * When true, column reordering via drag-and-drop is disabled.
	 */
	readonly columnSortingDisabled = input<boolean>(false);

	/**
	 * Controls how dragged elements behave visually during drag operations.
	 * - 'ghost': Element becomes semi-transparent (50% opacity) but remains visible
	 * - 'hide': Element is hidden but still occupies its space
	 * - 'collapse': Element is completely hidden and its space is collapsed (default)
	 */
	readonly dragBehavior = input<DragBehavior>('collapse');

	/**
	 * Custom card template supplied via the `cardTpt` structural directive.
	 */
	readonly cardTpt = contentChild(HubCardTemplateDirective, {
		read: TemplateRef<unknown>
	});

	/**
	 * Custom column header template supplied via the `columnHeaderTpt` structural directive.
	 */
	readonly columnHeaderTpt = contentChild(HubBoardColumnHeaderDirective, {
		read: TemplateRef<unknown>
	});

	/**
	 * Custom column footer template supplied via the `columnFooterTpt` structural directive.
	 */
	readonly columnFooterTpt = contentChild(HubBoardColumnFooterDirective, {
		read: TemplateRef<unknown>
	});

	/**
	 * Custom empty-column template supplied via the `columnEmptyTpt` structural directive.
	 * Shown inside the body of a column that has no cards; the template receives `column` as context.
	 */
	readonly columnEmptyTpt = contentChild(HubBoardColumnEmptyDirective, {
		read: TemplateRef<unknown>
	});

	/**
	 * Custom drop-target template supplied via the `columnDropTpt` structural directive.
	 * Drawn over a column while a card it accepts is dragged over it; the template receives
	 * `column` (the target) and `card` (the dragged card) as context.
	 */
	readonly columnDropTpt = contentChild(HubBoardColumnDropDirective, {
		read: TemplateRef<unknown>
	});

	/**
	 * Custom card placeholder template supplied via the `cardPlaceholder` structural directive.
	 * Used to customize the appearance of the drop zone when dragging cards.
	 */
	readonly cardPlaceholderTpt = contentChild(HubCardPlaceholderDirective, {
		read: TemplateRef<unknown>
	});

	/**
	 * Custom column placeholder template supplied via the `columnPlaceholder` structural directive.
	 * Used to customize the appearance of the drop zone when dragging columns.
	 */
	readonly columnPlaceholderTpt = contentChild(HubColumnPlaceholderDirective, {
		read: TemplateRef<unknown>
	});

	/**
	 * Custom card drag preview template supplied via the `cardDragPreview` structural directive.
	 * Used to customize the visual element that follows the cursor when dragging cards.
	 * The template receives `card` (the dragged card) and `column` (the source column) as context.
	 */
	readonly cardDragPreviewTpt = contentChild(HubCardDragPreviewDirective, {
		read: TemplateRef<unknown>
	});

	/**
	 * Custom column drag preview template supplied via the `columnDragPreview` structural directive.
	 * Used to customize the visual element that follows the cursor when dragging columns.
	 * The template receives `column` (the dragged column) as context.
	 */
	readonly columnDragPreviewTpt = contentChild(HubColumnDragPreviewDirective, {
		read: TemplateRef<unknown>
	});

	/**
	 * Reference to the hidden container where drag preview elements are rendered.
	 */
	readonly dragPreviewContainer = viewChild<ElementRef<HTMLElement>>('dragPreviewContainer');

	/**
	 * Disposer for the currently active custom drag preview, or `null`.
	 */
	private dragPreviewDestroy: (() => void) | null = null;

	/**
	 * Emits each time a card is clicked within the board.
	 */
	readonly onCardClick = output<BoardCard>();

	/**
	 * Emits when a card has been repositioned, either within the same column or into another column.
	 */
	readonly onCardMoved = output<CardDragDropEvent<any>>();

	/**
	 * Emits when columns are reordered through drag-and-drop.
	 */
	readonly onColumnMoved = output<ColumnDragDropEvent<any>>();

	/**
	 * Emits when a column body is scrolled to its end, enabling infinite-scroll behaviour.
	 */
	readonly reachedEnd = output<ReachedEndEvent>();

	/**
	 * Internal drag state tracking.
	 */
	readonly dragState = signal<DragState | null>(null);

	/**
	 * Signal for tracking the currently hovered column index during card drag.
	 */
	readonly hoveredColumnIndex = signal<number | null>(null);

	/**
	 * Signal for tracking the drop indicator position within a column.
	 */
	readonly dropIndicatorIndex = signal<number | null>(null);

	/**
	 * Signal for tracking the column drop indicator position.
	 */
	readonly columnDropIndicatorIndex = signal<number | null>(null);

	/**
	 * Signal tracking the in-progress keyboard move of a card, or `null` when
	 * no card is grabbed. Another board lets go of the card, which belongs to the previous one.
	 */
	readonly keyboardMoveState = linkedSignal<Board | undefined, KeyboardMoveState | null>({
		source: this.board,
		computation: () => null
	});

	/**
	 * Message rendered inside the visually hidden `aria-live` region so screen
	 * readers announce keyboard grab, move, drop and cancel actions.
	 */
	readonly announcement = signal<string>('');

	/**
	 * Alternation flag used by {@link announce} so consecutive identical
	 * messages still trigger a live-region announcement.
	 */
	private announcementToggle = false;

	/**
	 * Default predicate that allows any card to be dropped into any column.
	 *
	 * @returns Always `true`, indicating that drop operations are permitted.
	 */
	defaultEnterPredicateFn = () => true;

	/**
	 * Returns the card currently being dragged, if any.
	 *
	 * @returns The dragged card or null if no card is being dragged.
	 */
	get draggedCard(): BoardCard | null {
		const state = this.dragState();
		return state?.type === 'card' ? (state.item as BoardCard) : null;
	}

	/**
	 * Returns the column currently being dragged, if any.
	 *
	 * @returns The dragged column or null if no column is being dragged.
	 */
	get draggedColumn(): BoardColumn | null {
		const state = this.dragState();
		return state?.type === 'column' ? (state.item as BoardColumn) : null;
	}

	/**
	 * Emits the clicked card through {@link onCardClick}.
	 *
	 * @param item - The card that triggered the click event.
	 */
	cardClick(item: BoardCard) {
		this.onCardClick.emit(item);
	}

	/**
	 * Track function for columns to ensure proper re-rendering.
	 * Uses column id if available, otherwise falls back to index.
	 *
	 * @param index - The index of the column.
	 * @param column - The column object.
	 * @returns A unique identifier for the column.
	 */
	trackColumnById(index: number, column: BoardColumn): string | number {
		return columnKey(index, column);
	}

	/**
	 * Builds the stable DOM id of a column group. Uses the column id when
	 * available (falling back to its index) prefixed by the board instance id.
	 *
	 * @param index - The index of the column.
	 * @param column - The column object.
	 * @returns A stable, board-scoped element id for the column group.
	 */
	columnGroupId(index: number, column: BoardColumn): string {
		return `${this.boardInstanceId}-column-${this.trackColumnById(index, column)}`;
	}

	/**
	 * Checks if the given card is currently grabbed for a keyboard move.
	 *
	 * @param card - The card to check.
	 * @returns Whether the card is grabbed.
	 */
	isCardGrabbed(card: BoardCard): boolean {
		return this.keyboardMoveState()?.card === card;
	}

	/**
	 * Checks if the given column is currently being dragged.
	 *
	 * @param column - The column to check.
	 * @returns Whether the column is being dragged.
	 */
	isDraggingColumn(column: BoardColumn): boolean {
		const state = this.dragState();
		return state?.type === 'column' && state.item === column;
	}

	/**
	 * Checks if the given card is currently being dragged.
	 *
	 * @param card - The card to check.
	 * @returns Whether the card is being dragged.
	 */
	isDraggingCard(card: BoardCard): boolean {
		const state = this.dragState();
		return state?.type === 'card' && state.item === card;
	}

	/**
	 * Handles the drag start event for columns.
	 *
	 * @param event - The native drag event.
	 * @param column - The column being dragged.
	 * @param columnIndex - The index of the column in the board.
	 */
	onColumnDragStart(event: DragEvent, column: BoardColumn, columnIndex: number): void {
		if (this.columnSortingDisabled() || column.disabled) {
			event.preventDefault();
			return;
		}

		const element = event.currentTarget as HTMLElement;

		if (event.dataTransfer) {
			event.dataTransfer.effectAllowed = 'move';
			event.dataTransfer.setData('text/plain', `column:${columnIndex}`);

			// Use custom drag preview if template is provided
			const previewTemplate = this.columnDragPreviewTpt();
			if (previewTemplate) {
				const previewElement = this.createDragPreview(previewTemplate, { column });
				if (previewElement) {
					event.dataTransfer.setDragImage(previewElement, 0, 0);
				}
			}
		}

		// Set drag state after a micro-delay to allow the browser to capture the drag image
		// before we hide the element
		requestAnimationFrame(() => {
			this.dragState.set({
				type: 'column',
				sourceColumnIndex: columnIndex,
				item: column,
				element
			});
		});
	}

	/**
	 * Handles the drag end event for columns.
	 *
	 * @param _event - The native drag event (unused).
	 */
	onColumnDragEnd(_event: DragEvent): void {
		this.destroyDragPreview();
		this.columnDropIndicatorIndex.set(null);
		this.dragState.set(null);
	}

	/**
	 * Handles the drag over event for the board container.
	 * Calculates the drop position based on mouse position relative to columns.
	 *
	 * @param event - The native drag event.
	 */
	onBoardDragOver(event: DragEvent): void {
		const state = this.dragState();
		if (!state || state.type !== 'column') {
			return;
		}

		event.preventDefault();
		if (event.dataTransfer) {
			event.dataTransfer.dropEffect = 'move';
		}

		// Find which column we're over based on mouse position
		const boardElement = event.currentTarget as HTMLElement;
		const columnElements = boardElement.querySelectorAll('.hub-board__column-container');
		const dropIndex = columnDropIndex(columnElements, event.clientX, this.columns().length);

		this.columnDropIndicatorIndex.set(dropIndex);
	}

	/**
	 * Handles the drop event for the board container (column reordering).
	 *
	 * @param event - The native drag event.
	 */
	onBoardDrop(event: DragEvent): void {
		event.preventDefault();
		const state = this.dragState();

		if (!state || state.type !== 'column') {
			return;
		}

		const dropIndicator = this.columnDropIndicatorIndex();
		if (dropIndicator === null) {
			// No valid drop position - reset state
			this.columnDropIndicatorIndex.set(null);
			this.dragState.set(null);
			return;
		}

		const dropEvent = dropColumn(this.columns(), state, dropIndicator);
		if (dropEvent) {
			// Force re-render by incrementing the version counter
			this._columnsVersion.update((v) => v + 1);
			this.onColumnMoved.emit(dropEvent);
		}

		this.columnDropIndicatorIndex.set(null);
		this.dragState.set(null);
	}

	/**
	 * Handles the drag start event for cards.
	 *
	 * @param event - The native drag event.
	 * @param card - The card being dragged.
	 * @param columnIndex - The index of the column containing the card.
	 * @param cardIndex - The index of the card within the column.
	 */
	onCardDragStart(event: DragEvent, card: BoardCard, columnIndex: number, cardIndex: number): void {
		if (card.disabled) {
			event.preventDefault();
			return;
		}

		event.stopPropagation();

		const element = event.currentTarget as HTMLElement;
		const sourceColumn = this.columns()[columnIndex];

		if (event.dataTransfer) {
			event.dataTransfer.effectAllowed = 'move';
			event.dataTransfer.setData('text/plain', `card:${columnIndex}:${cardIndex}`);

			// Use custom drag preview if template is provided
			const previewTemplate = this.cardDragPreviewTpt();
			if (previewTemplate) {
				const previewElement = this.createDragPreview(previewTemplate, { card, column: sourceColumn });
				if (previewElement) {
					event.dataTransfer.setDragImage(previewElement, 0, 0);
				}
			}
		}

		// Set drag state after a micro-delay to allow the browser to capture the drag image
		// before we hide the element
		requestAnimationFrame(() => {
			this.dragState.set({
				type: 'card',
				sourceColumnIndex: columnIndex,
				sourceCardIndex: cardIndex,
				item: card,
				element
			});
		});
	}

	/**
	 * Handles the drag end event for cards.
	 *
	 * @param _event - The native drag event (unused).
	 */
	onCardDragEnd(_event: DragEvent): void {
		this.destroyDragPreview();
		this.hoveredColumnIndex.set(null);
		this.dropIndicatorIndex.set(null);
		this.dragState.set(null);
	}

	/**
	 * Handles the drag over event for column bodies (card drop zones).
	 *
	 * @param event - The native drag event.
	 * @param column - The column being dragged over.
	 * @param columnIndex - The index of the column.
	 */
	onCardDragOver(event: DragEvent, column: BoardColumn, columnIndex: number): void {
		const state = this.dragState();
		if (!state || state.type !== 'card') {
			return;
		}

		// Check if the column accepts this card via predicate
		const dragItem: BoardDragItem<BoardCard> = { data: state.item as BoardCard, element: state.element };
		if (!acceptsCard(column, dragItem, this.defaultEnterPredicateFn)) {
			return;
		}

		event.preventDefault();
		event.stopPropagation();

		if (event.dataTransfer) {
			event.dataTransfer.dropEffect = 'move';
		}

		this.hoveredColumnIndex.set(columnIndex);

		// Calculate drop position based on mouse Y position
		const containerElement = event.currentTarget as HTMLElement;
		const cards = containerElement.querySelectorAll('.hub-board__card');
		const dropIndex = cardDropIndex(cards, event.clientY, column.cards.length);

		this.dropIndicatorIndex.set(dropIndex);
	}

	/**
	 * Handles the drag leave event for column bodies.
	 *
	 * @param event - The native drag event.
	 * @param columnIndex - The index of the column being left.
	 */
	onCardDragLeave(event: DragEvent, columnIndex: number): void {
		const relatedTarget = event.relatedTarget as HTMLElement | null;
		const currentTarget = event.currentTarget as HTMLElement;

		// Only clear if we're actually leaving the container (not entering a child)
		if (!relatedTarget || !currentTarget.contains(relatedTarget)) {
			if (this.hoveredColumnIndex() === columnIndex) {
				this.hoveredColumnIndex.set(null);
				this.dropIndicatorIndex.set(null);
			}
		}
	}

	/**
	 * Handles the drop event for cards.
	 *
	 * @param event - The native drag event.
	 * @param column - The target column.
	 * @param columnIndex - The index of the target column.
	 */
	onCardDrop(event: DragEvent, column: BoardColumn, columnIndex: number): void {
		const state = this.dragState();
		// A dragged column goes on to the board, which is what moves it.
		if (!state || state.type !== 'card' || state.sourceCardIndex === undefined) {
			return;
		}

		event.preventDefault();
		event.stopPropagation();

		const dropEvent = dropCard(this.columns(), state, column, columnIndex, this.dropIndicatorIndex());

		// Force re-render by incrementing the version counter
		this._columnsVersion.update((v) => v + 1);

		this.onCardMoved.emit(dropEvent);

		// A card that changed column is painted anew, and the old element never gets its `dragend`.
		this.destroyDragPreview();
		this.hoveredColumnIndex.set(null);
		this.dropIndicatorIndex.set(null);
		this.dragState.set(null);
	}

	/**
	 * Handles keyboard interaction on a card, implementing the keyboard
	 * reordering model:
	 *
	 * - `Space` / `Enter` on a focused card grabs it (or drops it when already
	 *   grabbed, committing the move through the same event path as a pointer
	 *   drop).
	 * - While grabbed, `ArrowUp` / `ArrowDown` move the card within its column
	 *   and `ArrowLeft` / `ArrowRight` move it to the adjacent column,
	 *   respecting the same acceptance rules as the drag path (column
	 *   `predicate` and `cardSortingDisabled`).
	 * - `Escape` cancels the move and restores the original position.
	 *
	 * @param event - The native keyboard event.
	 * @param card - The card that received the key press.
	 * @param columnIndex - The index of the column containing the card.
	 * @param cardIndex - The index of the card within the column.
	 */
	onCardKeydown(event: KeyboardEvent, card: BoardCard, columnIndex: number, cardIndex: number): void {
		// A key pressed on a button or a field inside the card belongs to that control.
		if (card.disabled || event.target !== event.currentTarget) {
			return;
		}

		const state = this.keyboardMoveState();

		let step: KeyboardStep | null = null;
		if (!state) {
			if (event.key === ' ' || event.key === 'Enter') {
				step = grabCard(this.columns(), card, columnIndex, cardIndex, this.translate);
			}
		} else if (state.card === card) {
			// Only the grabbed card reacts while a keyboard move is in progress.
			step = keyboardStep(this.columns(), state, event.key, this.defaultEnterPredicateFn, this.translate);
		}

		if (step) {
			event.preventDefault();
			this.applyKeyboardStep(step);
		}
	}

	/**
	 * Takes what a key did to a keyboard move into the view.
	 *
	 * @param step - What changed, what to announce and report, and where the focus goes.
	 */
	private applyKeyboardStep(step: KeyboardStep): void {
		if (step.moved) {
			this._columnsVersion.update((v) => v + 1);
		}
		this.keyboardMoveState.set(step.state);
		if (step.event) {
			this.onCardMoved.emit(step.event);
		}
		if (step.message) {
			this.announce(step.message);
		}
		if (step.focus) {
			this.focusCard(step.focus.columnIndex, step.focus.cardIndex);
		}
	}

	/**
	 * Sets the given announcement message on the polite live region. Alternates
	 * a trailing no-break space so consecutive identical messages are still
	 * re-announced by screen readers.
	 *
	 * @param message - The message to announce.
	 */
	private announce(message: string): void {
		this.announcementToggle = !this.announcementToggle;
		this.announcement.set(this.announcementToggle ? message : `${message}\u00A0`);
	}

	/**
	 * Restores keyboard focus to the card at the given coordinates after the
	 * next render. Needed because browsers blur an element when Angular
	 * relocates it in the DOM during a keyboard move. Only ever called from
	 * keyboard handlers, so it is SSR-safe.
	 *
	 * @param columnIndex - The index of the column containing the card.
	 * @param cardIndex - The index of the card within the column.
	 */
	private focusCard(columnIndex: number, cardIndex: number): void {
		requestAnimationFrame(() => {
			const card = this.elementRef.nativeElement.querySelector<HTMLElement>(
				`[data-column-index="${columnIndex}"] .hub-board__card[data-card-index="${cardIndex}"]`
			);
			card?.focus();
		});
	}

	/**
	 * Determines if a column should show the drop indicator.
	 *
	 * @param columnIndex - The index position to check for the drop indicator.
	 * @returns Whether the drop indicator should be shown at this position.
	 */
	shouldShowColumnDropIndicator(columnIndex: number): boolean {
		const state = this.dragState();
		if (state?.type !== 'column') {
			return false;
		}
		return this.columnDropIndicatorIndex() === columnIndex;
	}

	/**
	 * Determines if a card drop indicator should be shown at a specific position.
	 *
	 * @param columnIndex - The index of the column.
	 * @param cardIndex - The index where the indicator would appear.
	 * @returns Whether the drop indicator should be shown.
	 */
	/**
	 * Determines if the `columnDropTpt` layer should cover a column. `hoveredColumnIndex` is
	 * only set by {@link onCardDragOver} after the column's predicate accepted the card, so a
	 * refusing column never gets here.
	 *
	 * @param columnIndex - The index of the column.
	 * @returns Whether a card is being dragged over this accepting column.
	 */
	shouldShowColumnDropOverlay(columnIndex: number): boolean {
		return this.dragState()?.type === 'card' && this.hoveredColumnIndex() === columnIndex;
	}

	shouldShowCardDropIndicator(columnIndex: number, cardIndex: number): boolean {
		const state = this.dragState();
		if (state?.type !== 'card') {
			return false;
		}

		return this.hoveredColumnIndex() === columnIndex && this.dropIndicatorIndex() === cardIndex;
	}

	/**
	 * Emits {@link reachedEnd} once a column body is scrolled to its bottom.
	 *
	 * @param index - Index of the scrolled column within the board.
	 * @param event - Browser scroll event originating from the column body element.
	 */
	onScroll(index: number, event: Event) {
		const el = event.target as HTMLElement | null;
		if (!el) {
			return;
		}

		if (!isScrolledToEnd(el)) {
			return;
		}

		const column = this.board()?.columns?.[index];
		if (!column) {
			return;
		}

		this.reachedEnd.emit({
			index,
			data: column
		});
	}

	/**
	 * Creates a custom drag preview element from a template and renders it in a hidden container.
	 * The element must be in the DOM for setDragImage to work properly.
	 *
	 * @param template - The template to render as the drag preview.
	 * @param context - The context to pass to the template.
	 * @returns The native HTML element to use as the drag image, or null if creation failed.
	 */
	private createDragPreview(template: TemplateRef<unknown>, context: Record<string, unknown>): HTMLElement | null {
		// Destroy any existing preview first.
		this.destroyDragPreview();

		const container = this.dragPreviewContainer();
		if (!container) {
			return null;
		}

		// Render the template into the hidden container using the shared drag-image helper.
		const image = createNativeDragImage(template, context, container.nativeElement);
		if (!image) {
			return null;
		}
		this.dragPreviewDestroy = image.destroy;
		return image.node;
	}

	/**
	 * Destroys the current drag preview view and cleans up related resources. The disposer
	 * returned by `createNativeDragImage` removes both the embedded view and the rendered
	 * nodes, so no manual container clearing is required.
	 */
	private destroyDragPreview(): void {
		this.dragPreviewDestroy?.();
		this.dragPreviewDestroy = null;
	}
}
