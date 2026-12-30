/** The keys of the grid: whose each one is, and what the grid does with its own. */
import { HubGridCoords, resolveGridEdge, resolveGridIntent } from 'ng-hub-ui-utils';
import { moveRow as moveInOrder } from '../../columns/column-sizing';
import { canEditOf, cellOpensOf } from './sheet-cell-view';
import { SheetPart } from './sheet-part';
import { SheetKeyEvent } from './sheet-types';

export class SheetKeyboard<TRow> extends SheetPart<TRow> {
	/** The last keyboard move: the order it was reported against, and the order it asked for. */
	private pendingMove: { readonly against: readonly string[]; readonly order: string[] } | null = null;

	onKeydown(event: SheetKeyEvent): void {
		const active = this.view.active;

		if (!active) {
			return;
		}

		// A key typed into something the host drew inside the sheet is that thing's. Read as the
		// grid's, every character would be cancelled and every arrow would move the cursor, not the caret.
		const owner = this.keyOwner(event);

		if (owner === 'editor') {
			this.sheet.editing.onSuppliedEditorKeydown(event);

			return;
		}

		if (owner === 'host') {
			return;
		}

		if (this.view.editing) {
			this.sheet.editing.catchUp(event);

			return;
		}

		if (this.view.canMoveRows && isRowMoveKey(event)) {
			event.preventDefault();
			this.moveRowBy(active, event.key === 'ArrowUp' ? -1 : 1);

			return;
		}

		if (this.view.fillHandle && !this.view.readonly && isFillDownKey(event)) {
			event.preventDefault();
			this.sheet.fill.fillDown();

			return;
		}

		// Enter belongs to the editor, so a cell that can be typed into and also opens onto something
		// takes Alt+Enter for the second, the key a spreadsheet uses to follow a cell's link.
		if (isOpenKey(event) && cellOpensOf(this.view, this.host.parts, active.row, active.col)) {
			event.preventDefault();
			this.sheet.cursor.openCell(active.row, active.col);

			return;
		}

		if (
			event.altKey &&
			!event.shiftKey &&
			!event.ctrlKey &&
			!event.metaKey &&
			event.key === 'ArrowDown' &&
			this.sheet.append.canOpenAppend(active.row, active.col)
		) {
			event.preventDefault();
			this.sheet.append.openAppend(active.row, active.col);

			return;
		}

		// The keymap reads nothing of the event beyond what a key press of the sheet has.
		const intent = resolveGridIntent(event as KeyboardEvent, {
			pageSize: this.view.pageSize,
			editable: !this.view.readonly
		});

		if (!intent) {
			return;
		}

		// Copy and cut ride the browser's own events, which carry the clipboard. Paste needs the
		// focus moved to something editable first, or the event is never dispatched at all.
		if (intent.kind === 'copy' || intent.kind === 'cut') {
			return;
		}

		if (intent.kind === 'paste') {
			this.sheet.cursor.focusSink();
			return;
		}

		event.preventDefault();

		switch (intent.kind) {
			case 'move':
				this.sheet.cursor.moveTo(this.sheet.cursor.stepFrom(active, intent.delta), intent.extend);
				break;
			case 'edge':
				this.sheet.cursor.moveTo(
					this.sheet.cursor.inShownRows(active, (at, bounds) => resolveGridEdge(at, intent.edge, bounds)),
					intent.extend
				);
				break;
			case 'edit':
				// A cell that opens onto something, with no field to write in, answers Enter with
				// that rather than with an editor it does not have. Typing a character is left
				// alone: such a cell holds no value to write over.
				if (
					!intent.seed &&
					!canEditOf(this.view, active.row, active.col) &&
					cellOpensOf(this.view, this.host.parts, active.row, active.col)
				) {
					this.sheet.cursor.openCell(active.row, active.col);
					break;
				}

				this.sheet.editing.startEdit(intent.seed);
				break;
			case 'clear': {
				// One cell empties into its editor, as in any spreadsheet, so the reader can type the
				// new value straight away. A block still goes to the host through `cleared`. A list
				// and a yes/no cell have no blank text to open onto.
				const [range, ...rest] = this.view.selection;
				const single = !rest.length && range?.top === range?.bottom && range?.left === range?.right;
				const kind = this.view.columns[active.col].kind;

				if (single && canEditOf(this.view, active.row, active.col) && kind !== 'select' && kind !== 'boolean') {
					this.sheet.editing.startEdit('');
				} else {
					this.sheet.cursor.announceCleared();
				}

				break;
			}
			case 'cancel':
				this.host.remember({ anchor: null });
				this.sheet.cursor.announceSelection();
				break;
			case 'select-all':
				this.sheet.cursor.selectRange({
					top: 0,
					bottom: this.view.bounds.rows - 1,
					left: 0,
					right: this.view.bounds.cols - 1
				});
				break;
			case 'select-row':
				this.sheet.cursor.selectRange({
					top: active.row,
					bottom: active.row,
					left: 0,
					right: this.view.bounds.cols - 1
				});
				break;
			case 'select-col':
				this.sheet.cursor.selectRange({
					top: 0,
					bottom: this.view.bounds.rows - 1,
					left: active.col,
					right: active.col
				});
				break;
			case 'undo':
				if (this.view.canUndo) {
					this.host.emit.undoRequested.emit();
				}

				break;
			case 'redo':
				if (this.view.canRedo) {
					this.host.emit.redoRequested.emit();
				}

				break;
		}
	}

