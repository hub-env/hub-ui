import { fireEvent, render } from '@testing-library/react';
import { HubSlider } from '../index';

describe('HubSlider', () => {
	it('stops a thumb at the other one, also when the value does not change', () => {
		const told: unknown[] = [];
		const { getByLabelText } = render(
			<HubSlider range step={50} max={1000} defaultValue={[800, 800]} onValueChange={(next) => told.push(next)} />
		);
		const end = getByLabelText('Range end') as HTMLInputElement;

		fireEvent.change(end, { target: { value: '750' } });
		expect(told).toEqual([[800, 800]]);
		expect(end.value).toBe('800');

		fireEvent.change(end, { target: { value: '900' } });
		expect(end.value).toBe('900');
	});
});
