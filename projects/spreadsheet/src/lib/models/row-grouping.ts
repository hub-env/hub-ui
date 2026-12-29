import { HubSpreadsheetCell, HubSpreadsheetValue } from './spreadsheet.types';

/**
 * Runs of rows that share a value in one column, with what a band over each of them shows.
 *
 * Grouping is a view like a filter: the rows keep the order and the places the host gave them, so a
 * group is a run of neighbours rather than a pile gathered from all over the sheet. That is what
 * keeps every coordinate, selection and event meaning what it meant, and what the host controls by
 * sorting its own data by the column it groups on.
 */

/** One run of neighbouring rows with the same value in the grouping column. */
export interface HubSpreadsheetRowBand {
	/** The row the band is drawn above: the first of the run. */
	readonly first: number;
	/** The rows of the run that are on screen, by their place in the data. */
	readonly rows: readonly number[];
	/** What the grouping column holds in every row of the run; null when it is empty. */
	readonly value: HubSpreadsheetValue;
	/** The sum of each figure column over the run, by column index; a column with no figure in it is left out. */
	readonly sums: ReadonlyMap<number, number>;
}

/** The figure a cell holds, or null when it holds none: text that is not a number is not summed. */
function figureOf(cell: HubSpreadsheetCell | undefined): number | null {
	if (!cell) {
		return null;
	}

	if (typeof cell.value === 'number') {
		return Number.isFinite(cell.value) ? cell.value : null;
	}

	// A formula cell stores its text and shows its figure, so the figure is read off what it shows.
	const shown = (cell.text ?? (cell.value === null ? '' : String(cell.value))).trim();
	const figure = shown === '' ? Number.NaN : Number(shown);

	return Number.isFinite(figure) ? figure : null;
}

/**
 * The bands a grouping column makes over the rows on screen.
 *
 * Rows a filter or a fold has taken out are not in `shown`, so they neither split a run nor add to
 * its sums: the band says what the reader can see. An empty cell and an empty string are the same
 * value, as they are everywhere else in the sheet.
 *
 * @param shown The rows on screen, in order, by their place in the data.
 * @param cells Every cell, row by row.
 * @param groupCol Index of the column the rows are grouped on.
 * @param sumCols Indices of the figure columns that get a sum.
 */
export function rowBands(
	shown: readonly number[],
	cells: readonly (readonly HubSpreadsheetCell[])[],
	groupCol: number,
	sumCols: readonly number[]
): HubSpreadsheetRowBand[] {
	const bands: HubSpreadsheetRowBand[] = [];
	let run: number[] = [];
	let value: HubSpreadsheetValue = null;

	const close = () => {
		if (!run.length) {
			return;
		}

		const sums = new Map<number, number>();

		for (const col of sumCols) {
			let total: number | null = null;

			for (const row of run) {
				const figure = figureOf(cells[row]?.[col]);

				if (figure !== null) {
					total = (total ?? 0) + figure;
				}
			}

			if (total !== null) {
				// Rounded off the binary noise of adding decimals, so 0.1 + 0.2 reads as 0.3.
				sums.set(col, Math.round(total * 1e10) / 1e10);
			}
		}

		bands.push({ first: run[0], rows: run, value, sums });
		run = [];
	};

	for (const row of shown) {
		const held = cells[row]?.[groupCol]?.value ?? null;
		const current = held === '' ? null : held;

		if (run.length && current !== value) {
			close();
		}

		value = current;
		run.push(row);
	}

	close();

	return bands;
}
