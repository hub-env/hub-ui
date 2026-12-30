/**
 * Opening a cell, typing in it and closing it, whether the editor is the sheet's own, one the owner
 * supplied or the list of an appended value.
 */
import { isTruthy } from '../../columns/cell-values';
import { isFormula } from '../../formulas/formula-parser';
import { HubSpreadsheetColumn, HubSpreadsheetOption, HubSpreadsheetValue } from '../../models/spreadsheet.types';
import {
	appendOf,
	canEditOf,
	cellKeyOf,
	editableTextOf,
	hasEditorOf,
	hostedControlOf,
	opensAppendListOf
} from './sheet-cell-view';
import { SheetPart } from './sheet-part';
import { revealPicker } from './reveal-picker';
import { readCellOf } from './sheet-read';
import { SheetKeyEvent, SheetPointerEvent } from './sheet-types';

/** Where the cursor goes after an edit, as rows and columns to travel; null leaves it where it is. */
type SheetStep = { row: number; col: number } | null;

export class SheetEditing<TRow> extends SheetPart<TRow> {
	/** What a supplied editor handed over through `draft`, for `Tab` or leaving to commit. */
	private held: { readonly value: HubSpreadsheetValue } | null = null;
	/** Whether the Escape now travelling found a list open inside a supplied editor. */
	private popupWasOpen = false;

	/**
	 * Notes whether a supplied editor had a list open when Escape went down. To be called on the way
	 * in, in the capture phase: by the time the key bubbles back, the list it has just closed may
	 * already say it is closed.
	 */
	notePopup(event: { readonly key: string; readonly target: EventTarget | null }): void {
		const editor = event.target instanceof Element ? event.target.closest('.hub-spreadsheet__custom-editor') : null;

		this.popupWasOpen = event.key === 'Escape' && !!editor?.querySelector('[aria-expanded="true"]');
	}

	/** Keeps a value a supplied editor handed over without closing it. */
	hold(value: HubSpreadsheetValue): void {
		this.held = { value };
	}

	startEdit(seed: string | undefined): void {
		const active = this.view.active;

		if (!active || !canEditOf(this.view, active.row, active.col)) {
			return;
		}

		// A yes/no column has nothing to type into. Opening a field over it would show the stored
		// 0 or 1 as text and ask the reader to edit a number that is not what the column means.
		if (this.view.columns[active.col].kind === 'boolean') {
			this.toggleBoolean(active.row, active.col);
			return;
		}

		const cell = this.view.grid[active.row][active.col];
		const column = this.view.columns[active.col];
		const kind = column.kind ?? 'text';
		// The character that opened the cell is the reader's first keystroke, and it has to land
		// somewhere. In a list it picks the first answer that starts with it, as a native list
		// does when you type at it; in a date field it lands nowhere, because a letter is not a
		// date and keeping it would commit rubbish on the way out.
		const opener = kind === 'select' ? this.optionStartingWith(column, seed) : undefined;
		// Text left here unsaved comes back to be corrected, marked as it was; typing still replaces it.
		const left = seed === undefined ? this.view.invalidDrafts[cellKeyOf(this.view, active.row, active.col)] : undefined;

		this.host.remember({ anchor: null, seed });
		this.held = null;
		this.host.remember({
			draft: left ?? this.openingText(editableTextOf(cell, this.view.decimalMark), kind, seed, opener),
			invalid: left !== undefined,
			editing: true
		});

		// The cell is already drawn — it is the one that was clicked — so its rectangle can be read
		// now, and the list is anchored before the list itself is ever rendered.
		this.sheet.formula.placeSuggestions();

		this.host.afterRender(() => {
			const editor = this.host.element().querySelector<HTMLElement>('.hub-spreadsheet__editor');

			if (!editor) {
				// A supplied editor draws whatever it likes, so the most the sheet can do is put
				// the keyboard inside it and let it take over from there.
				this.focusSuppliedEditor();

				return;
			}

			editor.focus();

			// Opened with Enter or F2 the value is kept and selected; opened by typing, the caret
			// sits after the character that opened it. Only a text field has a selection to
			// place — a list has no such method and a date field refuses.
			if (seed === undefined && editor instanceof HTMLInputElement && editor.type === 'text') {
				editor.select();
			}

			// One gesture for one decision: the list and the calendar come up with the cell
			// instead of waiting for a second click. Not when the cell was opened by typing
			// into it, though — a calendar over a half-written date takes the keystrokes that
			// were meant to finish it.
			if (seed === undefined && (kind === 'select' || kind === 'date')) {
				revealPicker(editor);
			}
		});
	}

