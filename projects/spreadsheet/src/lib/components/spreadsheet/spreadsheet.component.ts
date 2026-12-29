import { NgTemplateOutlet } from '@angular/common';
import {
	ChangeDetectionStrategy,
	Component,
	DestroyRef,
	ElementRef,
	Injector,
	TemplateRef,
	afterNextRender,
	afterRenderEffect,
	booleanAttribute,
	computed,
	isDevMode,
	effect,
	inject,
	contentChildren,
	input,
	linkedSignal,
	model,
	output,
	signal,
	untracked,
	viewChild
} from '@angular/core';
import {
	HubGridCoords,
	HubGridRange,
	HubGridSpan,
	HubGridWindow,
	addGridRange,
	anchorOf,
	buildSpanMap,
	clampGridRange,
	clampGridSelection,
	coversRange,
	gridCellTabIndex,
	gridRangeBetween,
	gridRangeCells,
	gridSelectionCells,
	gridSelectionTable,
	gridWindow,
	growWindowToSpans,
	isCovered,
	isWithinGridRange,
	isWithinGridSelection,
	moveGridFocus,
	resolveGridEdge,
	resolveGridIntent,
	spanAt
} from 'ng-hub-ui-utils';
import {
	createPointerDragSession,
	HUB_FIELD_FEEDBACK,
	HUB_TRANSLATION_PREFIX,
	HubTooltipDirective,
	HubTranslatePipe,
	HubTranslationService,
	interpolateString,
	PointerDragSession
} from 'ng-hub-ui-utils';
import { locale as englishLabels } from '../../assets/i18n/en';
import { appendColumn, appendLabel, displayValue, isTruthy, parseForColumn, splitAppend } from '../../columns/cell-values';
import { HubSpreadsheetEditorContext, HubSpreadsheetEditorDirective } from './spreadsheet-editor.directive';
import { HubSpreadsheetCellContext, HubSpreadsheetCellDirective } from './spreadsheet-cell.directive';
import { HubSpreadsheetHeaderContext, HubSpreadsheetHeaderDirective } from './spreadsheet-header.directive';
import { moveColumn, moveRow, resolveColumnWidth } from '../../columns/column-sizing';
import { fillValues } from '../../fill/fill-series';
import { frozenOffsets, isFrozenEdge } from './frozen-panes';
import { revealPicker } from './reveal-picker';
import { HubFormulaNames, normalizeFormulaNames } from '../../formulas/formula-names';
import { evaluateSheet } from '../../formulas/formula-sheet';
import { isFormula } from '../../formulas/formula-parser';
import { FORMULA_ERRORS, formulaErrorText } from '../../formulas/formula-errors';
import { HubFormulaSuggestion, applySuggestion, formulaFragment, suggestFormula } from '../../formulas/formula-suggest';
import { HubFormulaToken, tokenizeFormula } from '../../formulas/formula-tokens';
import { columnLabel, formatCoordinate } from '../../formulas/formula-coordinates';
import { HubSpreadsheetControlDirective } from '../../editors/editor-adapter.directive';
import { HUB_SPREADSHEET_CONTROLS } from '../../editors/editor-adapter.token';
import { HubSpreadsheetControlConfig } from '../../editors/editor-adapter.types';
import {
	HubClipboardCell,
	numberText,
	parseClipboardTable,
	parseDecimal,
	serialiseClipboardTable
} from '../../clipboard/clipboard-table';
import { HubSpreadsheetMergeRequest, mergeRequestFor, spansWithin } from '../../models/spreadsheet-spans';
import {
	HubSpreadsheetDeleteRequest,
	HubSpreadsheetInsertRequest,
	HubSpreadsheetStructureOptions,
	isStructureAllowed,
	nextColumnKey,
	resolveInsertIndex
} from '../../models/spreadsheet-structure';
import { collapsedMembers, HubOutlineGroup, outlineGroups } from '../../models/outline-groups';
import {
	filteredOutRows,
	HubSpreadsheetFilter,
	HubSpreadsheetFilters,
	isFilterActive,
	toggleFilterValue,
	withFilter
} from '../../models/row-filters';
import { HubSpreadsheetRowBand, rowBands } from '../../models/row-grouping';
import {
	HubSpreadsheetCell,
	HubSpreadsheetCellRef,
	HubSpreadsheetCellState,
	HubSpreadsheetColumn,
	HubSpreadsheetCommit,
	HubSpreadsheetExpansionContext,
	HubSpreadsheetOption,
	HubSpreadsheetPaste,
	HubSpreadsheetValue,
	HubSpreadsheetValueKind
} from '../../models/spreadsheet.types';

/**
 * The height a row is assumed to have on the very first frame of a virtualised sheet, in pixels.
 *
 * Only ever used once: there is nothing to measure until something is drawn, and what is drawn
 * depends on the height. A rough number breaks that circle, and the measurement that follows
 * replaces it on the next frame. Being wrong costs a few rows too many or too few for one frame;
 * waiting for certainty costs drawing every row there is.
 */
const FIRST_PASS_ROW_HEIGHT = 32;

/**
 * An editable sheet of cells: typed into, moved through with the keyboard, and pasted into from
 * a spreadsheet.
 *
 * It knows nothing about what the cells mean. The owner describes each column, keeps the save
 * state it cares about, and does the writing when the sheet reports a change. The sheet never
 * mutates the rows it is given, which is what lets the same component serve an invoice, a price
 * list and a timesheet without learning about any of them.
 *
 * Focus lives on the cells themselves, with one tab stop that travels — the arrangement screen
 * readers expect from a grid. Pasting is the exception: a browser only dispatches `paste` to an
 * editable element, so the paste shortcut hands focus to an off-screen field for the length of
 * the event and takes it straight back.
 */
@Component({
	selector: 'hub-spreadsheet',
	standalone: true,
	imports: [NgTemplateOutlet, HubTranslatePipe, HubSpreadsheetControlDirective, HubTooltipDirective],
	providers: [
		{ provide: HUB_TRANSLATION_PREFIX, useValue: 'HUBUI.SPREADSHEET' },
		// A form field opened inside a cell keeps its message for a tooltip: written under the
		// control it would make the row taller. `providers`, so editor templates see it too.
		{ provide: HUB_FIELD_FEEDBACK, useValue: signal('tooltip') }
	],
	templateUrl: './spreadsheet.component.html',
	styleUrl: './spreadsheet.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		/*
		 * The sheet draws itself from what it measures, so what a server writes and what a browser
		 * then wants are two different documents — and hydration's job is to insist they are one.
		 *
		 * A virtualised sheet measures a viewport that does not exist on a server and draws every
		 * row; the browser measures a real one and draws fifteen. A column that draws its own cells
		 * needs its template, which a content query has not resolved on the first server pass. Both
		 * come out as NG0500, and neither is a mistake to be fixed — it is what this component is.
		 *
		 * So the markup is re-created rather than adopted. The server's copy still ships in the
		 * page, which is what a crawler reads; the browser simply builds its own.
		 */
		ngSkipHydration: 'true',
		class: 'hub-spreadsheet',
		'[attr.dir]': 'forcedDirection()',
		'[class.hub-spreadsheet--readonly]': 'readonly()',
		'[class.hub-spreadsheet--editing]': 'editing()',
		'[class.hub-spreadsheet--formula]': 'writingFormula()',
		'[class.hub-spreadsheet--virtual]': 'virtual()',
		'[class.hub-spreadsheet--rtl]': 'rtl()',
		'[class.hub-spreadsheet--moving]': 'move() !== null',
		'[style.--move-size]': "move() ? move()!.size + 'px' : null",
		'[style.--move-travel]': "move() ? move()!.travel + 'px' : null",
		'(mouseleave)': 'clearHover()',
		'(pointerdown)': 'pressing.set(true)',
		'(document:pointerup)': 'pressing.set(false)',
		'(document:pointercancel)': 'pressing.set(false)',
		'(document:mouseup)': 'endDrag()',
		'(document:mousemove)': 'onPointerMove($event)',
		'(document:mousedown)': 'closeMenu(); closeFilter()',
		'(document:keydown.escape)': 'closeMenu()'
	}
})
export class HubSpreadsheetComponent<TRow> {
	readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
	readonly #injector = inject(Injector);
	readonly #destroyRef = inject(DestroyRef);

	constructor() {
		// A sheet removed mid-drag would leave its floating copy on the page.
		this.#destroyRef.onDestroy(() => this.#moveSession?.destroy());

		// Whether a supplied editor had a list open when Escape went down, read on the way in: by the
		// time the key bubbles back, the list it has just closed may already say it is closed.
		const host = this.#host.nativeElement;
		const notePopup = (event: KeyboardEvent) => {
			const editor = event.target instanceof Element ? event.target.closest('.hub-spreadsheet__custom-editor') : null;

			this.#popupWasOpen = event.key === 'Escape' && !!editor?.querySelector('[aria-expanded="true"]');
		};

		host.addEventListener('keydown', notePopup, true);
		this.#destroyRef.onDestroy(() => host.removeEventListener('keydown', notePopup, true));

		afterNextRender(
			() => {
				// The list of suggestions hangs in the window rather than in the sheet, which is how
				// it escapes every scroll area and every `overflow: hidden` between the cell and the
				// page. The price is that it no longer travels with the sheet, so anything that
				// scrolls — or a resized window — puts it back on its cell. Scroll is caught in the
				// capture phase, because the thing that scrolls the page is rarely the window.
				const replace = () => {
					if (this.editing()) {
						this.placeSuggestions();
					}
				};
				const options: AddEventListenerOptions = { capture: true, passive: true };

				document.addEventListener('scroll', replace, options);
				window.addEventListener('resize', replace, options);

				this.#destroyRef.onDestroy(() => {
					document.removeEventListener('scroll', replace, options);
					window.removeEventListener('resize', replace, options);
				});
			},
			{ injector: this.#injector }
		);

		// Whatever the sheet itself writes stays on screen while a filter is on, so a row never
		// vanishes from under the cell the reader has just changed. Listening to its own outputs
		// catches every path that writes — typing, a paste, a fill, a clear — in one place.
		const keepRows = (rows: readonly TRow[]) => this.keepRows(rows.map((row) => this.rowKey()(row)));