	/**
	 * Whose a keystroke is: the supplied editor's, the host's (an open row, or a field the host drew
	 * in a cell), or the grid's.
	 *
	 * Asked of the element the key landed on, and only up to this sheet: a sheet drawn inside
	 * another one's open row is inside an expansion too, and must still answer its own keys.
	 */
	private keyOwner(event: SheetKeyEvent): 'grid' | 'editor' | 'host' {
		const table = event.currentTarget as HTMLElement;
		const target = event.target;

		if (!(target instanceof HTMLElement) || target === table) {
			return 'grid';
		}

		const inside = (selector: string) => {
			const found = target.closest(selector);

			return !!found && !found.contains(table);
		};

		// The open row first: a sheet inside it has supplied editors of its own, and they are not ours.
		if (inside('.hub-spreadsheet__expansion')) {
			return 'host';
		}

		if (inside('.hub-spreadsheet__custom-editor')) {
			return 'editor';
		}

		const typing = target.isContentEditable || target.matches('input, textarea, select');

		return typing && !target.matches('.hub-spreadsheet__editor, .hub-spreadsheet__check') ? 'host' : 'grid';
	}

	/**
	 * Moves the cursor's row one place up or down, as dropping its grip there would, and says so.
	 *
	 * The cursor goes with the row, so holding the keys keeps carrying the same one. It lands where
	 * the row will be once the owner applies the move, which is the same place whether the owner does
	 * it at once or after a round trip.
	 *
	 * Until the owner applies a move, the next one is worked out from the order that move asked for.
	 * A held key, or two quick presses, outrun an owner that saves before applying, and read against
	 * the old order the second step would carry the neighbour that has just stepped aside.
	 */
	private moveRowBy(active: HubGridCoords, step: -1 | 1): void {
		const from = active.row;
		const to = from + step;
		const total = this.view.bounds.rows;

		if (to < 0 || to >= total) {
			return;
		}

		const current = this.view.keys;
		const pending = this.pendingMove;
		const keys = pending && pending.against === current ? pending.order : current;
		const order = moveInOrder(keys, from, to);

		this.pendingMove = { against: current, order };
		this.host.emit.rowMoved.emit({ from, to, key: keys[from], keys: order });
		this.sheet.cursor.moveTo({ row: to, col: active.col }, false);
		this.sheet.cursor.announce(this.sheet.cursor.say('ROW_MOVED', { position: to + 1, total }));
	}
}

/** `Ctrl+D`, or `Cmd+D` on a Mac: fill down, as in every spreadsheet. */
function isFillDownKey(event: SheetKeyEvent): boolean {
	return (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'd';
}

/** `Alt+Enter` (`Option+Enter` on a Mac): open what a cell points at. */
function isOpenKey(event: SheetKeyEvent): boolean {
	return event.altKey && !event.shiftKey && !event.ctrlKey && !event.metaKey && event.key === 'Enter';
}

/** `Alt+Shift` with the up or down arrow, the keyboard's way of moving a row. */
function isRowMoveKey(event: SheetKeyEvent): boolean {
	return (
		event.altKey &&
		event.shiftKey &&
		!event.ctrlKey &&
		!event.metaKey &&
		(event.key === 'ArrowUp' || event.key === 'ArrowDown')
	);
}
