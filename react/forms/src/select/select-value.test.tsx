/** The value of the select, kept by the application that paints it. */
import { act, fireEvent, render } from '@testing-library/react';
import { createRef, useState } from 'react';
import type { SelectBehaviour } from './behaviour';
import { SelectEngine, type SelectEngineProps } from './engine';

const CITIES = [
	{ id: 1, name: 'New York' },
	{ id: 2, name: 'London' },
	{ id: 3, name: 'Beijing' }
];
const LABELED = [
	{ id: 1, label: 'One' },
	{ id: 2, label: 'Two' },
	{ id: 3, label: 'Three' }
];

/** A form that keeps the value, and lets each test change the props and read what the select holds. */
function form(first: SelectEngineProps) {
	const ref = createRef<SelectBehaviour>();
	const onTouched = vi.fn();
	let kept: any = first.value;
	let write: (value: any) => void;
	function Form(props: SelectEngineProps) {
		const [value, setValue] = useState(first.value);
		kept = value;
		write = setValue;
		return <SelectEngine {...props} ref={ref} value={value} onValueChange={setValue} onTouched={onTouched} />;
	}
	const { rerender, unmount } = render(<Form {...first} />);
	const select = () => ref.current!;
	return {
		select,
		onTouched,
		unmount,
		value: () => kept,
		write: (value: any) => act(() => write(value)),
		change: (props: Partial<SelectEngineProps>) => rerender(<Form {...first} {...props} />),
		ids: () => select().selectedItems.map((item) => (item.value as any)?.id ?? item.value),
		places: () => select().selectedItems.map((item) => select().itemsList.items.indexOf(item))
	};
}
const named: SelectEngineProps = { items: CITIES, bindLabel: 'name', bindValue: 'id' };

describe('HubSelectEngineComponent Signal Forms', () => {
	it('binds directly through FormField without FormsModule', () => {
		const city = form({ ...named, value: 2 });
		expect(city.ids()).toEqual([2]);

		city.write(3);
		expect(city.ids()).toEqual([3]);

		act(() => city.select().hear(() => city.select().select(city.select().itemsList.items[0])));
		expect(city.value()).toBe(1);

		expect(city.onTouched).not.toHaveBeenCalled();
		fireEvent.blur(document.querySelector('input')!);
		expect(city.onTouched).toHaveBeenCalled();

		act(() => city.select().hear(() => city.select().handleClearClick()));
		expect(city.value()).toBeNull();

		city.write(2);
		expect(city.ids()).toEqual([2]);
	});

	it('preserves an initial value when multiple is explicitly false', () => {
		expect(form({ ...named, multiple: false, value: 2 }).ids()).toEqual([2]);
	});

	it('preserves initial multiple values', () => {
		expect(form({ ...named, multiple: true, value: [1, 3] }).ids()).toEqual([1, 3]);
	});

	it('clears the selection and the form value when multiple turns off after initialization', () => {
		const cities = form({ ...named, multiple: true, value: [1, 3] });
		cities.change({ multiple: false });
		expect(cities.select().selectedItems).toEqual([]);
		expect(cities.value()).toBeNull();
	});

	it('keeps an initial multiple value written before multiple turns on', () => {
		const cities = form({ ...named, multiple: false, value: [1, 3] });
		expect(cities.select().selectedItems).toEqual([]);

		cities.change({ multiple: true });
		expect(cities.ids()).toEqual([1, 3]);
		expect(cities.value()).toEqual([1, 3]);
	});

	it('selects a duplicate bound value once', () => {
		expect(form({ ...named, multiple: true, value: [1, 1] }).ids()).toEqual([1]);
	});

	it('remaps initial multiple values when items arrive asynchronously', () => {
		const cities = form({ ...named, items: [], multiple: true, value: [1, 3] });
		expect(cities.ids()).toEqual([1, 3]);

		cities.change({ items: CITIES });
		expect(cities.ids()).toEqual([1, 3]);
		expect(cities.places()).toEqual([0, 2]);
	});

	it('remaps an initial single value when items arrive asynchronously', () => {
		const city = form({ ...named, items: [], value: 2 });
		expect(city.ids()).toEqual([2]);

		city.change({ items: CITIES });
		expect(city.ids()).toEqual([2]);
		expect(city.places()).toEqual([1]);
	});

	it('remaps the written value when bindValue arrives later', () => {
		const city = form({ ...named, bindValue: undefined, value: 2 });
		city.change({ bindValue: 'id' });
		expect(city.ids()).toEqual([2]);
		expect(city.places()).toEqual([1]);
		expect(city.value()).toBe(2);
	});

	it('restores initial multiple values whenever an @if recreates the control', () => {
		const cities = form({ ...named, multiple: true, value: [1, 3] });
		expect(cities.ids()).toEqual([1, 3]);
		cities.unmount();
		expect(form({ ...named, multiple: true, value: cities.value() }).ids()).toEqual([1, 3]);
	});

	it('supports initial whole-object values before items and before the default bindLabel is used', () => {
		const options = form({ items: [], multiple: true, value: [LABELED[0], LABELED[2]] });
		expect(options.select().selectedItems.map((item) => item.label)).toEqual(['One', 'Three']);

		options.change({ items: LABELED });
		expect(options.places()).toEqual([0, 2]);
	});

	describe('bindLabel bound to an initially undefined value (#2840)', () => {
		it('does not crash when bindLabel is bound to an initially undefined value', () => {
			const compareWith = (a: any, b: any) => a?.id === b?.id;
			const option = form({ items: [], compareWith, value: LABELED[0] });
			expect(option.select().selectedItems).toHaveLength(1);

			option.change({ bindLabel: 'label', items: LABELED });
			expect(option.places()).toEqual([0]);
		});

		it('does not crash with a primitive bound value when bindLabel is initially undefined', () => {
			const city = form({ items: [], bindValue: 'id', value: 2 });
			expect(city.ids()).toEqual([2]);

			city.change({ bindLabel: 'name', items: CITIES });
			expect(city.ids()).toEqual([2]);
		});
	});
});
