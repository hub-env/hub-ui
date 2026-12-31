import { act, fireEvent, render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { compileString } from 'sass';
import { HubFormsProvider, HubInput, useHubFieldControl, type HubFieldControl, type HubFieldProps } from '../index';
import { useFieldValue } from './field-control';
import { hostPropsOf } from './host-props';

/** The least that a field needs: a text and what all the fields share. */
function TestField({ seen, ...props }: HubFieldProps<string> & { seen?: (field: HubFieldControl) => void }) {
	const field = useHubFieldControl(props);
	const [value, change] = useFieldValue(props, '', field);
	seen?.(field);
	return (
		<div {...hostPropsOf(props, field, 'test-field')}>
			<input
				id={field.id}
				value={value}
				required={field.required}
				disabled={props.disabled}
				onChange={(event) => change(event.target.value)}
			/>
		</div>
	);
}

/** Renders a field and keeps what its hook gave the last time. */
function setup(props: HubFieldProps<string> = {}, around: (field: ReactNode) => ReactNode = (field) => field) {
	let field!: HubFieldControl;
	const tree = (more: HubFieldProps<string>) => around(<TestField {...props} {...more} seen={(one) => (field = one)} />);
	const view = render(tree({}));
	return {
		field: () => field,
		input: view.container.querySelector('input')!,
		change: (more: HubFieldProps<string>) => view.rerender(tree(more))
	};
}

describe('HubFieldControl', () => {
	describe('reactive control wiring', () => {
		it('propagates value changes to the reactive control via onChange', () => {
			const onValueChange = vi.fn();
			const { input } = setup({ value: '', onValueChange });

			fireEvent.change(input, { target: { value: 'hello' } });

			expect(onValueChange).toHaveBeenCalledExactlyOnceWith('hello');
			expect(input.value).toBe('');
		});

		it('writes the control value into the field via writeValue', () => {
			const { input, change } = setup({ value: '' });

			change({ value: 'written' });

			expect(input.value).toBe('written');
		});

		it('reports isInvalid only once touched and invalid', () => {
			const { field, input } = setup({ errors: { required: true } });
			expect(field().isInvalid).toBe(false);

			fireEvent.blur(input);

			expect(field().isInvalid).toBe(true);
			expect(field().errors).toEqual({ required: true });
		});

		it('marks the control as touched on blur (onTouched)', () => {
			const onTouchedChange = vi.fn();
			const { input } = setup({ errors: null, onTouchedChange });
			expect(onTouchedChange).not.toHaveBeenCalled();

			fireEvent.blur(input);

			expect(onTouchedChange).toHaveBeenCalledExactlyOnceWith(true);
		});

		it('reflects disabled state through setDisabledState', () => {
			const { input, change } = setup({ errors: { required: true }, defaultTouched: true });
			expect(input.disabled).toBe(false);

			change({ disabled: true });

			expect(input.disabled).toBe(true);
		});
	});

	describe('native (template-driven) validity', () => {
		it('derives native errors from the input validity on blur', () => {
			const { field, input } = setup({ required: true });

			fireEvent.blur(input);

			expect(field().isInvalid).toBe(true);
			expect(field().errors).toEqual({ required: true });
		});

		it('clears native errors once the field is valid', () => {
			const { field, input } = setup({ required: true });
			fireEvent.blur(input);
			expect(field().errors).toEqual({ required: true });

			fireEvent.change(input, { target: { value: 'filled' } });
			fireEvent.blur(input);

			expect(field().errors).toBeNull();
		});
	});

	describe('invalid-feedback message resolution', () => {
		const everywhere = (field: ReactNode) => (
			<HubFormsProvider invalidFeedbackTemplateFn={(key) => `global:${key}`}>{field}</HubFormsProvider>
		);

		it('falls back to the built-in default messages', () => {
			expect(setup().field().getInvalidFeedbackTemplate('required', true)).toBe('This field is required.');
		});

		it('honors the global provideHubForms override', () => {
			expect(setup({}, everywhere).field().getInvalidFeedbackTemplate('required', true)).toBe('global:required');
		});

		it('honors the per-field override over the global one', () => {
			const { field } = setup({ invalidFeedbackTemplateFn: (key) => `field:${key}` }, everywhere);

			expect(field().getInvalidFeedbackTemplate('required', true)).toBe('field:required');
		});
	});
});

describe('HubFormControl', () => {
	describe('visibility helpers', () => {
		it('updates the `hidden` state via hide/show/toggle', () => {
			const { field } = setup();
			expect(field().hidden).toBe(false);

			act(() => field().hide());
			expect(field().hidden).toBe(true);
			expect(field().element.current!.classList).toContain('hidden-control');

			act(() => field().show());
			expect(field().hidden).toBe(false);

			act(() => field().toggle());
			expect(field().hidden).toBe(true);

			act(() => field().toggle());
			expect(field().hidden).toBe(false);
		});
	});
});

describe('useHubFieldControl', () => {
	it('goes back to the start with its form, without telling anybody', () => {
		const onValueChange = vi.fn();
		const { field, input } = setup({ defaultValue: 'first', required: true, onValueChange }, (one) => <form>{one}</form>);
		fireEvent.change(input, { target: { value: '' } });
		fireEvent.blur(input);
		expect(field().isInvalid).toBe(true);
		onValueChange.mockClear();

		act(() => input.form!.reset());

		expect(input.value).toBe('first');
		expect(field().isInvalid).toBe(false);
		expect(onValueChange).not.toHaveBeenCalled();
	});

	it('keeps `touched` as it is told when somebody controls it', () => {
		const { field, input, change } = setup({ errors: { required: true }, touched: false });

		fireEvent.blur(input);
		expect(field().isInvalid).toBe(false);

		change({ touched: true });
		expect(field().isInvalid).toBe(true);
	});

	it('does not call a disabled field wrong', () => {
		const { field } = setup({ errors: { required: true }, touched: true, disabled: true });

		expect(field().isInvalid).toBe(false);
	});

	it('takes `invalid` without knowing the errors', () => {
		const { field } = setup({ invalid: true, touched: true });

		expect(field().isInvalid).toBe(true);
		expect(field().errors).toBeNull();
	});
});

describe('a field and a reset that the application cancels', () => {
	it('keeps what was typed, as the controls of the browser do', () => {
		const view = render(
			<form onReset={(event) => event.preventDefault()}>
				<TestField />
			</form>
		);
		const input = view.container.querySelector('input')!;
		fireEvent.change(input, { target: { value: 'typed' } });
		act(() => view.container.querySelector('form')!.reset());

		expect(input.value).toBe('typed');
	});
});

describe('what every field takes', () => {
	it('paints the errors it is told to in its own way, and keeps the message of the rest', () => {
		const view = render(
			<HubInput
				touched
				errors={{ minlength: { requiredLength: 8 }, required: true }}
				renderErrors={{ minlength: ({ value }) => <b>At least {value.requiredLength}</b> }}
			/>
		);
		const items = [...view.container.querySelectorAll('li')];
		expect(items.map((item) => item.querySelector('b')?.textContent ?? null)).toEqual(['At least 8', null]);
		expect(items[1].textContent).toBe('This field is required.');
	});

	it('disables and requires its control, and puts `classlist` on its root', () => {
		const view = render(<HubInput label="Name" classlist="wide tall" />);
		const host = view.container.querySelector('hub-input')!;
		const input = () => view.container.querySelector('input')!;
		expect([input().disabled, input().required]).toEqual([false, false]);
		expect([...host.classList]).toEqual(expect.arrayContaining(['wide', 'tall']));

		view.rerender(<HubInput label="Name" disabled required />);
		expect([input().disabled, input().required]).toEqual([true, true]);
		expect(view.container.querySelector('.hub-field__required')).not.toBeNull();
	});
});

describe('the theme mixins of the sheet', () => {
	it('writes the tokens of the fields, the segmented bar and the file field', () => {
		const { css } = compileString(
			`@use 'projects/forms/src/lib/styles' as forms;
			.a { @include forms.hub-forms-theme($invalid-color: red); }
			.b { @include forms.hub-segmented-theme($selected-bg: gold); }
			.c { @include forms.hub-file-input-theme($bg: blue); }`,
			{ loadPaths: ['.'] }
		);
		expect(css).toMatch(/\.a \{\s*--hub-[\w-]+: red;/);
		expect(css).toMatch(/\.b \{\s*--hub-segmented-[\w-]+: gold;/);
		expect(css).toMatch(/\.c \{\s*--hub-file-input-[\w-]+: blue;/);
	});
});

describe('the success state', () => {
	it('shows with its message only when asked for, once the field is touched and right', () => {
		const view = render(<HubInput showValid validFeedback="Looks good" defaultValue="hub" />);
		expect(view.queryByRole('status')).toBeNull();

		fireEvent.blur(view.container.querySelector('input')!);
		expect(view.getByRole('status').textContent).toBe('Looks good');
		expect(view.container.querySelector('.hub-field--valid')).not.toBeNull();

		view.rerender(<HubInput validFeedback="Looks good" defaultValue="hub" />);
		expect(view.container.querySelector('.hub-field--valid')).toBeNull();
	});
});
