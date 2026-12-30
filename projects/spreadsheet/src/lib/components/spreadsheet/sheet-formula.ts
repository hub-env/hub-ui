/** Writing a formula: the suggestions, pointing at cells to name them and the coloured draft. */
import { gridRangeBetween } from 'ng-hub-ui-utils';
import { formatCoordinate } from '../../formulas/formula-coordinates';
import { HubFormulaSuggestion, applySuggestion } from '../../formulas/formula-suggest';
import { SheetPart } from './sheet-part';

export class SheetFormula<TRow> extends SheetPart<TRow> {
	/**
	 * Keeps the coloured copy under the field lined up with the field's own text.
	 *
	 * The field scrolls sideways once the formula is longer than the cell, and the copy has no way
	 * to know it did — so it is told, on every scroll and on every keystroke that moves the caret.
	 */
	syncTokens(event: { readonly target: EventTarget | null }): void {
		const overlay = this.host.tokens();
		const field = event.target as HTMLElement | null;

		if (overlay && field) {
			overlay.scrollLeft = field.scrollLeft;
		}
	}

	/**
	 * Writes a column's alias into the formula being written, from its header badge.
	 *
	 * Nothing when no formula is being written: the badge also shows outside one, as a reading of
	 * what the column is called, and a click there has nothing to write into.
	 */
	insertAlias(alias: string): void {
		if (this.view.writingFormula) {
			this.useSuggestion({ label: alias, kind: 'column', insert: `[${alias}]` });
		}
	}

	/** Puts a suggestion into the draft and leaves the caret where the next thing is typed. */
	useSuggestion(suggestion: HubFormulaSuggestion): void {
		const editor = this.editorField();
		const caret = editor?.selectionStart ?? this.view.draft.length;
		const applied = applySuggestion(this.view.draft, suggestion, caret);

		this.writeDraft(applied.draft, applied.caret);
	}

	/** Starts pointing at cells to put their reference into the formula being written. */
	beginPointing(row: number, col: number): void {
		this.host.remember({ pointAnchor: { row, col }, pointTarget: { row, col } });
	}

	/** Gives up on a pointing gesture without writing anything. */
	cancelPointing(): void {
		this.host.remember({ pointAnchor: null, pointTarget: null });
	}

	/**
	 * Writes the pointed rectangle into the formula as a reference and ends the gesture.
	 *
	 * A single cell goes in as `B3`; more than one as `B3:D7`, the way a spreadsheet names a
	 * rectangle. Coordinates rather than aliases, because that is what pointing at cells means:
	 * an alias names a whole column, and there is no alias for one cell or for a patch of them.
	 */
	commitPointing(): void {
		const anchor = this.view.pointAnchor;
		const target = this.view.pointTarget;

		this.cancelPointing();

		if (!anchor || !target) {
			return;
		}

		const range = gridRangeBetween(anchor, target);
		const near = formatCoordinate({ row: range.top, col: range.left });
		const far = formatCoordinate({ row: range.bottom, col: range.right });
		const reference = near === far ? near : `${near}:${far}`;
		const editor = this.editorField();
		const caret = editor?.selectionStart ?? this.view.draft.length;

		this.writeDraft(this.view.draft.slice(0, caret) + reference + this.view.draft.slice(caret), caret + reference.length);
	}

	/**
	 * Works out where the list of suggestions belongs, against the cell being edited.
	 *
	 * The list is `fixed`, so these are window coordinates read straight off the cell's own
	 * rectangle — which is also the only honest way to place it with frozen panes and
	 * virtualisation, where the drawn position and the scroll offset are not the same number. It
	 * hangs just under the cell, pulled in only as far as keeps it on screen, and it flips above
	 * the cell when the window has no room below — so the last row of a sheet that reaches the
	 * foot of the page can still be written in.
	 */
	placeSuggestions(): void {
		const active = this.view.active;

		if (!active) {
			this.host.remember({ suggestionsAt: null });

			return;
		}

		const cell = this.host
			.element()
			.querySelector<HTMLElement>(`[data-cell="${active.row}-${active.col}"]`)
			?.getBoundingClientRect();

		// A sheet that has not been laid out — a hidden panel, a closed tab, a test with no layout —
		// has nothing to measure. The list keeps where it was rather than jumping to a corner, and
		// the next placement gets it right.
		if (!cell || (cell.width === 0 && cell.height === 0)) {
			return;
		}

		// The width the list asks for, and how far it can go before running off the window's edge.
		// Measured from the edge the sheet starts at — the left when it reads left to right, the
		// right when it does not — because the list is placed by its inline start, whichever that is.
		const wanted = 224;
		const width = Math.min(wanted, window.innerWidth);
		const fromStart = this.view.rtl ? window.innerWidth - cell.right : cell.left;
		const x = Math.max(0, Math.min(fromStart, window.innerWidth - width));

		// Below is the default; above only when below is the shorter side, so the list does not
		// cover the rows the reader is writing between.
		const roomBelow = window.innerHeight - cell.bottom;
		const above = roomBelow < wanted && cell.top > roomBelow;

		this.host.remember({
			suggestionsAt: {
				x,
				top: above ? null : cell.bottom,
				bottom: above ? window.innerHeight - cell.top : null,
				maxWidth: Math.max(width, window.innerWidth - x)
			}
		});
	}

	/** The field a formula is being written in, when there is one. */
	private editorField(): HTMLInputElement | null {
		return this.host.element().querySelector<HTMLInputElement>('input.hub-spreadsheet__editor');
	}

	/**
	 * Puts text into the draft at the caret and leaves it there, ready for what is typed next.
	 *
	 * The caret matters as much as the text: dropped after an inserted reference it is ready for
	 * the operator or the next argument, and left where it was the reader has to move it by hand
	 * every single time.
	 */
	private writeDraft(text: string, caret: number): void {
		const editor = this.editorField();

		this.host.remember({ draft: text, suggestionAt: -1 });

		if (editor) {
			editor.value = text;
			editor.focus();
			editor.setSelectionRange(caret, caret);
		}
	}
}
