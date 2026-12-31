/**
 * Every cell of the sheet and the rectangles picked over them, worked out from the settings and
 * the state.
 */
import { HubGridRange, addGridRange, clampGridRange, clampGridSelection, coversRange, gridRangeBetween } from 'ng-hub-ui-utils';
import { appendLabel, displayValue } from '../../columns/cell-values';
import { formulaErrorText } from '../../formulas/formula-errors';
import { HubFormulaNameTarget, HubFormulaNames, normalizeFormulaNames } from '../../formulas/formula-names';
import { isFormula } from '../../formulas/formula-parser';
import { evaluateSheet } from '../../formulas/formula-sheet';
import { HubSpreadsheetCell } from '../../models/spreadsheet.types';
import { SheetAppendPart, SheetView } from './sheet-types';

/** The names a formula can use, handing the rejected ones to whoever wants to say so. */
export function formulaNamesOf(
	names: HubFormulaNames,
	rejected: (message: string) => void
): ReadonlyMap<string, HubFormulaNameTarget> {
	const { valid, invalid } = normalizeFormulaNames(names);

	if (invalid.length) {
		rejected(
			`hub-spreadsheet: ignored invalid or duplicated formula names: ${invalid.join(', ')}. A name starts with a letter or underscore, ` +
				'uses only letters, digits and underscores, and is neither a function nor a cell address such as A1.'
		);
	}

	return valid;
}

/**
 * Every cell, worked out once per change of rows or columns rather than on every paint.
 *
 * @param names Asked for only when the sheet reads formulas.
 */
export function gridOf<TRow>(
	view: Pick<SheetView<TRow>, 'columns' | 'rows' | 'formulas'>,
	names: () => ReadonlyMap<string, HubFormulaNameTarget>
): HubSpreadsheetCell[][] {
	const columns = view.columns;
	const cells = view.rows.map((row) => columns.map((column) => column.cell(row)));

	if (!view.formulas) {
		return cells;
	}

	const places = new Map(columns.map((column, index) => [column.key, index]));
	const sheet = evaluateSheet({
		rows: view.rows,
		columns,
		names: names(),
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
}

/**
 * The appended value of every cell whose column has one, null elsewhere.
 *
 * Kept apart from the grid so the cell shape owners return stays untouched. An appended value is
 * editable on its own terms: a locked quantity can still take a unit, and the reverse.
 */
export function appendGridOf<TRow>(view: Pick<SheetView<TRow>, 'columns' | 'rows' | 'readonly'>): (SheetAppendPart | null)[][] {
	const columns = view.columns;

	if (!columns.some((column) => column.append)) {
		const none = columns.map(() => null);

		return view.rows.map(() => none);
	}

	return view.rows.map((row) =>
		columns.map((column) => {
			if (!column.append) {
				return null;
			}

			const { value, editable } = column.append.cell(row);

			return { value, label: appendLabel(value, column.append), editable: !!editable && !view.readonly };
		})
	);
}

export function rangeOf<TRow>(view: Pick<SheetView<TRow>, 'active' | 'anchor' | 'bounds' | 'spanMap'>): HubGridRange | null {
	const active = view.active;

	if (!active) {
		return null;
	}

	const base = clampGridRange(gridRangeBetween(view.anchor ?? active, active), view.bounds);

	// A range that clips a merge cannot be copied, filled or cleared coherently, so it grows
	// until every block it touches is inside it — which is what Excel does too.
	return base ? clampGridRange(coversRange(view.spanMap, base), view.bounds) : null;
}

/**
 * Every rectangle the reader has picked: the ones held with `Ctrl`, and the live one last.
 *
 * Trimmed to the grid on every read for the same reason one rectangle is — rows come and go
 * under a live selection, and a stale rectangle would be cleared or copied against cells that
 * are not there any more.
 */
export function selectionOf<TRow>(view: Pick<SheetView<TRow>, 'range' | 'extraRanges' | 'bounds'>): readonly HubGridRange[] {
	const live = view.range;
	const kept = clampGridSelection(view.extraRanges, view.bounds);

	return live ? addGridRange(kept, live) : kept;
}

/** The rectangle a pointing gesture currently covers, or null when none is in progress. */
export function pointedRangeOf<TRow>(view: Pick<SheetView<TRow>, 'pointAnchor' | 'pointTarget'>): HubGridRange | null {
	const anchor = view.pointAnchor;
	const target = view.pointTarget;

	return anchor && target ? gridRangeBetween(anchor, target) : null;
}