	/**
	 * Accepts a value a custom editor or a built-in list reported, and moves on as Enter would.
	 *
	 * @param step Where the cursor goes next; null leaves it, and the focus, where they are — the
	 *             reader has gone somewhere else and is not to be pulled back.
	 */
	commitFromEditor(value: HubSpreadsheetValue, step: SheetStep = { row: 1, col: 0 }): void {
		const active = this.view.active;

		if (!active) {
			return;
		}

		const column = this.view.columns[active.col];
		const cell = this.view.grid[active.row][active.col];

		this.host.remember({ editing: false, invalid: false });
		this.sheet.cursor.forgetDrafts([active]);

		if (value !== cell.value) {
			this.host.emit.commit.emit({ coords: active, row: this.view.rows[active.row], column, cell, value });
		}

		if (step) {
			this.sheet.cursor.moveTo(this.sheet.cursor.stepFrom(active, step), false);
		}
	}

	/**
	 * Turns a boolean cell over without opening an editor.
	 *
	 * A checkbox that needs opening, ticking and confirming is three gestures for one bit. The
	 * keyboard reaches it the same way, since a printable character on such a column toggles too.
	 */
	toggleBoolean(row: number, col: number): void {
		if (!canEditOf(this.view, row, col)) {
			return;
		}

		const cell = this.view.grid[row][col];
		const column = this.view.columns[col];

		this.host.emit.commit.emit({
			coords: { row, col },
			row: this.view.rows[row],
			column,
			cell,
			value: isTruthy(cell.value) ? 0 : 1
		});
	}

	/**
	 * Opens the cell the `fx` marks for writing, so the formula is edited where it is read.
	 *
	 * Nothing on a cell that refuses to open: a column that carries its own formula answers the same
	 * in every row and has nothing to type over, and its mark says so by not taking the pointer.
	 */
	editFormula(row: number, col: number, event: Pick<SheetPointerEvent, 'preventDefault' | 'stopPropagation'>): void {
		// The mark sits inside the cell, so the press must not reach the cell and be taken for a pick.
		event.preventDefault();
		event.stopPropagation();

		if (!canEditOf(this.view, row, col)) {
			return;
		}

		this.sheet.cursor.moveTo({ row, col }, false);
		this.startEdit(undefined);
	}

	/**
	 * Opens the cell from its own mark, on the first click.
	 *
	 * The mark exists to be pressed, so it does not wait for a second click the way the rest of the
	 * cell does — which is what a spreadsheet does with the list of a cell that has one. The press
	 * is swallowed rather than let through: the cell underneath would otherwise start a range drag,
	 * and the release would land on an editor that was not there when the press began.
	 */
	onAffordanceDown(
		event: Pick<SheetPointerEvent, 'button' | 'preventDefault' | 'stopPropagation'>,
		row: number,
		col: number
	): void {
		if (event.button !== 0) {
			return;
		}

		event.preventDefault();
		event.stopPropagation();

		this.sheet.cursor.moveTo({ row, col }, false);
		this.startEdit(undefined);
	}

	onDraftInput(event: { readonly target: EventTarget | null }): void {
		// A keystroke changes what is being offered, so whatever was highlighted is no longer the
		// thing the reader was looking at.
		this.host.remember({ suggestionAt: -1, draft: (event.target as HTMLInputElement).value, invalid: false });

		// The copy behind has just changed length, and may have been re-anchored; keep it where the
		// field is rather than at the start of the line.
		this.sheet.formula.syncTokens(event);
	}

