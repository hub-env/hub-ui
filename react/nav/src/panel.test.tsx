import { render } from '@testing-library/react';
import { onNavPanelKey } from '../../../projects/nav/src/components/nav-panel/nav-panel-logic';
import type { HubNavPanelState } from '../../../projects/nav/src/models/nav-panel-state.model';
import { HubNavPanel } from './panel';

describe('HubNavPanelComponent', () => {
	const panel: HubNavPanelState = {
		id: 'panel-1',
		parentItem: { id: 'docs', label: 'Documentation', type: 'dropdown' },
		items: [{ id: 'api', label: 'API Reference', type: 'link', route: '/docs/api' }],
		history: [],
		isDrillDown: false
	};

	it('should emit closePanel on ArrowLeft when focus is inside the direct panel list', () => {
		const close = vi.fn();
		const { container } = render(<HubNavPanel panel={panel} />);
		const fakeItem = document.createElement('button');
		container.querySelector('hub-nav-item-list')!.appendChild(fakeItem);

		/* The list keeps its own ArrowLeft, so the handler of the panel is asked directly. */
		const event = new KeyboardEvent('keydown', { key: 'ArrowLeft' });
		Object.defineProperty(event, 'target', { value: fakeItem });
		onNavPanelKey(event, container.firstElementChild!, panel.isDrillDown, { close, back: () => undefined });

		expect(close).toHaveBeenCalled();
	});
});
