import { act, fireEvent, render, renderHook } from '@testing-library/react';
import { Suspense, useContext, useState } from 'react';
import {
	DROPDOWN_CONTEXT,
	HubActionsCell,
	HubDropdownDivider,
	HubDropdownHeader,
	HubDropdownItem,
	HubDropdownPanel,
	hubActionsAdapter,
	useHubDropdown,
	type HubActionsCellConfig,
	type HubDropdownPlacement
} from './index';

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

describe('a dropdown inside a Suspense', () => {
	it('comes back closed, and says so, after being hidden while open', async () => {
		let arrive = () => {};
		let isWaiting = false;
		const arrival = new Promise<void>((done) => (arrive = done));
		function Late() {
			if (isWaiting) throw arrival;
			return null;
		}
		const changed = vi.fn();
		const closed = vi.fn();
		function Menu() {
			const menu = useHubDropdown(<span>panel</span>, { onIsOpenChange: changed, onClosed: closed });
			return (
				<>
					<button {...menu.props} aria-expanded={menu.isOpen}>
						open
					</button>
					{menu.panel}
				</>
			);
		}
		const page = () => (
			<Suspense fallback="…">
				<Menu />
				<Late />
			</Suspense>
		);
		const { container, rerender } = render(page());
		const trigger = container.querySelector('button')!;
		fireEvent.click(trigger);

		isWaiting = true;
		rerender(page());
		expect(document.querySelector('.hub-dropdown-overlay')).toBeNull();

		await act(async () => {
			isWaiting = false;
			arrive();
		});
		expect(trigger.getAttribute('aria-expanded')).toBe('false');
		expect(changed.mock.calls).toEqual([[true], [false]]);
		expect(closed).toHaveBeenCalledOnce();

		fireEvent.click(trigger);
		expect(document.querySelectorAll('.hub-dropdown-overlay')).toHaveLength(1);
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

describe('dropdown places and keys', () => {
	it('opens at each of the eight placements, with its gap and the class of its overlay, and closes on Escape', () => {
		const measure = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
			return this.classList.contains('hub-overlay-container')
				? new DOMRect(0, 0, 100, 50)
				: new DOMRect(400, 300, 60, 20);
		});
		const changed = vi.fn();
		const places: Record<HubDropdownPlacement, [string, string]> = {
			'bottom-start': ['400px', '330px'],
			bottom: ['380px', '330px'],
			'bottom-end': ['360px', '330px'],
			'top-start': ['400px', '240px'],
			top: ['380px', '240px'],
			'top-end': ['360px', '240px'],
			start: ['290px', '285px'],
			end: ['470px', '285px']
		};
		for (const [placement, place] of Object.entries(places)) {
			const menu = renderHook(() =>
				useHubDropdown(<span>panel</span>, {
					placement: placement as HubDropdownPlacement,
					offsetY: 10,
					panelClass: 'mine',
					onIsOpenChange: changed
				})
			);
			const trigger = document.body.appendChild(document.createElement('button'));
			menu.result.current.props.ref(trigger);
			const painted = render(<>{null}</>);
			act(() => menu.result.current.open());
			painted.rerender(<>{menu.result.current.panel}</>);
			const overlay = document.querySelector<HTMLElement>('.hub-dropdown-overlay.mine')!;
			expect([overlay.style.left, overlay.style.top], placement).toEqual(place);

			act(() => void fireEvent.keyDown(document, { key: 'Escape' }));
			expect(document.querySelector('.hub-dropdown-overlay')).toBeNull();
			painted.unmount();
			menu.unmount();
			trigger.remove();
		}
		expect(changed).toHaveBeenCalledTimes(16);
		measure.mockRestore();
	});
});

describe('parts of a dropdown menu', () => {
	it('draws the accent, icon, check and refusal of an item, the header, the divider and the panel', () => {
		const chosen = vi.fn();
		const { container } = render(
			<HubDropdownPanel color="success">
				<HubDropdownHeader>Group</HubDropdownHeader>
				<HubDropdownItem color="danger" icon="trash" selected onItemClick={chosen}>
					Delete
				</HubDropdownItem>
				<HubDropdownDivider />
				<HubDropdownItem disabled onItemClick={chosen}>
					Archive
				</HubDropdownItem>
			</HubDropdownPanel>
		);
		const [first, second] = container.querySelectorAll<HTMLButtonElement>('button');

		expect(container.querySelector('hub-dropdown-panel')!.className).toContain('hub-dropdown-panel-success');
		expect(container.querySelector('hub-dropdown-header')!.textContent).toBe('Group');
		expect(container.querySelector('hub-dropdown-divider')!.getAttribute('role')).toBe('separator');
		expect(first.parentElement!.style.getPropertyValue('--hub-dropdown-item-accent')).toContain('danger');
		expect(first.querySelector('i.trash')).not.toBeNull();
		expect(first.querySelector('.hub-dropdown-item__check')).not.toBeNull();
		expect(second.disabled).toBe(true);
		fireEvent.click(first);
		fireEvent.click(second);
		expect(chosen).toHaveBeenCalledOnce();
	});
});

describe('hubActionsAdapter', () => {
	it('paints the actions in the element it is given, changes them and takes them away', async () => {
		const container = document.body.appendChild(document.createElement('div'));
		const config = (label: string): HubActionsCellConfig => ({
			actions: [{ kind: 'button', label, disabled: false, onSelect: () => undefined }]
		});
		const handle = await act(async () => hubActionsAdapter.create(container, config('Edit')));
		expect(container.querySelector('hub-actions-cell')!.textContent).toBe('Edit');

		await act(async () => handle.update(config('Open')));
		expect(container.querySelector('hub-actions-cell')!.textContent).toBe('Open');

		await act(async () => handle.destroy());
		expect(container.childElementCount).toBe(0);
		container.remove();
	});
});

describe('HubDropdownDirective with isOpen bound from outside', () => {
	it('provides DROPDOWN_CONTEXT to the content of its panel', () => {
		function Closer() {
			const dropdown = useContext(DROPDOWN_CONTEXT);
			return (
				<button type="button" className="closer" onClick={() => dropdown?.close()}>
					Done
				</button>
			);
		}
		const changed = vi.fn();
		function Menu() {
			const [open, setOpen] = useState(true);
			const menu = useHubDropdown(<Closer />, {
				closeOnSelect: false,
				isOpen: open,
				onIsOpenChange: (value) => {
					changed(value);
					setOpen(value);
				}
			});
			return (
				<>
					<button {...menu.props}>Menu</button>
					{menu.panel}
				</>
			);
		}
		const { unmount } = render(<Menu />);

		fireEvent.click(document.querySelector('.closer')!);

		expect(document.querySelector('.closer')).toBeNull();
		expect(changed.mock.calls).toEqual([[false]]);
		unmount();
	});
});