		this.commit.subscribe((change) => keepRows([change.row]));
		this.pasted.subscribe((paste) => keepRows(paste.cells.map((cell) => cell.row)));
		this.filled.subscribe((fill) => keepRows(fill.cells.map((cell) => cell.row)));
		this.cleared.subscribe((cells) => keepRows(cells.map((cell) => cell.row)));
		this.insertRequested.subscribe(() => {
			if (this.filtering()) {
				this.#keysBeforeInsert = new Set(this.keys());
			}
		});
	}

	/** Keeps rows on screen through the filters in force, by key; nothing to do while none is. */
	private keepRows(keys: readonly string[]): void {
		const kept = this.#keptRows();

		if (this.filtering() && keys.some((key) => !kept.has(key))) {
			this.#keptRows.set(new Set([...kept, ...keys]));
		}
	}

	/** The `dir` to put on the host: nothing when the page is left to decide, which is `'auto'`. */
	protected readonly forcedDirection = computed(() => (this.direction() === 'auto' ? null : this.direction()));

	/**
	 * Which way the sheet actually runs, once the page has had its say.
	 *
	 * `'auto'` is answered by the element itself, because `dir` is inherited and only the element
	 * knows what it inherited. Read after render: before it, the attribute this very binding sets is
	 * not on the element yet, so the answer would be the page's and not the sheet's.
	 */
	private readonly resolvedDirection = signal<'ltr' | 'rtl'>('ltr');

	private readonly readDirection = afterRenderEffect({
		read: () => {
			const preference = this.direction();
			const computed = getComputedStyle(this.#host.nativeElement).direction === 'rtl' ? 'rtl' : 'ltr';

			this.resolvedDirection.set(preference === 'auto' ? computed : preference);
		}
	});

	/** Whether the sheet runs right to left, which is what the menu and the list have to know. */
	protected readonly rtl = computed(() => this.resolvedDirection() === 'rtl');

	/** The rows, as the owner holds them. Never written to. */
	readonly rows = input.required<readonly TRow[]>();
	/** What each column shows and allows. */
	readonly columns = input.required<readonly HubSpreadsheetColumn<TRow>[]>();
	/** A stable name per row, so a save state follows its row across a reload. */
	readonly rowKey = input.required<(row: TRow) => string>();
	/** The save state of each cell, keyed by `rowKey` and column alias joined by a tab. */
	readonly states = input<Record<string, HubSpreadsheetCellState>>({});
	/**
	 * A validation message per cell, keyed the same way as {@link states}.
	 *
	 * Owned by the host, because validation belongs to whoever knows what the data means. Keeping
	 * it a plain map rather than tying it to one forms API is what lets the same sheet be driven
	 * by Signal Forms, by reactive forms, or by nothing at all. The cell is ringed in the danger
	 * colour and the message opens in a tooltip on hover or when the keyboard lands on it.
	 */
	readonly errors = input<Record<string, string>>({});
	/**
	 * Text the reader typed into a cell and left without it being a value the column can store,
	 * keyed the same way as {@link errors}.
	 *
	 * Two-way, and written by the sheet. A reader who leaves a cell — clicking elsewhere, pressing a
	 * button outside the sheet — with `7x` in a figure column has not changed the stored value, and
	 * dropping the text would let a save go through as if they had typed nothing. So the cell keeps
	 * showing it, ringed and with a message, and the host hears about it here. The entry goes when the
	 * reader corrects the cell, gives it up with `Escape`, or writes over it.
	 */
	readonly invalidDrafts = model<Record<string, string>>({});
	/** The character this reader types decimals with. */
	readonly decimalMark = input<',' | '.'>(',');
	/** What an empty sheet says. */
	readonly emptyText = input('');
	/** How many rows Page Up and Page Down travel. */
	readonly pageSize = input(10);
	/** Turns off every editor, whatever the individual cells say. */
	readonly readonly = input(false, { transform: booleanAttribute });
	/**
	 * How many columns stay pinned against the leading edge while the sheet scrolls sideways.
	 *
	 * Counted from the start, the way a spreadsheet freezes panes, rather than marked one by one:
	 * a set of frozen columns with a gap in it cannot be laid out, so the shape of the input rules
	 * the mistake out instead of validating against it.
	 */
	readonly frozenColumns = input(0);
	/** How many rows stay pinned below the header while the sheet scrolls down. */
	readonly frozenRows = input(0);
	/**
	 * Cells merged into blocks, each named by its top-left corner.
	 *
	 * Owned by the host, which is why they come in as an input and why the reader's merging goes
	 * back out as a request rather than being done here — see {@link mergeable}. A declared block
	 * is treated as one cell everywhere it matters: the cursor lands on the block rather than
	 * inside it, a selection that would clip one grows to contain it, and the covered cells are
	 * not drawn at all.
	 */
	readonly spans = input<readonly HubGridSpan[]>([]);
	/** Which structural changes the reader may ask for. Everything is refused by default. */
	readonly structure = input<HubSpreadsheetStructureOptions<TRow>>({});
	/** Editors supplied by the host, one per column alias. */
	protected readonly customEditors = contentChildren<HubSpreadsheetEditorDirective<TRow>>(HubSpreadsheetEditorDirective);
	/** Cell templates supplied by the host, for what a column shows while it is not being edited. */
	protected readonly customCells = contentChildren<HubSpreadsheetCellDirective<TRow>>(HubSpreadsheetCellDirective);
	/** Header templates supplied by the host, for what a column's header draws as its title. */
	protected readonly customHeaders = contentChildren<HubSpreadsheetHeaderDirective<TRow>>(HubSpreadsheetHeaderDirective);

	/** Aliases retired by earlier deletions, so a new column never reuses one. */
	readonly retiredColumnKeys = input<readonly string[]>([]);
	/**
	 * Which way the sheet runs.
	 *
	 * `'auto'` follows whatever the page says, which is the only honest default: a sheet dropped
	 * into a right-to-left article on a left-to-right page has to read the way the article does,
	 * and a `dir` is inherited. `'ltr'` and `'rtl'` force it for a host that needs the sheet to run
	 * against the page around it.
	 */
	readonly direction = input<'auto' | 'ltr' | 'rtl'>('auto');
	/**
	 * Whether `Ctrl`-clicking (`Cmd` on a Mac) adds a second rectangle to the selection instead of
	 * starting a new one.
	 *
	 * On, because it is what a spreadsheet does and because the gesture is otherwise spent: a plain
	 * click already selects, so `Ctrl` had nothing to say. Off for a host that wants the modifier
	 * for something of its own.
	 */
	readonly disjointSelection = input(true, { transform: booleanAttribute });
	/**
	 * Whether the sheet offers the fill handle at the corner of the selection.
	 *
	 * It brings `Ctrl+D` (`Cmd+D` on a Mac) along: the top row of the selection copied into the rows
	 * below it, or the row above into a selection one row tall. Taken only here, so a sheet that does
	 * not fill leaves the browser its shortcut.
	 */
	readonly fillHandle = input(false, { transform: booleanAttribute });
	/** Whether undo is available; the sheet only asks, the owner keeps the history. */
	readonly canUndo = input(false, { transform: booleanAttribute });
	/** Whether redo is available. */
	readonly canRedo = input(false, { transform: booleanAttribute });
	/** Whether a reader may drag a column's trailing edge to widen or narrow it. */
	readonly resizableColumns = input(false, { transform: booleanAttribute });
	/** Whether a reader may drag a header to put the column somewhere else. */
	readonly reorderableColumns = input(false, { transform: booleanAttribute });
	/**
	 * Whether a reader may drag a row to put it somewhere else.
	 *
	 * Off unless asked for, like every other structural change. Drawn as a floating handle over
	 * the frame's leading edge — see {@link rowHandles} — rather than as a column the owner has
	 * to make room for, the same choice {@link expandToggle} already makes for a row's expansion.
	 *
	 * From the keyboard, `Alt+Shift` with the up or down arrow moves the cursor's row one place and
	 * says where it went. Not `Alt` alone: `Alt` with the down arrow already opens a cell's list.
	 */
	readonly reorderableRows = input(false, { transform: booleanAttribute });
	/** The accessible name of a row's drag handle, the owner's string — the sheet keeps no dictionary. */
	readonly rowHandleLabel = input('');
	/**
	 * The width of each column in pixels, keyed by alias.
	 *
	 * Two-way, and view state rather than data: the sheet writes it as the reader drags, and the
	 * owner may persist it so a layout survives a reload. A column with no entry keeps whatever
	 * width its content asks for.
	 */
	readonly columnWidths = model<Record<string, number>>({});
	/** The narrowest a column may be dragged. */
	readonly minColumnWidth = input(48);
	/**
	 * Whether a right-click offers the menu of structural changes.
	 *
	 * Off unless asked for, and each entry still has to pass `structure`. A menu that lists what
	 * the reader is not allowed to do is worse than no menu.
	 */
	readonly contextMenu = input(false, { transform: booleanAttribute });
	/**
	 * Whether the reader may put cells together and take them apart again.
	 *
	 * Off unless asked for, like every other structural change: a sheet whose shape is part of the
	 * document it belongs to should not be reshaped by a stray right-click. The blocks stay the
	 * host's — the sheet reports what was asked for through {@link mergeRequested} and
	 * {@link unmergeRequested} and writes nothing itself. Offered through the context menu, so it
	 * needs {@link contextMenu} to be reachable with the pointer.
	 */
	readonly mergeable = input(false, { transform: booleanAttribute });
	/**
	 * Whether a cell whose value starts with `=` is a formula.
	 *
	 * Off unless asked for, and not as caution for its own sake: a column of text may perfectly
	 * well hold `=1+1` as the thing somebody wrote, and a sheet that decides to do arithmetic on
	 * it has lost the reader's data.
	 *
	 * Formulas read columns by their alias — `=[price] * [units]`, `=SUM([total:])` — never by a
	 * coordinate, which is what the aliases were for: move a column, rename its header, and every
	 * formula still means what it said.
	 *
	 * The cell shows the answer; the editor shows the formula, so it can be corrected rather than
	 * retyped; and the clipboard carries what the cell holds, which is the formula.
	 */
	readonly formulas = input(false, { transform: booleanAttribute });
	/**
	 * Named values a formula can use where it could use a literal or a reference:
	 * `{ Price: 12.5, Costs: 'B2:B9' }` lets a cell say `=Price * [units]` or `=SUM(Costs)`.
	 *
	 * A string that spells a place or a range is a reference; any other value is a literal. Names
	 * are matched without regard to case. One that is not a plain word, or would be read as a
	 * function or a cell address, is ignored and reported once in the console of a development
	 * build.
	 */
	readonly names = input<HubFormulaNames>({});
	/**
	 * Whether to draw only the rows the reader can see.
	 *
	 * Off unless asked for. A sheet of a few hundred rows is better off whole — every row is in the
	 * document, so the browser's own find works, printing works, and nothing depends on a
	 * measurement. Past a few thousand it stops being a choice: the first paint arrives late and
	 * every keystroke pays for cells nobody is looking at.
	 *
	 * What it costs: the rows out of view are not in the document, so `Ctrl+F` and printing only
	 * reach what is drawn, and the rows have to be of one height — see {@link rowHeight}.
	 */
	readonly virtual = input(false, { transform: booleanAttribute });
	/**
	 * How tall a row is, in pixels, when {@link virtual} is on.
	 *
	 * Nought means "measure the first one drawn", which is right whenever the rows are alike. Say
	 * it outright for a sheet whose first row is not typical, or one that is built while hidden —
	 * a tab that is not open measures every row as nought, and a window worked out from nought is
	 * the whole sheet.
	 */
	readonly rowHeight = input(0);
	/**
	 * What opens the editor with the pointer.
	 *
	 * `double-click` by default, the spreadsheet convention: a click picks the cell and leaves its
	 * value where it is. Selecting is the gesture a reader makes most — to copy, to look, to drag
	 * out a range — and turning every one of them into an open field puts the value at the mercy
	 * of the next keystroke. Typing is still the short way in: with the cell picked, the first
	 * character opens the editor and lands in it, so nothing is lost by not opening on the click.
	 *
	 * `click` opens on the first one, for a sheet that exists to be typed into and where the two
	 * gestures per cell are the tax.
	 *
	 * Either way the editor opens on release and only when the pointer did not travel, so
	 * dragging out a range still works — and Shift-clicking still extends rather than edits.
	 */
	readonly editOn = input<'click' | 'double-click'>('double-click');

	/**
	 * A template drawn inside a row that is open, under the row itself.
	 *
	 * What a row holds behind its figures, laid out where the row is: a detail panel, the lines of
	 * an order, a breakdown. In place and not in a dialog over it, so the open row can still be
	 * read against the one above. The row opens when a cell reports an `action` or when the owner
	 * writes {@link expandedRow} itself, and the template is handed the row, its index and a way
	 * to close it.
	 */
	readonly expansion = input<TemplateRef<HubSpreadsheetExpansionContext<TRow>> | null>(null);

	/**
	 * Which row is open, by its key, or null when none is.
	 *
	 * Two-way, so the owner can open a row from its own code — a filter that reveals a match, a
	 * deep link — and hear about it when the reader opens or closes one. One row at a time: two
	 * open rows would push each other off the screen and turn the sheet into a list of dialogs.
	 */
	readonly expandedRow = model<string | null>(null);

	/**
	 * PROTOTYPE — draw a floating toggle per row to open and close its expansion.
	 *
	 * Off unless asked for, so the sheet a host already has is untouched. The toggle is drawn by
	 * the sheet and floats over the frame's leading edge, rather than being a control the owner
	 * has to place.
	 */
	readonly expandToggle = input(false);

	/** The accessible name of that toggle, the owner's string — the sheet keeps no dictionary. */
	readonly expandToggleLabel = input('');

	/**
	 * Which column groups are folded, by group id.
	 *
	 * Two-way, so the owner can fold a group from its own code and hear it when the reader folds
	 * one. The ids are the outline the columns' own `level`s make — see {@link columnGroups} — and a
	 * sheet whose columns carry no level has no groups at all.
	 */
	readonly collapsedColumns = model<readonly string[]>([]);

	/** The accessible name of a column group's toggle, the owner's string. */
	readonly columnToggleLabel = input('');

	/**
	 * How deep a row sits in an outline: `1` inside one fold, `2` inside two, and `0` or nothing
	 * outside every fold.
	 *
	 * An accessor rather than a field, because the rows are the owner's data and the sheet does not
	 * get to add one.
	 */
	readonly rowLevel = input<(row: TRow) => number | undefined>(() => 0);

	/**
	 * Which row groups are folded, by group id.
	 *
	 * Two-way, as {@link collapsedColumns} is, and the ids are the outline the rows' own levels
	 * make — see {@link rowGroups}.
	 */
	readonly collapsedRows = model<readonly string[]>([]);

	/** The accessible name of a row group's toggle, the owner's string. */
	readonly rowToggleLabel = input('');

	/**
	 * The filters in force, keyed by column key, as plain data a host can store and restore.
	 *
	 * A view over the rows, never a change to them: `rows` stays whole and in its order, and every
	 * event, coordinate and formula keeps speaking of a row by its place there. Only columns marked
	 * `filterable` are filtered, so a sheet with none keeps every row whatever this holds. Two-way:
	 * the header's filter writes here, and a host writing here moves the header.
	 */
	readonly filters = model<HubSpreadsheetFilters>({});

	/**
	 * The key of a column to group the rows by, or null for no grouping.
	 *
	 * A run of neighbouring rows with the same value in that column gets a band above it with the
	 * value, how many rows are in it and, for every figure column (`number` or `currency`), their
	 * sum. A band is a view and nothing more: rows are never moved, so sort the data by this column
	 * to bring each group together, and every coordinate, selection and event keeps naming a row by
	 * its place in `rows`. Rows a filter hides do not count in a band, and a group that begins in a
	 * frozen row has none. The whole sheet is drawn while grouping, so it is not virtualised.
	 */
	readonly groupBy = input<string | null>(null);

	/** A cell took a new value. */
	readonly commit = output<HubSpreadsheetCommit<TRow>>();
	/**
	 * A block was pasted.
	 *
	 * One that runs past the last row, where `structure` lets rows be added, first asks for the rows
	 * it needs through {@link insertRequested} and arrives here once they are drawn, whole.
	 */
	readonly pasted = output<HubSpreadsheetPaste<TRow>>();
	/**
	 * The reader asked to open what a cell points at.
	 *
	 * Raised by a cell that declares an `action`, with the pointer or with `Enter`. The sheet
	 * reports and does no more: what a cell opens — a panel, a page, a dialog of the owner's — is
	 * the owner's to open. A row that carries an expansion opens through {@link expandedRow}
	 * instead, which is the sheet's own.
	 */
	readonly opened = output<HubSpreadsheetCellRef<TRow>>();
	/**
	 * `Delete` or `Backspace` was pressed over several cells, or over one that holds a list or a
	 * yes/no, and these are the editable ones of the selection. A single cell that takes text opens
	 * its editor empty instead, and its new value arrives through {@link commit}.
	 */
	readonly cleared = output<HubSpreadsheetCellRef<TRow>[]>();
	/** The selected rectangle changed; null when nothing is selected. */
	readonly selectionChange = output<HubGridRange | null>();
	/**
	 * The reader asked to add rows or columns: from the context menu, or by pasting a block longer
	 * than the sheet, which asks for the rows it runs past at the end.
	 */
	readonly insertRequested = output<HubSpreadsheetInsertRequest>();
	/** The reader asked to remove rows or columns. */
	readonly deleteRequested = output<HubSpreadsheetDeleteRequest>();
	/**
	 * A drag of the fill handle finished.
	 *
	 * Reported as one event for the whole gesture, so an owner keeping a history can make it one
	 * undo step. Filling cell by cell and undoing cell by cell is experienced as a bug.
	 */
	readonly filled = output<HubSpreadsheetPaste<TRow>>();
	/** The reader asked to undo. The owner holds the history and decides what that means. */
	readonly undoRequested = output<void>();
	/** The reader asked to redo. */
	readonly redoRequested = output<void>();
	/**
	 * The reader dropped a column somewhere else.
	 *
	 * Reported rather than applied: the column list belongs to the owner, as the rows do. The
	 * payload carries the reordered aliases so acting on it is a single assignment.
	 */
	readonly columnMoved = output<{ from: number; to: number; key: string; keys: string[] }>();
	/**
	 * The reader dropped a row somewhere else.
	 *
	 * Reported rather than applied: the row list belongs to the owner, as the columns' does. The
	 * payload mirrors {@link columnMoved} exactly — same shape, same reasoning — so a host that
	 * already handles one reorder handles the other with the same line of code.
	 */
	readonly rowMoved = output<{ from: number; to: number; key: string; keys: string[] }>();
	/**
	 * The reader asked to put a selection together into one block.
	 *
	 * The payload carries the block to create and the anchors of the blocks it swallows, because a
	 * host that merely appends the new one ends up with two claiming the same cell — and which of
	 * them is drawn depends on the order they were declared in. `applySpanMerge()` does the whole
	 * thing in a line.
	 */
	readonly mergeRequested = output<HubSpreadsheetMergeRequest>();
	/**
	 * Every rectangle of the selection, whenever it changes.
	 *
	 * Beside {@link selectionChange}, which keeps reporting the one the cursor is in: a host that
	 * shows "sum of the selection" needs all of them, and one that shows "you are in B4" does not.
	 */
	readonly selectionRangesChange = output<readonly HubGridRange[]>();
	/** The reader asked to take apart the blocks their selection touches, named by their anchors. */
	readonly unmergeRequested = output<readonly HubGridCoords[]>();

	/** The cell the cursor is on. */
	protected readonly active = signal<HubGridCoords | null>(null);
	/** The other corner of the selection; null when only the active cell is selected. */
	protected readonly anchor = signal<HubGridCoords | null>(null);
	/**
	 * The rectangles picked before the one being drawn.
	 *
	 * Held apart from the anchor and the cursor rather than as a list including them, because the
	 * live one has to keep growing under the pointer while the others stay exactly as they were.
	 */
	protected readonly extraRanges = signal<readonly HubGridRange[]>([]);
	/**
	 * The cells a pointing gesture is over, while a formula is being written.
	 *
	 * Kept apart from the selection: pointing picks a reference to put into the text, and moving the
	 * reader's own selection out from under them to do it would be a different gesture wearing the
	 * same click.
	 */
	private readonly pointAnchor = signal<HubGridCoords | null>(null);
	private readonly pointTarget = signal<HubGridCoords | null>(null);
	protected readonly editing = signal(false);
	protected readonly draft = signal('');

	/**
	 * The control adapter, when the project registered one.
	 *
	 * Optional on purpose: without it the sheet draws its own native list, which is what makes the
	 * library installable on its own.
	 */
	readonly #controls = inject(HUB_SPREADSHEET_CONTROLS, { optional: true });

	/**
	 * The character that opened the cell, when typing opened it.
	 *
	 * Kept beside the draft rather than inside it because a supplied editor needs it as it was
	 * typed, while the draft has already been turned into whatever the column stores.
	 */
	private readonly seed = signal<string | undefined>(undefined);
	/** The editor holds text that does not read as a value, so it stays open and marked. */
	protected readonly invalid = signal(false);
	/** What a supplied editor handed over through `draft`, for `Tab` or leaving to commit. */
	#held: { readonly value: HubSpreadsheetValue } | null = null;
	/** Whether the Escape now travelling found a list open inside a supplied editor. */
	#popupWasOpen = false;
	/** A cell the host asked the cursor onto, kept until its row is in the sheet. */
	readonly #pendingFocus = signal<{ readonly rowKey: string; readonly column?: string; readonly edit?: boolean } | null>(
		null
	);
	/** The last keyboard move: the order it was reported against, and the order it asked for. */
	#pendingMove: { readonly against: readonly string[]; readonly order: string[] } | null = null;
	/** What the live region last said, for what is otherwise only seen, such as a row moved. */
	protected readonly announcement = signal('');
	readonly #translations = inject(HubTranslationService, { optional: true });
	private dragging = false;
	/** Whether the pointer visited another cell during this press, which makes it a drag. */
	private dragMoved = false;
	/** The selection a fill drag started from; null when no fill is in progress. */
	protected readonly fillSource = signal<HubGridRange | null>(null);
	/** What the fill would cover if released now. */
	protected readonly fillTarget = signal<HubGridRange | null>(null);
	/** The column being widened, with where the pointer started and how wide it then was. */
	private resizing: { col: number; startX: number; startWidth: number } | null = null;
	/**
	 * The row or column being dragged to another place: where it came from, where it would land if
	 * dropped now, how big it is (the room the others make for it) and how far it has travelled to
	 * reach that slot. Null while nothing is moving.
	 */
	protected readonly move = signal<{
		readonly axis: 'row' | 'column';
		readonly from: number;
		readonly to: number;
		readonly size: number;
		readonly travel: number;
	} | null>(null);
	/** The row and column under the pointer, which decide which grip shows. */
	protected readonly hoveredRow = signal<number | null>(null);
	protected readonly hoveredColumn = signal<number | null>(null);
	/** Whether a button is held over the sheet: selecting, filling or resizing hides the grips. */
	protected readonly pressing = signal(false);
	#moveSession: PointerDragSession | null = null;
	/** Where the structural menu sits, in pixels from the sheet's own corner; null when closed. */
	protected readonly menuAt = signal<{ x: number; y: number } | null>(null);
	/** The column whose filter is open, and where its panel sits from the sheet's corner; null when closed. */
	protected readonly filterOpen = signal<{ readonly col: number; readonly x: number; readonly y: number } | null>(null);

	/** Where each frozen column sits, in pixels from the leading edge. */
	protected readonly columnOffsets = signal<readonly number[]>([]);
	/** Where each frozen row sits, in pixels from the top of the scroll area. */
	protected readonly rowOffsets = signal<readonly number[]>([]);

	/** The merges, indexed once per change rather than scanned on every keystroke. */
	protected readonly spanMap = computed(() => buildSpanMap(this.spans()));

	protected readonly bounds = computed(() => ({
		rows: this.rows().length,
		cols: this.columns().length
	}));

	/**
	 * What the viewport has told us about itself: how far it has scrolled and how tall it is.
	 *
	 * Nought until the first measurement, which is why {@link gridWindow} draws a first screenful
	 * from nothing rather than drawing nothing: the rows it puts in are what the measurement then
	 * measures.
	 */
	private readonly viewport = viewChild<ElementRef<HTMLElement>>('viewport');
	/** The coloured copy of the draft drawn behind the editor while a formula is being written. */
	private readonly tokens = viewChild<ElementRef<HTMLElement>>('tokens');
	/** The wrapper around a supplied editor or a hosted control, while one is open. */
	private readonly suppliedEditor = viewChild<ElementRef<HTMLElement>>('suppliedEditor');

	/**
	 * Listens for the focus leaving a supplied editor, on the document and only while one is open.
	 *
	 * A popup hanging on `<body>` is outside the cell, so the focus leaving it never bubbles through
	 * the wrapper, and a listener there would leave the editor open for good.
	 */
	private readonly watchSuppliedEditor = effect((onCleanup) => {
		const editor = this.suppliedEditor()?.nativeElement;

		if (!editor) {
			return;
		}

		const doc = editor.ownerDocument;
		const onFocusOut = (event: FocusEvent) => this.onSuppliedEditorFocusOut(event, editor);

		doc.addEventListener('focusout', onFocusOut);
		onCleanup(() => doc.removeEventListener('focusout', onFocusOut));
	});

	private readonly scrollTop = signal(0);
	private readonly viewportHeight = signal(0);
	/** The height of a row, measured off the first one drawn unless the host declared it. */
	private readonly measuredRowHeight = signal(0);
	/** How far the viewport has travelled sideways, and how much of it is on screen. */
	private readonly scrollLeft = signal(0);
	private readonly viewportWidth = signal(0);
	/** The width of every column, by index, as last measured. */
	private readonly measuredColumnWidths = signal<number[]>([]);

	/** The rows to draw: the frozen ones, then the window, or all of them when not virtualising. */
	protected readonly rowWindow = computed<HubGridWindow>(() => {
		const total = this.rows().length;
		const frozen = Math.min(this.frozenRows(), total);

		if (!this.virtual() || this.hiddenRows().size || this.groupColumn() >= 0) {
			return { start: frozen, end: total - 1, before: 0, after: 0 };
		}

		// Nothing measured and nothing declared, which is only ever the first frame: a rough height
		// rather than the whole sheet. Drawing it whole once is exactly the cost virtualising is
		// here to avoid — ten thousand rows took a minute and a half of it — and the measurement
		// that follows lands on the real height before anybody sees the difference.
		const size = this.rowHeight() || this.measuredRowHeight() || FIRST_PASS_ROW_HEIGHT;

		const window = gridWindow({
			offset: this.scrollTop(),
			viewport: this.viewportHeight(),
			sizes: size,
			count: total,
			pinned: frozen
		});

		return growWindowToSpans(window, this.spans(), 'row', size, { count: total, pinned: frozen });
	});

	/**
	 * The columns to draw, the same way as the rows.
	 *
	 * Their widths are measured rather than declared, so the first render draws them all — there
	 * is nothing to measure otherwise — and every render after that windows them with what the
	 * first one learnt. A column the sheet has never drawn has no width, and one unknown width is
	 * enough to fall back to drawing the lot: a window is only as honest as the sizes it is built
	 * from.
	 */
	protected readonly columnWindow = computed<HubGridWindow>(() => {
		const total = this.columns().length;
		const frozen = Math.min(this.frozenColumns(), total);
		const everything: HubGridWindow = { start: frozen, end: total - 1, before: 0, after: 0 };

		if (!this.virtual() || this.hiddenColumns().size) {
			return everything;
		}

		const widths = this.measuredColumnWidths();

		if (widths.length !== total || widths.some((width) => !(width > 0))) {
			return everything;
		}

		const window = gridWindow({
			offset: this.scrollLeft(),
			viewport: this.viewportWidth(),
			sizes: widths,
			pinned: frozen
		});

		return growWindowToSpans(window, this.spans(), 'col', widths, { pinned: frozen });
	});

	/** The outline the columns' levels make: one group per run, at each level. */
	protected readonly columnGroups = computed<readonly HubOutlineGroup[]>(() =>
		outlineGroups(
			this.columns().map((column) => column.level ?? 0),
			(index) => this.columns()[index]?.key ?? String(index)
		)
	);

	/** The columns a folded group takes out, by index. */
	protected readonly hiddenColumns = computed<ReadonlySet<number>>(
		() =>
			new Set(
				collapsedMembers(
					this.columns().map((column) => column.level ?? 0),
					this.columnGroups(),
					this.collapsedColumns()
				)
			)
	);

	/** The outline the rows' levels make: one group per run, at each level. */
	protected readonly rowGroups = computed<readonly HubOutlineGroup[]>(() =>
		outlineGroups(
			this.rows().map((row) => this.rowLevel()(row) ?? 0),
			(index) => this.keys()[index]
		)
	);

	/** The rows a folded group or a filter takes out, by index. */
	protected readonly hiddenRows = computed<ReadonlySet<number>>(() => {
		const folded = collapsedMembers(
			this.rows().map((row) => this.rowLevel()(row) ?? 0),
			this.rowGroups(),
			this.collapsedRows()
		);
		const filtered = this.filteredOut();

		return new Set(filtered.size ? [...folded, ...filtered] : folded);
	});

	/** The index of the column the rows are grouped by, or -1 when there is none or the key names no column. */
	protected readonly groupColumn = computed(() => {
		const key = this.groupBy();

		return key === null ? -1 : this.columns().findIndex((column) => column.key === key);
	});

	/** The figure columns a band sums, in order, leaving out the one the rows are grouped by. */
	private readonly summedColumns = computed<readonly number[]>(() => {
		const grouped = this.groupColumn();
		const hidden = this.hiddenColumns();

		return this.columns()
			.map((column, index) => ({ column, index }))
			.filter(
				({ column, index }) =>
					(column.kind === 'number' || column.kind === 'currency') && index !== grouped && !hidden.has(index)
			)
			.map(({ index }) => index);
	});

	/** The bands to draw, keyed by the row each one sits above. */
	protected readonly bandsByRow = computed<ReadonlyMap<number, HubSpreadsheetRowBand>>(() => {
		const groupCol = this.groupColumn();

		if (groupCol < 0) {
			return new Map();
		}

		const hidden = this.hiddenRows();
		const shown = this.keys()
			.map((_, index) => index)
			.filter((index) => !hidden.has(index));
		const frozen = Math.min(this.frozenRows(), this.rows().length);

		return new Map(
			rowBands(shown, this.grid(), groupCol, this.summedColumns())
				.filter((band) => band.first >= frozen)
				.map((band) => [band.first, band])
		);
	});

	/**
	 * How many drawn columns a band's label takes: everything before the first figure column, so the
	 * value has room to read and the sums land under the columns they add up.
	 */
	protected readonly bandLabelSpan = computed(() => {
		const sums = new Set(this.summedColumns());
		const first = this.drawnColumns().findIndex((index) => sums.has(index));

		return first > 0 ? first : 1;
	});

	/** The drawn columns after a band's label, each of which holds a sum or nothing. */
	protected readonly bandColumns = computed(() => this.drawnColumns().slice(this.bandLabelSpan()));

	/**
	 * Whether rows can be moved now: never while a filter is on, since a move counted in the data
	 * would jump over rows the reader cannot see, and one counted on screen has no place to land
	 * among them that the reader could predict.
	 */
	protected readonly canMoveRows = computed(() => this.reorderableRows() && !this.filtering());

	/** Whether any filterable column has a filter that asks for something. */
	protected readonly filtering = computed(() =>
		this.columns().some((column) => column.filterable && isFilterActive(this.filters()[column.key]))
	);

	/**
	 * Rows a filter leaves on screen even though they no longer match, until the filters change.
	 *
	 * A row the reader has just added is empty and matches almost no filter, and a row whose filtered
	 * value they have just typed over may stop matching it: both would vanish under their hands.
	 * Excel keeps them until the filter is applied again, and so does this — any change to `filters`
	 * is that reapplying, and empties the set. Held by row key, so a reload keeps them.
	 */
	readonly #keptRows = linkedSignal<HubSpreadsheetFilters, ReadonlySet<string>>({
		source: this.filters,
		computation: () => new Set<string>()
	});

	/** The row keys from before the sheet asked for new rows, to tell the new ones when they land. */
	#keysBeforeInsert: ReadonlySet<string> | null = null;

	/** The rows the filters take off the screen, by their place in the data. */
	protected readonly filteredOut = computed<ReadonlySet<number>>(() => {
		if (!this.filtering()) {
			return new Set<number>();
		}

		const kept = this.#keptRows();
		const keys = this.keys();

		return new Set(filteredOutRows(this.grid(), this.columns(), this.filters(), (row) => kept.has(keys[row])));
	});

	/**
	 * The rows a filter leaves on screen, in order.
	 *
	 * The space the keyboard, a paste and a fill count in while a filter is on: the row below is the
	 * next one shown, never one the reader cannot see.
	 */
	private readonly shownRows = computed<readonly number[]>(() => {
		const hidden = this.filteredOut();

		return this.keys()
			.map((_, index) => index)
			.filter((index) => !hidden.has(index));
	});

	/** The columns that belong to a group, so the run can be tinted while it is out. */
	protected readonly groupedColumns = computed<ReadonlySet<number>>(() => {
		const grouped = new Set<number>();

		for (const group of this.columnGroups()) {
			for (let index = group.start; index <= group.end; index++) {
				grouped.add(index);
			}
		}

		return grouped;
	});

	/** The rows that belong to a group. */
	protected readonly groupedRows = computed<ReadonlySet<number>>(() => {
		const grouped = new Set<number>();

		for (const group of this.rowGroups()) {
			for (let index = group.start; index <= group.end; index++) {
				grouped.add(index);
			}
		}

		return grouped;
	});

	/** The last row of the sheet that is not folded away, or -1 when there is none. */
	private readonly lastDrawnRow = computed(() => {
		const hidden = this.hiddenRows();

		for (let row = this.rows().length - 1; row >= 0; row--) {
			if (!hidden.has(row)) {
				return row;
			}
		}

		return -1;
	});

	/** The column indices in the document: frozen ones first, folded ones out. */
	protected readonly drawnColumns = computed<number[]>(() => {
		const total = this.columns().length;
		const frozen = Math.min(this.frozenColumns(), total);
		const window = this.columnWindow();
		const hidden = this.hiddenColumns();
		const drawn: number[] = [];

		for (let index = 0; index < frozen; index++) {
			if (!hidden.has(index)) {
				drawn.push(index);
			}
		}

		for (let index = window.start; index <= window.end; index++) {
			if (!hidden.has(index)) {
				drawn.push(index);
			}
		}

		return drawn;
	});

	/**
	 * How many cells a row of the sheet actually holds, spacers included.
	 *
	 * What a spacer row has to span. `bounds().cols` would be wrong whenever the columns are
	 * windowed — it counts the columns the sheet has, not the ones in the document — and a colspan
	 * that overshoots stretches the table wider than its own header.
	 */
	protected readonly drawnCellCount = computed(() => {
		const window = this.columnWindow();

		return this.drawnColumns().length + (window.before > 0 ? 1 : 0) + (window.after > 0 ? 1 : 0);
	});

	/** The row indices in the document: frozen ones first, folded ones out. */
	protected readonly drawnRows = computed<number[]>(() => {
		const total = this.rows().length;
		const frozen = Math.min(this.frozenRows(), total);
		const window = this.rowWindow();
		const hidden = this.hiddenRows();
		const drawn: number[] = [];

		for (let index = 0; index < frozen; index++) {
			if (!hidden.has(index)) {
				drawn.push(index);
			}
		}

		for (let index = window.start; index <= window.end; index++) {
			if (!hidden.has(index)) {
				drawn.push(index);
			}
		}

		return drawn;
	});

	/** The names a formula can use; the rejected ones are reported where a developer will see them. */
	private readonly formulaNames = computed(() => {
		const { valid, invalid } = normalizeFormulaNames(this.names());

		if (invalid.length && isDevMode()) {
			console.warn(
				`hub-spreadsheet: ignored invalid or duplicated formula names: ${invalid.join(', ')}. A name starts with a letter or underscore, ` +
					'uses only letters, digits and underscores, and is neither a function nor a cell address such as A1.'
			);
		}

		return valid;
	});

	/** Every cell, worked out once per change of rows or columns rather than on every paint. */
	protected readonly grid = computed<HubSpreadsheetCell[][]>(() => {
		const columns = this.columns();
		const cells = this.rows().map((row) => columns.map((column) => column.cell(row)));

		if (!this.formulas()) {
			return cells;
		}

		const places = new Map(columns.map((column, index) => [column.key, index]));
		const sheet = evaluateSheet({
			rows: this.rows(),
			columns,
			names: this.formulaNames(),
			raw: (rowIndex, column) => cells[rowIndex]?.[places.get(column.key) ?? -1]?.value ?? null
		});

		return cells.map((line, rowIndex) =>
			line.map((cell, colIndex) => {
				const column = columns[colIndex];

				// Either the row holds a formula, or the column carries one for every row.
				if (!isFormula(cell.value) && !column.formula) {
					return cell;
				}

				const result = sheet[rowIndex]?.[column.key];

				// The value stays the formula: it is what the editor opens on and what the
				// clipboard carries. What changes is what the cell shows.
				return {
					...cell,
					text: result?.failure ? formulaErrorText(result.failure) : displayValue(result?.value ?? null, column)
				};
			})
		);
	});

	/**
	 * The appended value of every cell whose column has one, null elsewhere.
	 *
	 * Kept apart from `grid` so the cell shape owners return stays untouched. An appended value is
	 * editable on its own terms: a locked quantity can still take a unit, and the reverse.
	 */
	private readonly appendGrid = computed(() => {
		const columns = this.columns();

		return this.rows().map((row) =>
			columns.map((column) => {
				if (!column.append) {
					return null;
				}

				const { value, editable } = column.append.cell(row);

				return { value, label: appendLabel(value, column.append), editable: !!editable && !this.readonly() };
			})
		);
	});

	/** The cell whose appended list is open, if any. */
	private readonly appendOpen = signal<HubGridCoords | null>(null);

	/** Which suggestion the keyboard is on, or -1 when the reader has not moved into the list. */
	private readonly suggestionAt = signal(-1);

	/**
	 * Where the list of suggestions is anchored, in the host's own coordinates.
	 *
	 * The list used to be drawn inside the cell, and the scroll area — which is what makes the
	 * sheet scroll — clipped it: on the last row it fell below the viewport and was never seen,
	 * which is exactly the row a total is written in. It hangs off the host now, like the
	 * structural menu, where no scroll area can cut it. `top` opens below the cell and `bottom`
	 * above it, only one of the two ever being set; both null until the sheet has been measured.
	 */
	protected readonly suggestionsAt = signal<{
		readonly x: number;
		readonly top: number | null;
		readonly bottom: number | null;
		readonly maxWidth: number;
	} | null>(null);

	/**
	 * Whether the cell being edited opens the plain field, which is the only editor the list of
	 * suggestions belongs to.
	 *
	 * A list, a calendar or a host-supplied editor owns its own keystrokes, and the formula
	 * language is not what is being typed there. While the list was drawn inside the field's own
	 * branch that was true by construction; lifted to the host it has to be said.
	 */
	private readonly editingField = computed(() => {
		const active = this.active();

		if (!active || !this.editing()) {
			return false;
		}

		return (
			!this.editorFor(active.col) &&
			!this.hostedControl(active.row, active.col) &&
			this.columns()[active.col]?.kind !== 'select'
		);
	});

	/**
	 * What to offer while a formula is being written, or nothing when one is not.
	 *
	 * A formula names columns by an alias the sheet never shows — the header carries a title meant
	 * for people — so without this, writing one means knowing something that is not on screen.
	 */
	protected readonly suggestions = computed<readonly HubFormulaSuggestion[]>(() => {
		if (!this.formulas() || !this.editingField()) {
			return [];
		}

		const columns = this.columns();

		return suggestFormula(this.draft(), {
			aliases: columns.map((column) => column.key),
			titles: Object.fromEntries(columns.map((column) => [column.key, column.header]))
		});
	});

	/** Whether the sheet is showing the list of what can go into a formula. */
	protected readonly suggesting = computed(() => this.suggestions().length > 0);

	/**
	 * The one the keyboard is on, which Enter and Tab put in.
	 *
	 * The first is taken as chosen the moment there is a word being typed, so `=SU` and Tab
	 * finishes it — which is what completing means, and what a reader who has seen a spreadsheet
	 * expects. Nothing is chosen when there is no word: a bare `=`, or a formula that has just
	 * closed a bracket, is a list to look at rather than a completion to accept, and Enter there
	 * means commit.
	 */
	protected readonly suggestionIndex = computed(() => {
		const moved = this.suggestionAt();

		if (moved >= 0 && moved < this.suggestions().length) {
			return moved;
		}

		return formulaFragment(this.draft()).text && this.suggestions().length ? 0 : -1;
	});

	/** Whether a formula is being written, which is when the aliases are worth showing. */
	protected readonly writingFormula = computed(() => this.formulas() && this.editing() && isFormula(this.draft()));

	/**
	 * The draft split into the pieces a formula is made of, so they can be drawn apart.
	 *
	 * Read off the raw draft rather than off the value that is shown, because this is what the
	 * reader is typing: a half-written `=SUM(` still has to say those three things are what they
	 * are, or the colour would only arrive once the formula was already right.
	 */
	protected readonly draftTokens = computed<readonly HubFormulaToken[]>(() => tokenizeFormula(this.draft()));

	/**
	 * Keeps the coloured copy under the field lined up with the field's own text.
	 *
	 * The field scrolls sideways once the formula is longer than the cell, and the copy has no way
	 * to know it did — so it is told, on every scroll and on every keystroke that moves the caret.
	 */
	protected syncTokens(event: Event): void {
		const overlay = this.tokens()?.nativeElement;
		const field = event.target as HTMLElement | null;

		if (overlay && field) {
			overlay.scrollLeft = field.scrollLeft;
		}
	}

	/**
	 * Where the coordinate badges go, in the host's own coordinates, while a formula is written.
	 *
	 * The badges live outside the sheet's frame rather than in its cells — so the frame stays
	 * between them and the table — which also means nothing lines them up for us: every position is
	 * measured off the drawn table. `start` is from the table's leading edge (either one: the sheet
	 * may run the other way), `top` from its top.
	 */
	protected readonly coordColumns = signal<
		readonly { readonly start: number; readonly width: number; readonly letter: string; readonly alias: string }[]
	>([]);
	protected readonly coordRows = signal<
		readonly { readonly top: number; readonly height: number; readonly number: number }[]
	>([]);

	private readonly measureCoords = afterRenderEffect({
		read: () => {
			if (!this.writingFormula()) {
				if (this.coordColumns().length) {
					this.coordColumns.set([]);
				}

				if (this.coordRows().length) {
					this.coordRows.set([]);
				}

				return;
			}

			const host = this.#host.nativeElement;
			const frame = host.getBoundingClientRect();
			const rtl = this.rtl();
			const columns = this.columns();
			const drawn = this.drawnRows();

			this.coordColumns.set(
				[...host.querySelectorAll<HTMLElement>('.hub-spreadsheet__header[data-header]')].map((cell) => {
					const box = cell.getBoundingClientRect();
					const index = Number(cell.dataset['header']);

					return {
						start: Math.round(rtl ? frame.right - box.right : box.left - frame.left),
						width: Math.round(box.width),
						letter: columnLabel(index),
						alias: columns[index]?.key ?? ''
					};
				})
			);

			this.coordRows.set(
				[...host.querySelectorAll<HTMLElement>('.hub-spreadsheet__row')].map((row, position) => {
					const box = row.getBoundingClientRect();

					return {
						top: Math.round(box.top - frame.top),
						height: Math.round(box.height),
						number: (drawn[position] ?? position) + 1
					};
				})
			);
		}
	});

	/**
	 * PROTOTYPE — where each row's floating toggle goes, measured the way the coordinates are.
	 *
	 * Against the host's frame rather than inside a cell, so the toggle floats over the edge of the
	 * sheet instead of travelling with the cells, and re-measured as the sheet scrolls because the
	 * effect reads the scroll signals.
	 */
	protected readonly expansionToggles = signal<
		readonly { readonly top: number; readonly height: number; readonly key: string; readonly open: boolean }[]
	>([]);

	private readonly measureExpansionToggles = afterRenderEffect({
		read: () => {
			// Follow the sheet: reading the scroll puts the layer back on every scroll, the way the
			// frame itself moves.
			this.scrollTop();
			this.scrollLeft();

			if (!this.expandToggle() || !this.expansion()) {
				if (this.expansionToggles().length) {
					this.expansionToggles.set([]);
				}

				return;
			}

			const host = this.#host.nativeElement;
			const frame = host.getBoundingClientRect();
			const drawn = this.drawnRows();

			this.expansionToggles.set(
				[...host.querySelectorAll<HTMLElement>('.hub-spreadsheet__row')].map((row, position) => {
					const box = row.getBoundingClientRect();
					const index = drawn[position] ?? position;

					return {
						top: Math.round(box.top - frame.top),
						height: Math.round(box.height),
						key: this.keys()[index],
						open: this.isExpanded(index)
					};
				})
			);
		}
	});

	/** Opens the row the toggle belongs to, or closes it when it was already the open one. */
	protected toggleByKey(key: string): void {
		this.expandedRow.set(this.expandedRow() === key ? null : key);
	}

	/**
	 * Where each row's grip goes, measured the same way {@link expansionToggles} is: a floating
	 * layer over the frame's leading edge rather than a column the owner has to make room for.
	 * Only the grip of the row under the pointer is drawn; every one is measured so it is ready.
	 */
	protected readonly rowHandles = signal<readonly { readonly top: number; readonly height: number; readonly row: number }[]>(
		[]
	);
	/** Where each column's grip goes, over the top edge of its header. */
	protected readonly columnHandles = signal<
		readonly { readonly start: number; readonly width: number; readonly col: number }[]
	>([]);

	private readonly measureMoveHandles = afterRenderEffect({
		read: () => {
			this.scrollTop();
			this.scrollLeft();
			this.columnWidths();
			this.columns();

			const host = this.#host.nativeElement;
			const frame = host.getBoundingClientRect();

			if (!this.canMoveRows()) {
				if (this.rowHandles().length) {
					this.rowHandles.set([]);
				}
			} else {
				const drawn = this.drawnRows();
				// The empty-state line is drawn as a row too, and there is nothing in it to move.
				const rows = host.querySelectorAll<HTMLElement>('.hub-spreadsheet__row:not(.hub-spreadsheet__row--empty)');

				this.rowHandles.set(
					[...rows].map((row, position) => {
						const box = row.getBoundingClientRect();

						return {
							top: Math.round(box.top - frame.top),
							height: Math.round(box.height),
							row: drawn[position] ?? position
						};
					})
				);
			}

			if (!this.reorderableColumns()) {
				if (this.columnHandles().length) {
					this.columnHandles.set([]);
				}
			} else {
				const rtl = this.rtl();

				this.columnHandles.set(
					[...host.querySelectorAll<HTMLElement>('.hub-spreadsheet__header[data-header]')].map((cell) => {
						const box = cell.getBoundingClientRect();

						return {
							start: Math.round(rtl ? frame.right - box.right : box.left - frame.left),
							width: Math.round(box.width),
							col: Number(cell.dataset['header'])
						};
					})
				);
			}
		}
	});

	/** Forgets which row and column were under the pointer once it leaves the sheet. */
	protected clearHover(): void {
		this.hoveredRow.set(null);
		this.hoveredColumn.set(null);
	}

	/** Starts a column drag from a header, unless the press landed on something clickable the host drew in it. */
	protected startHeaderMove(event: PointerEvent, col: number): void {
		// Something clickable in a header template keeps its press: a button is not a handle.
		if ((event.target as Element | null)?.closest?.('button, a, input, select, textarea, [role="button"]')) {
			return;
		}

		this.startMove(event, 'column', col);
	}

	/**
	 * Starts moving a row or a column, through the shared pointer drag session.
	 *
	 * The session waits for the pointer to travel before it calls anything a drag, so a click on a
	 * header still only clicks; past that it floats a copy of what is moving under the pointer and
	 * scrolls the viewport when the pointer nears its edge. The sheet only works out where the
	 * copy would land and lets the rest make room for it.
	 */
	protected startMove(event: PointerEvent, axis: 'row' | 'column', index: number): void {
		const allowed = axis === 'row' ? this.canMoveRows() : this.reorderableColumns();

		if (event.button !== 0 || !allowed) {
			return;
		}

		const source = this.moveElement(axis, index);

		if (!source) {
			return;
		}

		event.preventDefault();
		event.stopPropagation();
		this.#moveSession?.destroy();

		const box = source.getBoundingClientRect();
		const size = axis === 'row' ? box.height : box.width;

		this.#moveSession = createPointerDragSession({
			startEvent: event,
			sourceEl: source,
			ghostFactory: () => this.moveGhost(axis, index),
			onStart: () => this.move.set({ axis, from: index, to: index, size, travel: 0 }),
			onMove: (x, y) => this.trackMove(x, y),
			onDrop: () => this.commitMove(),
			onCancel: () => undefined,
			onEnd: () => {
				this.#moveSession = null;
				this.move.set(null);
				// The row that was under the pointer is now a different one; the next hover says which.
				this.clearHover();
			}
		});
	}

	/** Whether a row or column is the one being dragged. */
	protected isMoveSource(axis: 'row' | 'column', index: number): boolean {
		const move = this.move();

		return move?.axis === axis && move.from === index;
	}

	/**
	 * Which way a row or column steps aside for the one being dragged: back towards the start
	 * when the dragged one has passed it going forwards, forward when it has passed going back.
	 */
	protected moveShift(axis: 'row' | 'column', index: number): 'back' | 'forward' | null {
		const move = this.move();

		if (move?.axis !== axis || index === move.from) {
			return null;
		}

		if (move.from < move.to && index > move.from && index <= move.to) {
			return 'back';
		}

		if (move.to < move.from && index >= move.to && index < move.from) {
			return 'forward';
		}

		return null;
	}

	/** The element a move drags: the row itself, or the header of the column. */
	private moveElement(axis: 'row' | 'column', index: number): HTMLElement | null {
		const selector = axis === 'row' ? `.hub-spreadsheet__row[aria-rowindex="${index + 1}"]` : `[data-header="${index}"]`;

		return this.#host.nativeElement.querySelector<HTMLElement>(selector);
	}

	/**
	 * Works out where the dragged row or column would land under the pointer.
	 *
	 * Read off the layout offsets rather than the boxes on screen: the rows that step aside are
	 * translated, and measuring them where they are drawn would move the target as they move.
	 */
	private trackMove(x: number, y: number): void {
		const move = this.move();
		const table = this.#host.nativeElement.querySelector<HTMLElement>('.hub-spreadsheet__table');

		if (!move || !table) {
			return;
		}

		const frame = table.getBoundingClientRect();
		const rtl = this.rtl();
		const items =
			move.axis === 'row'
				? [...table.querySelectorAll<HTMLElement>('.hub-spreadsheet__row[aria-rowindex]')].map((row) => ({
						index: Number(row.getAttribute('aria-rowindex')) - 1,
						start: row.offsetTop,
						size: row.offsetHeight
					}))
				: [...table.querySelectorAll<HTMLElement>('.hub-spreadsheet__header[data-header]')].map((cell) => ({
						index: Number(cell.dataset['header']),
						start: rtl ? table.offsetWidth - cell.offsetLeft - cell.offsetWidth : cell.offsetLeft,
						size: cell.offsetWidth
					}));
		const pointer = move.axis === 'row' ? y - frame.top : rtl ? frame.right - x : x - frame.left;
		let to = move.from;

		for (const item of items) {
			const middle = item.start + item.size / 2;

			if (item.index < move.from && pointer < middle) {
				to = Math.min(to, item.index);
			} else if (item.index > move.from && pointer > middle) {
				to = Math.max(to, item.index);
			}
		}

		// How far the dragged one travels to reach its slot: the size of everything it passed.
		const passed = items.filter((item) =>
			to > move.from ? item.index > move.from && item.index <= to : item.index >= to && item.index < move.from
		);
		const travel = passed.reduce((sum, item) => sum + item.size, 0) * (to < move.from ? -1 : 1);

		if (to !== move.to || travel !== move.travel) {
			this.move.set({ ...move, to, travel });
		}
	}

	/** Reports where a dragged row or column was dropped, if it moved at all. */
	private commitMove(): void {
		const move = this.move();

		if (!move || move.from === move.to) {
			return;
		}

		const { from, to } = move;

		if (move.axis === 'row') {
			const keys = this.keys();

			this.rowMoved.emit({ from, to, key: keys[from], keys: moveRow(keys, from, to) });
		} else {
			const keys = this.columns().map((column) => column.key);

			this.columnMoved.emit({ from, to, key: keys[from], keys: moveColumn(keys, from, to) });
		}
	}

	/**
	 * The copy that follows the pointer: the row, or the column's header and its drawn cells, in a
	 * table of their own. Cloned nodes keep the sheet's style scoping, so they look like the sheet;
	 * what is inherited from the host — font and surface — is copied across by hand.
	 */
	private moveGhost(axis: 'row' | 'column', index: number): HTMLElement {
		const host = this.#host.nativeElement;
		const source = host.querySelector<HTMLElement>('.hub-spreadsheet__table')!;
		const table = source.cloneNode(false) as HTMLElement;
		const style = getComputedStyle(host);

		table.removeAttribute('role');
		table.setAttribute('aria-hidden', 'true');
		table.style.tableLayout = 'fixed';
		table.style.font = style.font;
		table.style.color = style.color;
		table.style.background = surfaceOf(host);
		table.style.opacity = '0.92';
		table.style.boxShadow = '0 0.5rem 1.25rem rgb(0 0 0 / 18%)';

		const clone = (cell: HTMLElement): HTMLElement => {
			const copy = cell.cloneNode(true) as HTMLElement;

			copy.style.inlineSize = `${cell.offsetWidth}px`;
			copy.style.position = 'static';

			return copy;
		};

		if (axis === 'row') {
			const row = this.moveElement('row', index)!;
			const copy = row.cloneNode(false) as HTMLElement;

			row.querySelectorAll<HTMLElement>(':scope > td').forEach((cell) => copy.appendChild(clone(cell)));
			table.appendChild(copy);
		} else {
			const header = document.createElement('tr');

			header.appendChild(clone(this.moveElement('column', index)!));
			table.appendChild(header);
			host.querySelectorAll<HTMLElement>(`[data-cell$="-${index}"]`).forEach((cell) => {
				const row = document.createElement('tr');

				row.appendChild(clone(cell));
				table.appendChild(row);
			});
		}

		return table;
	}

	/**
	 * Where each column group's toggle goes, measured off the headers it folds.
	 *
	 * At the trailing edge of the group, or — when the group is folded and has no header of its own
	 * — at the trailing edge of the column before it, so the way back in stays where the group was.
	 */
	protected readonly columnToggles = signal<
		readonly { readonly id: string; readonly toggle: number; readonly open: boolean }[]
	>([]);

	private readonly measureColumnToggles = afterRenderEffect({
		read: () => {
			this.scrollTop();
			this.scrollLeft();

			const groups = this.columnGroups();

			if (!groups.length) {
				if (this.columnToggles().length) {
					this.columnToggles.set([]);
				}

				return;
			}

			const host = this.#host.nativeElement;
			const frame = host.getBoundingClientRect();
			const rtl = this.rtl();
			const folded = new Set(this.collapsedColumns());
			const headers = [...host.querySelectorAll<HTMLElement>('.hub-spreadsheet__header[data-header]')];

			const boxAt = (index: number) => {
				const cell = headers.find((one) => Number(one.dataset['header']) === index);

				return cell ? cell.getBoundingClientRect() : null;
			};
			const leadingAt = (index: number): number | null => {
				const box = boxAt(index);

				return box ? Math.round(rtl ? frame.right - box.right : box.left - frame.left) : null;
			};
			const trailingAt = (index: number): number | null => {
				if (index < 0) {
					return 0;
				}

				const box = boxAt(index);

				return box ? Math.round(rtl ? frame.right - box.left : box.right - frame.left) : null;
			};

			// A folded run is not drawn, so its edge is the one it left behind: the leading edge of
			// the column that follows it, or the trailing edge of the one before when it was last.
			const drawn = this.drawnColumns();
			const boundaryOf = (group: HubOutlineGroup): number | null => {
				const after = drawn.find((index) => index > group.end);

				if (after !== undefined) {
					return leadingAt(after);
				}

				const before = [...drawn].reverse().find((index) => index < group.start);

				return before !== undefined ? trailingAt(before) : 0;
			};

			this.columnToggles.set(
				groups
					.map((group) => {
						const open = !folded.has(group.id);
						const toggle = open ? trailingAt(group.end) : boundaryOf(group);

						return toggle === null ? null : { id: group.id, toggle, open };
					})
					.filter((one): one is { id: string; toggle: number; open: boolean } => one !== null)
			);
		}
	});

	/** Folds a column group away, or brings it back when it was folded. */
	protected toggleColumnGroup(id: string): void {
		this.animateFold(() =>
			this.collapsedColumns.update((collapsed) =>
				collapsed.includes(id) ? collapsed.filter((one) => one !== id) : [...collapsed, id]
			)
		);
	}

	/**
	 * Runs a fold with the browser's own transition around it.
	 *
	 * The sheet draws one state or the other and nothing between: a folded group is simply not in
	 * the document, so there is no width to animate. What it asks the browser for instead is a cross
	 * -fade between the two states, through the View Transition API where it exists — and does the
	 * fold with no transition where it does not, rather than leaving it undone.
	 */
	private animateFold(update: () => void): void {
		const doc = document as Document & { startViewTransition?: (callback: () => void) => unknown };

		if (typeof doc.startViewTransition === 'function') {
			doc.startViewTransition(update);
		} else {
			update();
		}
	}

	/**
	 * Where each row group's toggle goes, measured off the rows it folds.
	 *
	 * At the vertical middle of the row whose fold it is, at the frame's leading edge — a handle on
	 * the heading, not a cell's control.
	 */
	protected readonly rowGroupToggles = signal<
		readonly { readonly id: string; readonly toggle: number; readonly open: boolean }[]
	>([]);

	private readonly measureRowGroupToggles = afterRenderEffect({
		read: () => {
			this.scrollTop();
			this.scrollLeft();

			const groups = this.rowGroups();

			if (!groups.length) {
				if (this.rowGroupToggles().length) {
					this.rowGroupToggles.set([]);
				}

				return;
			}

			const host = this.#host.nativeElement;
			const frame = host.getBoundingClientRect();
			const rows = [...host.querySelectorAll<HTMLElement>('.hub-spreadsheet__row')];
			const drawn = this.drawnRows();
			const folded = new Set(this.collapsedRows());

			const boxAt = (index: number) => {
				const position = drawn.indexOf(index);
				const row = position === -1 ? null : rows[position];

				return row ? row.getBoundingClientRect() : null;
			};

			// A folded run is not drawn, so its edge is the one it left behind: the top of the row
			// that follows it, or the bottom of the one before when it was last.
			const boundaryOf = (group: HubOutlineGroup): number => {
				const after = drawn.find((index) => index > group.end);
				const box = after !== undefined ? boxAt(after) : null;

				if (box) {
					return Math.round(box.top - frame.top);
				}

				const before = [...drawn].reverse().find((index) => index < group.start);
				const last = before !== undefined ? boxAt(before) : null;

				return last ? Math.round(last.bottom - frame.top) : 0;
			};

			this.rowGroupToggles.set(
				groups
					.map((group) => {
						const open = !folded.has(group.id);

						if (open) {
							const box = boxAt(group.end);

							return box === null
								? null
								: { id: group.id, toggle: Math.round(box.top - frame.top + box.height / 2), open };
						}

						return { id: group.id, toggle: boundaryOf(group), open };
					})
					.filter((one): one is { id: string; toggle: number; open: boolean } => one !== null)
			);
		}
	});

	/** Folds a row group away, or brings it back when it was folded. */
	protected toggleRowGroup(id: string): void {
		this.animateFold(() =>
			this.collapsedRows.update((collapsed) =>
				collapsed.includes(id) ? collapsed.filter((one) => one !== id) : [...collapsed, id]
			)
		);
	}

	/**
	 * Puts the list of suggestions back on its cell once the frame has shifted for a formula.
	 *
	 * The list is placed from the cell's own rectangle, and writing the first `=` moves every cell
	 * down and in to make room for the coordinates — so the place the list was given when the cell
	 * opened is a place the cell has since left.
	 */
	private readonly placeSuggestionsOnRender = afterRenderEffect({
		read: () => {
			if (this.writingFormula() && this.suggesting()) {
				this.placeSuggestions();
			}
		}
	});

	/** The letters a column answers to in a formula: A, B … Z, AA. */
	protected columnLetter(index: number): string {
		return columnLabel(index);
	}

	/**
	 * Writes a column's alias into the formula being written, from its header badge.
	 *
	 * Nothing when no formula is being written: the badge also shows outside one, as a reading of
	 * what the column is called, and a click there has nothing to write into.
	 */
	protected insertAlias(alias: string): void {
		if (this.writingFormula()) {
			this.useSuggestion({ label: alias, kind: 'column', insert: `[${alias}]` });
		}
	}

	/** Puts a suggestion into the draft and leaves the caret where the next thing is typed. */
	protected useSuggestion(suggestion: HubFormulaSuggestion): void {
		const editor = this.editorField();
		const caret = editor?.selectionStart ?? this.draft().length;
		const applied = applySuggestion(this.draft(), suggestion, caret);

		this.writeDraft(applied.draft, applied.caret);
	}

	/** The field a formula is being written in, when there is one. */
	private editorField(): HTMLInputElement | null {
		return this.#host.nativeElement.querySelector<HTMLInputElement>('input.hub-spreadsheet__editor');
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

		this.draft.set(text);
		this.suggestionAt.set(-1);

		if (editor) {
			editor.value = text;
			editor.focus();
			editor.setSelectionRange(caret, caret);
		}
	}

	/** Starts pointing at cells to put their reference into the formula being written. */
	protected beginPointing(row: number, col: number): void {
		this.pointAnchor.set({ row, col });
		this.pointTarget.set({ row, col });
	}

	/** Gives up on a pointing gesture without writing anything. */
	private cancelPointing(): void {
		this.pointAnchor.set(null);
		this.pointTarget.set(null);
	}

	/**
	 * Writes the pointed rectangle into the formula as a reference and ends the gesture.
	 *
	 * A single cell goes in as `B3`; more than one as `B3:D7`, the way a spreadsheet names a
	 * rectangle. Coordinates rather than aliases, because that is what pointing at cells means:
	 * an alias names a whole column, and there is no alias for one cell or for a patch of them.
	 */
	private commitPointing(): void {
		const anchor = this.pointAnchor();
		const target = this.pointTarget();

		this.cancelPointing();

		if (!anchor || !target) {
			return;
		}

		const range = gridRangeBetween(anchor, target);
		const near = formatCoordinate({ row: range.top, col: range.left });
		const far = formatCoordinate({ row: range.bottom, col: range.right });
		const reference = near === far ? near : `${near}:${far}`;
		const editor = this.editorField();
		const caret = editor?.selectionStart ?? this.draft().length;

		this.writeDraft(this.draft().slice(0, caret) + reference + this.draft().slice(caret), caret + reference.length);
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
	private placeSuggestions(): void {
		const active = this.active();

		if (!active) {
			this.suggestionsAt.set(null);

			return;
		}

		const cell = this.#host.nativeElement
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
		const fromStart = this.rtl() ? window.innerWidth - cell.right : cell.left;
		const x = Math.max(0, Math.min(fromStart, window.innerWidth - width));

		// Below is the default; above only when below is the shorter side, so the list does not
		// cover the rows the reader is writing between.
		const roomBelow = window.innerHeight - cell.bottom;
		const above = roomBelow < wanted && cell.top > roomBelow;

		this.suggestionsAt.set({
			x,
			top: above ? null : cell.bottom,
			bottom: above ? window.innerHeight - cell.top : null,
			maxWidth: Math.max(width, window.innerWidth - x)
		});
	}

	/**
	 * Whether a cell is worked out from a formula rather than typed.
	 *
	 * Two ways to be one: the row holds the text of a formula, or the column declares one and every
	 * cell of it answers with it. Only when the sheet reads formulas at all — with that off, a
	 * leading `=` is just the character somebody typed, and marking it would be a lie.
	 */
	protected isFormulaCell(row: number, col: number): boolean {
		if (!this.formulas()) {
			return false;
		}

		const cell = this.grid()[row]?.[col];

		return !!cell && (isFormula(cell.value) || !!this.columns()[col]?.formula);
	}

	/** Whether a cell is showing a formula that could not be worked out. */
	protected hasFormulaError(row: number, col: number): boolean {
		const cell = this.grid()[row]?.[col];

		const fromColumn = !!this.columns()[col]?.formula;

		return !!cell && (isFormula(cell.value) || fromColumn) && FORMULA_ERRORS.includes(cell.text ?? '');
	}

	protected readonly keys = computed(() => {
		const keyOf = this.rowKey();

		return this.rows().map((row) => keyOf(row));
	});

	protected readonly range = computed<HubGridRange | null>(() => {
		const active = this.active();

		if (!active) {
			return null;
		}

		const base = clampGridRange(gridRangeBetween(this.anchor() ?? active, active), this.bounds());

		// A range that clips a merge cannot be copied, filled or cleared coherently, so it grows
		// until every block it touches is inside it — which is what Excel does too.
		return base ? clampGridRange(coversRange(this.spanMap(), base), this.bounds()) : null;
	});

	/**
	 * Every rectangle the reader has picked: the ones held with `Ctrl`, and the live one last.
	 *
	 * Trimmed to the grid on every read for the same reason one rectangle is — rows come and go
	 * under a live selection, and a stale rectangle would be cleared or copied against cells that
	 * are not there any more.
	 */
	protected readonly selection = computed<readonly HubGridRange[]>(() => {
		const live = this.range();
		const kept = clampGridSelection(this.extraRanges(), this.bounds());

		return live ? addGridRange(kept, live) : kept;
	});

	/** Whether the reader has picked more than one rectangle. */
	protected readonly disjoint = computed(() => this.selection().length > 1);

	/**
	 * Keeps the cursor where it was when the rows are replaced by a reload after a save, and drops
	 * it only once it points at nothing. Typing a value and pressing Enter has to land on the cell
	 * below even when the saved figures come back as fresh objects.
	 */
	private readonly reconcile = effect(() => {
		const { rows, cols } = this.bounds();

		untracked(() => {
			const active = this.active();

			if (active && (active.row >= rows || active.col >= cols)) {
				this.active.set(null);
				this.anchor.set(null);
				this.extraRanges.set([]);
				this.editing.set(false);
			}
		});
	});

	/**
	 * Drops the unsaved text of a cell whose row or column has left the sheet.
	 *
	 * That cell can no longer be shown or corrected, and a draft kept for it would hold back, for
	 * good, a save that waits on {@link invalidDrafts} being empty.
	 */
	private readonly pruneDrafts = effect(() => {
		const keys = this.keys();
		const columns = this.columns();

		untracked(() => {
			const entries = Object.entries(this.invalidDrafts());

			// The usual case, and the one a reload of ten thousand rows must not pay for.
			if (!entries.length) {
				return;
			}

			const rows = new Set(keys);
			const aliases = new Set(columns.map((column) => column.key));
			// Split at the last tab: an alias is an identifier, while a row key may be any text.
			const kept = entries.filter(([key]) => {
				const tab = key.lastIndexOf('\t');

				return rows.has(key.slice(0, tab)) && aliases.has(key.slice(tab + 1));
			});

			if (kept.length < entries.length) {
				this.invalidDrafts.set(Object.fromEntries(kept));
			}
		});
	});

	/**
	 * Keeps on screen the rows that arrive after the sheet asked for them — through its menu, or to
	 * fit a paste — so a new, empty row does not land straight behind the filter.
	 */
	private readonly keepInsertedRows = effect(() => {
		const keys = this.keys();

		untracked(() => {
			const before = this.#keysBeforeInsert;
			const added = before ? keys.filter((key) => !before.has(key)) : [];

			if (added.length) {
				this.#keysBeforeInsert = null;
				this.keepRows(added);
			}
		});
	});

	/**
	 * Moves the cursor off a row a filter has just hidden, onto the next row still shown, or the last
	 * one when none follows. A cursor on a row that is not drawn would leave the sheet without a tab
	 * stop, and the next key would act on a cell the reader cannot see.
	 */
	private readonly leaveFilteredRow = effect(() => {
		const hidden = this.filteredOut();

		untracked(() => {
			const active = this.active();

			if (!active || !hidden.has(active.row)) {
				return;
			}

			const shown = this.shownRows();
			const row = shown.find((index) => index > active.row) ?? shown.at(-1);

			this.editing.set(false);
			this.anchor.set(null);
			this.extraRanges.set([]);
			this.active.set(row === undefined ? null : { row, col: active.col });
		});
	});

	/**
	 * Carries out a {@link focusCell} once the row it names is in the sheet.
	 *
	 * The host usually asks right after adding the row, before its rows have reached the sheet, so
	 * the request waits for them rather than failing on a row that is about to exist.
	 */
	private readonly applyPendingFocus = effect(() => {
		const pending = this.#pendingFocus();
		const row = pending ? this.keys().indexOf(pending.rowKey) : -1;

		if (!pending || row < 0) {
			return;
		}

		untracked(() => {
			this.#pendingFocus.set(null);

			const col =
				pending.column === undefined
					? this.grid()[row].findIndex((cell) => cell.editable)
					: this.columns().findIndex((column) => column.key === pending.column);

			if (col >= 0) {
				this.leaveEdit();
				this.moveTo({ row, col }, false);

				// A yes/no cell has no field: opening it would turn it over.
				if (pending.edit && this.columns()[col].kind !== 'boolean') {
					this.startEdit(undefined);
				}
			}
		});
	});

	/**
	 * Keeps the viewport's measurements up to date while virtualising.
	 *
	 * In the read phase, like the frozen offsets: reading layout while the browser is writing one
	 * forces a reflow in the middle of it, which is how a grid loses frames exactly when it is
	 * being scrolled.
	 *
	 * It settles rather than loops. Measuring feeds the window, the window changes what is drawn,
	 * and the next pass measures the same numbers — a signal set to the value it already holds
	 * tells nobody, so the third pass does not happen. It reads `drawnRows` so that a sheet whose
	 * data arrives later is measured when its first row finally exists, which is the common case
	 * and the one a single measurement at birth gets wrong.
	 */
	private readonly measureViewport = afterRenderEffect({
		read: () => {
			if (!this.virtual()) {
				return;
			}

			this.drawnRows();
			this.onViewportScroll();
		}
	});

	/**
	 * The width of every column, read off the headers by the index they carry.
	 *
	 * By index and not by position, because a windowed header holds the frozen columns and then
	 * the ones in view — so the third header in the document is rarely the third column. A width
	 * that is not on screen keeps whatever was measured last, which is what makes windowing the
	 * columns possible at all: they are measured once, while the sheet is still drawing them all.
	 */
	private readColumnWidths(): number[] {
		const total = this.columns().length;
		const known = [...this.measuredColumnWidths()];

		known.length = total;

		for (const header of this.#host.nativeElement.querySelectorAll<HTMLElement>('.hub-spreadsheet__header')) {
			const index = Number(header.getAttribute('data-header'));
			const width = header.getBoundingClientRect().width;

			if (Number.isInteger(index) && index >= 0 && index < total && width > 0) {
				known[index] = width;
			}
		}

		const measured = Array.from(known, (width) => width ?? 0);
		const previous = this.measuredColumnWidths();

		// Only when something actually moved. A fresh array is a fresh reference, and a reference
		// set after every render is a render after every render: the measurement feeds the window,
		// the window is drawn, and the drawing measures again for ever.
		if (measured.length !== previous.length || measured.some((width, index) => width !== previous[index])) {
			this.measuredColumnWidths.set(measured);
		}

		return measured;
	}

	/**
	 * Measures the frozen tracks after every render and turns the sizes into offsets.
	 *
	 * Reading layout has to happen in the read phase or it forces a synchronous reflow in the
	 * middle of writing one, which is the classic way a grid loses frames while scrolling.
	 */
	private readonly measureFrozen = afterRenderEffect({
		read: () => {
			const columns = this.frozenColumns();
			const rows = this.frozenRows();
			const widths = this.readColumnWidths();

			if (columns <= 0 && rows <= 0) {
				this.columnOffsets.set([]);
				this.rowOffsets.set([]);
				return;
			}

			const host = this.#host.nativeElement;
			const bodyRows = [...host.querySelectorAll<HTMLElement>('.hub-spreadsheet__row')];

			this.columnOffsets.set(frozenOffsets(widths, columns));

			// Frozen rows start below the header, which is itself pinned at the top.
			const headerHeight =
				host.querySelector<HTMLElement>('.hub-spreadsheet__header')?.getBoundingClientRect().height ?? 0;

			this.rowOffsets.set(
				frozenOffsets(
					bodyRows.map((row) => row.getBoundingClientRect().height),
					rows
				).map((offset) => offset + Math.round(headerHeight))
			);
		}
	});

	/**
	 * Whether a column is pinned.
	 *
	 * Answered from the input alone, never from the measurement. A cell is taken out of the flow
	 * because the caller asked for it; the measured offset only decides where it lands. Gating
	 * the two on the same signal would leave the pane unpinned for the frame before the first
	 * measurement, and permanently unpinned anywhere the render hooks do not run.
	 */
	protected isFrozenColumn(col: number): boolean {
		return col < Math.min(this.frozenColumns(), this.bounds().cols);
	}

	/** Whether a row is pinned. Same reasoning as {@link isFrozenColumn}. */
	protected isFrozenRow(row: number): boolean {
		return row < Math.min(this.frozenRows(), this.bounds().rows);
	}

	/** Where a frozen column sits, once measured; null until then, and the stylesheet pins it at zero. */
	protected columnOffsetOf(col: number): number | null {
		return this.isFrozenColumn(col) ? (this.columnOffsets()[col] ?? null) : null;
	}

	/** Where a frozen row sits, once measured. */
	protected rowOffsetOf(row: number): number | null {
		return this.isFrozenRow(row) ? (this.rowOffsets()[row] ?? null) : null;
	}

	protected isColumnEdge(col: number): boolean {
		return isFrozenEdge(col, Math.min(this.frozenColumns(), this.bounds().cols));
	}

	protected isRowEdge(row: number): boolean {
		return isFrozenEdge(row, Math.min(this.frozenRows(), this.bounds().rows));
	}

	/** Whether a cell is swallowed by a merge, and therefore not rendered. */
	protected isHidden(row: number, col: number): boolean {
		return isCovered(this.spanMap(), { row, col });
	}

	/** How many rows a cell occupies; null leaves the attribute off. */
	protected rowSpanOf(row: number, col: number): number | null {
		const span = spanAt(this.spanMap(), { row, col });

		return span && span.rowSpan > 1 ? span.rowSpan : null;
	}

	/** How many columns a cell occupies; null leaves the attribute off. */
	protected colSpanOf(row: number, col: number): number | null {
		const span = spanAt(this.spanMap(), { row, col });

		return span && span.colSpan > 1 ? span.colSpan : null;
	}

	/**
	 * Whether a cell reaches the trailing edge of the sheet, counting the columns it spans.
	 *
	 * Asked rather than guessed with `:last-child`. Once cells can be swallowed by a merge, the
	 * last one drawn in a row is not the one in the last column — in a row where the rightmost
	 * block is covered it is the cell before it, and that is the one that would lose its border.
	 */
	protected reachesEnd(row: number, col: number): boolean {
		const span = spanAt(this.spanMap(), { row, col });

		return col + (span?.colSpan ?? 1) - 1 >= this.bounds().cols - 1;
	}

	/**
	 * Which bottom corner of the frame a cell sits in, if any.
	 *
	 * The frame is rounded, and a cell there is square: the cursor's outline and a selection's tint
	 * stuck out past the curve. Such a cell takes the rounding itself. Only the last row that is drawn
	 * and not followed by an open row reaches the bottom; the leading corner is the first column
	 * drawn and the trailing one the column that reaches the end of the sheet.
	 */
	protected cornerOf(row: number, col: number): 'start' | 'end' | 'both' | null {
		const span = spanAt(this.spanMap(), { row, col });
		const last = this.lastDrawnRow();

		if (last < 0 || row + (span?.rowSpan ?? 1) - 1 !== last || this.isExpanded(last)) {
			return null;
		}

		const start = col === this.drawnColumns()[0];
		const end = this.reachesEnd(row, col);

		return start && end ? 'both' : start ? 'start' : end ? 'end' : null;
	}

	protected isActive(row: number, col: number): boolean {
		const active = this.active();

		return !!active && active.row === row && active.col === col;
	}

	protected isSelected(row: number, col: number): boolean {
		return isWithinGridSelection({ row, col }, this.selection());
	}

	/** Whether a press is being dragged out to point a reference into the formula being written. */
	protected readonly pointing = computed(() => !!this.pointAnchor());

	/**
	 * The rectangle a pointing gesture currently covers, or null when none is in progress.
	 *
	 * Drawn on the cells rather than kept out of sight, because the whole point of pointing is to
	 * see what is about to go into the formula before letting go of it.
	 */
	protected readonly pointedRange = computed<HubGridRange | null>(() => {
		const anchor = this.pointAnchor();
		const target = this.pointTarget();

		return anchor && target ? gridRangeBetween(anchor, target) : null;
	});

	protected isPointed(row: number, col: number): boolean {
		const range = this.pointedRange();

		return !!range && isWithinGridRange({ row, col }, range);
	}

	protected tabIndexOf(row: number, col: number): number {
		// With no cursor the tab stop is the first cell, which a filter may have hidden.
		const fallback = this.filteredOut().size ? { row: this.shownRows()[0] ?? 0, col: 0 } : null;

		return gridCellTabIndex({ row, col }, this.active() ?? fallback, 'roving');
	}

	protected stateOf(row: number, col: number): HubSpreadsheetCellState | undefined {
		return this.states()[this.cellKey(row, col)];
	}

	/**
	 * The message a cell is ringed with: the sheet's own when it holds text that was not saved,
	 * which is the more urgent of the two, and otherwise the host's.
	 */
	protected errorOf(row: number, col: number): string | undefined {
		const key = this.cellKey(row, col);
		const text = this.invalidDrafts()[key];

		return text === undefined ? this.errors()[key] : this.say('INVALID_DRAFT', { text });
	}

	/** The text a cell was left holding that is not a value for its column, if any. */
	protected invalidDraftOf(row: number, col: number): string | undefined {
		return this.invalidDrafts()[this.cellKey(row, col)];
	}

	/** How a cell is addressed in the `states` and `errors` maps. */
	private cellKey(row: number, col: number): string {
		return `${this.keys()[row]}\t${this.columns()[col].key}`;
	}

	/**
	 * What a cell shows: its own text when it gives one, otherwise whatever its column makes of
	 * the value — an option's label, a mark for a yes, the value itself for everything else.
	 */
	protected displayOf(cell: HubSpreadsheetCell, column: HubSpreadsheetColumn<TRow>): string {
		if (cell.text !== undefined && cell.text !== null) {
			return cell.text;
		}

		return displayValue(cell.value, column);
	}

	/**
	 * What a hosted control should be for this cell, or null when there is nothing to host.
	 *
	 * Null covers three cases and they are all deliberate: no adapter registered, a column that is
	 * not a list, and a column whose host supplied its own editor — which is read first and wins,
	 * because a template written for one column is a more specific answer than a rule for all of
	 * them.
	 */
	protected hostedControl(row: number, col: number): HubSpreadsheetControlConfig | null {
		const column = this.columns()[col];

		if (!this.#controls || this.editorFor(col) || !(column.kind === 'select' || column.options?.length)) {
			return null;
		}

		return {
			kind: 'select',
			value: this.grid()[row][col].value,
			options: column.options?.map((option) => ({ ...option })),
			label: column.header,
			labelType: 'visually-hidden',
			ariaLabel: column.header,
			placeholder: column.placeholder,
			// A cell is a search box's whole reason for being wired, it empties with `Delete`, and
			// the gesture that opened it has been spent by the time it exists.
			searchable: true,
			clearable: false,
			autoOpen: true,
			searchTerm: this.seed(),
			onValueChange: (value) => this.commitFromEditor(value as HubSpreadsheetValue)
		};
	}

	/**
	 * Which answer a list shows while it is open.
	 *
	 * Read off the draft rather than off the cell, so a list opened by typing shows the answer that
	 * keystroke reached. The draft holds the stored value until a keystroke moves it, so an
	 * ordinary open still shows what the cell holds.
	 */
	protected isChosen(option: HubSpreadsheetOption, column: HubSpreadsheetColumn<TRow>): boolean {
		return parseForColumn(this.draft(), column, this.decimalMark()) === option.value;
	}

	/** Whether a boolean cell is on, which is what draws its checkbox. */
	protected isOn(cell: HubSpreadsheetCell): boolean {
		return isTruthy(cell.value);
	}

	/**
	 * Whether an end-aligned column keeps a lane for the caret of its list or date.
	 *
	 * The caret is drawn at the end of the cell, which is where an end-aligned value ends too, and
	 * on hover it lay over the last characters ("19 %"). The cells and the header both stop short
	 * of the lane, so the caret never covers a value and the column still reads in one line. Only
	 * while the sheet can be edited, which is when the caret is drawn at all, and never for a
	 * column whose every cell opens onto something, which has no caret to make room for.
	 */
	protected listedAtEnd(column: HubSpreadsheetColumn<TRow>, col: number): boolean {
		return (
			column.align === 'end' &&
			!this.readonly() &&
			this.affordanceOf(column, col) !== null &&
			typeof this.cellTemplateFor(col)?.action() !== 'string'
		);
	}

	/**
	 * Whether a cell the host draws keeps a lane at its end for the caret.
	 *
	 * The caret's hit area sits on top of whatever the template drew, so a button or a link at the
	 * end of the cell was half under it and the other half opened the editor. The lane keeps the
	 * template's content clear of it instead of leaving each host to guess how wide it is. Left to
	 * the end-aligned case where the sheet draws the value itself, which already has one.
	 */
	protected leavesCaretLane(row: number, col: number): boolean {
		return !!this.cellTemplateFor(col) && this.showsAffordance(row, col);
	}

	/**
	 * Whether the caret or calendar that opens a cell is drawn on it.
	 *
	 * Not on a cell that opens onto something instead (`hubSpreadsheetCellAction`): there the template
	 * draws the way in, and a second target laid over it would open an editor the reader did not ask
	 * for. The keyboard and a double click still open the editor.
	 */
	protected showsAffordance(row: number, col: number): boolean {
		return this.canEdit(row, col) && !this.cellOpens(row, col) && this.affordanceOf(this.columns()[col], col) !== null;
	}

	/**
	 * What a cell should show to say it opens onto something, or null when it opens onto a field.
	 *
	 * Only drawn on the cell the reader is on. A caret down every row of a column would read as
	 * content and make the sheet look like a form, and it is only ever the current cell that is
	 * about to be opened.
	 */
	protected affordanceOf(column: HubSpreadsheetColumn<TRow>, col: number): 'list' | 'date' | null {
		if (column.kind === 'date') {
			return 'date';
		}

		// A column with a supplied editor counts as a list: that hook exists for pickers, and the
		// sheet cannot see inside the template to know which kind it is.
		return column.kind === 'select' || column.options?.length || this.editorFor(col) ? 'list' : null;
	}

	/** The template this column's editor should use, if the host supplied one. */
	protected editorFor(col: number): HubSpreadsheetEditorDirective<TRow> | undefined {
		const key = this.columns()[col]?.key;

		return this.customEditors().find((editor) => editor.column() === key);
	}

	/** The template this column draws its cells with, if the host supplied one. */
	protected cellTemplateFor(col: number): HubSpreadsheetCellDirective<TRow> | undefined {
		const key = this.columns()[col]?.key;

		return this.customCells().find((template) => template.column() === key);
	}

	/** The template this column draws its header title with, if the host supplied one. */
	protected headerTemplateFor(col: number): HubSpreadsheetHeaderDirective<TRow> | undefined {
		const key = this.columns()[col]?.key;

		return this.customHeaders().find((template) => template.column() === key);
	}

	/** The context a header template is rendered with. */
	protected headerContext(col: number): HubSpreadsheetHeaderContext<TRow> {
		const column = this.columns()[col];

		return { $implicit: column, index: col, key: column.key, header: column.header };
	}

	/** The context a cell template is rendered with. */
	protected cellContext(row: number, col: number): HubSpreadsheetCellContext<TRow> {
		const cell = this.grid()[row][col];

		return {
			$implicit: cell.value,
			cell,
			row: this.rows()[row],
			column: this.columns()[col],
			active: this.isActive(row, col),
			open: () => this.openCell(row, col)
		};
	}

	/** Whether a row is the one open. */
	protected isExpanded(row: number): boolean {
		return this.expandedRow() !== null && this.expandedRow() === this.keys()[row];
	}

	/** The context a row's expansion template is rendered with. */
	protected expansionContext(row: number): HubSpreadsheetExpansionContext<TRow> {
		return {
			$implicit: this.rows()[row],
			row: this.rows()[row],
			index: row,
			key: this.keys()[row],
			close: () => this.closeExpansion()
		};
	}

	/** Opens a row, or closes it when it was already the open one. */
	protected toggleExpansion(row: number): void {
		this.expandedRow.set(this.isExpanded(row) ? null : this.keys()[row]);
	}

	/** Closes whatever row is open. */
	protected closeExpansion(): void {
		this.expandedRow.set(null);
	}

	/**
	 * Whether a cell opens onto something rather than being typed into.
	 *
	 * A cell template says so — with a name for the whole column, or a function that answers per
	 * row — and only the template does: the sheet draws nothing itself, but it has to know,
	 * because it is what keeps `Enter` for the cell instead of opening an editor the cell has not
	 * got.
	 */
	protected cellOpens(row: number, col: number): boolean {
		const action = this.cellTemplateFor(col)?.action();

		return typeof action === 'function' ? action(this.rows()[row]) : !!action;
	}

	/** Reports that the reader asked to open what a cell points at. */
	protected openCell(row: number, col: number): void {
		this.opened.emit({
			coords: { row, col },
			row: this.rows()[row],
			column: this.columns()[col],
			cell: this.grid()[row][col]
		});
	}

	/** The context a custom editor template is rendered with. */
	protected editorContext(row: number, col: number): HubSpreadsheetEditorContext<TRow> {
		const cell = this.grid()[row][col];

		return {
			$implicit: cell.value,
			seed: this.seed(),
			cell,
			row: this.rows()[row],
			column: this.columns()[col],
			commit: (value: HubSpreadsheetValue) => this.commitFromEditor(value),
			cancel: () => this.cancelEdit(),
			draft: (value: HubSpreadsheetValue) => {
				this.#held = { value };
			}
		};
	}

	/**
	 * Accepts a value a custom editor or a built-in list reported, and moves on as Enter would.
	 *
	 * @param step Where the cursor goes next; null leaves it, and the focus, where they are — the
	 *             reader has gone somewhere else and is not to be pulled back.
	 */
	protected commitFromEditor(
		value: HubSpreadsheetValue,
		step: { row: number; col: number } | null = { row: 1, col: 0 }
	): void {
		const active = this.active();

		if (!active) {
			return;
		}

		const column = this.columns()[active.col];
		const cell = this.grid()[active.row][active.col];

		this.editing.set(false);
		this.invalid.set(false);
		this.forgetDrafts([active]);

		if (value !== cell.value) {
			this.commit.emit({ coords: active, row: this.rows()[active.row], column, cell, value });
		}

		if (step) {
			this.moveTo(this.stepFrom(active, step), false);
		}
	}

	/**
	 * Turns a boolean cell over without opening an editor.
	 *
	 * A checkbox that needs opening, ticking and confirming is three gestures for one bit. The
	 * keyboard reaches it the same way, since a printable character on such a column toggles too.
	 */
	protected toggleBoolean(row: number, col: number): void {
		if (!this.canEdit(row, col)) {
			return;
		}

		const cell = this.grid()[row][col];
		const column = this.columns()[col];

		this.commit.emit({
			coords: { row, col },
			row: this.rows()[row],
			column,
			cell,
			value: isTruthy(cell.value) ? 0 : 1
		});
	}

	/** How a yes/no column's header box stands: every row ticked, none of them, or a mix. */
	protected checkAllState(col: number): 'on' | 'off' | 'mixed' {
		// Under a filter the box speaks for the rows on screen, which are the ones it would turn over.
		const grid = this.grid();
		const rows = this.shownBetween(0, grid.length - 1);
		const on = rows.filter((row) => isTruthy(grid[row][col]?.value)).length;

		return on === 0 ? 'off' : on === rows.length ? 'on' : 'mixed';
	}

	/** The accessible name of a yes/no column's header box, in the reader's language. */
	protected checkAllLabel(column: HubSpreadsheetColumn<TRow>): string {
		return this.say('CHECK_ALL', { column: column.header });
	}

	/** Ticks every row of a yes/no column, or clears them all when every row is ticked already. */
	protected checkAll(col: number): void {
		if (this.readonly()) {
			return;
		}

		const value = this.checkAllState(col) === 'on' ? 0 : 1;
		const cells: HubSpreadsheetCommit<TRow>[] = [];
		const rows = this.grid().length;
		let skipped = 0;

		for (const row of this.shownBetween(0, rows - 1)) {
			skipped += this.collectFill(cells, row, col, value) ? 0 : 1;
		}

		this.filled.emit({ cells, range: { top: 0, bottom: rows - 1, left: col, right: col }, skipped, rejected: 0 });
	}

	protected canEdit(row: number, col: number): boolean {
		// A column with a formula of its own has nothing to type into: the cell shows what the
		// column works out, and letting a reader replace it would lose the formula for that row
		// alone, which is the sort of thing nobody notices until the totals stop adding up.
		if (this.formulas() && this.columns()[col]?.formula) {
			return false;
		}

		return !this.readonly() && !!this.grid()[row]?.[col]?.editable;
	}

	/**
	 * Opens the cell the `fx` marks for writing, so the formula is edited where it is read.
	 *
	 * Nothing on a cell that refuses to open: a column that carries its own formula answers the same
	 * in every row and has nothing to type over, and its mark says so by not taking the pointer.
	 */
	protected editFormula(row: number, col: number, event: Event): void {
		// The mark sits inside the cell, so the press must not reach the cell and be taken for a pick.
		event.preventDefault();
		event.stopPropagation();

		if (!this.canEdit(row, col)) {
			return;
		}

		this.moveTo({ row, col }, false);
		this.startEdit(undefined);
	}

	/**
	 * Puts the cursor on a cell, and the keyboard in the sheet, from the host's code.
	 *
	 * Meant for a row the host has just added from a button of its own: the reader goes on typing
	 * there, as if they had walked to it, and the first key opens the cell. A row that is not in the
	 * sheet yet is waited for. A pointer or keyboard move in between does not cancel the request,
	 * because the row the host is adding is still where the reader is headed.
	 *
	 * @param rowKey The row, by the key `rowKey` gives it.
	 * @param column The column alias; the row's first cell the reader can type into when left out.
	 */
	focusCell(rowKey: string, column?: string): void {
		this.keepRows([rowKey]);
		this.#pendingFocus.set({ rowKey, column });
	}

	/**
	 * Opens a cell's editor from the host's code, keeping its value, as `F2` does.
	 *
	 * For a row the host adds to be written in straight away, such as a note line: the reader lands
	 * in the field rather than on the cell. It waits for the row as {@link focusCell} does, and on a
	 * cell that cannot be edited it only puts the cursor there.
	 *
	 * @param rowKey The row, by the key `rowKey` gives it.
	 * @param column The column alias; the row's first cell the reader can type into when left out.
	 */
	editCell(rowKey: string, column?: string): void {
		this.keepRows([rowKey]);
		this.#pendingFocus.set({ rowKey, column, edit: true });
	}

	protected onKeydown(event: KeyboardEvent): void {
		const active = this.active();

		if (!active) {
			return;
		}

		// A key typed into something the host drew inside the sheet is that thing's. Read as the
		// grid's, every character would be cancelled and every arrow would move the cursor, not the caret.
		const owner = this.keyOwner(event);

		if (owner === 'editor') {
			this.onSuppliedEditorKeydown(event);

			return;
		}

		if (owner === 'host') {
			return;
		}

		if (this.editing()) {
			this.catchUp(event);

			return;
		}

		if (this.canMoveRows() && isRowMoveKey(event)) {
			event.preventDefault();
			this.moveRowBy(active, event.key === 'ArrowUp' ? -1 : 1);

			return;
		}

		if (this.fillHandle() && !this.readonly() && isFillDownKey(event)) {
			event.preventDefault();
			this.fillDown();

			return;
		}

		// Enter belongs to the editor, so a cell that can be typed into and also opens onto something
		// takes Alt+Enter for the second, the key a spreadsheet uses to follow a cell's link.
		if (isOpenKey(event) && this.cellOpens(active.row, active.col)) {
			event.preventDefault();
			this.openCell(active.row, active.col);

			return;
		}

		if (
			event.altKey &&
			!event.shiftKey &&
			!event.ctrlKey &&
			!event.metaKey &&
			event.key === 'ArrowDown' &&
			this.opensAppendList(active.col) &&
			this.appendOf(active.row, active.col)?.editable
		) {
			event.preventDefault();
			this.openAppend(active.row, active.col);

			return;
		}

		const intent = resolveGridIntent(event, {
			pageSize: this.pageSize(),
			editable: !this.readonly()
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
			this.focusSink();
			return;
		}

		event.preventDefault();

		switch (intent.kind) {
			case 'move':
				this.moveTo(this.stepFrom(active, intent.delta), intent.extend);
				break;
			case 'edge':
				this.moveTo(
					this.inShownRows(active, (at, bounds) => resolveGridEdge(at, intent.edge, bounds)),
					intent.extend
				);
				break;
			case 'edit':
				// A cell that opens onto something, with no field to write in, answers Enter with
				// that rather than with an editor it does not have. Typing a character is left
				// alone: such a cell holds no value to write over.
				if (!intent.seed && !this.canEdit(active.row, active.col) && this.cellOpens(active.row, active.col)) {
					this.openCell(active.row, active.col);
					break;
				}

				this.startEdit(intent.seed);
				break;
			case 'clear': {
				// One cell empties into its editor, as in any spreadsheet, so the reader can type the
				// new value straight away. A block still goes to the host through `cleared`. A list
				// and a yes/no cell have no blank text to open onto.
				const [range, ...rest] = this.selection();
				const single = !rest.length && range?.top === range?.bottom && range?.left === range?.right;
				const kind = this.columns()[active.col].kind;

				if (single && this.canEdit(active.row, active.col) && kind !== 'select' && kind !== 'boolean') {
					this.startEdit('');
				} else {
					this.announceCleared();
				}

				break;
			}
			case 'cancel':
				this.anchor.set(null);
				this.announceSelection();
				break;
			case 'select-all':
				this.selectRange({ top: 0, bottom: this.bounds().rows - 1, left: 0, right: this.bounds().cols - 1 });
				break;
			case 'select-row':
				this.selectRange({ top: active.row, bottom: active.row, left: 0, right: this.bounds().cols - 1 });
				break;
			case 'select-col':
				this.selectRange({ top: 0, bottom: this.bounds().rows - 1, left: active.col, right: active.col });
				break;
			case 'undo':
				if (this.canUndo()) {
					this.undoRequested.emit();
				}

				break;
			case 'redo':
				if (this.canRedo()) {
					this.redoRequested.emit();
				}

				break;
		}
	}

	protected onMouseDown(event: MouseEvent, row: number, col: number): void {
		if (event.button !== 0) {
			return;
		}

		// While a formula is being written, a press on another cell points at it instead of
		// committing the text: that is how a reference gets into a formula without typing its
		// address. The press is swallowed so the field keeps the focus and the caret it was about
		// to lose — which is also what lets the reader drag out a rectangle.
		if (this.editing() && this.writingFormula() && !this.isActive(row, col)) {
			event.preventDefault();
			this.beginPointing(row, col);

			return;
		}

		if (this.editing() && this.isActive(row, col)) {
			return;
		}

		this.leaveEdit();

		this.dragging = true;
		this.dragMoved = false;

		// `Ctrl` (or `Cmd`) puts the rectangle that was being drawn away and starts another, so the
		// reader can pick blocks that have nothing to do with each other. Shift still extends the
		// live one, and holding both extends it without losing the rest.
		const adding = this.disjointSelection() && (event.ctrlKey || event.metaKey);

		if (adding && !event.shiftKey) {
			const live = this.range();

			if (live) {
				this.extraRanges.update((ranges) => addGridRange(ranges, live));
			}
		}

		this.moveTo({ row, col }, event.shiftKey, adding);
	}

	/**
	 * Opens the editor on release, not on press.
	 *
	 * Pressing would settle the question too early: a press that turns into a drag is a range
	 * selection, and one that does not is a request to type. Waiting for the release is what lets
	 * both gestures start the same way.
	 */
	protected onMouseUp(event: MouseEvent, row: number, col: number): void {
		if (
			event.button !== 0 ||
			event.shiftKey ||
			this.dragMoved ||
			this.editing() ||
			this.editOn() !== 'click' ||
			!this.isActive(row, col)
		) {
			return;
		}

		this.startEdit(undefined);
	}

	protected onMouseEnter(row: number, col: number): void {
		this.hoveredRow.set(row);
		this.hoveredColumn.set(col);

		// Pointing grows its own rectangle, and the reader's selection is left exactly where it was.
		if (this.pointing()) {
			this.pointTarget.set({ row, col });

			return;
		}

		if (this.dragging && !this.isActive(row, col)) {
			this.dragMoved = true;
		}

		if (this.fillSource()) {
			this.trackFill(row, col);
			return;
		}

		if (this.dragging && !this.isActive(row, col)) {
			this.moveTo({ row, col }, true);
		}
	}

	/** The width a column has been dragged to, or null while it sizes itself to its content. */
	protected widthOf(col: number): number | null {
		return this.columnWidths()[this.columns()[col].key] ?? null;
	}

	protected onResizeStart(event: MouseEvent, col: number): void {
		if (event.button !== 0) {
			return;
		}

		// The grip lives inside the header; without this the header would also start a reorder.
		event.preventDefault();
		event.stopPropagation();

		const header = this.#host.nativeElement.querySelector<HTMLElement>(`[data-header="${col}"]`);

		this.resizing = {
			col,
			startX: event.clientX,
			startWidth: header?.getBoundingClientRect().width ?? Number.NaN
		};
	}

	/** Runs for every pointer move while something is being dragged, and only then. */
	protected onPointerMove(event: MouseEvent): void {
		const resizing = this.resizing;

		if (!resizing) {
			return;
		}

		const width = resolveColumnWidth(resizing.startWidth, event.clientX - resizing.startX, this.minColumnWidth());

		if (width === null) {
			return;
		}

		const key = this.columns()[resizing.col]?.key;

		if (key) {
			this.columnWidths.update((widths) => ({ ...widths, [key]: width }));
		}
	}

	protected endDrag(): void {
		const pointing = this.pointing();

		this.dragging = false;
		this.resizing = null;

		// A pointing gesture is not a drag: releasing it writes the reference rather than finishing
		// a column move or a fill, neither of which was ever started.
		if (pointing) {
			this.commitPointing();

			return;
		}

		if (this.fillSource()) {
			this.commitFill();
		}
	}

	protected onContextMenu(event: MouseEvent, row: number, col: number): void {
		if (!this.contextMenu()) {
			return;
		}

		// A right-click on a cell outside the selection moves the cursor there first, as a
		// spreadsheet does: acting on cells the reader cannot see selected is how rows get
		// deleted that should not have been.
		if (!this.isSelected(row, col)) {
			this.moveTo({ row, col }, false);
		}

		if (!this.menuEntries().length) {
			return;
		}

		event.preventDefault();

		const host = this.#host.nativeElement.getBoundingClientRect();

		// Placed by its inline start, so measured from the edge the sheet starts at.
		const x = this.rtl() ? host.right - event.clientX : event.clientX - host.left;

		this.menuAt.set({ x, y: event.clientY - host.top });
	}

	protected closeMenu(): void {
		this.menuAt.set(null);
	}

	/** What a band says about its group: the value as the cells show it, or the empty-cell word. */
	protected bandLabel(band: HubSpreadsheetRowBand): string {
		const col = this.groupColumn();
		const shown = this.displayOf(this.grid()[band.first][col], this.columns()[col]);

		return shown === '' ? this.say('FILTER_BLANK', {}) : shown;
	}

	/** A band's sum for one column, written the way the column writes a figure; empty when it has none. */
	protected bandSum(band: HubSpreadsheetRowBand, col: number): string {
		const sum = band.sums.get(col);

		return sum === undefined ? '' : displayValue(sum, this.columns()[col]);
	}

	/** Whether a column has a filter in force, which its header button shows. */
	protected isColumnFiltered(column: HubSpreadsheetColumn<TRow>): boolean {
		return isFilterActive(this.filters()[column.key]);
	}

	/** The accessible name of a column's filter button, saying whether it is filtering. */
	protected filterLabel(column: HubSpreadsheetColumn<TRow>, filtered: boolean): string {
		return this.say(filtered ? 'FILTER_COLUMN_ACTIVE' : 'FILTER_COLUMN', { column: column.header });
	}

	/** One of the filter panel's own words, through the same dictionary as the rest of the sheet. */
	protected filterText(key: 'FILTER_CONTAINS' | 'FILTER_MIN' | 'FILTER_MAX' | 'FILTER_CLEAR' | 'FILTER_CLEAR_ALL'): string {
		return this.say(key, {});
	}

	/** The filter a column has now; an empty one when it has none. */
	protected filterOf(column: HubSpreadsheetColumn<TRow>): HubSpreadsheetFilter {
		return this.filters()[column.key] ?? {};
	}

	/**
	 * What the panel offers a column: a list of values where the answers are closed, a range for a
	 * figure, and "contains" for anything else, which is also what a date gets — its text sorts.
	 */
	protected filterKindOf(column: HubSpreadsheetColumn<TRow>): 'values' | 'range' | 'contains' {
		if (column.kind === 'boolean' || (column.kind === 'select' && column.options?.length)) {
			return 'values';
		}

		return column.kind === 'number' || column.kind === 'currency' ? 'range' : 'contains';
	}

	/** The values a list filter offers: the column's options and the empty cell, or ticked and not. */
	protected filterChoices(
		column: HubSpreadsheetColumn<TRow>
	): { readonly value: HubSpreadsheetValue; readonly label: string }[] {
		if (column.kind === 'boolean') {
			return [
				{ value: 1, label: this.say('FILTER_TICKED', {}) },
				{ value: 0, label: this.say('FILTER_UNTICKED', {}) }
			];
		}

		return [
			...(column.options ?? []).map((option) => ({ value: option.value, label: option.label })),
			{ value: null, label: this.say('FILTER_BLANK', {}) }
		];
	}

	protected isValueKept(filter: HubSpreadsheetFilter, value: HubSpreadsheetValue): boolean {
		return filter.values === undefined || filter.values.includes(value);
	}

	/** A figure bound as the reader writes figures, or nothing when the bound is open. */
	protected boundText(bound: number | null | undefined): string {
		return typeof bound === 'number' ? numberText(bound).replace('.', this.decimalMark()) : '';
	}

	protected toggleFilterChoice(column: HubSpreadsheetColumn<TRow>, value: HubSpreadsheetValue): void {
		const filter = this.filterOf(column);
		const all = this.filterChoices(column).map((choice) => choice.value);

		this.setColumnFilter(column, { ...filter, values: toggleFilterValue(filter.values, all, value) });
	}

	protected setFilterContains(column: HubSpreadsheetColumn<TRow>, text: string): void {
		this.setColumnFilter(column, { ...this.filterOf(column), contains: text });
	}

	/** Sets one end of a range from what was typed; text that is not a figure leaves that end open. */
	protected setFilterBound(column: HubSpreadsheetColumn<TRow>, end: 'min' | 'max', text: string): void {
		const value = parseDecimal(text, this.decimalMark());

		this.setColumnFilter(column, { ...this.filterOf(column), [end]: typeof value === 'number' ? value : null });
	}

	protected clearColumnFilter(column: HubSpreadsheetColumn<TRow>): void {
		this.setColumnFilter(column, null);
	}

	protected clearAllFilters(): void {
		this.filters.set({});
	}

	private setColumnFilter(column: HubSpreadsheetColumn<TRow>, filter: HubSpreadsheetFilter | null): void {
		this.filters.set(withFilter(this.filters(), column.key, filter));
	}

	/**
	 * Opens a column's filter under its button, or closes it when it was the one open.
	 *
	 * Placed against the host, as the structural menu is, so it travels with a scrolled page. The
	 * keyboard goes into the panel, and comes back to the button when `Escape` closes it.
	 */
	protected toggleFilter(event: MouseEvent, col: number): void {
		if (this.filterOpen()?.col === col) {
			this.closeFilter();

			return;
		}

		const host = this.#host.nativeElement.getBoundingClientRect();
		const box = (event.currentTarget as HTMLElement).getBoundingClientRect();

		this.closeMenu();
		this.filterOpen.set({
			col,
			x: Math.max(0, this.rtl() ? host.right - box.right : box.left - host.left),
			y: box.bottom - host.top
		});

		afterNextRender(
			() =>
				this.#host.nativeElement
					.querySelector<HTMLElement>(
						'.hub-spreadsheet__filter input, .hub-spreadsheet__filter button:not(:disabled)'
					)
					?.focus(),
			{ injector: this.#injector }
		);
	}

	/** Closes the open filter; with `restoreFocus`, the keyboard goes back to the button that opened it. */
	protected closeFilter(restoreFocus = false): void {
		const open = this.filterOpen();

		if (!open) {
			return;
		}

		this.filterOpen.set(null);

		if (restoreFocus) {
			this.#host.nativeElement.querySelector<HTMLElement>(`[data-filter-toggle="${open.col}"]`)?.focus();
		}
	}

	/**
	 * Keeps the grid's keys off the filter button, which sits inside the table: `Enter` there would
	 * otherwise open the cell under the cursor instead of pressing the button.
	 */
	protected onFilterToggleKeydown(event: KeyboardEvent): void {
		event.stopPropagation();

		if (event.key === 'Escape' && this.filterOpen()) {
			event.preventDefault();
			this.closeFilter(true);
		}
	}

	protected onFilterKeydown(event: KeyboardEvent): void {
		if (event.key === 'Escape') {
			event.preventDefault();
			event.stopPropagation();
			this.closeFilter(true);
		}
	}

	/**
	 * What the menu offers here, already filtered by what is allowed.
	 *
	 * Built rather than rendered-and-hidden so the menu is never opened empty, and so no entry
	 * appears that would do nothing when clicked.
	 */
	protected readonly menuEntries = computed<Array<{ id: string; label: string; count: number }>>(() => {
		const range = this.range();

		if (!range || this.readonly()) {
			return [];
		}

		const rows = this.rows();
		const columns = this.columns();
		const structure = this.structure();
		const entries: Array<{ id: string; label: string; count: number }> = [];
		const rowCount = range.bottom - range.top + 1;
		const colCount = range.right - range.left + 1;
		// A request names a run of rows, and one that runs across rows a filter hides would delete or
		// merge rows the reader cannot see. Those entries wait until the selection holds none.
		const crossesHidden = this.shownBetween(range.top, range.bottom).length < rowCount;

		if (isStructureAllowed(structure.insertRows, rows[range.top] ?? null, range.top)) {
			entries.push({ id: 'row-before', label: 'INSERT_ROW_ABOVE', count: 1 });
			entries.push({ id: 'row-after', label: 'INSERT_ROW_BELOW', count: 1 });
		}

		if (!crossesHidden && this.allRows(range, (row, index) => isStructureAllowed(structure.deleteRows, row, index))) {
			entries.push({ id: 'row-delete', label: 'DELETE_ROWS', count: rowCount });
		}

		if (isStructureAllowed(structure.insertColumns, columns[range.left] ?? null, range.left)) {
			entries.push({ id: 'col-before', label: 'INSERT_COLUMN_BEFORE', count: 1 });
			entries.push({ id: 'col-after', label: 'INSERT_COLUMN_AFTER', count: 1 });
		}

		if (this.allColumns(range, (column, index) => isStructureAllowed(structure.deleteColumns, column, index))) {
			entries.push({ id: 'col-delete', label: 'DELETE_COLUMNS', count: colCount });
		}

		if (this.mergeable()) {
			// The selection has already grown to contain whole blocks, so what it asks for is one
			// rectangle and the arithmetic has nothing left to guess.
			if (!crossesHidden && mergeRequestFor(this.spans(), range)) {
				entries.push({ id: 'merge', label: 'MERGE_CELLS', count: rowCount * colCount });
			}

			const touched = spansWithin(this.spans(), range);

			if (touched.length) {
				entries.push({ id: 'unmerge', label: 'UNMERGE_CELLS', count: touched.length });
			}
		}

		return entries;
	});

	protected runMenuEntry(id: string): void {
		this.closeMenu();

		switch (id) {
			case 'row-before':
				this.requestInsertRow('before');
				break;
			case 'row-after':
				this.requestInsertRow('after');
				break;
			case 'row-delete':
				this.requestDeleteRows();
				break;
			case 'col-before':
				this.requestInsertColumn('before');
				break;
			case 'col-after':
				this.requestInsertColumn('after');
				break;
			case 'col-delete':
				this.requestDeleteColumns();
				break;
			case 'merge':
				this.requestMerge();
				break;
			case 'unmerge':
				this.requestUnmerge();
				break;
		}
	}

	/** Reports the block the selection would become, with what it swallows. */
	private requestMerge(): void {
		const range = this.range();
		const request = range && mergeRequestFor(this.spans(), range);

		if (request) {
			this.mergeRequested.emit(request);
		}
	}

	/** Reports the blocks the selection touches, so the host can take them apart. */
	private requestUnmerge(): void {
		const range = this.range();

		if (!range) {
			return;
		}

		const anchors = spansWithin(this.spans(), range).map((span) => ({ row: span.row, col: span.col }));

		if (anchors.length) {
			this.unmergeRequested.emit(anchors);
		}
	}

	private allRows(range: HubGridRange, allowed: (row: TRow, index: number) => boolean): boolean {
		const rows = this.rows();

		for (let index = range.top; index <= range.bottom; index++) {
			if (!allowed(rows[index], index)) {
				return false;
			}
		}

		return true;
	}

	private allColumns(range: HubGridRange, allowed: (column: HubSpreadsheetColumn<TRow>, index: number) => boolean): boolean {
		const columns = this.columns();

		for (let index = range.left; index <= range.right; index++) {
			if (!allowed(columns[index], index)) {
				return false;
			}
		}

		return true;
	}

	/**
	 * Reads the viewport after it has scrolled, or been resized, or drawn its first rows.
	 *
	 * Signals rather than a stored geometry, so the window is a computed like everything else and
	 * nothing has to remember to recompute it. The row height is measured from the first row in
	 * the document, which is also the only row that is certainly there.
	 */
	protected onViewportScroll(): void {
		const viewport = this.viewport()?.nativeElement;

		if (!viewport) {
			return;
		}

		this.scrollTop.set(viewport.scrollTop);
		this.viewportHeight.set(viewport.clientHeight);
		this.scrollLeft.set(viewport.scrollLeft);
		this.viewportWidth.set(viewport.clientWidth);

		// The cell being edited has moved with the scroll, and so has the list hanging off it.
		if (this.editing()) {
			this.placeSuggestions();
		}

		if (!this.rowHeight()) {
			const row = viewport.querySelector<HTMLElement>('.hub-spreadsheet__row');
			const height = row?.getBoundingClientRect().height ?? 0;

			// A row of nought is a sheet that has not been laid out — a closed tab, a hidden
			// panel. Keeping the last good measurement is better than throwing the window away.
			if (height > 0) {
				this.measuredRowHeight.set(height);
			}
		}
	}

	/** Whether the fill handle belongs on this cell: the far corner of the selection. */
	protected hasFillHandle(row: number, col: number): boolean {
		const range = this.range();

		// Never on a disjoint selection: a fill continues one rectangle, and which of several it
		// would continue is a question with no answer. A spreadsheet drops the handle too.
		return (
			this.fillHandle() && !this.readonly() && !this.disjoint() && !!range && row === range.bottom && col === range.right
		);
	}

	/** Whether a cell is inside the area a released fill would write to. */
	protected isFillPreview(row: number, col: number): boolean {
		const target = this.fillTarget();

		return !!target && isWithinGridRange({ row, col }, target) && !isWithinGridRange({ row, col }, this.range());
	}

	protected onFillHandleDown(event: MouseEvent): void {
		if (event.button !== 0) {
			return;
		}

		// Stops the cell underneath from treating this as the start of a new selection.
		event.preventDefault();
		event.stopPropagation();

		const range = this.range();

		if (range) {
			this.fillSource.set(range);
			this.fillTarget.set(range);
		}
	}

	/** Grows the preview towards wherever the pointer went, on one axis only. */
	private trackFill(row: number, col: number): void {
		const source = this.fillSource();

		if (!source) {
			return;
		}

		const down = Math.max(0, row - source.bottom);
		const right = Math.max(0, col - source.right);

		// One axis at a time, as a spreadsheet does: a diagonal drag would have to invent a rule
		// for the corner it opens up, and any rule there surprises somebody.
		this.fillTarget.set(
			down >= right
				? { ...source, bottom: Math.max(source.bottom, row) }
				: { ...source, right: Math.max(source.right, col) }
		);
	}

	/** Works out what the finished drag writes, reports it, and leaves the selection covering it. */
	private commitFill(): void {
		const source = this.fillSource();
		const target = this.fillTarget();

		this.fillSource.set(null);
		this.fillTarget.set(null);

		if (!source || !target) {
			return;
		}

		const grid = this.grid();
		const cells: HubSpreadsheetCommit<TRow>[] = [];
		let skipped = 0;

		const down = target.bottom - source.bottom;
		const across = target.right - source.right;

		const write = (row: number, col: number, value: HubSpreadsheetValue, appended?: HubSpreadsheetValue) => {
			skipped += this.collectFill(cells, row, col, value, appended) ? 0 : 1;
		};

		// The appended value is not a series: a unit or a kind of discount is repeated, cycling
		// through the source the way a copied block is tiled.
		const appendedAt = (row: number, col: number) => this.appendOf(row, col)?.value;

		if (down > 0) {
			// Counted in rows on screen, so a filter's hidden rows neither seed the series nor take it.
			const seedRows = this.shownBetween(source.top, source.bottom);
			const targetRows = this.shownBetween(source.bottom + 1, target.bottom);

			for (let col = source.left; col <= source.right; col++) {
				const seed = seedRows.map((row) => grid[row][col].value);

				fillValues(seed, targetRows.length).forEach((value, offset) =>
					write(targetRows[offset], col, value, appendedAt(seedRows[offset % seedRows.length], col))
				);
			}
		} else if (across > 0) {
			for (const row of this.shownBetween(source.top, source.bottom)) {
				const seed: HubSpreadsheetValue[] = [];
				const size = source.right - source.left + 1;

				for (let col = source.left; col <= source.right; col++) {
					seed.push(grid[row][col].value);
				}

				fillValues(seed, across).forEach((value, offset) =>
					write(row, source.right + 1 + offset, value, appendedAt(row, source.left + (offset % size)))
				);
			}
		} else {
			return;
		}

		this.anchor.set({ row: target.top, col: target.left });
		this.active.set({ row: target.bottom, col: target.right });
		this.forgetDrafts(this.onShownRows(gridRangeCells(target)));
		this.filled.emit({ cells, range: target, skipped, rejected: 0 });
		this.announceSelection();
	}

	/**
	 * Copies the top row of the selection into the rows below it, as `Ctrl+D` does in a spreadsheet.
	 * A selection one row tall takes the row above it instead. Reported as one `filled`, like a drag
	 * of the handle, so an owner keeping a history makes it one step.
	 */
	private fillDown(): void {
		const range = this.range();

		if (!range) {
			return;
		}

		// The source is the first row on screen, or the one shown above a selection one row tall; the
		// rows a filter hides between are neither read nor written.
		const shown = this.shownBetween(range.top, range.bottom);
		const single = shown.length === 1;
		const source = single ? (this.shownBetween(0, range.top - 1).at(-1) ?? -1) : shown[0];

		if (source === undefined || source < 0) {
			return;
		}

		const grid = this.grid();
		const cells: HubSpreadsheetCommit<TRow>[] = [];
		let skipped = 0;

		for (let col = range.left; col <= range.right; col++) {
			for (const row of single ? shown : shown.slice(1)) {
				skipped += this.collectFill(cells, row, col, grid[source][col].value, this.appendOf(source, col)?.value)
					? 0
					: 1;
			}
		}

		this.forgetDrafts(this.onShownRows(gridRangeCells(range)));
		this.filled.emit({ cells, range, skipped, rejected: 0 });
	}

	/**
	 * The keys a cell answers beyond the usual ones, for `aria-keyshortcuts`: `Alt+Enter` on a cell
	 * that is typed into and also opens onto something, `Alt+ArrowDown` where it opens an append.
	 */
	protected keyShortcutsOf(row: number, col: number): string | null {
		const keys = [
			this.canEdit(row, col) && this.cellOpens(row, col) ? 'Alt+Enter' : '',
			this.opensAppendList(col) && this.appendOf(row, col)?.editable ? 'Alt+ArrowDown' : ''
		].filter(Boolean);

		return keys.length ? keys.join(' ') : null;
	}

	/** The appended value of a cell, or null when its column has none. */
	protected appendOf(row: number, col: number): { value: HubSpreadsheetValue; label: string; editable: boolean } | null {
		return this.appendGrid()[row]?.[col] ?? null;
	}

	/**
	 * Whether Alt and the down arrow open the appended list on this column: a text, number or
	 * currency column the sheet draws itself. A date or a list keeps the key for its own picker, as
	 * the key opens one thing per cell, and a column drawn by a template shows no append to open.
	 */
	protected opensAppendList(col: number): boolean {
		const column = this.columns()[col];
		const kind = column?.kind ?? 'text';

		return (
			!!column?.append &&
			(kind === 'text' || kind === 'number' || kind === 'currency') &&
			!column.options?.length &&
			!this.editorFor(col) &&
			!this.cellTemplateFor(col)
		);
	}

	protected isAppendOpen(row: number, col: number): boolean {
		const open = this.appendOpen();

		return open?.row === row && open?.col === col;
	}

	/** Pressing the appended value opens its list on the first click, as the caret of a list does. */
	protected onAppendDown(event: MouseEvent, row: number, col: number): void {
		if (event.button !== 0 || !this.appendOf(row, col)?.editable) {
			return;
		}

		event.preventDefault();
		event.stopPropagation();
		this.leaveEdit();
		this.moveTo({ row, col }, false);
		this.openAppend(row, col);
	}

	/**
	 * Opens the appended list in place of the appended text, so it is anchored to it, and puts the
	 * keyboard on it. The list is the platform's own, like a `select` column's.
	 */
	private openAppend(row: number, col: number): void {
		this.appendOpen.set({ row, col });

		afterNextRender(
			() => {
				const list = this.#host.nativeElement.querySelector<HTMLElement>('.hub-spreadsheet__append-select');

				list?.focus();
				revealPicker(list);
			},
			{ injector: this.#injector }
		);
	}

	protected closeAppend(): void {
		this.appendOpen.set(null);
	}

	protected onAppendKeydown(event: KeyboardEvent): void {
		event.stopPropagation();

		if (event.key === 'Escape') {
			event.preventDefault();
			this.closeAppend();
			this.focusActive();
		}
	}

	/** Reports the chosen answer as a change to a column of its own, keyed by the append's key. */
	protected onAppendChange(event: Event, row: number, col: number): void {
		const column = this.columns()[col];
		const part = this.appendOf(row, col);
		const index = (event.target as HTMLSelectElement).value;
		const value = index === '' ? null : column.append!.options[Number(index)].value;

		this.closeAppend();
		this.focusActive();

		if (part && value !== part.value) {
			this.commit.emit({
				coords: { row, col },
				row: this.rows()[row],
				column: appendColumn(column),
				cell: { value: part.value, editable: part.editable },
				value
			});
		}
	}

	/**
	 * Adds one cell a fill writes to `cells`, leaving out a value it already holds.
	 *
	 * @returns false when the cell cannot be written, for the fill to count as skipped.
	 */
	private collectFill(
		cells: HubSpreadsheetCommit<TRow>[],
		row: number,
		col: number,
		value: HubSpreadsheetValue,
		appended?: HubSpreadsheetValue
	): boolean {
		const cell = this.grid()[row]?.[col];
		const part = appended === undefined ? null : this.appendOf(row, col);
		const writesPart = !!part?.editable;

		if (!cell?.editable && !writesPart) {
			return false;
		}

		if (cell?.editable && value !== cell.value) {
			cells.push({ coords: { row, col }, row: this.rows()[row], column: this.columns()[col], cell, value });
		}

		if (writesPart && appended !== part!.value) {
			this.collectAppend(cells, row, col, appended!);
		}

		return true;
	}

	/** Adds a change to the appended value of a cell, keyed by the append's own key. */
	private collectAppend(cells: HubSpreadsheetCommit<TRow>[], row: number, col: number, value: HubSpreadsheetValue): void {
		const part = this.appendOf(row, col)!;

		cells.push({
			coords: { row, col },
			row: this.rows()[row],
			column: appendColumn(this.columns()[col]),
			cell: { value: part.value, editable: part.editable },
			value
		});
	}

	/**
	 * Opens the cell from its own mark, on the first click.
	 *
	 * The mark exists to be pressed, so it does not wait for a second click the way the rest of the
	 * cell does — which is what a spreadsheet does with the list of a cell that has one. The press
	 * is swallowed rather than let through: the cell underneath would otherwise start a range drag,
	 * and the release would land on an editor that was not there when the press began.
	 */
	protected onAffordanceDown(event: MouseEvent, row: number, col: number): void {
		if (event.button !== 0) {
			return;
		}

		event.preventDefault();
		event.stopPropagation();

		this.moveTo({ row, col }, false);
		this.startEdit(undefined);
	}

	protected onDoubleClick(): void {
		this.startEdit(undefined);
	}

	protected onCopy(event: ClipboardEvent, cut: boolean): void {
		// Several rectangles only make a table when they line up — all on the same columns, or all
		// on the same rows. Anything else has no honest shape to write, so nothing is written and
		// the clipboard keeps what it had, which is what Excel does when it refuses the command.
		const table = gridSelectionTable(this.selection());

		if (!table || this.editing() || !event.clipboardData) {
			return;
		}

		const grid = this.grid();
		const values = [];
		const hidden = this.filteredOut();

		// A filtered range copies what is on screen, as Excel does, not the rows between.
		for (const row of table.rows.filter((one) => !hidden.has(one))) {
			const line: HubSpreadsheetValue[] = [];

			for (const col of table.cols) {
				line.push(this.copiedValue(row, col, grid[row][col].value));
			}

			values.push(line);
		}

		const { text, html } = serialiseClipboardTable(values);

		event.clipboardData.setData('text/plain', text);
		event.clipboardData.setData('text/html', html);
		event.preventDefault();

		if (cut) {
			this.announceCleared();
		}
	}

	/**
	 * What a copied cell carries: its value, followed by the appended label when there is one
	 * ("2 h"). Written the way the reader types figures, so the same sheet reads it back.
	 */
	private copiedValue(row: number, col: number, value: HubSpreadsheetValue): HubSpreadsheetValue {
		const label = this.appendOf(row, col)?.label;

		if (!label || value === null) {
			return value;
		}

		const main = typeof value === 'number' ? numberText(value).replace('.', this.decimalMark()) : value;

		return `${main} ${label}`;
	}

	protected onPaste(event: ClipboardEvent): void {
		const active = this.active();

		if (!active || this.editing() || !event.clipboardData) {
			return;
		}

		event.preventDefault();

		const block = parseClipboardTable({
			text: event.clipboardData.getData('text/plain'),
			html: event.clipboardData.getData('text/html')
		});

		this.focusActive();

		if (!block.length) {
			return;
		}

		// A block that runs past the last row asks for the rows it needs, where the sheet may grow,
		// and is pasted whole once they arrive. An owner that adds none, or adds them later than the
		// next render, gets what fits, with the rest counted as skipped.
		const rows = this.rows();
		const missing = block.length - this.shownBetween(active.row, rows.length - 1).length;

		if (
			missing > 0 &&
			!this.readonly() &&
			isStructureAllowed(this.structure().insertRows, rows[active.row] ?? null, active.row)
		) {
			this.insertRequested.emit({ axis: 'row', at: rows.length, count: missing, ...this.seedFor(null) });
			afterNextRender(() => this.applyPaste(active, block), { injector: this.#injector });

			return;
		}

		this.applyPaste(active, block);
	}

	/** Asks the owner to add a row beside the cursor, if it allows it. */
	protected requestInsertRow(side: 'before' | 'after'): void {
		const active = this.active();
		const rows = this.rows();
		const subject = active ? (rows[active.row] ?? null) : null;

		if (!isStructureAllowed(this.structure().insertRows, subject, active?.row ?? 0)) {
			return;
		}

		this.insertRequested.emit({
			axis: 'row',
			at: resolveInsertIndex(active?.row ?? rows.length, side, rows.length),
			count: 1,
			...this.seedFor(active?.row ?? null)
		});
	}

	/**
	 * What a new row should start with so it does not vanish from the view it is added to.
	 *
	 * A filter that keeps a single value says which one the row belongs to, and a new row beside one
	 * in a group belongs to that group. Anything a filter keeps more of, or a range or a text, leaves
	 * the row empty: there is no one value to give it. Returned as the property to spread into the
	 * request, so a sheet with nothing to say sends exactly what it sent before.
	 *
	 * @param beside The row the new one goes next to, or null when it goes at the end.
	 */
	private seedFor(beside: number | null): { seed?: Readonly<Record<string, HubSpreadsheetValue>> } {
		const seed: Record<string, HubSpreadsheetValue> = {};

		for (const column of this.columns()) {
			const kept = column.filterable ? this.filters()[column.key]?.values : undefined;

			if (kept?.length === 1 && kept[0] !== null) {
				seed[column.key] = kept[0];
			}
		}

		const groupCol = this.groupColumn();
		const grouped = beside === null || groupCol < 0 ? null : (this.grid()[beside]?.[groupCol]?.value ?? null);

		if (grouped !== null && grouped !== '') {
			seed[this.columns()[groupCol].key] = grouped;
		}

		return Object.keys(seed).length ? { seed } : {};
	}

	/** Asks the owner to remove the rows the selection covers, if it allows it. */
	protected requestDeleteRows(): void {
		const range = this.range();
		const rows = this.rows();

		if (!range) {
			return;
		}

		for (let row = range.top; row <= range.bottom; row++) {
			if (!isStructureAllowed(this.structure().deleteRows, rows[row], row)) {
				return;
			}
		}

		this.deleteRequested.emit({ axis: 'row', at: range.top, count: range.bottom - range.top + 1 });
	}

	/** Asks the owner to add a column, handing over an alias that has never been used here. */
	protected requestInsertColumn(side: 'before' | 'after'): void {
		const active = this.active();
		const columns = this.columns();
		const subject = active ? (columns[active.col] ?? null) : null;

		if (!isStructureAllowed(this.structure().insertColumns, subject, active?.col ?? 0)) {
			return;
		}

		this.insertRequested.emit({
			axis: 'column',
			at: resolveInsertIndex(active?.col ?? columns.length, side, columns.length),
			count: 1,
			key: nextColumnKey([...columns.map((column) => column.key), ...this.retiredColumnKeys()])
		});
	}

	/** Asks the owner to remove the columns the selection covers, naming the aliases at stake. */
	protected requestDeleteColumns(): void {
		const range = this.range();
		const columns = this.columns();

		if (!range) {
			return;
		}

		for (let col = range.left; col <= range.right; col++) {
			if (!isStructureAllowed(this.structure().deleteColumns, columns[col], col)) {
				return;
			}
		}

		this.deleteRequested.emit({
			axis: 'column',
			at: range.left,
			count: range.right - range.left + 1,
			keys: columns.slice(range.left, range.right + 1).map((column) => column.key)
		});
	}

	protected onDraftInput(event: Event): void {
		// A keystroke changes what is being offered, so whatever was highlighted is no longer the
		// thing the reader was looking at.
		this.suggestionAt.set(-1);

		this.draft.set((event.target as HTMLInputElement).value);
		this.invalid.set(false);

		// The copy behind has just changed length, and may have been re-anchored; keep it where the
		// field is rather than at the start of the line.
		this.syncTokens(event);
	}

	protected onEditorKeydown(event: KeyboardEvent): void {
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
				if (this.pointing()) {
					this.cancelPointing();
				} else {
					this.cancelEdit();
				}

				break;
		}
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
	private onSuggestionKeydown(event: KeyboardEvent): boolean {
		const suggestions = this.suggestions();

		if (!suggestions.length) {
			return false;
		}

		const index = this.suggestionIndex();

		switch (event.key) {
			case 'ArrowDown':
				event.preventDefault();
				event.stopPropagation();
				this.suggestionAt.set((index + 1) % suggestions.length);

				return true;

			case 'ArrowUp':
				event.preventDefault();
				event.stopPropagation();
				this.suggestionAt.set(index <= 0 ? suggestions.length - 1 : index - 1);

				return true;

			case 'Tab':
			case 'Enter':
				if (index < 0) {
					return false;
				}

				event.preventDefault();
				event.stopPropagation();
				this.useSuggestion(suggestions[index]);

				return true;

			case 'Escape':
				// Out of the list, not out of the cell: a reader dismissing a list of suggestions
				// has not asked to throw away what they were writing.
				if (index >= 0) {
					event.preventDefault();
					event.stopPropagation();
					this.suggestionAt.set(-1);

					return true;
				}

				return false;
		}

		return false;
	}

	/** Leaving the editor keeps what was typed, as clicking away does in a spreadsheet. */
	protected onEditorBlur(): void {
		this.leaveEdit();
	}

	/**
	 * Closes a supplied editor once the focus leaves it for somewhere else, keeping what it held.
	 *
	 * The editor is itself and the popups its controls name through `aria-controls` or `aria-owns`:
	 * a list hanging on `<body>` is still the editor, and closing on it would lose the very click that
	 * picks the answer. Focus leaving that list counts as much as focus leaving the cell.
	 */
	private onSuppliedEditorFocusOut(event: FocusEvent, editor: HTMLElement): void {
		const parts = [editor, ...popupsOf(editor)];
		const within = (node: EventTarget | null) => node instanceof Node && parts.some((part) => part.contains(node));

		if (this.editing() && within(event.target) && !within(event.relatedTarget)) {
			this.leaveSuppliedEditor(null);
		}
	}

	/**
	 * Whose a keystroke is: the supplied editor's, the host's (an open row, or a field the host drew
	 * in a cell), or the grid's.
	 *
	 * Asked of the element the key landed on, and only up to this sheet: a sheet drawn inside
	 * another one's open row is inside an expansion too, and must still answer its own keys.
	 */
	private keyOwner(event: KeyboardEvent): 'grid' | 'editor' | 'host' {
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
	 * The two keys a supplied editor leaves to the sheet, unless it used them itself.
	 *
	 * `Escape` closes it as it was, after a list open inside it has had its own Escape. `Tab` commits
	 * what it holds and moves sideways. `Enter` stays the editor's: the sheet cannot tell the Enter
	 * that picks an option from one that confirms, and taken as the grid's it opens the cell below.
	 */
	private onSuppliedEditorKeydown(event: KeyboardEvent): void {
		if (!this.editing() || isComposing(event)) {
			return;
		}

		if (event.key === 'Escape' && !this.#popupWasOpen) {
			event.preventDefault();
			this.cancelEdit();
		} else if (event.key === 'Tab' && !event.defaultPrevented) {
			event.preventDefault();
			this.leaveSuppliedEditor({ row: 0, col: event.shiftKey ? -1 : 1 });
		}
	}

	/**
	 * Closes a supplied editor with what it holds through `draft`, or as it was when it holds nothing.
	 *
	 * @param step Where the cursor goes next; null when the reader has gone somewhere else.
	 */
	private leaveSuppliedEditor(step: { row: number; col: number } | null): void {
		const active = this.active();

		if (active) {
			this.commitFromEditor(this.#held ? this.#held.value : this.grid()[active.row][active.col].value, step);
		}
	}

	/**
	 * Closes the editor because the reader went somewhere else.
	 *
	 * A value is committed as Enter would commit it. Text the column cannot store is kept as an invalid
	 * draft — ringed, with a message — and the host hears about it through {@link invalidDrafts}. Only
	 * what the reader wrote, though: a cell that already held something unreadable and was left
	 * untouched closes quietly.
	 */
	private leaveEdit(): void {
		const active = this.active();

		if (!this.editing() || !active) {
			return;
		}

		if (this.editorFor(active.col) || this.hostedControl(active.row, active.col)) {
			this.leaveSuppliedEditor(null);

			return;
		}

		if (this.finishEdit(null)) {
			return;
		}

		const text = this.draft();

		if (text !== this.editableTextOf(this.grid()[active.row][active.col])) {
			this.invalidDrafts.update((drafts) => ({ ...drafts, [this.cellKey(active.row, active.col)]: text }));
		}

		this.editing.set(false);
		this.invalid.set(false);
	}

	/** Drops the invalid drafts of cells that have just been written or given up. */
	private forgetDrafts(cells: Iterable<HubGridCoords>): void {
		const drafts = this.invalidDrafts();

		// The usual case, and the one a paste over ten thousand cells must not pay for.
		if (!Object.keys(drafts).length) {
			return;
		}

		const next = { ...drafts };

		for (const { row, col } of cells) {
			delete next[this.cellKey(row, col)];
		}

		if (Object.keys(next).length !== Object.keys(drafts).length) {
			this.invalidDrafts.set(next);
		}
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
		const total = this.bounds().rows;

		if (to < 0 || to >= total) {
			return;
		}

		const current = this.keys();
		const pending = this.#pendingMove;
		const keys = pending && pending.against === current ? pending.order : current;
		const order = moveRow(keys, from, to);

		this.#pendingMove = { against: current, order };
		this.rowMoved.emit({ from, to, key: keys[from], keys: order });
		this.moveTo({ row: to, col: active.col }, false);
		this.announce(this.say('ROW_MOVED', { position: to + 1, total }));
	}

	/**
	 * One of the sheet's own sentences, in the reader's language when the project registered the
	 * dictionaries, and in English when it did not — a key read out by a screen reader says nothing.
	 */
	private say(key: keyof typeof englishLabels.data, params: Record<string, unknown>): string {
		const text: unknown = this.#translations?.getTranslation(`HUBUI.SPREADSHEET.${key}`);

		return interpolateString(typeof text === 'string' ? text : englishLabels.data[key], params);
	}

	/** Puts a sentence in the live region, nudged when it repeats so it is read out again. */
	private announce(message: string): void {
		this.announcement.update((said) => (said === message ? `${message}\u00a0` : message));
	}

	protected trackRow = (index: number): string => this.keys()[index] ?? String(index);

	protected trackColumn = (_index: number, column: HubSpreadsheetColumn<TRow>): string => column.key;

	/** Writes a pasted block into the sheet and reports what fitted and what did not. */
	private applyPaste(at: HubGridCoords, block: HubClipboardCell[][]): void {
		const rows = this.rows();
		const columns = this.columns();
		const grid = this.grid();
		const cells: HubSpreadsheetCommit<TRow>[] = [];
		let skipped = 0;
		let rejected = 0;
		// The block's lines go onto the rows on screen, one after another: a filter hides rows, and a
		// paste that wrote into them would change data the reader never saw.
		const targets = this.shownBetween(at.row, rows.length - 1);

		block.forEach((line, rowOffset) =>
			line.forEach((incoming, colOffset) => {
				const row = targets[rowOffset] ?? rows.length;
				const col = at.col + colOffset;
				const cell = grid[row]?.[col];

				const column = columns[col];
				const part = this.appendOf(row, col);
				const split = part && !isFormula(incoming.text) ? splitAppend(incoming.text, column.append!.options) : null;
				const mainEditable = !!cell?.editable && !this.readonly();

				if (!mainEditable && !(split && part?.editable)) {
					skipped++;
					return;
				}

				if (mainEditable) {
					// Read the figure the reader saw: the raw number Excel sends is the whole cell, so
					// a pasted 10 % travels as 0.1 underneath.
					const text = split ? { text: split.main } : incoming;
					const value = this.read(text, column, !!part && !split);

					if (value === undefined) {
						rejected++;
						return;
					}

					if (value !== cell.value) {
						cells.push({ coords: { row, col }, row: rows[row], column, cell, value });
					}
				}

				if (split && part?.editable && split.value !== part.value) {
					this.collectAppend(cells, row, col, split.value);
				}
			})
		);

		const bottom = targets[Math.min(block.length, targets.length) - 1] ?? at.row;
		const width = Math.max(...block.map((line) => line.length));
		const range = clampGridRange({ top: at.row, bottom, left: at.col, right: at.col + width - 1 }, this.bounds());

		this.anchor.set(at);
		this.active.set({
			row: Math.min(this.bounds().rows - 1, bottom),
			col: Math.min(this.bounds().cols - 1, at.col + width - 1)
		});

		const covered = range ?? { top: at.row, bottom: at.row, left: at.col, right: at.col };

		this.forgetDrafts(this.onShownRows(gridRangeCells(covered)));
		this.pasted.emit({ cells, range: covered, skipped, rejected });
		this.announceSelection();
	}

	/**
	 * What a pasted cell is worth in this column.
	 *
	 * The raw number from the HTML flavour wins where there is one, because it does not depend on
	 * how the source happened to format it. Only when it is absent is the displayed text parsed,
	 * and then in this reader's own convention.
	 */
	private read(
		incoming: HubClipboardCell,
		column: HubSpreadsheetColumn<TRow>,
		bareOfAppend = false
	): HubSpreadsheetValue | undefined {
		const kind = column.kind ?? 'text';

		// A formula is kept as what it is, whatever the column holds. Read as a figure it is not
		// one — `=2*4` is not a number — and the cell refused the very thing it exists to accept:
		// a column of currency is exactly where somebody writes a formula.
		if (this.formulas() && isFormula(incoming.text)) {
			return incoming.text;
		}

		// The raw number from the HTML flavour wins for a figure column, because it does not
		// depend on how the source happened to format it. For every other kind the text is what
		// carries the meaning.
		if (incoming.raw !== undefined && (kind === 'number' || kind === 'currency')) {
			// A trailing token that matched no option has to refuse the value, not hide behind the raw number.
			return bareOfAppend && /[^\d\s.,+-]/.test(incoming.text) ? undefined : incoming.raw;
		}

		return parseForColumn(incoming.text, column, this.decimalMark());
	}

	private startEdit(seed: string | undefined): void {
		const active = this.active();

		if (!active || !this.canEdit(active.row, active.col)) {
			return;
		}

		// A yes/no column has nothing to type into. Opening a field over it would show the stored
		// 0 or 1 as text and ask the reader to edit a number that is not what the column means.
		if (this.columns()[active.col].kind === 'boolean') {
			this.toggleBoolean(active.row, active.col);
			return;
		}

		const cell = this.grid()[active.row][active.col];
		const column = this.columns()[active.col];
		const kind = column.kind ?? 'text';
		// The character that opened the cell is the reader's first keystroke, and it has to land
		// somewhere. In a list it picks the first answer that starts with it, as a native list
		// does when you type at it; in a date field it lands nowhere, because a letter is not a
		// date and keeping it would commit rubbish on the way out.
		const opener = kind === 'select' ? this.optionStartingWith(column, seed) : undefined;
		// Text left here unsaved comes back to be corrected, marked as it was; typing still replaces it.
		const left = seed === undefined ? this.invalidDraftOf(active.row, active.col) : undefined;

		this.anchor.set(null);
		this.seed.set(seed);
		this.#held = null;
		this.draft.set(left ?? this.openingText(cell, kind, seed, opener));
		this.invalid.set(left !== undefined);
		this.editing.set(true);

		// The cell is already drawn — it is the one that was clicked — so its rectangle can be read
		// now, and the list is anchored before the list itself is ever rendered.
		this.placeSuggestions();

		afterNextRender(
			() => {
				const editor = this.#host.nativeElement.querySelector<HTMLElement>('.hub-spreadsheet__editor');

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
			},
			{ injector: this.#injector }
		);
	}

	/** Puts the keyboard in the first thing a supplied editor offers it. */
	private focusSuppliedEditor(): void {
		this.#host.nativeElement
			.querySelector<HTMLElement>(
				'.hub-spreadsheet__custom-editor :is(input, select, textarea, button, [tabindex]:not([tabindex="-1"]))'
			)
			?.focus();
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
	private catchUp(event: KeyboardEvent): void {
		if (isComposing(event) || event.ctrlKey || event.metaKey || event.altKey) {
			return;
		}

		if (event.key.length !== 1) {
			return;
		}

		const editor = this.#host.nativeElement.querySelector<HTMLElement>('.hub-spreadsheet__editor');

		// Only for a key that did not come from the field itself. Once the field has the focus its
		// keystrokes bubble up here too, and adding those to the draft would type everything
		// twice. Read off the event rather than off `document.activeElement`, which is the same
		// question asked of something that lies about it in tests.
		if (editor && event.target === editor) {
			return;
		}

		event.preventDefault();
		this.draft.update((draft) => draft + event.key);

		if (editor instanceof HTMLInputElement) {
			editor.value = this.draft();
		}
	}

	/**
	 * Reads what was typed, reports it if it changed, then moves by `step`.
	 *
	 * @returns false when the text is not a value for this column, leaving the editor open and
	 *          marked rather than throwing away what the reader wrote.
	 */
	private finishEdit(step: { row: number; col: number } | null): boolean {
		const active = this.active();

		if (!active) {
			return true;
		}

		const column = this.columns()[active.col];
		const cell = this.grid()[active.row][active.col];
		const value = this.read({ text: this.draft() }, column);

		if (value === undefined) {
			this.invalid.set(true);
			return false;
		}

		this.editing.set(false);
		this.invalid.set(false);
		this.forgetDrafts([active]);

		if (value !== cell.value) {
			this.commit.emit({ coords: active, row: this.rows()[active.row], column, cell, value });
		}

		if (step) {
			this.moveTo(this.stepFrom(active, step), false);
		} else {
			this.focusActive();
		}

		return true;
	}

	/** Closes the editor and keeps what the cell held, giving up any text it was left with. */
	private cancelEdit(): void {
		const active = this.active();

		this.editing.set(false);
		this.invalid.set(false);

		if (active) {
			this.forgetDrafts([active]);
		}

		this.focusActive();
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
		cell: HubSpreadsheetCell,
		kind: HubSpreadsheetValueKind,
		seed: string | undefined,
		opener: HubSpreadsheetOption | undefined
	): string {
		if (seed === undefined) {
			return this.editableTextOf(cell);
		}

		if (kind === 'select') {
			// The label, which is what a list is read back from; an unmatched character leaves the
			// cell as it was rather than emptying it.
			return opener ? opener.label : this.editableTextOf(cell);
		}

		// A date field cannot hold half a date, and a letter left in the draft would be committed
		// as one the moment the reader clicked away.
		return kind === 'date' ? '' : seed;
	}

	/** A value as it goes into the editor: numbers in this reader's own convention. */
	private editableTextOf(cell: HubSpreadsheetCell): string {
		if (cell.value === null) {
			return '';
		}

		return typeof cell.value === 'number' ? numberText(cell.value).replace('.', this.decimalMark()) : String(cell.value);
	}

	/** Where a keyboard step lands, counted in the rows a filter leaves on screen. */
	private stepFrom(from: HubGridCoords, delta: { row: number; col: number }): HubGridCoords {
		return this.inShownRows(from, (at, bounds) => moveGridFocus(at, delta, bounds, { horizontal: 'continuous' }));
	}

	/**
	 * Runs a move of the grid's own arithmetic over the shown rows rather than the data.
	 *
	 * With a filter on, the move is worked out on the list of rows on screen and the row it lands on
	 * is turned back into its place in the data, so `Down`, `Page Down` and `Ctrl+End` count what the
	 * reader sees. With nothing filtered it is the plain move, untouched.
	 */
	private inShownRows(
		from: HubGridCoords,
		move: (at: HubGridCoords, bounds: { rows: number; cols: number }) => HubGridCoords
	): HubGridCoords {
		if (!this.filteredOut().size) {
			return move(from, this.bounds());
		}

		const shown = this.shownRows();

		if (!shown.length) {
			return from;
		}

		const position = shown.findIndex((row) => row >= from.row);
		const landed = move(
			{ row: position === -1 ? shown.length - 1 : position, col: from.col },
			{ rows: shown.length, cols: this.bounds().cols }
		);

		return { row: shown[landed.row], col: landed.col };
	}

	/** Leaves out the rows a filter hides; a range may run across them, an action may not. */
	private onShownRows<T extends { readonly row: number }>(cells: readonly T[]): T[] {
		const hidden = this.filteredOut();

		return hidden.size ? cells.filter((cell) => !hidden.has(cell.row)) : [...cells];
	}

	/** The rows from `top` to `bottom` a filter leaves on screen, every one of them when none hides any. */
	private shownBetween(top: number, bottom: number): number[] {
		const hidden = this.filteredOut();
		const rows: number[] = [];

		for (let row = top; row <= bottom; row++) {
			if (!hidden.has(row)) {
				rows.push(row);
			}
		}

		return rows;
	}

	private moveTo(rawTarget: HubGridCoords, extend: boolean, keepExtras = false): void {
		// Arithmetic runs on plain coordinates; landing on a covered cell then resolves to the
		// block that owns it, so the cursor is never on something that is not drawn.
		const target = anchorOf(this.spanMap(), rawTarget);

		if (extend) {
			this.anchor.set(this.anchor() ?? this.active());
		} else {
			this.anchor.set(null);
		}

		// Any ordinary move starts the selection again, which is what every spreadsheet does: the
		// rectangles held with `Ctrl` last until the reader clicks or walks somewhere plainly.
		if (!keepExtras) {
			this.extraRanges.set([]);
		}

		this.active.set(target);
		this.announceSelection();
		this.focusActive();
	}

	private selectRange(range: HubGridRange): void {
		this.extraRanges.set([]);
		this.anchor.set({ row: range.top, col: range.left });
		this.active.set({ row: range.bottom, col: range.right });
		this.announceSelection();
		this.focusActive();
	}

	private focusActive(): void {
		// While virtualising, the cell the cursor has just moved to may not be in the document at
		// all — that is the whole point of virtualising — so the scroller is moved first and the
		// focus follows on the render that puts the row there.
		this.scrollRowIntoView();

		afterNextRender(
			() => {
				const active = this.active();

				// An editor opened since this was asked for has the keyboard now. The clicks of a double
				// click each ask, and taking the focus back from the editor they opened would close it.
				if (active && !this.editing()) {
					this.#host.nativeElement
						.querySelector<HTMLElement>(`[data-cell="${active.row}-${active.col}"]`)
						?.focus({ preventScroll: false });
				}
			},
			{ injector: this.#injector }
		);
	}

	/**
	 * Brings the row the cursor is on inside the viewport, when the sheet is the thing that
	 * scrolls and the row might not be drawn.
	 *
	 * Only the arithmetic the browser cannot do for us: `scrollIntoView` needs an element, and a
	 * row that is not in the document has none. The offset is worked out from the row height,
	 * which virtualising already depends on, and the scroller is nudged by the least that brings
	 * the row in — jumping it to the middle would move the sheet under a reader who only pressed
	 * the down arrow.
	 */
	private scrollRowIntoView(): void {
		const active = this.active();
		const viewport = this.viewport()?.nativeElement;
		const size = this.rowHeight() || this.measuredRowHeight();

		if (!active || !viewport || !this.virtual() || size <= 0) {
			return;
		}

		const frozen = Math.min(this.frozenRows(), this.rows().length);

		// A frozen row is pinned, so it is on screen wherever the reader has got to — but landing
		// on one means going back to the top of the sheet, and leaving the view where it was makes
		// the cursor look lost.
		if (active.row < frozen) {
			viewport.scrollTop = 0;
			this.scrollColumnIntoView(viewport, active.col);

			return;
		}

		const top = (active.row - frozen) * size;
		const bottom = top + size;
		const visibleTop = viewport.scrollTop;
		const visibleBottom = visibleTop + viewport.clientHeight;

		if (top < visibleTop) {
			viewport.scrollTop = top;
		} else if (bottom > visibleBottom) {
			viewport.scrollTop = bottom - viewport.clientHeight;
		}

		this.scrollColumnIntoView(viewport, active.col);
	}

	/**
	 * The same for the column the cursor is on, which may be out of the document sideways.
	 *
	 * Measured widths rather than a single size: columns are rarely alike, and adding up the ones
	 * before the cursor is the only way to know where it starts. Nothing to do when a width is
	 * missing, which is also when the sheet is drawing every column anyway.
	 */
	private scrollColumnIntoView(viewport: HTMLElement, col: number): void {
		// Right to left, the scroll offset runs the other way and the arithmetic below would nudge
		// the sheet in the wrong direction. The browser's own focus scroll brings the drawn cell
		// into view; reaching a column that is not drawn yet is left alone rather than guessed at.
		if (this.rtl()) {
			return;
		}

		const widths = this.measuredColumnWidths();
		const frozen = Math.min(this.frozenColumns(), this.columns().length);

		if (widths.length !== this.columns().length || widths.some((width) => !(width > 0))) {
			return;
		}

		// Same for a frozen column: pinned, so visible, but `Home` means the beginning of the row
		// and the sheet has to come back with the cursor.
		if (col < frozen) {
			viewport.scrollLeft = 0;

			return;
		}

		let start = 0;

		for (let index = frozen; index < col; index++) {
			start += widths[index];
		}

		const end = start + widths[col];
		const visibleStart = viewport.scrollLeft;
		const visibleEnd = visibleStart + viewport.clientWidth;

		if (start < visibleStart) {
			viewport.scrollLeft = start;
		} else if (end > visibleEnd) {
			viewport.scrollLeft = end - viewport.clientWidth;
		}
	}

	/** Hands focus to the off-screen field so the browser will dispatch a paste at all. */
	private focusSink(): void {
		this.#host.nativeElement.querySelector<HTMLTextAreaElement>('.hub-spreadsheet__sink')?.focus({
			preventScroll: true
		});
	}

	private refAt(coords: HubGridCoords): HubSpreadsheetCellRef<TRow> {
		return {
			coords,
			row: this.rows()[coords.row],
			column: this.columns()[coords.col],
			cell: this.grid()[coords.row][coords.col]
		};
	}

	private announceSelection(): void {
		this.selectionChange.emit(this.range());
		this.selectionRangesChange.emit(this.selection());
	}

	private announceCleared(): void {
		const ranges = this.selection();

		if (!ranges.length || this.readonly()) {
			return;
		}

		const covered = this.onShownRows(gridSelectionCells(ranges));
		const cells = covered
			.filter(({ row, col }) => this.canEdit(row, col) && this.grid()[row][col].value !== null)
			.map((coords) => this.refAt(coords));

		this.forgetDrafts(covered);

		if (cells.length) {
			this.cleared.emit(cells);
		}
	}
}

/**
 * Whether a key belongs to an input method (Japanese, Chinese, Korean) still composing a character.
 *
 * `keyCode` is deprecated, and nothing has replaced it for this. Safari sends the key that confirms
 * a candidate after `compositionend`, with `isComposing` already false and the legacy 229 as its
 * only mark; `key === 'Process'` misses it. Read in this one place so the reason travels with it.
 */
function isComposing(event: KeyboardEvent): boolean {
	return event.isComposing || event.keyCode === 229;
}

/** `Ctrl+D`, or `Cmd+D` on a Mac: fill down, as in every spreadsheet. */
function isFillDownKey(event: KeyboardEvent): boolean {
	return (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'd';
}

/** `Alt+Enter` (`Option+Enter` on a Mac): open what a cell points at. */
function isOpenKey(event: KeyboardEvent): boolean {
	return event.altKey && !event.shiftKey && !event.ctrlKey && !event.metaKey && event.key === 'Enter';
}

/** `Alt+Shift` with the up or down arrow, the keyboard's way of moving a row. */
function isRowMoveKey(event: KeyboardEvent): boolean {
	return (
		event.altKey &&
		event.shiftKey &&
		!event.ctrlKey &&
		!event.metaKey &&
		(event.key === 'ArrowUp' || event.key === 'ArrowDown')
	);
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

/**
 * The first solid background behind an element, for a copy of it that floats outside its page.
 * Cells are usually transparent over the sheet, and the sheet over whatever holds it.
 */
function surfaceOf(element: HTMLElement): string {
	for (let node: HTMLElement | null = element; node; node = node.parentElement) {
		const background = getComputedStyle(node).backgroundColor;

		if (background && background !== 'transparent' && !background.endsWith(', 0)')) {
			return background;
		}
	}

	return 'Canvas';
}
