import { act, fireEvent, render, renderHook } from '@testing-library/react';
import { HubActionsCell, useHubDropdown, type HubActionsCellConfig } from './index';

describe('only one dropdown open at a time', () => {
	it('forgets a menu destroyed while it was open', () => {
		const closed = vi.fn();
		function Menu({ onClosed }: { onClosed?: () => void }) {
			const menu = useHubDropdown(<span>panel</span>, { onClosed });
			return (
				<>
					<button {...menu.props}>open</button>
					{menu.panel}
				</>
			);
		}
		const first = render(<Menu onClosed={closed} />);
		fireEvent.click(first.container.querySelector('button')!);
		first.unmount();

		const next = renderHook(() => useHubDropdown(null));
		const element = document.body.appendChild(document.createElement('button'));
		next.result.current.props.ref(element);
		act(() => next.result.current.open());
		element.remove();

		expect(closed).not.toHaveBeenCalled();
		expect(document.querySelectorAll('.hub-dropdown-overlay').length).toBe(1);
	});
});

describe('actions cell folded behind one trigger', () => {
	/* The placement is seen in where the panel lands: jsdom lays nothing out, so the boxes are given. */
	const boxes = { trigger: new DOMRect(400, 100, 100, 30), panel: new DOMRect(0, 0, 180, 200) };

	it('opens the folded menu from its end edge by default and honours a requested placement', () => {
		const measure = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
			return this.classList.contains('hub-overlay-container') ? boxes.panel : boxes.trigger;
		});
		const item = (label: string) => ({ kind: 'button' as const, label, disabled: false, onSelect: () => undefined });
		const config: HubActionsCellConfig = { actions: [item('Edit'), item('Delete')], collapsed: true };
		const leftWhenOpen = (placement?: HubActionsCellConfig['placement']) => {
			const cell = render(<HubActionsCell config={{ ...config, placement }} />);
			fireEvent.click(cell.container.querySelector('button')!);
			const left = document.querySelector<HTMLElement>('.hub-dropdown-overlay')!.style.left;
			cell.unmount();
			return left;
		};

		expect(leftWhenOpen()).toBe('320px');
		expect(leftWhenOpen('bottom-start')).toBe('400px');
		measure.mockRestore();
	});
});