	onEditorKeydown(event: SheetKeyEvent): void {
		// A composition is in flight: the Enter that picks a candidate is not the Enter that
		// commits the cell.
		if (isComposing(event)) {
			return;
		}

		if (this.onSuggestionKeydown(event)) {
			return;
		}

		switch (event.key) {
			// Stopped as well as prevented, all three of them. The editor sits inside the grid, so
			// the same keystroke reaches the grid's own handler a moment later — and there it
			// reads as a fresh Enter on the cell below, which opened an editor the reader never
			// asked for on every single commit.
			case 'Enter':
				event.preventDefault();
				event.stopPropagation();
				this.finishEdit({ row: event.shiftKey ? -1 : 1, col: 0 });
				break;
			case 'Tab':
				event.preventDefault();
				event.stopPropagation();
				this.finishEdit({ row: 0, col: event.shiftKey ? -1 : 1 });
				break;
			case 'Escape':
				event.preventDefault();
				event.stopPropagation();

				// A pointing gesture in flight is what Escape gives up first: the formula stays as it
				// was, and the reader is still writing it.
				if (this.view.pointing) {
					this.sheet.formula.cancelPointing();
				} else {
					this.cancelEdit();
				}

				break;
		}
	}

	/**
	 * Closes a supplied editor once the focus leaves it for somewhere else, keeping what it held.
	 *
	 * The editor is itself and the popups its controls name through `aria-controls` or `aria-owns`:
	 * a list hanging on `<body>` is still the editor, and closing on it would lose the very click that
	 * picks the answer. Focus leaving that list counts as much as focus leaving the cell.
	 *
	 * To be listened for on the document while a supplied editor is open: a popup hanging on
	 * `<body>` is outside the cell, so the focus leaving it never bubbles through the wrapper.
	 */
	onSuppliedEditorFocusOut(event: Pick<FocusEvent, 'target' | 'relatedTarget'>, editor: HTMLElement): void {
		const parts = [editor, ...popupsOf(editor)];
		const within = (node: EventTarget | null) => node instanceof Node && parts.some((part) => part.contains(node));

		if (this.view.editing && within(event.target) && !within(event.relatedTarget)) {
			this.leaveSuppliedEditor(null);
		}
	}

	/**
	 * The two keys a supplied editor leaves to the sheet, unless it used them itself.
	 *
	 * `Escape` closes it as it was, after a list open inside it has had its own Escape. `Tab` commits
	 * what it holds and moves sideways. `Enter` stays the editor's: the sheet cannot tell the Enter
	 * that picks an option from one that confirms, and taken as the grid's it opens the cell below.
	 */
	onSuppliedEditorKeydown(event: SheetKeyEvent): void {
		if (!this.view.editing || isComposing(event)) {
			return;
		}

		if (event.key === 'Escape' && !this.popupWasOpen) {
			event.preventDefault();
			this.cancelEdit();
		} else if (event.key === 'Tab' && !event.defaultPrevented) {
			event.preventDefault();
			this.leaveSuppliedEditor({ row: 0, col: event.shiftKey ? -1 : 1 });
		}
	}

	/**
	 * Closes the editor because the reader went somewhere else.
	 *
	 * A value is committed as Enter would commit it. Text the column cannot store is kept as an invalid
	 * draft — ringed, with a message — and the host hears about it through the invalid drafts. Only
	 * what the reader wrote, though: a cell that already held something unreadable and was left
	 * untouched closes quietly.
	 */
	leaveEdit(): void {
		const active = this.view.active;

		if (!this.view.editing || !active) {
			return;
		}

		if (
			hasEditorOf(this.view, this.host.parts, active.col) ||
			hostedControlOf(this.view, this.host.parts, active.row, active.col, (value) => this.commitFromEditor(value))
		) {
			this.leaveSuppliedEditor(null);

			return;
		}

		if (this.finishEdit(null)) {
			return;
		}

		const text = this.view.draft;

		if (text !== editableTextOf(this.view.grid[active.row][active.col], this.view.decimalMark)) {
			this.host.publish({
				invalidDrafts: { ...this.view.invalidDrafts, [cellKeyOf(this.view, active.row, active.col)]: text }
			});
		}

		this.host.remember({ editing: false, invalid: false });
	}

