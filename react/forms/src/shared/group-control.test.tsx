import { act, fireEvent, render, screen } from '@testing-library/react';
import {
	HubFieldset,
	HubForm,
	HubTextarea,
	useHubGroupControl,
	type HubFormGroup,
	type HubGroupControl,
	type HubGroupControlOptions
} from '../index';

/** A container with nothing of its own. */
function TestGroup({ seen, ...options }: HubGroupControlOptions & { seen: (group: HubGroupControl) => void }) {
	seen(useHubGroupControl(options));
	return null;
}

function setup(options: HubGroupControlOptions, around?: HubFormGroup) {
	let group!: HubGroupControl;
	const tree = (more: HubGroupControlOptions) => {
		const inside = <TestGroup {...options} {...more} seen={(one) => (group = one)} />;
		return around ? <HubForm group={around}>{inside}</HubForm> : inside;
	};
	const view = render(tree({}));
	return { group: () => group, change: (more: HubGroupControlOptions) => view.rerender(tree(more)) };
}

const wrong = { errors: { equal: true } };

describe('HubGroupControl', () => {
	describe('group resolution', () => {
		it('resolves the explicit [group] input', () => {
			expect(setup({ group: wrong }, { errors: { other: true } }).group().errors).toBe(wrong.errors);
		});

		it('resolves a named group from the parent container', () => {
			const form = { groups: { credentials: { ...wrong, groups: { inner: { errors: { deep: true } } } } } };

			expect(setup({ groupName: 'credentials' }, form).group().errors).toBe(wrong.errors);
			expect(setup({ groupName: 'credentials.inner' }, form).group().errors).toEqual({ deep: true });
		});
	});

	describe('isInvalid / errorTrigger', () => {
		it('is not invalid when the group has no errors', () => {
			const { group } = setup({ group: { errors: null, touched: true } });

			expect(group().isInvalid).toBe(false);
			expect(group().errors).toBeNull();
		});

		it('exposes the group errors', () => {
			expect(setup({ group: wrong }).group().errors).toEqual({ equal: true });
		});

		it('with the touched trigger, stays hidden until touched or submitted', () => {
			const { group, change } = setup({ group: wrong });
			expect(group().isInvalid).toBe(false);

			change({ group: { ...wrong, touched: true } });
			expect(group().isInvalid).toBe(true);

			change({ group: wrong });
			expect(group().isInvalid).toBe(false);
			act(() => group().submit());
			expect(group().isInvalid).toBe(true);
		});

		it('with the submit trigger, reveals errors only after submit', () => {
			const { group } = setup({ group: { ...wrong, touched: true }, errorTrigger: 'submit' });
			expect(group().isInvalid).toBe(false);

			act(() => group().submit());

			expect(group().isInvalid).toBe(true);
		});

		it('with the always trigger, reveals errors immediately', () => {
			expect(setup({ group: wrong, errorTrigger: 'always' }).group().isInvalid).toBe(true);
		});
	});

	describe('getInvalidFeedbackTemplate', () => {
		it('uses the global default message builder when no override is set', () => {
			expect(setup({}).group().getInvalidFeedbackTemplate('equal', true)).toBe('The values do not match.');
		});

		it('uses the per-container override when provided', () => {
			const { group } = setup({ invalidFeedbackTemplateFn: (key) => `custom:${key}` });

			expect(group().getInvalidFeedbackTemplate('equal', true)).toBe('custom:equal');
		});
	});
});

describe('HubFormComponent', () => {
	it('marks the whole tree as touched on submit', () => {
		const inForm = vi.fn();
		const inGroup = vi.fn();
		const { container } = render(
			<HubForm>
				<HubTextarea label="Notes" onTouchedChange={inForm} />
				<HubFieldset>
					<HubTextarea label="More notes" onTouchedChange={inGroup} />
				</HubFieldset>
			</HubForm>
		);

		fireEvent.submit(container.querySelector('form')!);

		expect(inForm).toHaveBeenCalledExactlyOnceWith(true);
		expect(inGroup).toHaveBeenCalledExactlyOnceWith(true);
	});
});

describe('HubFieldsetComponent', () => {
	describe('element form vs attribute form', () => {
		it('adds no wrapper in the attribute form — the host itself is the fieldset', () => {
			const { container } = render(<HubFieldset as="fieldset" legend="Password" id="own" />);

			expect(container.children).toHaveLength(1);
			expect(container.firstElementChild!.localName).toBe('fieldset');
			expect(container.firstElementChild!.id).toBe('own');
			expect(container.querySelector('fieldset fieldset, hub-fieldset')).toBeNull();
		});
	});
});

describe('useHubGroupControl', () => {
	it('knows that it is touched from the fields inside, until they are reset', () => {
		const { container } = render(
			<HubForm>
				<HubFieldset group={wrong}>
					<HubTextarea label="Notes" />
				</HubFieldset>
			</HubForm>
		);
		expect(screen.queryByRole('alert')).toBeNull();

		fireEvent.blur(screen.getByRole('textbox'));
		expect(screen.getByRole('alert').textContent).toBe('The values do not match.');

		act(() => container.querySelector('form')!.reset());
		expect(screen.queryByRole('alert')).toBeNull();
	});
});

describe('HubForm with a function as action', () => {
	const prevented = (action?: () => void) => {
		let was: boolean | undefined;
		/* The types of React 18 take only an address as `action`. */
		const functions = { action } as object;
		const view = render(<HubForm {...functions} onSubmit={(event) => (was = event.defaultPrevented)} />);
		/* Read and then stopped, so that nothing is run nor sent. */
		view.container.addEventListener('submit', (event) => event.preventDefault());
		fireEvent.submit(view.container.querySelector('form')!);
		view.unmount();
		return was;
	};

	it('lets the submission reach the function, and stops any other', () => {
		expect(prevented()).toBe(true);
		expect(prevented(() => undefined)).toBe(false);
	});
});
