import { act, createEvent, fireEvent, render } from '@testing-library/react';
import { StrictMode, useState } from 'react';
import { HubInput, type HubColorSwatchInput, type HubInputFormat, type HubInputProps, HubOtpInput } from '../index';

/** What a form would send with these fields inside. */
function sent(fields: React.ReactNode): Array<[string, FormDataEntryValue]> {
	const { container } = render(<form>{fields}</form>);
	return [...new FormData(container.querySelector('form')!)];
}

describe('HubInputComponent — colour swatches', () => {
	describe('palette', () => {
		it('drops what is not a colour, and says so in development', () => {
			const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
			const palette = (): HubColorSwatchInput[] => [
				'#ff0000',
				'not-a-colour',
				'var(--brand)',
				{ value: '#00ff00', label: 'Green' }
			];
			const { container, rerender } = render(<HubInput type="color" swatches={palette()} />);
			rerender(<HubInput type="color" swatches={palette()} />);

			const names = [...container.querySelectorAll('[role="radio"]')].map((cell) => cell.getAttribute('aria-label'));
			expect(names).toEqual(['#ff0000', 'Green', 'Custom color']);
			expect(warn).toHaveBeenCalledTimes(2);
			expect(warn.mock.calls.every(([message]) => String(message).startsWith('[react-hub-ui-forms]'))).toBe(true);
			warn.mockRestore();
		});
	});
});

describe('HubInput in a form', () => {
	it('sends the value of each format with its name', () => {
		expect(sent(<HubInput name="a" defaultValue="text" />)).toEqual([['a', 'text']]);
		expect(sent(<HubInput name="b" type="counter" defaultValue={3} />)).toEqual([['b', '3']]);
		expect(sent(<HubInput name="c" type="switch" defaultValue />)).toEqual([['c', 'on']]);
		expect(sent(<HubInput name="d" type="color" defaultValue="#7c3aed" />)).toEqual([['d', '#7c3aed']]);
		expect(sent(<HubInput name="e" type="color" swatches={['red']} defaultValue="red" />)).toEqual([['e', 'red']]);
	});

	it('sends the same value it tells of when the pattern is not part of it', () => {
		expect(sent(<HubInput name="card" mask="0000 0000" defaultValue="12345678" />)).toEqual([['card', '1234 5678']]);
		expect(sent(<HubInput name="card" mask="0000 0000" unmaskValue defaultValue="12345678" />)).toEqual([
			['card', '12345678']
		]);
	});

	it('goes back to the value it started with when the form is reset', () => {
		const { container } = render(
			<form>
				<HubInput defaultValue="before" />
			</form>
		);
		const input = container.querySelector('input')!;
		fireEvent.change(input, { target: { value: 'after' } });
		expect(input.value).toBe('after');

		act(() => container.querySelector('form')!.reset());

		expect(input.value).toBe('before');
	});

	it('says that a colour of the palette is missing, and stops once there is one', () => {
		const { container } = render(<HubInput type="color" swatches={['#ff0000']} required />);
		const cell = container.querySelector<HTMLElement>('[role="radio"]')!;
		fireEvent.blur(cell);
		expect(container.querySelector('.hub-field--invalid')).not.toBeNull();

		fireEvent.click(cell);

		expect(container.querySelector('.hub-field--invalid')).toBeNull();
	});
});

describe('HubInput while somebody writes', () => {
	/** A field whose value is kept outside, with the values it has told of. */
	function setup<Format extends HubInputFormat>(props: HubInputProps<Format>) {
		const told: unknown[] = [];
		function Outside() {
			const [value, setValue] = useState(props.value);
			return (
				<HubInput
					{...props}
					value={value}
					onValueChange={(next) => {
						told.push(next);
						setValue(() => next);
					}}
				/>
			);
		}
		const { container } = render(<Outside />, { wrapper: StrictMode });
		const input = container.querySelector('input')!;
		return { told, input, write: (value: string) => fireEvent.change(input, { target: { value } }) };
	}

	it('keeps the zeros at the end of a number', () => {
		const { told, input, write } = setup({ type: 'number', value: null });

		write('1.5');
		write('1.50');

		expect(told).toEqual([1.5, 1.5]);
		expect(input.value).toBe('1.50');
	});

	it('writes the pattern as the text goes on', () => {
		const { told, input, write } = setup({ mask: '00/00', unmaskValue: true, value: '' });

		write('12');
		write('123');

		expect(told).toEqual(['12', '123']);
		expect(input.value).toBe('12/3');
	});

	it('waits for an accent to be put together before telling of a value', () => {
		const { told, input } = setup({ value: '' });
		const half = createEvent.input(input, { target: { value: '´' } });
		Object.defineProperty(half, 'isComposing', { value: true });

		fireEvent(input, half);
		expect(told).toEqual([]);
		expect(input.value).toBe('´');

		fireEvent.compositionEnd(input, { target: { value: 'é' } });
		expect(told).toEqual(['é']);
		expect(input.value).toBe('é');
	});

	it('stays as it was when whoever controls it does not take the change', () => {
		const { container } = render(<HubInput value="fixed" />);
		const input = container.querySelector('input')!;

		fireEvent.change(input, { target: { value: 'other' } });

		expect(input.value).toBe('fixed');
	});
});

describe('HubInput and HubOtpInput, what else they tell', () => {
	it('tells the value when Enter is pressed alone', () => {
		const onEnter = vi.fn();
		const view = render(<HubInput defaultValue="hub" onEnter={onEnter} />);
		const input = view.container.querySelector('input')!;
		fireEvent.keyUp(input, { key: 'Enter', ctrlKey: true });
		fireEvent.keyUp(input, { key: 'a' });
		expect(onEnter).not.toHaveBeenCalled();
		fireEvent.keyUp(input, { key: 'Enter' });
		expect(onEnter.mock.calls).toEqual([['hub']]);
	});

	it('hides the characters of a secret code, in a group named by its label', () => {
		const view = render(<HubOtpInput label="Code" secret length={4} />);
		expect([...view.container.querySelectorAll('input[type="password"]')]).toHaveLength(4);
		expect(view.container.querySelector('[role="group"]')!.getAttribute('aria-label')).toBe('Code');
	});
});
