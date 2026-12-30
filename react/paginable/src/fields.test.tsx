import { render } from '@testing-library/react';
import { HubDropdown, HubPaginableTableRangeInput, type HubPaginableTableRangeInputProps } from './index';

const fields = (container: HTMLElement) => [...container.querySelectorAll<HTMLInputElement>('.range-input__control')];

/** Paints the field and reads what both inputs show. */
const shown = (props: HubPaginableTableRangeInputProps) =>
	fields(render(<HubPaginableTableRangeInput {...props} />).container).map((input) => input.value);
/** A value of a shape the types do not allow, as it may arrive from outside. */
const given = (value: unknown) => shown({ value: value as HubPaginableTableRangeInputProps['value'] });

describe('HubDropdownComponent', () => {
	it('reflects its generated identifier when the consumer gives none', () => {
		const { container } = render(<HubDropdown />);
		expect(container.firstElementChild!.id).toMatch(/^[A-Za-z0-9]+$/);
	});
});

describe('HubPaginableTableRangeInputComponent', () => {
	describe('initial state', () => {
		it('should have default type as number', () => {
			const { container } = render(<HubPaginableTableRangeInput />);
			expect(fields(container).map((input) => input.type)).toEqual(['number', 'number']);
		});

		it('should not be disabled by default', () => {
			const { container } = render(<HubPaginableTableRangeInput />);
			expect(fields(container).some((input) => input.disabled)).toBe(false);
		});

		it('should have initial value as [null, null]', () => {
			expect(shown({})).toEqual(['', '']);
		});
	});

	describe('ControlValueAccessor - writeValue', () => {
		it('should write valid array value', () => {
			expect(shown({ value: [10, 20] })).toEqual(['10', '20']);
		});

		it('should write string values for date type', () => {
			expect(shown({ type: 'date', value: ['2024-01-01', '2024-12-31'] })).toEqual(['2024-01-01', '2024-12-31']);
		});

		it('should handle mixed types', () => {
			expect(shown({ value: ['10', 20] })).toEqual(['10', '20']);
		});

		it('should reset to [null, null] for invalid value', () => {
			expect(given('invalid')).toEqual(['', '']);
		});

		it('should reset to [null, null] for non-array value', () => {
			expect(given({ from: 1, to: 2 })).toEqual(['', '']);
		});

		it('should reset to [null, null] for array with wrong length', () => {
			expect(given([1])).toEqual(['', '']);
		});

		it('should reset to [null, null] for array with more than 2 elements', () => {
			expect(given([1, 2, 3])).toEqual(['', '']);
		});

		it('should handle empty array', () => {
			expect(given([])).toEqual(['', '']);
		});

		it('should preserve null values in valid array', () => {
			expect(shown({ value: [null, 20] })).toEqual(['', '20']);
		});
	});

	describe('integration scenarios', () => {
		it('should work with number range', () => {
			expect(shown({ value: [0, 100], onValueChange: vi.fn() })).toEqual(['0', '100']);
		});

		it('should work with date range', () => {
			const value: [string, string] = ['2024-01-01', '2024-12-31'];
			expect(shown({ type: 'date', value, onValueChange: vi.fn() })).toEqual(value);
		});

		it('should maintain state when disabled', () => {
			expect(shown({ value: [10, 20], disabled: true })).toEqual(['10', '20']);
		});
	});

	describe('edge cases', () => {
		it('should handle zero values', () => {
			expect(shown({ value: [0, 0] })).toEqual(['0', '0']);
		});

		it('should handle negative numbers', () => {
			expect(shown({ value: [-10, -5] })).toEqual(['-10', '-5']);
		});

		it('should handle very large numbers', () => {
			expect(shown({ value: [1000000, 9999999] })).toEqual(['1000000', '9999999']);
		});

		it('should handle inverted range (max before min)', () => {
			expect(shown({ value: [100, 10] })).toEqual(['100', '10']);
		});
	});
});