	/** Closes the editor and keeps what the cell held, giving up any text it was left with. */
	cancelEdit(): void {
		const active = this.view.active;

		this.host.remember({ editing: false, invalid: false });

		if (active) {
			this.sheet.cursor.forgetDrafts([active]);
		}

		this.sheet.cursor.focusActive();
	}

	/**
	 * Keeps the characters typed between opening a cell and the editor getting the focus.
	 *
	 * The field does not exist until the view has been drawn, so the focus can only move to it on
	 * the render after the keystroke that opened the cell. Anybody typing quickly — `8`, `0`, `0`
	 * inside one frame — has the first character open the cell and the rest arrive here, at the
	 * grid, with nowhere to go. They used to be dropped: the cell opened on `8` and committed `8`.
	 *
	 * So they are added to the draft, which is what the field shows the moment it appears.
	 */
	catchUp(event: SheetKeyEvent): void {
		if (isComposing(event) || event.ctrlKey || event.metaKey || event.altKey) {
			return;
		}

		if (event.key.length !== 1) {
			return;
		}

		const editor = this.host.element().querySelector<HTMLElement>('.hub-spreadsheet__editor');

		// Only for a key that did not come from the field itself. Once the field has the focus its
		// keystrokes bubble up here too, and adding those to the draft would type everything
		// twice. Read off the event rather than off `document.activeElement`, which is the same
		// question asked of something that lies about it in tests.
		if (editor && event.target === editor) {
			return;
		}

		event.preventDefault();
		this.host.remember({ draft: this.view.draft + event.key });

		if (editor instanceof HTMLInputElement) {
			editor.value = this.view.draft;
		}
	}

	/** Puts the keyboard in the first thing a supplied editor offers it. */
	private focusSuppliedEditor(): void {
		this.host
			.element()
			.querySelector<HTMLElement>(
				'.hub-spreadsheet__custom-editor :is(input, select, textarea, button, [tabindex]:not([tabindex="-1"]))'
			)
			?.focus();
	}

	/**
	 * The list of suggestions takes the arrows, and takes Enter only once the reader is in it.
	 *
	 * Enter is the awkward one: it both accepts a suggestion and commits a cell, and which of the
	 * two it means depends on whether the reader has moved into the list. Moving into it is
	 * deliberate — an arrow key — so somebody who types a whole formula and presses Enter commits
	 * it, which is what they meant.
	 *
	 * @returns Whether the key was the list's, and the editor should leave it alone.
	 */
	private onSuggestionKeydown(event: SheetKeyEvent): boolean {
		const suggestions = this.view.suggestions;

		if (!suggestions.length) {
			return false;
		}

		const index = this.view.suggestionIndex;

		switch (event.key) {
			case 'ArrowDown':
				event.preventDefault();
				event.stopPropagation();
				this.host.remember({ suggestionAt: (index + 1) % suggestions.length });

				return true;

			case 'ArrowUp':
				event.preventDefault();
				event.stopPropagation();
				this.host.remember({ suggestionAt: index <= 0 ? suggestions.length - 1 : index - 1 });

				return true;

			case 'Tab':
			case 'Enter':
				if (index < 0) {
					return false;
				}

				event.preventDefault();
				event.stopPropagation();
				this.sheet.formula.useSuggestion(suggestions[index]);

				return true;

			case 'Escape':
				// Out of the list, not out of the cell: a reader dismissing a list of suggestions
				// has not asked to throw away what they were writing.
				if (index >= 0) {
					event.preventDefault();
					event.stopPropagation();
					this.host.remember({ suggestionAt: -1 });

					return true;
				}

				return false;
		}

		return false;
	}

