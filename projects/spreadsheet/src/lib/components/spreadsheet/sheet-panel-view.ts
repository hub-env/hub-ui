/**
 * What surrounds the cells shows: the sentences of the sheet, the column filters, the structural
 * menu, the bands, the list of formula suggestions and the marks of a drag.
 */
import { HubGridRange, interpolateString } from 'ng-hub-ui-utils';
import { locale as englishLabels } from '../../assets/i18n/en';
import { numberText } from '../../clipboard/clipboard-table';
import { displayValue } from '../../columns/cell-values';
import { isFormula } from '../../formulas/formula-parser';
import { HubFormulaSuggestion, formulaFragment, suggestFormula } from '../../formulas/formula-suggest';
import { HubSpreadsheetFilter, isFilterActive } from '../../models/row-filters';
import { HubSpreadsheetRowBand } from '../../models/row-grouping';
import { mergeRequestFor, spansWithin } from '../../models/spreadsheet-spans';
import { isStructureAllowed } from '../../models/spreadsheet-structure';
import { HubSpreadsheetColumn, HubSpreadsheetValue } from '../../models/spreadsheet.types';
import { displayOf, hasEditorOf, hostedControlOf, shownBetweenOf } from './sheet-cell-view';
import { SheetColumnParts, SheetMenuEntry, SheetView } from './sheet-types';

export type SheetSentenceKey = keyof typeof englishLabels.data;

/** A sentence of the sheet: the one registered for its key, or the English one. */
export function sheetSentence(key: SheetSentenceKey, params: Record<string, unknown>, registered: unknown): string {
	return interpolateString(typeof registered === 'string' ? registered : englishLabels.data[key], params);
}

/** Whether a row or column is the one being dragged. */
export function isMoveSourceOf<TRow>(view: Pick<SheetView<TRow>, 'move'>, axis: 'row' | 'column', index: number): boolean {
	const move = view.move;

	return move?.axis === axis && move.from === index;
}

/**
 * Which way a row or column steps aside for the one being dragged: back towards the start
 * when the dragged one has passed it going forwards, forward when it has passed going back.
 */
