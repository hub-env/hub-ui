import { act, fireEvent } from '@testing-library/react';
import { hubFormControlAdapter, type HubFormControlConfig, type HubFormControlHandle } from '../index';

let container: HTMLElement;
const open: HubFormControlHandle[] = [];

/** Draws one control in the bar of somebody else. */
function build(config: Partial<HubFormControlConfig>) {
	let handle!: HubFormControlHandle;
	act(() => {
		handle = hubFormControlAdapter.create(container, {
			kind: 'input',
			value: '',
			onValueChange: () => undefined,
			...config
		});
	});
	open.push(handle);
	return handle;
}

/** The name a screen reader would say of the control. */
function accessibleName() {
	const control = container.querySelector('input')!;
	const label = container.querySelector(`label[for="${control.id}"]`);
	return label?.textContent?.trim() ?? control.getAttribute('aria-label');
}

beforeEach(() => void (container = document.body.appendChild(document.createElement('div'))));
afterEach(() => {
	act(() => open.splice(0).forEach((handle) => handle.destroy()));
	container.remove();
});

describe('hubFormControlAdapter accessible name', () => {
	const hidden = () => container.querySelector('.hub-field__label--visually-hidden');

	it('renders the label the host asked for, clipped out of the page', () => {
		build({ label: 'Search' });
		expect(accessibleName()).toBe('Search');
		expect(hidden()).not.toBeNull();
	});

	it('draws the label when the host asks for a visible one', () => {
		build({ label: 'Search', labelType: 'stacked' });
		expect(accessibleName()).toBe('Search');
		expect(hidden()).toBeNull();
	});

	it('falls back to ariaLabel, which used to reach nothing at all', () => {
		build({ ariaLabel: 'Rows per page' });
		expect(accessibleName()).toBe('Rows per page');
	});

	it('names a select the same way', () => {
		build({ kind: 'select', label: 'Rows per page', options: [{ value: 10, label: '10' }], value: 10 });
		expect(accessibleName()).toBe('Rows per page');
	});

	it('leaves a nameless control alone rather than inventing one', () => {
		build({});
		expect(container.querySelector('.hub-field__label')).toBeNull();
	});
});

describe('hubFormControlAdapter', () => {
	const gapOf = (tag: string) => container.querySelector<HTMLElement>(tag)!.style.getPropertyValue('--hub-field-stack-gap');

	it('marks an input it creates as embedded, so it keeps no stacking gap', () => {
		build({});
		expect(gapOf('hub-input')).toBe('0');
	});

	it('marks a select the same way, because it is embedded for the same reason', () => {
		build({ kind: 'select', value: null, options: [{ value: 1, label: 'One' }] });
		expect(gapOf('hub-select')).toBe('0');
	});

	it('states it on the element, so no rule has to name the control from outside', () => {
		build({});
		expect(container.querySelector('hub-input')!.getAttribute('style')).toContain('--hub-field-stack-gap');
	});

	it('tells what is typed, takes the value it is given and leaves nothing behind', () => {
		const onValueChange = vi.fn();
		const handle = build({ value: 'Madrid', type: 'search', placeholder: 'City', cssClass: 'mine', onValueChange });
		const input = container.querySelector('input')!;
		expect([input.value, input.type, input.placeholder]).toEqual(['Madrid', 'search', 'City']);
		expect(container.querySelector('hub-input')!.classList).toContain('mine');

		fireEvent.input(input, { target: { value: 'Lugo' } });
		expect(onValueChange.mock.calls).toEqual([['Lugo']]);
		expect(input.value).toBe('Lugo');

		act(() => handle.setValue('Cuenca'));
		expect(input.value).toBe('Cuenca');
		expect(onValueChange).toHaveBeenCalledTimes(1);

		act(() => handle.destroy());
		expect(container.childElementCount).toBe(0);
	});

	it('opens a select as it appears, searching for the term it is given', async () => {
		const onValueChange = vi.fn();
		const options = [
			{ value: 1, label: 'Madrid' },
			{ value: 2, label: 'Lugo' }
		];
		build({ kind: 'select', value: 1, options, searchable: true, autoOpen: true, searchTerm: 'lu', onValueChange });
		await act(() => new Promise<void>((done) => setTimeout(done)));

		const listed = [...document.querySelectorAll<HTMLElement>('.hub-select__panel-option')];
		expect(listed.map((one) => one.textContent)).toEqual(['Lugo']);
		fireEvent.click(listed[0]);
		expect(onValueChange.mock.calls).toEqual([[2]]);
		expect(container.querySelector('.hub-select__value-label')!.textContent).toBe('Lugo');
	});
});
