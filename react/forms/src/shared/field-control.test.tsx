import { act, fireEvent, render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { HubFormsProvider, useHubFieldControl, type HubFieldControl, type HubFieldProps } from '../index';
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
