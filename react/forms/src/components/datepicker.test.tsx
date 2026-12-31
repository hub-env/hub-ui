import { act, fireEvent, render } from '@testing-library/react';
import { StrictMode, useState } from 'react';
import { HubDatepicker, type HubDatepickerProps, type HubDateRange } from '../index';

const box = () => document.querySelector<HTMLInputElement>('.hub-datepicker__input')!;
const days = () => [...document.querySelectorAll<HTMLElement>('.hub-datepicker__cell')];
const openIt = () => fireEvent.click(document.querySelector('.hub-datepicker__icon')!);
const pick = (day: string) =>
	fireEvent.click(days().find((one) => one.textContent === day && !one.className.includes('--outside'))!);
const isInvalid = () => document.querySelector('.hub-field--invalid') !== null;

/** What the form around a field would send. */
const entriesOf = () => [...new FormData(document.querySelector('form')!)];
const inForm = (props: HubDatepickerProps) =>
	render(
		<form>
			<HubDatepicker name="day" locale="en-GB" {...props} />
		</form>
	);

describe('HubDatepicker', () => {
	it('travels in the form as its value, and a range as two with the same name', () => {
		const { unmount } = inForm({ defaultValue: '2026-09-01' });
		expect(entriesOf()).toEqual([['day', '2026-09-01']]);
		unmount();
		inForm({ mode: 'range', defaultValue: { start: '2026-09-01', end: '2026-09-04' } as HubDateRange<any> });
		expect(entriesOf()).toEqual([
			['day', '2026-09-01'],
			['day', '2026-09-04']
		]);
	});

	it('tells the day picked, and goes back to the first one with the form', () => {
		const onValueChange = vi.fn();
		inForm({ defaultValue: '2026-09-01', onValueChange });
		openIt();
		pick('15');
		expect(onValueChange.mock.calls).toEqual([['2026-09-15']]);
		expect(entriesOf()).toEqual([['day', '2026-09-15']]);
		expect(days()).toHaveLength(0);

		act(() => document.querySelector('form')!.reset());
		expect(entriesOf()).toEqual([['day', '2026-09-01']]);
		expect(box().value).toBe('01/09/2026');
	});

	it('stays with the value it is given when nobody takes the new one', () => {
		render(<HubDatepicker value="2026-09-01" locale="en-GB" />);
		const before = box().value;
		openIt();
		pick('15');
		expect(box().value).toBe(before);
	});

	it('does not lose what is being picked when a range comes written in the JSX', () => {
		const onValueChange = vi.fn();
		function Stay() {
			const [end, setEnd] = useState('2026-09-04');
			return (
				<HubDatepicker
					mode="range"
					value={{ start: '2026-09-01', end } as HubDateRange<any>}
					onValueChange={(next) => {
						onValueChange(next);
						setEnd(String((next as HubDateRange<any>)?.end ?? end));
					}}
				/>
			);
		}
		const { rerender } = render(<Stay />);
		openIt();
		pick('10');
		rerender(<Stay />);
		pick('12');
		expect(onValueChange).toHaveBeenLastCalledWith({ start: '2026-09-10', end: '2026-09-12' });
	});

	it('tells what it finds wrong by itself, and when it is right again', () => {
		const onErrorsChange = vi.fn();
		const tree = (value: string) => <HubDatepicker {...{ value, onErrorsChange }} min="2026-09-01" />;
		const { rerender } = render(tree('2026-08-01'));
		expect(Object.keys(onErrorsChange.mock.lastCall![0])).toHaveLength(1);
		fireEvent.blur(box());
		expect(isInvalid()).toBe(true);

		rerender(tree('2026-09-02'));
		expect(onErrorsChange.mock.lastCall).toEqual([null]);
	});

	it('asks for a date only until there is one', () => {
		render(<HubDatepicker required defaultValue={null} />);
		fireEvent.blur(box());
		expect(isInvalid()).toBe(true);
		openIt();
		pick('15');
		expect(isInvalid()).toBe(false);
	});

	it('leaves nothing open behind it in strict mode', () => {
		const { unmount } = render(
			<StrictMode>
				<HubDatepicker defaultValue="2026-09-01" />
			</StrictMode>
		);
		openIt();
		expect(document.querySelectorAll('.hub-datepicker__overlay')).toHaveLength(1);
		unmount();
		expect(document.querySelectorAll('.hub-datepicker__overlay, .hub-datepicker__backdrop')).toHaveLength(0);
	});
});

describe('HubDatepicker from the keyboard', () => {
	it('moves through the days with the arrows, Home, End and the page keys', () => {
		render(<HubDatepicker defaultValue="2026-09-16" locale="en-GB" />);
		openIt();
		const focused = () => days().find((one) => one.tabIndex === 0)!;
		const press = (key: string) => {
			fireEvent.keyDown(focused(), { key });
			const at = new Date(Number(focused().dataset['time']));
			return `${at.getMonth() + 1}-${at.getDate()}`;
		};
		expect(['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].map(press)).toEqual(['9-17', '9-24', '9-23', '9-16']);
		expect(['Home', 'End'].map(press)).toEqual(['9-14', '9-20']);
		expect(['PageDown', 'PageUp'].map(press)).toEqual(['10-20', '9-20']);
	});
});
