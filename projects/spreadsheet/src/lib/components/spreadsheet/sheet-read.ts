import { HubClipboardCell } from '../../clipboard/clipboard-table';
import { parseForColumn } from '../../columns/cell-values';
import { isFormula } from '../../formulas/formula-parser';
import { HubSpreadsheetColumn, HubSpreadsheetValue } from '../../models/spreadsheet.types';
import { SheetView } from './sheet-types';

/**
 * What a typed or pasted cell is worth in a column, or undefined when the column cannot store it.
 *
 * The raw number from the HTML flavour wins where there is one, because it does not depend on
 * how the source happened to format it. Only when it is absent is the displayed text parsed,
 * and then in this reader's own convention.
 */
export function readCellOf<TRow>(
	view: Pick<SheetView<TRow>, 'formulas' | 'decimalMark'>,
	incoming: HubClipboardCell,
	column: HubSpreadsheetColumn<TRow>,
	bareOfAppend = false
): HubSpreadsheetValue | undefined {
	const kind = column.kind ?? 'text';

	// A formula is kept as what it is, whatever the column holds. Read as a figure it is not
	// one — `=2*4` is not a number — and the cell refused the very thing it exists to accept:
	// a column of currency is exactly where somebody writes a formula.
	if (view.formulas && isFormula(incoming.text)) {
		return incoming.text;
	}

	// The raw number from the HTML flavour wins for a figure column, because it does not
	// depend on how the source happened to format it. For every other kind the text is what
	// carries the meaning.
	if (incoming.raw !== undefined && (kind === 'number' || kind === 'currency')) {
		// A trailing token that matched no option has to refuse the value, not hide behind the raw number.
		return bareOfAppend && /[^\d\s.,+-]/.test(incoming.text) ? undefined : incoming.raw;
	}

	return parseForColumn(incoming.text, column, view.decimalMark);
}
