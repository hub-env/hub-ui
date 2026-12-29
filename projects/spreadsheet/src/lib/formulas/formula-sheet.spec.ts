import { describe, expect, it } from 'vitest';
import { normalizeFormulaNames } from './formula-names';
import { evaluateSheet } from './formula-sheet';
import { HubSpreadsheetColumn } from '../models/spreadsheet.types';

interface Line {
	price: string | number | null;
	units: string | number | null;
	total: string | number | null;
}

function columns(): HubSpreadsheetColumn<Line>[] {
	return [
		{ key: 'price', header: 'Price', cell: (row) => ({ value: row.price }) },
		{ key: 'units', header: 'Units', cell: (row) => ({ value: row.units }) },
		{ key: 'total', header: 'Total', cell: (row) => ({ value: row.total }) }
	];
}

function evaluate(rows: Line[]) {
	return evaluateSheet({
		rows,
		columns: columns(),
		raw: (index, column) => (rows[index] as never)[column.key]
	});
}

describe('evaluateSheet', () => {
	it('leaves a plain value where it found it', () => {
		const sheet = evaluate([{ price: 10, units: 2, total: null }]);

		expect(sheet[0]['price'].value).toBe(10);
		expect(sheet[0]['total'].value).toBeNull();
	});

	it('works out a formula from its own row', () => {
		const sheet = evaluate([{ price: 10, units: 3, total: '=[price] * [units]' }]);

		expect(sheet[0]['total'].value).toBe(30);
	});

	it('follows a formula that depends on another formula', () => {
		const sheet = evaluate([{ price: '=5 * 2', units: 3, total: '=[price] * [units]' }]);

		expect(sheet[0]['total'].value).toBe(30);
	});

	it('adds up a column of formulas, leaving out the cell that is asking', () => {
		const sheet = evaluate([
			{ price: 10, units: 1, total: '=[price] * [units]' },
			{ price: 20, units: 2, total: '=[price] * [units]' },
			{ price: 5, units: 3, total: '=SUM([total:])' }
		]);

		// A total row that included itself could never be worked out, and it is what everybody
		// writes: ten and forty, not a circle.
		expect(sheet[2]['total'].value).toBe(50);
		expect(sheet[0]['total'].value).toBe(10);
		expect(sheet[1]['total'].value).toBe(40);
	});

	it('leaves nothing out when the column being read is a different one', () => {
		const sheet = evaluate([
			{ price: 10, units: 1, total: null },
			{ price: 20, units: 2, total: null },
			{ price: 5, units: 3, total: '=SUM([price:])' }
		]);

		// Thirty-five: a total row summing the prices sums every price, its own row included.
		expect(sheet[2]['total'].value).toBe(35);
	});

	it('catches a cell that reads itself', () => {
		const sheet = evaluate([{ price: '=[price] + 1', units: 1, total: null }]);

		expect(sheet[0]['price'].failure?.code).toBe('cycle');
		expect(sheet[0]['price'].value).toBeNull();
	});

	it('catches a circle that goes round three cells', () => {
		const sheet = evaluate([{ price: '=[total]', units: '=[price]', total: '=[units]' }]);

		expect(sheet[0]['price'].failure?.code).toBe('cycle');
	});

	it('keeps going after a cell that cannot be worked out', () => {
		const sheet = evaluate([
			{ price: '=1/0', units: 2, total: '=[units] * 3' },
			{ price: 4, units: 5, total: '=[price] * [units]' }
		]);

		expect(sheet[0]['price'].failure?.code).toBe('divide-by-zero');
		expect(sheet[0]['total'].value).toBe(6);
		expect(sheet[1]['total'].value).toBe(20);
	});

	it('reads a cell by its place, the way a spreadsheet writes it', () => {
		const sheet = evaluate([
			{ price: 10, units: 1, total: null },
			{ price: 20, units: 2, total: '=A1 * 3' }
		]);

		// A1 is the first column of the first row: the price of the row above.
		expect(sheet[1]['total'].value).toBe(30);
	});

	it('adds up a rectangle of places', () => {
		const sheet = evaluate([
			{ price: 10, units: 1, total: null },
			{ price: 20, units: 2, total: null },
			{ price: 5, units: 3, total: '=SUM(A1:A2)' }
		]);

		expect(sheet[2]['total'].value).toBe(30);
	});

	it('says #REF! rather than reading the neighbour when a place is off the sheet', () => {
		const sheet = evaluate([{ price: '=Z9 + 1', units: 1, total: null }]);

		expect(sheet[0]['price'].failure).toMatchObject({ code: 'name' });
	});

	it('catches a circle drawn with places as readily as one drawn with aliases', () => {
		const sheet = evaluate([{ price: '=C1', units: 1, total: '=A1' }]);

		expect(sheet[0]['price'].failure?.code).toBe('cycle');
	});

	it('names the alias nothing answers to', () => {
		const sheet = evaluate([{ price: '=[nosuch] * 2', units: 1, total: null }]);

		expect(sheet[0]['price'].failure).toMatchObject({ code: 'name', at: 'nosuch' });
	});

	it('runs a column that twenty rows read without running it twenty times', () => {
		let reads = 0;
		const rows: Line[] = Array.from({ length: 20 }, () => ({ price: 2, units: 3, total: '=SUM([price:])' }));
		const sheet = evaluateSheet({
			rows,
			columns: columns(),
			raw: (index, column) => {
				reads += 1;

				return (rows[index] as never)[column.key];
			}
		});

		expect(sheet[19]['total'].value).toBe(40);
		// Sixty cells, read once each: without the remembering this is twenty times more.
		expect(reads).toBe(60);
	});
});

