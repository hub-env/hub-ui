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
	buildSpanMap,
	gridWindow,
	HUB_FIELD_FEEDBACK,
	HUB_TRANSLATION_PREFIX,
	HubTooltipDirective,
	HubTranslatePipe,
	HubTranslationService
} from 'ng-hub-ui-utils';
import { HubSpreadsheetEditorContext, HubSpreadsheetEditorDirective } from './spreadsheet-editor.directive';
import { HubSpreadsheetCellContext, HubSpreadsheetCellDirective } from './spreadsheet-cell.directive';
import { HubSpreadsheetHeaderContext, HubSpreadsheetHeaderDirective } from './spreadsheet-header.directive';
import { HubFormulaNames } from '../../formulas/formula-names';
import { HubFormulaSuggestion } from '../../formulas/formula-suggest';
import { HubFormulaToken, tokenizeFormula } from '../../formulas/formula-tokens';
import { columnLabel } from '../../formulas/formula-coordinates';
import { HubSpreadsheetControlDirective } from '../../editors/editor-adapter.directive';
import { HUB_SPREADSHEET_CONTROLS } from '../../editors/editor-adapter.token';
import { HubSpreadsheetControlConfig } from '../../editors/editor-adapter.types';
import { HubSpreadsheetMergeRequest } from '../../models/spreadsheet-spans';
import {
	HubSpreadsheetDeleteRequest,
	HubSpreadsheetInsertRequest,
	HubSpreadsheetStructureOptions
} from '../../models/spreadsheet-structure';
import { HubOutlineGroup } from '../../models/outline-groups';
import { HubSpreadsheetFilter, HubSpreadsheetFilters } from '../../models/row-filters';
import { HubSpreadsheetRowBand } from '../../models/row-grouping';
import {
	HubSpreadsheetCell,
	HubSpreadsheetCellRef,
	HubSpreadsheetCellState,
	HubSpreadsheetColumn,
	HubSpreadsheetCommit,
	HubSpreadsheetExpansionContext,
	HubSpreadsheetOption,
	HubSpreadsheetPaste,
	HubSpreadsheetValue
} from '../../models/spreadsheet.types';
import {
	headersOf,
	keysOf,
	boundsOf,
	rowWindowOf,
	columnWindowOf,
	columnGroupsOf,
	hiddenColumnsOf,
	rowGroupsOf,
	hiddenRowsOf,
	groupColumnOf,
	summedColumnsOf,
	bandsByRowOf,
	bandLabelSpanOf,
	filteringOf,
	filteredOutOf,
	shownRowsOf,
	groupedOf,
	lastDrawnRowOf,
	drawnColumnsOf,
	drawnRowsOf,
	drawnCellCountOf
} from './sheet-layout-view';
import {
	cellKeyOf,
	isFrozenColumnOf,
	isFrozenRowOf,
	columnOffsetOf,
	rowOffsetOf,
	isColumnEdgeOf,
	isRowEdgeOf,
	isHiddenCellOf,
	rowSpanOf,
	colSpanOf,
	reachesEndOf,
	isExpandedOf,
	cornerOf,
	isActiveOf,
	isSelectedOf,
	isPointedOf,
	tabIndexOf,
	displayOf,
	isFormulaCellOf,
	hasFormulaErrorOf,
	canEditOf,
	cellOpensOf,
	affordanceOf,
	listedAtEndOf,
	showsAffordanceOf,
	leavesCaretLaneOf,
	opensAppendListOf,
	appendOf,
	keyShortcutsOf,
	hasFillHandleOf,
	isFillPreviewOf,
	hostedControlOf,
	isChosenOf,
	isOnOf,
	checkAllStateOf,
	headerContextOf,
	cellContextOf,
	editorContextOf,
	expansionContextOf
} from './sheet-cell-view';
import {
	isMoveSourceOf,
	moveShiftOf,
	bandLabelOf,
	bandSumOf,
	isColumnFilteredOf,
	filterOf,
	filterKindOf,
	filterChoicesOf,
	isValueKeptOf,
	boundTextOf,
	menuEntriesOf,
	editingFieldOf,
	suggestionsOf,
	suggestionIndexOf,
	writingFormulaOf
} from './sheet-panel-view';
import { formulaNamesOf, gridOf, appendGridOf, rangeOf, selectionOf, pointedRangeOf } from './sheet-grid-view';
import { SheetEngine } from './sheet-engine';
import { liveRecord } from './sheet-record';
import { SheetBindings, SheetColumnParts, SheetHost, SheetState, SheetView } from './sheet-types';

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

	/** The settings, the state and what is worked out from them, each read only when asked for. */
	readonly #values: SheetView<TRow> = liveRecord<SheetView<TRow>>({
		rows: () => this.rows(),
		columns: () => this.columns(),
		rowKey: () => this.rowKey(),
		states: () => this.states(),
		errors: () => this.errors(),
		invalidDrafts: () => this.invalidDrafts(),
		decimalMark: () => this.decimalMark(),
		pageSize: () => this.pageSize(),
		readonly: () => this.readonly(),
		frozenColumns: () => this.frozenColumns(),
		frozenRows: () => this.frozenRows(),
		spans: () => this.spans(),
		structure: () => this.structure(),
		retiredColumnKeys: () => this.retiredColumnKeys(),
		direction: () => this.direction(),
		disjointSelection: () => this.disjointSelection(),
		fillHandle: () => this.fillHandle(),
		canUndo: () => this.canUndo(),
		canRedo: () => this.canRedo(),
		reorderableColumns: () => this.reorderableColumns(),
		reorderableRows: () => this.reorderableRows(),
		columnWidths: () => this.columnWidths(),
		minColumnWidth: () => this.minColumnWidth(),
		contextMenu: () => this.contextMenu(),
		mergeable: () => this.mergeable(),
		formulas: () => this.formulas(),
		names: () => this.names(),
		virtual: () => this.virtual(),
		rowHeight: () => this.rowHeight(),
		editOn: () => this.editOn(),
		expandedRow: () => this.expandedRow(),
		expandToggle: () => this.expandToggle(),
		collapsedColumns: () => this.collapsedColumns(),
		rowLevel: () => this.rowLevel(),
		collapsedRows: () => this.collapsedRows(),
		filters: () => this.filters(),
		groupBy: () => this.groupBy(),
		hasExpansion: () => !!this.expansion(),
		hasControls: () => !!this.#controls,
		active: () => this.active(),
		anchor: () => this.anchor(),
		extraRanges: () => this.extraRanges(),
		pointAnchor: () => this.pointAnchor(),
		pointTarget: () => this.pointTarget(),
		editing: () => this.editing(),
		draft: () => this.draft(),
		seed: () => this.seed(),
		invalid: () => this.invalid(),
		announcement: () => this.announcement(),
		fillSource: () => this.fillSource(),
		fillTarget: () => this.fillTarget(),
		move: () => this.move(),
		hoveredRow: () => this.hoveredRow(),
		hoveredColumn: () => this.hoveredColumn(),
		menuAt: () => this.menuAt(),
		filterOpen: () => this.filterOpen(),
		columnOffsets: () => this.columnOffsets(),
		rowOffsets: () => this.rowOffsets(),
		resolvedDirection: () => this.resolvedDirection(),
		appendOpen: () => this.appendOpen(),
		suggestionAt: () => this.suggestionAt(),
		suggestionsAt: () => this.suggestionsAt(),
		coordColumns: () => this.coordColumns(),
		coordRows: () => this.coordRows(),
		expansionToggles: () => this.expansionToggles(),
		rowHandles: () => this.rowHandles(),
		columnHandles: () => this.columnHandles(),
		columnToggles: () => this.columnToggles(),
		rowGroupToggles: () => this.rowGroupToggles(),
		scrollTop: () => this.scrollTop(),
		viewportHeight: () => this.viewportHeight(),
		measuredRowHeight: () => this.measuredRowHeight(),
		scrollLeft: () => this.scrollLeft(),
		viewportWidth: () => this.viewportWidth(),
		measuredColumnWidths: () => this.measuredColumnWidths(),
		keptRows: () => this.#keptRows(),
		pendingFocus: () => this.#pendingFocus(),
		keys: () => this.keys(),
		headers: () => this.headers(),
		bounds: () => this.bounds(),
		spanMap: () => this.spanMap(),
		grid: () => this.grid(),
		appendGrid: () => this.appendGrid(),
		range: () => this.range(),
		selection: () => this.selection(),
		disjoint: () => this.disjoint(),
		filtering: () => this.filtering(),
		filteredOut: () => this.filteredOut(),
		shownRows: () => this.shownRows(),
		columnGroups: () => this.columnGroups(),
		rowGroups: () => this.rowGroups(),
		hiddenColumns: () => this.hiddenColumns(),
		hiddenRows: () => this.hiddenRows(),
		groupColumn: () => this.groupColumn(),
		summedColumns: () => this.summedColumns(),
		bandsByRow: () => this.bandsByRow(),
		rowWindow: () => this.rowWindow(),
		columnWindow: () => this.columnWindow(),
		drawnRows: () => this.drawnRows(),
		drawnColumns: () => this.drawnColumns(),
		lastDrawnRow: () => this.lastDrawnRow(),
		canMoveRows: () => this.canMoveRows(),
		menuEntries: () => this.menuEntries(),
		editingField: () => this.editingField(),
		suggestions: () => this.suggestions(),
		suggesting: () => this.suggesting(),
		suggestionIndex: () => this.suggestionIndex(),
		writingFormula: () => this.writingFormula(),
		pointing: () => this.pointing(),
		pointedRange: () => this.pointedRange(),
		rtl: () => this.rtl()
	});

	/** The templates the owner supplied, as the shared code asks for them. */
	readonly #parts: SheetColumnParts<TRow> = {
		hasEditor: (key) => this.customEditors().some((editor) => editor.column() === key),
		hasCell: (key) => this.customCells().some((template) => template.column() === key),
		cellAction: (key) =>
			this.customCells()
				.find((template) => template.column() === key)
				?.action()
	};

	/** Everything the sheet does, over the signals and the DOM of this component. */
	readonly #sheet: SheetEngine<TRow>;

	constructor() {
		this.#sheet = new SheetEngine(this.#engineHost());

		// A sheet removed mid-drag would leave its floating copy on the page.
		this.#destroyRef.onDestroy(() => this.#sheet.move.destroy());

		// Whether a supplied editor had a list open when Escape went down, read on the way in: by the
		// time the key bubbles back, the list it has just closed may already say it is closed.
		const host = this.#host.nativeElement;
		const notePopup = (event: KeyboardEvent) => this.#sheet.editing.notePopup(event);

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
						this.#sheet.formula.placeSuggestions();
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

		const labels = this.#translations?.translationObserver.subscribe(() => this.#labels.update((times) => times + 1));

		this.#destroyRef.onDestroy(() => labels?.unsubscribe());

		// Whatever the sheet itself writes stays on screen while a filter is on, so a row never
		// vanishes from under the cell the reader has just changed. Listening to its own outputs
		// catches every path that writes — typing, a paste, a fill, a clear — in one place.
		const keepRows = (rows: readonly TRow[]) => this.#sheet.sync.keepRows(rows.map((row) => this.rowKey()(row)));

		this.commit.subscribe((change) => keepRows([change.row]));
		this.pasted.subscribe((paste) => keepRows(paste.cells.map((cell) => cell.row)));
		this.filled.subscribe((fill) => keepRows(fill.cells.map((cell) => cell.row)));
		this.cleared.subscribe((cells) => keepRows(cells.map((cell) => cell.row)));
		this.insertRequested.subscribe(() => this.#sheet.sync.noteInsertRequest());
	}

	/** What the shared code is handed: the signals to read and write, the outputs and the DOM. */
	#engineHost(): SheetHost<TRow> {
		const state: { readonly [K in keyof SheetState]: { set(value: SheetState[K]): void } } = {
			active: this.active,
			anchor: this.anchor,
			extraRanges: this.extraRanges,
			pointAnchor: this.pointAnchor,
			pointTarget: this.pointTarget,
			editing: this.editing,
			draft: this.draft,
			seed: this.seed,
			invalid: this.invalid,
			announcement: this.announcement,
			fillSource: this.fillSource,
			fillTarget: this.fillTarget,
			move: this.move,
			hoveredRow: this.hoveredRow,
			hoveredColumn: this.hoveredColumn,
			menuAt: this.menuAt,
			filterOpen: this.filterOpen,
			columnOffsets: this.columnOffsets,
			rowOffsets: this.rowOffsets,
			resolvedDirection: this.resolvedDirection,
			appendOpen: this.appendOpen,
			suggestionAt: this.suggestionAt,
			suggestionsAt: this.suggestionsAt,
			coordColumns: this.coordColumns,
			coordRows: this.coordRows,
			expansionToggles: this.expansionToggles,
			rowHandles: this.rowHandles,
			columnHandles: this.columnHandles,
			columnToggles: this.columnToggles,
			rowGroupToggles: this.rowGroupToggles,
			scrollTop: this.scrollTop,
			viewportHeight: this.viewportHeight,
			measuredRowHeight: this.measuredRowHeight,
			scrollLeft: this.scrollLeft,
			viewportWidth: this.viewportWidth,
			measuredColumnWidths: this.measuredColumnWidths,
			keptRows: this.#keptRows,
			pendingFocus: this.#pendingFocus
		};
		const bindings: { readonly [K in keyof SheetBindings<TRow>]: { set(value: SheetBindings<TRow>[K]): void } } = {
			invalidDrafts: this.invalidDrafts,
			columnWidths: this.columnWidths,
			expandedRow: this.expandedRow,
			collapsedColumns: this.collapsedColumns,
			collapsedRows: this.collapsedRows,
			filters: this.filters
		};

		return {
			view: () => this.#values,
			remember: (changes) => writeSignals(state, changes),
			publish: (changes) => writeSignals(bindings, changes),
			emit: this,
			parts: this.#parts,
			element: () => this.#host.nativeElement,
			viewport: () => this.viewport()?.nativeElement ?? null,
			tokens: () => this.tokens()?.nativeElement ?? null,
			afterRender: (callback) => afterNextRender(callback, { injector: this.#injector }),
			translate: (key) => this.#translations?.getTranslation(key)
		};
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

	private readonly readDirection = afterRenderEffect({ read: () => this.#sheet.measure.direction() });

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
	readonly expandToggle = input(false, { transform: booleanAttribute });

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
	/** A cell the host asked the cursor onto, kept until its row is in the sheet. */
	readonly #pendingFocus = signal<{ readonly rowKey: string; readonly column?: string; readonly edit?: boolean } | null>(
		null
	);
	/** What the live region last said, for what is otherwise only seen, such as a row moved. */
	protected readonly announcement = signal('');
	readonly #translations = inject(HubTranslationService, { optional: true });
	/** How many times the texts of the application have changed, which no signal of theirs says. */
	readonly #labels = signal(0);
	/** The selection a fill drag started from; null when no fill is in progress. */
	protected readonly fillSource = signal<HubGridRange | null>(null);
	/** What the fill would cover if released now. */
	protected readonly fillTarget = signal<HubGridRange | null>(null);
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

	protected readonly bounds = computed(() => boundsOf(this.#values));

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
		const onFocusOut = (event: FocusEvent) => this.#sheet.editing.onSuppliedEditorFocusOut(event, editor);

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
	protected readonly rowWindow = computed<HubGridWindow>(() => rowWindowOf(this.#values));

	/**
	 * The columns to draw, the same way as the rows.
	 *
	 * Their widths are measured rather than declared, so the first render draws them all — there
	 * is nothing to measure otherwise — and every render after that windows them with what the
	 * first one learnt. A column the sheet has never drawn has no width, and one unknown width is
	 * enough to fall back to drawing the lot: a window is only as honest as the sizes it is built
	 * from.
	 */
	protected readonly columnWindow = computed<HubGridWindow>(() => columnWindowOf(this.#values));

	/** The outline the columns' levels make: one group per run, at each level. */
	protected readonly columnGroups = computed<readonly HubOutlineGroup[]>(() => columnGroupsOf(this.#values));

	/** The columns a folded group takes out, by index. */
	protected readonly hiddenColumns = computed<ReadonlySet<number>>(() => hiddenColumnsOf(this.#values));

	/** The outline the rows' levels make: one group per run, at each level. */
	protected readonly rowGroups = computed<readonly HubOutlineGroup[]>(() => rowGroupsOf(this.#values));

	/** The rows a folded group or a filter takes out, by index. */
	protected readonly hiddenRows = computed<ReadonlySet<number>>(() => hiddenRowsOf(this.#values));

	/** The index of the column the rows are grouped by, or -1 when there is none or the key names no column. */
	protected readonly groupColumn = computed(() => groupColumnOf(this.#values));

	/** The figure columns a band sums, in order, leaving out the one the rows are grouped by. */
	private readonly summedColumns = computed<readonly number[]>(() => summedColumnsOf(this.#values));

	/** The bands to draw, keyed by the row each one sits above. */
	protected readonly bandsByRow = computed<ReadonlyMap<number, HubSpreadsheetRowBand>>(() => bandsByRowOf(this.#values));

	/**
	 * How many drawn columns a band's label takes: everything before the first figure column, so the
	 * value has room to read and the sums land under the columns they add up.
	 */
	protected readonly bandLabelSpan = computed(() => bandLabelSpanOf(this.#values));

	/** The drawn columns after a band's label, each of which holds a sum or nothing. */
	protected readonly bandColumns = computed(() => this.drawnColumns().slice(this.bandLabelSpan()));

	/**
	 * Whether rows can be moved now: never while a filter is on, since a move counted in the data
	 * would jump over rows the reader cannot see, and one counted on screen has no place to land
	 * among them that the reader could predict.
	 */
	protected readonly canMoveRows = computed(() => this.reorderableRows() && !this.filtering());

	/** Whether any filterable column has a filter that asks for something. */
	protected readonly filtering = computed(() => filteringOf(this.#values));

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

	/** The rows the filters take off the screen, by their place in the data. */
	protected readonly filteredOut = computed<ReadonlySet<number>>(() => filteredOutOf(this.#values));

	/**
	 * The rows a filter leaves on screen, in order.
	 *
	 * The space the keyboard, a paste and a fill count in while a filter is on: the row below is the
	 * next one shown, never one the reader cannot see.
	 */
	private readonly shownRows = computed<readonly number[]>(() => shownRowsOf(this.#values));

	/** The columns that belong to a group, so the run can be tinted while it is out. */
	protected readonly groupedColumns = computed<ReadonlySet<number>>(() => groupedOf(this.columnGroups()));

	/** The rows that belong to a group. */
	protected readonly groupedRows = computed<ReadonlySet<number>>(() => groupedOf(this.rowGroups()));

	/** The last row of the sheet that is not folded away, or -1 when there is none. */
	private readonly lastDrawnRow = computed(() => lastDrawnRowOf(this.#values));

	/** The column indices in the document: frozen ones first, folded ones out. */
	protected readonly drawnColumns = computed<number[]>(() => drawnColumnsOf(this.#values));

	/**
	 * How many cells a row of the sheet actually holds, spacers included.
	 *
	 * What a spacer row has to span. `bounds().cols` would be wrong whenever the columns are
	 * windowed — it counts the columns the sheet has, not the ones in the document — and a colspan
	 * that overshoots stretches the table wider than its own header.
	 */
	protected readonly drawnCellCount = computed(() => drawnCellCountOf(this.#values));

	/** The row indices in the document: frozen ones first, folded ones out. */
	protected readonly drawnRows = computed<number[]>(() => drawnRowsOf(this.#values));

	/** The names a formula can use; the rejected ones are reported where a developer will see them. */
	private readonly formulaNames = computed(() =>
		formulaNamesOf(this.names(), (message) => {
			if (isDevMode()) {
				console.warn(message);
			}
		})
	);

	/** Every cell, worked out once per change of rows or columns rather than on every paint. */
	protected readonly grid = computed<HubSpreadsheetCell[][]>(() => gridOf(this.#values, () => this.formulaNames()));

	/**
	 * The appended value of every cell whose column has one, null elsewhere.
	 *
	 * Kept apart from `grid` so the cell shape owners return stays untouched. An appended value is
	 * editable on its own terms: a locked quantity can still take a unit, and the reverse.
	 */
	private readonly appendGrid = computed(() => appendGridOf(this.#values));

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
	private readonly editingField = computed(() => editingFieldOf(this.#values, this.#parts));

	/**
	 * What to offer while a formula is being written, or nothing when one is not.
	 *
	 * A formula names columns by an alias the sheet never shows — the header carries a title meant
	 * for people — so without this, writing one means knowing something that is not on screen.
	 */
	protected readonly suggestions = computed<readonly HubFormulaSuggestion[]>(() => suggestionsOf(this.#values));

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
	protected readonly suggestionIndex = computed(() => suggestionIndexOf(this.#values));

	/** Whether a formula is being written, which is when the aliases are worth showing. */
	protected readonly writingFormula = computed(() => writingFormulaOf(this.#values));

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
		this.#sheet.formula.syncTokens(event);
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

	private readonly measureCoords = afterRenderEffect({ read: () => this.#sheet.measure.coords() });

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

	private readonly measureExpansionToggles = afterRenderEffect({ read: () => this.#sheet.measure.expansionToggles() });

	/** Opens the row the toggle belongs to, or closes it when it was already the open one. */
	protected toggleByKey(key: string): void {
		this.#sheet.pointer.toggleByKey(key);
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

	private readonly measureMoveHandles = afterRenderEffect({ read: () => this.#sheet.measure.moveHandles() });

	/** Forgets which row and column were under the pointer once it leaves the sheet. */
	protected clearHover(): void {
		this.#sheet.pointer.clearHover();
	}

	/** Starts a column drag from a header, unless the press landed on something clickable the host drew in it. */
	protected startHeaderMove(event: PointerEvent, col: number): void {
		this.#sheet.move.startHeaderMove(event, col);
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
		this.#sheet.move.startMove(event, axis, index);
	}

	/** Whether a row or column is the one being dragged. */
	protected isMoveSource(axis: 'row' | 'column', index: number): boolean {
		return isMoveSourceOf(this.#values, axis, index);
	}

	/**
	 * Which way a row or column steps aside for the one being dragged: back towards the start
	 * when the dragged one has passed it going forwards, forward when it has passed going back.
	 */
	protected moveShift(axis: 'row' | 'column', index: number): 'back' | 'forward' | null {
		return moveShiftOf(this.#values, axis, index);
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

	private readonly measureColumnToggles = afterRenderEffect({ read: () => this.#sheet.measure.columnToggles() });

	/** Folds a column group away, or brings it back when it was folded. */
	protected toggleColumnGroup(id: string): void {
		this.#sheet.pointer.toggleColumnGroup(id);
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

	private readonly measureRowGroupToggles = afterRenderEffect({ read: () => this.#sheet.measure.rowGroupToggles() });

	/** Folds a row group away, or brings it back when it was folded. */
	protected toggleRowGroup(id: string): void {
		this.#sheet.pointer.toggleRowGroup(id);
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
				this.#sheet.formula.placeSuggestions();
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
		this.#sheet.formula.insertAlias(alias);
	}

	/** Puts a suggestion into the draft and leaves the caret where the next thing is typed. */
	protected useSuggestion(suggestion: HubFormulaSuggestion): void {
		this.#sheet.formula.useSuggestion(suggestion);
	}

	/** Starts pointing at cells to put their reference into the formula being written. */
	protected beginPointing(row: number, col: number): void {
		this.#sheet.formula.beginPointing(row, col);
	}

	/**
	 * Whether a cell is worked out from a formula rather than typed.
	 *
	 * Two ways to be one: the row holds the text of a formula, or the column declares one and every
	 * cell of it answers with it. Only when the sheet reads formulas at all — with that off, a
	 * leading `=` is just the character somebody typed, and marking it would be a lie.
	 */
	protected isFormulaCell(row: number, col: number): boolean {
		return isFormulaCellOf(this.#values, row, col);
	}

	/** Whether a cell is showing a formula that could not be worked out. */
	protected hasFormulaError(row: number, col: number): boolean {
		return hasFormulaErrorOf(this.#values, row, col);
	}

	protected readonly keys = computed(() => keysOf(this.#values));

	/** What each column is called on screen, in the reader's language where the column asks for it. */
	protected readonly headers = computed(() => {
		this.#labels();

		return headersOf(this.#values, (key) => this.#translations?.getTranslation(key));
	});

	#headerOf(column: HubSpreadsheetColumn<TRow>): string {
		return this.headers()[this.columns().indexOf(column)];
	}

	protected readonly range = computed<HubGridRange | null>(() => rangeOf(this.#values));

	/**
	 * Every rectangle the reader has picked: the ones held with `Ctrl`, and the live one last.
	 *
	 * Trimmed to the grid on every read for the same reason one rectangle is — rows come and go
	 * under a live selection, and a stale rectangle would be cleared or copied against cells that
	 * are not there any more.
	 */
	protected readonly selection = computed<readonly HubGridRange[]>(() => selectionOf(this.#values));

	/** Whether the reader has picked more than one rectangle. */
	protected readonly disjoint = computed(() => this.selection().length > 1);

	/**
	 * Keeps the cursor where it was when the rows are replaced by a reload after a save, and drops
	 * it only once it points at nothing. Typing a value and pressing Enter has to land on the cell
	 * below even when the saved figures come back as fresh objects.
	 */
	private readonly reconcile = effect(() => {
		const { rows, cols } = this.bounds();

		untracked(() => this.#sheet.sync.reconcile(rows, cols));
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

		untracked(() => this.#sheet.sync.pruneDrafts(keys, columns));
	});

	/**
	 * Keeps on screen the rows that arrive after the sheet asked for them — through its menu, or to
	 * fit a paste — so a new, empty row does not land straight behind the filter.
	 */
	private readonly keepInsertedRows = effect(() => {
		const keys = this.keys();

		untracked(() => this.#sheet.sync.keepInsertedRows(keys));
	});

	/**
	 * Moves the cursor off a row a filter has just hidden, onto the next row still shown, or the last
	 * one when none follows. A cursor on a row that is not drawn would leave the sheet without a tab
	 * stop, and the next key would act on a cell the reader cannot see.
	 */
	private readonly leaveFilteredRow = effect(() => {
		const hidden = this.filteredOut();

		untracked(() => this.#sheet.sync.leaveFilteredRow(hidden));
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

		untracked(() => this.#sheet.sync.applyFocus(pending, row));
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
	private readonly measureViewport = afterRenderEffect({ read: () => this.#sheet.measure.virtualViewport() });

	/**
	 * Measures the frozen tracks after every render and turns the sizes into offsets.
	 *
	 * Reading layout has to happen in the read phase or it forces a synchronous reflow in the
	 * middle of writing one, which is the classic way a grid loses frames while scrolling.
	 */
	private readonly measureFrozen = afterRenderEffect({ read: () => this.#sheet.measure.frozen() });

	/**
	 * Whether a column is pinned.
	 *
	 * Answered from the input alone, never from the measurement. A cell is taken out of the flow
	 * because the caller asked for it; the measured offset only decides where it lands. Gating
	 * the two on the same signal would leave the pane unpinned for the frame before the first
	 * measurement, and permanently unpinned anywhere the render hooks do not run.
	 */
	protected isFrozenColumn(col: number): boolean {
		return isFrozenColumnOf(this.#values, col);
	}

	/** Whether a row is pinned. Same reasoning as {@link isFrozenColumn}. */
	protected isFrozenRow(row: number): boolean {
		return isFrozenRowOf(this.#values, row);
	}

	/** Where a frozen column sits, once measured; null until then, and the stylesheet pins it at zero. */
	protected columnOffsetOf(col: number): number | null {
		return columnOffsetOf(this.#values, col);
	}

	/** Where a frozen row sits, once measured. */
	protected rowOffsetOf(row: number): number | null {
		return rowOffsetOf(this.#values, row);
	}

	protected isColumnEdge(col: number): boolean {
		return isColumnEdgeOf(this.#values, col);
	}

	protected isRowEdge(row: number): boolean {
		return isRowEdgeOf(this.#values, row);
	}

	/** Whether a cell is swallowed by a merge, and therefore not rendered. */
	protected isHidden(row: number, col: number): boolean {
		return isHiddenCellOf(this.#values, row, col);
	}

	/** How many rows a cell occupies; null leaves the attribute off. */
	protected rowSpanOf(row: number, col: number): number | null {
		return rowSpanOf(this.#values, row, col);
	}

	/** How many columns a cell occupies; null leaves the attribute off. */
	protected colSpanOf(row: number, col: number): number | null {
		return colSpanOf(this.#values, row, col);
	}

	/**
	 * Whether a cell reaches the trailing edge of the sheet, counting the columns it spans.
	 *
	 * Asked rather than guessed with `:last-child`. Once cells can be swallowed by a merge, the
	 * last one drawn in a row is not the one in the last column — in a row where the rightmost
	 * block is covered it is the cell before it, and that is the one that would lose its border.
	 */
	protected reachesEnd(row: number, col: number): boolean {
		return reachesEndOf(this.#values, row, col);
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
		return cornerOf(this.#values, row, col);
	}

	protected isActive(row: number, col: number): boolean {
		return isActiveOf(this.#values, row, col);
	}

	protected isSelected(row: number, col: number): boolean {
		return isSelectedOf(this.#values, row, col);
	}

	/** Whether a press is being dragged out to point a reference into the formula being written. */
	protected readonly pointing = computed(() => !!this.pointAnchor());

	/**
	 * The rectangle a pointing gesture currently covers, or null when none is in progress.
	 *
	 * Drawn on the cells rather than kept out of sight, because the whole point of pointing is to
	 * see what is about to go into the formula before letting go of it.
	 */
	protected readonly pointedRange = computed<HubGridRange | null>(() => pointedRangeOf(this.#values));

	protected isPointed(row: number, col: number): boolean {
		return isPointedOf(this.#values, row, col);
	}

	protected tabIndexOf(row: number, col: number): number {
		return tabIndexOf(this.#values, row, col);
	}

	protected stateOf(row: number, col: number): HubSpreadsheetCellState | undefined {
		return this.states()[cellKeyOf(this.#values, row, col)];
	}

	/**
	 * The message a cell is ringed with: the sheet's own when it holds text that was not saved,
	 * which is the more urgent of the two, and otherwise the host's.
	 */
	protected errorOf(row: number, col: number): string | undefined {
		const key = cellKeyOf(this.#values, row, col);
		const text = this.invalidDrafts()[key];

		return text === undefined ? this.errors()[key] : this.#sheet.cursor.say('INVALID_DRAFT', { text });
	}

	/** The text a cell was left holding that is not a value for its column, if any. */
	protected invalidDraftOf(row: number, col: number): string | undefined {
		return this.invalidDrafts()[cellKeyOf(this.#values, row, col)];
	}

	/**
	 * What a cell shows: its own text when it gives one, otherwise whatever its column makes of
	 * the value — an option's label, a mark for a yes, the value itself for everything else.
	 */
	protected displayOf(cell: HubSpreadsheetCell, column: HubSpreadsheetColumn<TRow>): string {
		return displayOf(cell, column);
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
		return hostedControlOf(this.#values, this.#parts, row, col, (value) => this.commitFromEditor(value));
	}

	/**
	 * Which answer a list shows while it is open.
	 *
	 * Read off the draft rather than off the cell, so a list opened by typing shows the answer that
	 * keystroke reached. The draft holds the stored value until a keystroke moves it, so an
	 * ordinary open still shows what the cell holds.
	 */
	protected isChosen(option: HubSpreadsheetOption, column: HubSpreadsheetColumn<TRow>): boolean {
		return isChosenOf(this.#values, option, column);
	}

	/** Whether a boolean cell is on, which is what draws its checkbox. */
	protected isOn(cell: HubSpreadsheetCell): boolean {
		return isOnOf(cell);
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
		return listedAtEndOf(this.#values, this.#parts, column, col);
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
		return leavesCaretLaneOf(this.#values, this.#parts, row, col);
	}

	/**
	 * Whether the caret or calendar that opens a cell is drawn on it.
	 *
	 * Not on a cell that opens onto something instead (`hubSpreadsheetCellAction`): there the template
	 * draws the way in, and a second target laid over it would open an editor the reader did not ask
	 * for. The keyboard and a double click still open the editor.
	 */
	protected showsAffordance(row: number, col: number): boolean {
		return showsAffordanceOf(this.#values, this.#parts, row, col);
	}

	/**
	 * What a cell should show to say it opens onto something, or null when it opens onto a field.
	 *
	 * Only drawn on the cell the reader is on. A caret down every row of a column would read as
	 * content and make the sheet look like a form, and it is only ever the current cell that is
	 * about to be opened.
	 */
	protected affordanceOf(column: HubSpreadsheetColumn<TRow>, col: number): 'list' | 'date' | null {
		return affordanceOf(this.#values, this.#parts, column, col);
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
		return headerContextOf(this.#values, col);
	}

	/** The context a cell template is rendered with. */
	protected cellContext(row: number, col: number): HubSpreadsheetCellContext<TRow> {
		return cellContextOf(this.#values, row, col, () => this.openCell(row, col));
	}

	/** Whether a row is the one open. */
	protected isExpanded(row: number): boolean {
		return isExpandedOf(this.#values, row);
	}

	/** The context a row's expansion template is rendered with. */
	protected expansionContext(row: number): HubSpreadsheetExpansionContext<TRow> {
		return expansionContextOf(this.#values, row, () => this.closeExpansion());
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
		return cellOpensOf(this.#values, this.#parts, row, col);
	}

	/** Reports that the reader asked to open what a cell points at. */
	protected openCell(row: number, col: number): void {
		this.#sheet.cursor.openCell(row, col);
	}

	/** The context a custom editor template is rendered with. */
	protected editorContext(row: number, col: number): HubSpreadsheetEditorContext<TRow> {
		return editorContextOf(this.#values, row, col, {
			commit: (value) => this.commitFromEditor(value),
			cancel: () => this.#sheet.editing.cancelEdit(),
			draft: (value) => this.#sheet.editing.hold(value)
		});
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
		this.#sheet.editing.commitFromEditor(value, step);
	}

	/**
	 * Turns a boolean cell over without opening an editor.
	 *
	 * A checkbox that needs opening, ticking and confirming is three gestures for one bit. The
	 * keyboard reaches it the same way, since a printable character on such a column toggles too.
	 */
	protected toggleBoolean(row: number, col: number): void {
		this.#sheet.editing.toggleBoolean(row, col);
	}

	/** How a yes/no column's header box stands: every row ticked, none of them, or a mix. */
	protected checkAllState(col: number): 'on' | 'off' | 'mixed' {
		return checkAllStateOf(this.#values, col);
	}

	/** The accessible name of a yes/no column's header box, in the reader's language. */
	protected checkAllLabel(column: HubSpreadsheetColumn<TRow>): string {
		return this.#sheet.cursor.say('CHECK_ALL', { column: this.#headerOf(column) });
	}

	/** Ticks every row of a yes/no column, or clears them all when every row is ticked already. */
	protected checkAll(col: number): void {
		this.#sheet.fill.checkAll(col);
	}

	protected canEdit(row: number, col: number): boolean {
		return canEditOf(this.#values, row, col);
	}

	/**
	 * Opens the cell the `fx` marks for writing, so the formula is edited where it is read.
	 *
	 * Nothing on a cell that refuses to open: a column that carries its own formula answers the same
	 * in every row and has nothing to type over, and its mark says so by not taking the pointer.
	 */
	protected editFormula(row: number, col: number, event: Event): void {
		this.#sheet.editing.editFormula(row, col, event);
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
		this.#sheet.sync.focusCell(rowKey, column);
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
		this.#sheet.sync.editCell(rowKey, column);
	}

	protected onKeydown(event: KeyboardEvent): void {
		this.#sheet.keyboard.onKeydown(event);
	}

	protected onMouseDown(event: MouseEvent, row: number, col: number): void {
		this.#sheet.pointer.onMouseDown(event, row, col);
	}

	/**
	 * Opens the editor on release, not on press.
	 *
	 * Pressing would settle the question too early: a press that turns into a drag is a range
	 * selection, and one that does not is a request to type. Waiting for the release is what lets
	 * both gestures start the same way.
	 */
	protected onMouseUp(event: MouseEvent, row: number, col: number): void {
		this.#sheet.pointer.onMouseUp(event, row, col);
	}

	protected onMouseEnter(row: number, col: number): void {
		this.#sheet.pointer.onMouseEnter(row, col);
	}

	/** The width a column has been dragged to, or null while it sizes itself to its content. */
	protected widthOf(col: number): number | null {
		return this.columnWidths()[this.columns()[col].key] ?? null;
	}

	protected onResizeStart(event: MouseEvent, col: number): void {
		this.#sheet.pointer.onResizeStart(event, col);
	}

	/** Runs for every pointer move while something is being dragged, and only then. */
	protected onPointerMove(event: MouseEvent): void {
		this.#sheet.pointer.onPointerMove(event);
	}

	protected endDrag(): void {
		this.#sheet.pointer.endDrag();
	}

	protected onContextMenu(event: MouseEvent, row: number, col: number): void {
		this.#sheet.pointer.onContextMenu(event, row, col);
	}

	protected closeMenu(): void {
		this.#sheet.menu.closeMenu();
	}

	/** What a band says about its group: the value as the cells show it, or the empty-cell word. */
	protected bandLabel(band: HubSpreadsheetRowBand): string {
		return bandLabelOf(this.#values, band, () => this.#sheet.cursor.say('FILTER_BLANK', {}));
	}

	/** A band's sum for one column, written the way the column writes a figure; empty when it has none. */
	protected bandSum(band: HubSpreadsheetRowBand, col: number): string {
		return bandSumOf(this.#values, band, col);
	}

	/** Whether a column has a filter in force, which its header button shows. */
	protected isColumnFiltered(column: HubSpreadsheetColumn<TRow>): boolean {
		return isColumnFilteredOf(this.#values, column);
	}

	/** The accessible name of a column's filter button, saying whether it is filtering. */
	protected filterLabel(column: HubSpreadsheetColumn<TRow>, filtered: boolean): string {
		return this.#sheet.cursor.say(filtered ? 'FILTER_COLUMN_ACTIVE' : 'FILTER_COLUMN', { column: this.#headerOf(column) });
	}

	/** One of the filter panel's own words, through the same dictionary as the rest of the sheet. */
	protected filterText(key: 'FILTER_CONTAINS' | 'FILTER_MIN' | 'FILTER_MAX' | 'FILTER_CLEAR' | 'FILTER_CLEAR_ALL'): string {
		return this.#sheet.cursor.say(key, {});
	}

	/** The filter a column has now; an empty one when it has none. */
	protected filterOf(column: HubSpreadsheetColumn<TRow>): HubSpreadsheetFilter {
		return filterOf(this.#values, column);
	}

	/**
	 * What the panel offers a column: a list of values where the answers are closed, a range for a
	 * figure, and "contains" for anything else, which is also what a date gets — its text sorts.
	 */
	protected filterKindOf(column: HubSpreadsheetColumn<TRow>): 'values' | 'range' | 'contains' {
		return filterKindOf(column);
	}

	/** The values a list filter offers: the column's options and the empty cell, or ticked and not. */
	protected filterChoices(
		column: HubSpreadsheetColumn<TRow>
	): { readonly value: HubSpreadsheetValue; readonly label: string }[] {
		return filterChoicesOf(column, (key) => this.#sheet.cursor.say(key, {}));
	}

	protected isValueKept(filter: HubSpreadsheetFilter, value: HubSpreadsheetValue): boolean {
		return isValueKeptOf(filter, value);
	}

	/** A figure bound as the reader writes figures, or nothing when the bound is open. */
	protected boundText(bound: number | null | undefined): string {
		return boundTextOf(this.#values, bound);
	}

	protected toggleFilterChoice(column: HubSpreadsheetColumn<TRow>, value: HubSpreadsheetValue): void {
		this.#sheet.filters.toggleFilterChoice(column, value);
	}

	protected setFilterContains(column: HubSpreadsheetColumn<TRow>, text: string): void {
		this.#sheet.filters.setFilterContains(column, text);
	}

	/** Sets one end of a range from what was typed; text that is not a figure leaves that end open. */
	protected setFilterBound(column: HubSpreadsheetColumn<TRow>, end: 'min' | 'max', text: string): void {
		this.#sheet.filters.setFilterBound(column, end, text);
	}

	protected clearColumnFilter(column: HubSpreadsheetColumn<TRow>): void {
		this.#sheet.filters.clearColumnFilter(column);
	}

	protected clearAllFilters(): void {
		this.#sheet.filters.clearAllFilters();
	}

	/**
	 * Opens a column's filter under its button, or closes it when it was the one open.
	 *
	 * Placed against the host, as the structural menu is, so it travels with a scrolled page. The
	 * keyboard goes into the panel, and comes back to the button when `Escape` closes it.
	 */
	protected toggleFilter(event: MouseEvent, col: number): void {
		this.#sheet.filters.toggleFilter(event, col);
	}

	/** Closes the open filter; with `restoreFocus`, the keyboard goes back to the button that opened it. */
	protected closeFilter(restoreFocus = false): void {
		this.#sheet.filters.closeFilter(restoreFocus);
	}

	/**
	 * Keeps the grid's keys off the filter button, which sits inside the table: `Enter` there would
	 * otherwise open the cell under the cursor instead of pressing the button.
	 */
	protected onFilterToggleKeydown(event: KeyboardEvent): void {
		this.#sheet.filters.onFilterToggleKeydown(event);
	}

	protected onFilterKeydown(event: KeyboardEvent): void {
		this.#sheet.filters.onFilterKeydown(event);
	}

	/**
	 * What the menu offers here, already filtered by what is allowed.
	 *
	 * Built rather than rendered-and-hidden so the menu is never opened empty, and so no entry
	 * appears that would do nothing when clicked.
	 */
	protected readonly menuEntries = computed<Array<{ id: string; label: string; count: number }>>(() =>
		menuEntriesOf(this.#values)
	);

	protected runMenuEntry(id: string): void {
		this.#sheet.menu.runMenuEntry(id);
	}

	/**
	 * Reads the viewport after it has scrolled, or been resized, or drawn its first rows.
	 *
	 * Signals rather than a stored geometry, so the window is a computed like everything else and
	 * nothing has to remember to recompute it. The row height is measured from the first row in
	 * the document, which is also the only row that is certainly there.
	 */
	protected onViewportScroll(): void {
		this.#sheet.measure.viewportScroll();
	}

	/** Whether the fill handle belongs on this cell: the far corner of the selection. */
	protected hasFillHandle(row: number, col: number): boolean {
		return hasFillHandleOf(this.#values, row, col);
	}

	/** Whether a cell is inside the area a released fill would write to. */
	protected isFillPreview(row: number, col: number): boolean {
		return isFillPreviewOf(this.#values, row, col);
	}

	protected onFillHandleDown(event: MouseEvent): void {
		this.#sheet.fill.onFillHandleDown(event);
	}

	/**
	 * The keys a cell answers beyond the usual ones, for `aria-keyshortcuts`: `Alt+Enter` on a cell
	 * that is typed into and also opens onto something, `Alt+ArrowDown` where it opens an append.
	 */
	protected keyShortcutsOf(row: number, col: number): string | null {
		return keyShortcutsOf(this.#values, this.#parts, row, col);
	}

	/** The appended value of a cell, or null when its column has none. */
	protected appendOf(row: number, col: number): { value: HubSpreadsheetValue; label: string; editable: boolean } | null {
		return appendOf(this.#values, row, col);
	}

	/**
	 * Whether Alt and the down arrow open the appended list on this column: a text, number or
	 * currency column the sheet draws itself. A date or a list keeps the key for its own picker, as
	 * the key opens one thing per cell, and a column drawn by a template shows no append to open.
	 */
	protected opensAppendList(col: number): boolean {
		return opensAppendListOf(this.#values, this.#parts, col);
	}

	protected isAppendOpen(row: number, col: number): boolean {
		const open = this.appendOpen();

		return open?.row === row && open?.col === col;
	}

	/** Pressing the appended value opens its list on the first click, as the caret of a list does. */
	protected onAppendDown(event: MouseEvent, row: number, col: number): void {
		this.#sheet.append.onAppendDown(event, row, col);
	}

	protected closeAppend(): void {
		this.#sheet.append.closeAppend();
	}

	protected onAppendKeydown(event: KeyboardEvent): void {
		this.#sheet.append.onAppendKeydown(event);
	}

	/** Reports the chosen answer as a change to a column of its own, keyed by the append's key. */
	protected onAppendChange(event: Event, row: number, col: number): void {
		this.#sheet.append.onAppendChange(event, row, col);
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
		this.#sheet.editing.onAffordanceDown(event, row, col);
	}

	protected onDoubleClick(): void {
		this.#sheet.editing.startEdit(undefined);
	}

	protected onCopy(event: ClipboardEvent, cut: boolean): void {
		this.#sheet.clipboard.onCopy(event, cut);
	}

	protected onPaste(event: ClipboardEvent): void {
		this.#sheet.clipboard.onPaste(event);
	}

	/** Asks the owner to add a row beside the cursor, if it allows it. */
	protected requestInsertRow(side: 'before' | 'after'): void {
		this.#sheet.menu.requestInsertRow(side);
	}

	/** Asks the owner to remove the rows the selection covers, if it allows it. */
	protected requestDeleteRows(): void {
		this.#sheet.menu.requestDeleteRows();
	}

	/** Asks the owner to add a column, handing over an alias that has never been used here. */
	protected requestInsertColumn(side: 'before' | 'after'): void {
		this.#sheet.menu.requestInsertColumn(side);
	}

	/** Asks the owner to remove the columns the selection covers, naming the aliases at stake. */
	protected requestDeleteColumns(): void {
		this.#sheet.menu.requestDeleteColumns();
	}

	protected onDraftInput(event: Event): void {
		this.#sheet.editing.onDraftInput(event);
	}

	protected onEditorKeydown(event: KeyboardEvent): void {
		this.#sheet.editing.onEditorKeydown(event);
	}

	/** Leaving the editor keeps what was typed, as clicking away does in a spreadsheet. */
	protected onEditorBlur(): void {
		this.#sheet.editing.leaveEdit();
	}

	protected trackRow = (index: number): string => this.keys()[index] ?? String(index);

	protected trackColumn = (_index: number, column: HubSpreadsheetColumn<TRow>): string => column.key;
}

/** Writes each change into the signal that holds it. */
function writeSignals(signals: object, changes: object): void {
	const writable = signals as Record<string, { set(value: unknown): void }>;

	for (const [name, value] of Object.entries(changes)) {
		writable[name].set(value);
	}
}
