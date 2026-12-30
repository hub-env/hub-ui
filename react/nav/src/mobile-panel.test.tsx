import { fireEvent, render } from '@testing-library/react';
import type { HubNavItem } from '../../../projects/nav/src/models/nav-item.model';
import { HubNavMobilePanel } from './mobile-panel';

describe('HubNavMobilePanelComponent', () => {
	const items: HubNavItem[] = [
		{ id: 'overview', label: 'Overview', type: 'link', route: '/docs/overview' },
		{
			id: 'examples',
			label: 'Examples',
			type: 'dropdown',
			route: '/docs/examples',
			children: [{ id: 'basic', label: 'Basic', type: 'link', route: '/docs/examples', fragment: 'basic' }]
		}
	];

	/** Presses the link of an entry of the open menu and tells whether the menu was asked to close. */
	function closedAfterPressing(id: string): boolean {
		const onClosePanel = vi.fn();
		const { container } = render(<HubNavMobilePanel items={items} isOpen onClosePanel={onClosePanel} />);
		fireEvent.click(container.querySelector(`[data-item-id="${id}"] a`)!);
		return onClosePanel.mock.calls.length > 0;
	}

	it('should close the panel after clicking a routable link item', () => {
		expect(closedAfterPressing('overview')).toBe(true);
	});

	it('should close the panel after clicking the route area of a dropdown item', () => {
		expect(closedAfterPressing('examples')).toBe(true);
	});
});