describe('named values in a sheet', () => {
	const rows: Line[] = [
		{ price: 10, units: 3, total: '=Rate * [units]' },
		{ price: 20, units: 4, total: '=SUMPRODUCT(Prices, Units)' },
		{ price: 5, units: 1, total: '=Missing' }
	];

	function withNames(names: Record<string, number | string | boolean>) {
		return evaluateSheet({
			rows,
			columns: columns(),
			raw: (index, column) => (rows[index] as never)[column.key],
			names: normalizeFormulaNames(names).valid
		});
	}

	it('reads a literal and a range by name', () => {
		const sheet = withNames({ Rate: 2, Prices: 'A1:A3', Units: 'B1:B3' });

		expect(sheet[0]['total'].value).toBe(6);
		expect(sheet[1]['total'].value).toBe(10 * 3 + 20 * 4 + 5 * 1);
	});

	it('shows an unknown name as its own error', () => {
		const sheet = withNames({ Rate: 2 });

		expect(sheet[2]['total'].failure).toMatchObject({ code: 'unknown-name', at: 'Missing' });
	});

	it('catches a circle drawn through a name', () => {
		const circular = [{ price: '=Mine', units: 1, total: null }];
		const sheet = evaluateSheet({
			rows: circular,
			columns: columns(),
			raw: (index, column) => (circular[index] as never)[column.key],
			names: normalizeFormulaNames({ Mine: 'A1' }).valid
		});

		expect(sheet[0]['price'].failure?.code).toBe('cycle');
	});

	it('keeps the old error for a bare word when no names are given', () => {
		expect(evaluate(rows)[0]['total'].failure).toMatchObject({ code: 'name', at: 'Rate' });
	});
});

describe('normalizeFormulaNames', () => {
	it('keeps plain words and sets aside the ones a formula would read as something else', () => {
		const { valid, invalid } = normalizeFormulaNames({
			Price: 1,
			_tax2: 0.21,
			Costs: 'B2:B9',
			'1st': 1,
			'with space': 1,
			'a-b': 1,
			sum: 1,
			Q1: 1,
			true: 1
		});

		expect([...valid.keys()]).toEqual(['PRICE', '_TAX2', 'COSTS']);
		expect(invalid).toEqual(['1st', 'with space', 'a-b', 'sum', 'Q1', 'true']);
	});

	it('reads the text of a reference as one and any other text as text', () => {
		const { valid } = normalizeFormulaNames({ One: 'B2', Many: 'B2:B9', Word: 'hello' });

		expect(valid.get('ONE')).toMatchObject({ kind: 'at', row: 1, col: 1 });
		expect(valid.get('MANY')).toMatchObject({ kind: 'area', top: 1, bottom: 8 });
		expect(valid.get('WORD')).toBe('hello');
	});

	it('refuses a second spelling of a name already taken', () => {
		expect(normalizeFormulaNames({ Price: 1, PRICE: 2 }).invalid).toEqual(['PRICE']);
	});
});
