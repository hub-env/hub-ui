import { describe, expect, it } from 'vitest';
import { cellMatchesFilter, filteredOutRows, isFilterActive, toggleFilterValue, withFilter } from './row-filters';
import { HubSpreadsheetColumn } from './spreadsheet.types';

/**
 * The rule a filter hides rows by, worked out without a sheet: what a cell has to show or hold to
 * stay, which columns are read at all, and how the plain object a host keeps is edited.
 */
describe('row filters', () => {
	const text: HubSpreadsheetColumn<unknown> = {
		key: 'name',
		header: 'Name',
		filterable: true,
		cell: () => ({ value: null })
	};
	const figure: HubSpreadsheetColumn<unknown> = {
		key: 'amount',
		header: 'Amount',
		kind: 'number',
		filterable: true,
		cell: () => ({ value: null })
	};
	const list: HubSpreadsheetColumn<unknown> = {
		key: 'state',
		header: 'State',
		kind: 'select',
		filterable: true,
		options: [
			{ value: 'o', label: 'Open' },
			{ value: 'c', label: 'Closed' }
		],
		cell: () => ({ value: null })
	};
	const tick: HubSpreadsheetColumn<unknown> = {
		key: 'done',
		header: 'Done',
		kind: 'boolean',
		filterable: true,
		cell: () => ({ value: null })
	};

	it('counts a filter as active only when it asks for something', () => {
		expect(isFilterActive(undefined)).toBe(false);
		expect(isFilterActive({ contains: '  ' })).toBe(false);
		expect(isFilterActive({ min: null })).toBe(false);
		expect(isFilterActive({ values: [] })).toBe(true);
		expect(isFilterActive({ max: 0 })).toBe(true);
	});

	it('matches text against what the cell shows, without regard to case', () => {
		expect(cellMatchesFilter({ value: 'Blue box' }, text, { contains: 'BOX' })).toBe(true);
		expect(cellMatchesFilter({ value: 'Blue box' }, text, { contains: 'red' })).toBe(false);
		// A list column shows labels, and labels are what the reader types.
		expect(cellMatchesFilter({ value: 'o' }, list, { contains: 'open' })).toBe(true);
	});

	it('keeps a figure inside the bounds, both inclusive, and drops a cell with no figure', () => {
		expect(cellMatchesFilter({ value: 10 }, figure, { min: 10, max: 20 })).toBe(true);
		expect(cellMatchesFilter({ value: 21 }, figure, { max: 20 })).toBe(false);
		expect(cellMatchesFilter({ value: null }, figure, { min: 0 })).toBe(false);
		// A formula cell holds its text and shows its figure.
		expect(cellMatchesFilter({ value: '=A1*2', text: '42' }, figure, { min: 40 })).toBe(true);
	});

	it('keeps the listed values, with null for the empty cell and 1 or 0 for a yes/no one', () => {
		expect(cellMatchesFilter({ value: 'o' }, list, { values: ['o'] })).toBe(true);
		expect(cellMatchesFilter({ value: 'c' }, list, { values: ['o'] })).toBe(false);
		expect(cellMatchesFilter({ value: null }, list, { values: [null] })).toBe(true);
		expect(cellMatchesFilter({ value: null }, tick, { values: [0] })).toBe(true);
		expect(cellMatchesFilter({ value: 1 }, tick, { values: [0] })).toBe(false);
	});

	it('hides the rows any filter rejects, reading only filterable columns and sparing kept rows', () => {
		const cells = [
			[{ value: 'a' }, { value: 5 }],
			[{ value: 'b' }, { value: 15 }],
			[{ value: 'ab' }, { value: 25 }]
		];
		const columns = [text, figure];

		expect(filteredOutRows(cells, columns, {})).toEqual([]);
		expect(filteredOutRows(cells, columns, { name: { contains: 'a' }, amount: { min: 10 } })).toEqual([0, 1]);
		expect(filteredOutRows(cells, columns, { name: { contains: 'a' } }, (row) => row === 1)).toEqual([]);
		expect(filteredOutRows(cells, [{ ...text, filterable: false }, figure], { name: { contains: 'zz' } })).toEqual([]);
	});

	it('edits the filters object, dropping a filter that ends up empty', () => {
		const filters = withFilter({}, 'name', { contains: 'x', min: null });

		expect(filters).toEqual({ name: { contains: 'x' } });
		expect(withFilter(filters, 'name', { contains: '' })).toEqual({});
		expect(withFilter(filters, 'amount', null)).toEqual({ name: { contains: 'x' } });
	});

	it('turns one value of a list over, going back to no list once every value is kept', () => {
		const all = ['o', 'c', null];
		const without = toggleFilterValue(undefined, all, 'c');

		expect(without).toEqual(['o', null]);
		expect(toggleFilterValue(without, all, 'c')).toBeUndefined();
		expect(toggleFilterValue(['o'], all, 'o')).toEqual([]);
	});
});
