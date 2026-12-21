import { rowBands } from './row-grouping';
import { HubSpreadsheetCell } from './spreadsheet.types';

const cells = (rows: [string | null, number | null][]): HubSpreadsheetCell[][] =>
	rows.map(([group, figure]) => [{ value: group }, { value: figure }]);

describe('rowBands', () => {
	it('starts a band wherever the value changes and sums the figures of each run', () => {
		const grid = cells([
			['a', 1],
			['a', 2],
			['b', 5],
			['a', 7]
		]);

		const bands = rowBands([0, 1, 2, 3], grid, 0, [1]);

		expect(bands.map((band) => [band.first, band.rows.length, band.value, band.sums.get(1)])).toEqual([
			[0, 2, 'a', 3],
			[2, 1, 'b', 5],
			[3, 1, 'a', 7]
		]);
	});

	it('leaves the rows that are not shown out of the run and out of the sum', () => {
		const grid = cells([
			['a', 1],
			['b', 100],
			['a', 2]
		]);

		const bands = rowBands([0, 2], grid, 0, [1]);

		expect(bands).toHaveLength(1);
		expect(bands[0].rows).toEqual([0, 2]);
		expect(bands[0].sums.get(1)).toBe(3);
	});

	it('treats an empty cell and an empty string as the same group', () => {
		const grid: HubSpreadsheetCell[][] = [[{ value: null }], [{ value: '' }]];

		expect(rowBands([0, 1], grid, 0, [])).toHaveLength(1);
	});

	it('gives no sum to a column with no figure in the run, and reads a figure a formula shows as text', () => {
		const grid: HubSpreadsheetCell[][] = [
			[{ value: 'a' }, { value: null }, { value: '=1+1', text: '2' }],
			[{ value: 'a' }, { value: 'n/a' }, { value: '=2+2', text: '4' }]
		];

		const [band] = rowBands([0, 1], grid, 0, [1, 2]);

		expect(band.sums.has(1)).toBe(false);
		expect(band.sums.get(2)).toBe(6);
	});

	it('rounds off the noise of adding decimals', () => {
		const grid = cells([
			['a', 0.1],
			['a', 0.2]
		]);

		expect(rowBands([0, 1], grid, 0, [1])[0].sums.get(1)).toBe(0.3);
	});
});