export function moveShiftOf<TRow>(
	view: Pick<SheetView<TRow>, 'move'>,
	axis: 'row' | 'column',
	index: number
): 'back' | 'forward' | null {
	const move = view.move;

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

/**
 * What a band says about its group: the value as the cells show it, or the empty-cell word.
 *
 * @param blank The word for an empty cell, asked for only when the group has no value.
 */
export function bandLabelOf<TRow>(
	view: Pick<SheetView<TRow>, 'groupColumn' | 'grid' | 'columns'>,
	band: HubSpreadsheetRowBand,
	blank: () => string
): string {
	const col = view.groupColumn;
	const shown = displayOf(view.grid[band.first][col], view.columns[col]);

	return shown === '' ? blank() : shown;
}

/** A band's sum for one column, written the way the column writes a figure; empty when it has none. */
export function bandSumOf<TRow>(view: Pick<SheetView<TRow>, 'columns'>, band: HubSpreadsheetRowBand, col: number): string {
	const sum = band.sums.get(col);

	return sum === undefined ? '' : displayValue(sum, view.columns[col]);
}

/** Whether a column has a filter in force, which its header button shows. */
export function isColumnFilteredOf<TRow>(view: Pick<SheetView<TRow>, 'filters'>, column: HubSpreadsheetColumn<TRow>): boolean {
	return isFilterActive(view.filters[column.key]);
}

/** The filter a column has now; an empty one when it has none. */
export function filterOf<TRow>(
	view: Pick<SheetView<TRow>, 'filters'>,
	column: HubSpreadsheetColumn<TRow>
): HubSpreadsheetFilter {
	return view.filters[column.key] ?? {};
}

/**
 * What the panel offers a column: a list of values where the answers are closed, a range for a
 * figure, and "contains" for anything else, which is also what a date gets — its text sorts.
 */
export function filterKindOf<TRow>(column: HubSpreadsheetColumn<TRow>): 'values' | 'range' | 'contains' {
	if (column.kind === 'boolean' || (column.kind === 'select' && column.options?.length)) {
		return 'values';
	}

	return column.kind === 'number' || column.kind === 'currency' ? 'range' : 'contains';
}

/** The values a list filter offers: the column's options and the empty cell, or ticked and not. */
export function filterChoicesOf<TRow>(
	column: HubSpreadsheetColumn<TRow>,
	say: (key: SheetSentenceKey) => string
): { readonly value: HubSpreadsheetValue; readonly label: string }[] {
	if (column.kind === 'boolean') {
		return [
			{ value: 1, label: say('FILTER_TICKED') },
			{ value: 0, label: say('FILTER_UNTICKED') }
		];
	}

	return [
		...(column.options ?? []).map((option) => ({ value: option.value, label: option.label })),
		{ value: null, label: say('FILTER_BLANK') }
	];
}

export function isValueKeptOf(filter: HubSpreadsheetFilter, value: HubSpreadsheetValue): boolean {
	return filter.values === undefined || filter.values.includes(value);
}

/** A figure bound as the reader writes figures, or nothing when the bound is open. */
export function boundTextOf<TRow>(view: Pick<SheetView<TRow>, 'decimalMark'>, bound: number | null | undefined): string {
	return typeof bound === 'number' ? numberText(bound).replace('.', view.decimalMark) : '';
}

function everyRow<TRow>(rows: readonly TRow[], range: HubGridRange, allowed: (row: TRow, index: number) => boolean): boolean {
	for (let index = range.top; index <= range.bottom; index++) {
		if (!allowed(rows[index], index)) {
			return false;
		}
	}

	return true;
}

function everyColumn<TRow>(
	columns: readonly HubSpreadsheetColumn<TRow>[],
	range: HubGridRange,
	allowed: (column: HubSpreadsheetColumn<TRow>, index: number) => boolean
): boolean {
	for (let index = range.left; index <= range.right; index++) {
		if (!allowed(columns[index], index)) {
			return false;
		}
	}

	return true;
}

/**
 * What the menu offers here, already filtered by what is allowed.
 *
 * Built rather than rendered-and-hidden so the menu is never opened empty, and so no entry
 * appears that would do nothing when clicked.
 */
export function menuEntriesOf<TRow>(
	view: Pick<SheetView<TRow>, 'range' | 'readonly' | 'rows' | 'columns' | 'structure' | 'filteredOut' | 'mergeable' | 'spans'>
): SheetMenuEntry[] {
	const range = view.range;

	if (!range || view.readonly) {
		return [];
	}

	const rows = view.rows;
	const columns = view.columns;
	const structure = view.structure;
	const entries: SheetMenuEntry[] = [];
	const rowCount = range.bottom - range.top + 1;
	const colCount = range.right - range.left + 1;
	// A request names a run of rows, and one that runs across rows a filter hides would delete or
	// merge rows the reader cannot see. Those entries wait until the selection holds none.
	const crossesHidden = shownBetweenOf(view.filteredOut, range.top, range.bottom).length < rowCount;

	if (isStructureAllowed(structure.insertRows, rows[range.top] ?? null, range.top)) {
		entries.push({ id: 'row-before', label: 'INSERT_ROW_ABOVE', count: 1 });
		entries.push({ id: 'row-after', label: 'INSERT_ROW_BELOW', count: 1 });
	}

	if (!crossesHidden && everyRow(view.rows, range, (row, index) => isStructureAllowed(structure.deleteRows, row, index))) {
		entries.push({ id: 'row-delete', label: 'DELETE_ROWS', count: rowCount });
	}

	if (isStructureAllowed(structure.insertColumns, columns[range.left] ?? null, range.left)) {
		entries.push({ id: 'col-before', label: 'INSERT_COLUMN_BEFORE', count: 1 });
		entries.push({ id: 'col-after', label: 'INSERT_COLUMN_AFTER', count: 1 });
	}

	if (everyColumn(view.columns, range, (column, index) => isStructureAllowed(structure.deleteColumns, column, index))) {
		entries.push({ id: 'col-delete', label: 'DELETE_COLUMNS', count: colCount });
	}

	if (view.mergeable) {
		// The selection has already grown to contain whole blocks, so what it asks for is one
		// rectangle and the arithmetic has nothing left to guess.
		if (!crossesHidden && mergeRequestFor(view.spans, range)) {
			entries.push({ id: 'merge', label: 'MERGE_CELLS', count: rowCount * colCount });
		}

		const touched = spansWithin(view.spans, range);

		if (touched.length) {
			entries.push({ id: 'unmerge', label: 'UNMERGE_CELLS', count: touched.length });
		}
	}

	return entries;
}

/**
 * Whether the cell being edited opens the plain field, which is the only editor the list of
 * suggestions belongs to.
 *
 * A list, a calendar or a host-supplied editor owns its own keystrokes, and the formula
 * language is not what is being typed there.
 */
export function editingFieldOf<TRow>(
	view: Pick<SheetView<TRow>, 'active' | 'editing' | 'columns' | 'headers' | 'hasControls' | 'grid' | 'seed'>,
	parts: SheetColumnParts<TRow>
): boolean {
	const active = view.active;

	if (!active || !view.editing) {
		return false;
	}

	// Rows or columns can be taken away under the cursor before the sheet lets go of it.
	if (!view.grid[active.row]?.[active.col]) {
		return false;
	}

	return (
		!hasEditorOf(view, parts, active.col) &&
		// The callback of the config is never called: only whether there is a control matters here.
		!hostedControlOf(view, parts, active.row, active.col, () => undefined) &&
		view.columns[active.col]?.kind !== 'select'
	);
}

/**
 * What to offer while a formula is being written, or nothing when one is not.
 *
 * A formula names columns by an alias the sheet never shows — the header carries a title meant
 * for people — so without this, writing one means knowing something that is not on screen.
 */
export function suggestionsOf<TRow>(
	view: Pick<SheetView<TRow>, 'formulas' | 'editingField' | 'columns' | 'headers' | 'draft'>
): readonly HubFormulaSuggestion[] {
	if (!view.formulas || !view.editingField) {
		return [];
	}

	const columns = view.columns;

	return suggestFormula(view.draft, {
		aliases: columns.map((column) => column.key),
		titles: Object.fromEntries(columns.map((column, index) => [column.key, view.headers[index]]))
	});
}

/**
 * The one the keyboard is on, which Enter and Tab put in.
 *
 * The first is taken as chosen the moment there is a word being typed, so `=SU` and Tab
 * finishes it — which is what completing means, and what a reader who has seen a spreadsheet
 * expects. Nothing is chosen when there is no word: a bare `=`, or a formula that has just
 * closed a bracket, is a list to look at rather than a completion to accept, and Enter there
 * means commit.
 */
export function suggestionIndexOf<TRow>(view: Pick<SheetView<TRow>, 'suggestionAt' | 'suggestions' | 'draft'>): number {
	const moved = view.suggestionAt;

	if (moved >= 0 && moved < view.suggestions.length) {
		return moved;
	}

	return formulaFragment(view.draft).text && view.suggestions.length ? 0 : -1;
}

/** Whether a formula is being written, which is when the aliases are worth showing. */
export function writingFormulaOf<TRow>(view: Pick<SheetView<TRow>, 'formulas' | 'editing' | 'draft'>): boolean {
	return view.formulas && view.editing && isFormula(view.draft);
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
export function seedForOf<TRow>(
	view: Pick<SheetView<TRow>, 'columns' | 'filters' | 'groupColumn' | 'grid'>,
	beside: number | null
): { seed?: Readonly<Record<string, HubSpreadsheetValue>> } {
	const seed: Record<string, HubSpreadsheetValue> = {};

	for (const column of view.columns) {
		const kept = column.filterable ? view.filters[column.key]?.values : undefined;

		if (kept?.length === 1 && kept[0] !== null) {
			seed[column.key] = kept[0];
		}
	}

	const groupCol = view.groupColumn;
	const grouped = beside === null || groupCol < 0 ? null : (view.grid[beside]?.[groupCol]?.value ?? null);

	if (grouped !== null && grouped !== '') {
		seed[view.columns[groupCol].key] = grouped;
	}

	return Object.keys(seed).length ? { seed } : {};
}