	/**
	 * Closes a supplied editor with what it holds through `draft`, or as it was when it holds nothing.
	 *
	 * @param step Where the cursor goes next; null when the reader has gone somewhere else.
	 */
	private leaveSuppliedEditor(step: SheetStep): void {
		const active = this.view.active;

		if (active) {
			this.commitFromEditor(this.held ? this.held.value : this.view.grid[active.row][active.col].value, step);
		}
	}

	/**
	 * Reads what was typed, reports it if it changed, then moves by `step`.
	 *
	 * @returns false when the text is not a value for this column, leaving the editor open and
	 *          marked rather than throwing away what the reader wrote.
	 */
	private finishEdit(step: SheetStep): boolean {
		const active = this.view.active;

		if (!active) {
			return true;
		}

		const column = this.view.columns[active.col];
		const cell = this.view.grid[active.row][active.col];
		const value = readCellOf(this.view, { text: this.view.draft }, column);

		if (value === undefined) {
			this.host.remember({ invalid: true });
			return false;
		}

		this.host.remember({ editing: false, invalid: false });
		this.sheet.cursor.forgetDrafts([active]);

		if (value !== cell.value) {
			this.host.emit.commit.emit({ coords: active, row: this.view.rows[active.row], column, cell, value });
		}

		if (step) {
			this.sheet.cursor.moveTo(this.sheet.cursor.stepFrom(active, step), false);
		} else {
			this.sheet.cursor.focusActive();
		}

		return true;
	}

	/**
	 * The first answer of a list that starts with what was typed, skipping the ones a reader is
	 * not allowed to choose. Matched on the label, because that is what they were reading.
	 */
	private optionStartingWith(column: HubSpreadsheetColumn<TRow>, seed: string | undefined): HubSpreadsheetOption | undefined {
		if (seed === undefined || seed === '') {
			return undefined;
		}

		const start = seed.toLocaleLowerCase();

		return column.options?.find((option) => !option.disabled && option.label.toLocaleLowerCase().startsWith(start));
	}

	/** What the editor starts with, which is not always what was typed. */
	private openingText(
		held: string,
		kind: NonNullable<HubSpreadsheetColumn<TRow>['kind']>,
		seed: string | undefined,
		opener: HubSpreadsheetOption | undefined
	): string {
		if (seed === undefined) {
			return held;
		}

		if (kind === 'select') {
			// The label, which is what a list is read back from; an unmatched character leaves the
			// cell as it was rather than emptying it.
			return opener ? opener.label : held;
		}

		// A date field cannot hold half a date, and a letter left in the draft would be committed
		// as one the moment the reader clicked away.
		return kind === 'date' ? '' : seed;
	}
}

/**
 * Whether a key belongs to an input method (Japanese, Chinese, Korean) still composing a character.
 *
 * `keyCode` is deprecated, and nothing has replaced it for this. Safari sends the key that confirms
 * a candidate after `compositionend`, with `isComposing` already false and the legacy 229 as its
 * only mark; `key === 'Process'` misses it. Read in this one place so the reason travels with it.
 */
function isComposing(event: SheetKeyEvent): boolean {
	return !!(event.isComposing || event.nativeEvent?.isComposing) || event.keyCode === 229;
}

/**
 * The popups a supplied editor's controls name as theirs, the way a combobox names its list.
 * Looked up by id in the whole document, since a list hanging on `<body>` is nowhere near the cell.
 */
function popupsOf(editor: HTMLElement): HTMLElement[] {
	return [...editor.querySelectorAll('[aria-controls], [aria-owns]')]
		.flatMap((control) =>
			`${control.getAttribute('aria-controls') ?? ''} ${control.getAttribute('aria-owns') ?? ''}`.split(/\s+/)
		)
		.map((id) => (id ? editor.ownerDocument.getElementById(id) : null))
		.filter((popup): popup is HTMLElement => !!popup);
}
