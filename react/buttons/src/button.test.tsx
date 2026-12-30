import { render } from '@testing-library/react';
import { HubButton } from './index';

describe('HubButton drawn as a native button', () => {
	it('writes disabled="true" while it is inert, and drops it afterwards', () => {
		const { container, rerender } = render(<HubButton as="button">Save</HubButton>);
		const button = container.querySelector('button')!;
		expect(button.hasAttribute('disabled')).toBe(false);

		rerender(
			<HubButton as="button" loading>
				Save
			</HubButton>
		);
		expect(button.getAttribute('disabled')).toBe('true');

		rerender(<HubButton as="button">Save</HubButton>);
		expect(button.hasAttribute('disabled')).toBe(false);
	});
});
