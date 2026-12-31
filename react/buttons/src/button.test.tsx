import { act, fireEvent, render } from '@testing-library/react';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import { HubButton, HubFab, HubSpeedDial, HubSpeedDialItem, useHubDropdown, type HubSpeedDialHandle } from './index';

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

describe('HubFab with collapseOnScroll', () => {
	it('expands again when it stops collapsing on scroll', () => {
		vi.useFakeTimers();
		const { container, rerender } = render(<HubFab extended collapseOnScroll label="New" />);
		window.scrollY = 100;
		fireEvent.scroll(window);
		act(() => void vi.advanceTimersByTime(50));
		expect(container.querySelector('.hub-fab__label')).toBeNull();

		window.scrollY = 0;
		fireEvent.scroll(window);
		act(() => void vi.advanceTimersByTime(50));
		expect(container.querySelector('.hub-fab__label')).not.toBeNull();
		window.scrollY = 100;
		fireEvent.scroll(window);
		act(() => void vi.advanceTimersByTime(50));

		rerender(<HubFab extended label="New" />);
		expect(container.querySelector('.hub-fab__label')?.textContent).toBe('New');
		window.scrollY = 0;
		vi.useRealTimers();
	});
});

describe('HubSpeedDial controlled by its parent', () => {
	it('asks to open again when the parent refused the first time', () => {
		const changed = vi.fn();
		const closed = vi.fn();
		const { getByRole } = render(<HubSpeedDial isOpen={false} onIsOpenChange={changed} onClosed={closed} />);
		fireEvent.click(getByRole('button'));
		fireEvent.click(getByRole('button'));
		expect(changed.mock.calls).toEqual([[true], [true]]);
		expect(closed).not.toHaveBeenCalled();
	});
});

describe('sizes and content of HubButton', () => {
	it('writes the class of each of the four sizes', () => {
		for (const size of ['sm', 'md', 'lg', 'xl'] as const) {
			const { container, unmount } = render(<HubButton size={size}>Save</HubButton>);
			expect(container.querySelector('hub-button')!.classList.contains(`hub-btn-${size}`)).toBe(true);
			unmount();
		}
	});

	it('keeps an icon before or after the label where it is written', () => {
		const { container } = render(
			<HubButton as="button">
				<i className="before" />
				Save
				<i className="after" />
			</HubButton>
		);
		const nodes = [...container.querySelector('button')!.childNodes];
		expect(nodes.map((node) => (node as Element).className ?? node.textContent)).toEqual(['before', 'Save', 'after']);
	});
});

describe('HubFab content and places', () => {
	it('draws the icon in both forms, the label only extended and the children only when not', () => {
		const fab = (extended: boolean) => (
			<HubFab extended={extended} icon={<i className="icon" />} label="Label">
				<b>child</b>
			</HubFab>
		);
		const { container, rerender } = render(fab(false));
		expect(container.querySelector('.icon')).not.toBeNull();
		expect(container.textContent).toBe('child');

		rerender(fab(true));
		expect(container.querySelector('.icon')).not.toBeNull();
		expect(container.textContent).toBe('Label');
	});

	it('writes the class of each of the nine places', () => {
		const places = [
			'top-start',
			'top-center',
			'top-end',
			'middle-start',
			'center',
			'middle-end',
			'bottom-start',
			'bottom-center',
			'bottom-end'
		] as const;
		for (const position of places) {
			const { container, unmount } = render(<HubFab position={position} />);
			expect(container.querySelector('hub-fab')!.classList.contains(`hub-fab-${position}`)).toBe(true);
			unmount();
		}
	});
});

describe('HubSpeedDial and its actions', () => {
	it('opens each way, keeps both ways of its state and closes on Escape and from its handle', () => {
		const changed = vi.fn();
		const handle = createRef<HubSpeedDialHandle>();
		const dial = (direction: 'up' | 'down' | 'left' | 'right', isOpen?: boolean) => (
			<HubSpeedDial ref={handle} direction={direction} isOpen={isOpen} onIsOpenChange={changed} triggerContent="+">
				<HubSpeedDialItem icon="pen" />
			</HubSpeedDial>
		);
		const { container, rerender, unmount } = render(dial('up', true));
		for (const direction of ['up', 'down', 'left', 'right'] as const) {
			rerender(dial(direction, true));
			expect(container.querySelector('.hub-speed-dial__actions')!.getAttribute('data-direction')).toBe(direction);
		}
		rerender(dial('up', false));
		expect(container.querySelector('.hub-speed-dial__actions')).toBeNull();
		unmount();

		const own = render(
			<HubSpeedDial ref={handle} triggerContent="+" onIsOpenChange={changed}>
				<HubSpeedDialItem icon="pen" />
			</HubSpeedDial>
		);
		act(() => handle.current!.open());
		expect(own.container.querySelector('hub-speed-dial-item')).not.toBeNull();
		fireEvent.keyDown(document, { key: 'Escape' });
		expect(own.container.querySelector('hub-speed-dial-item')).toBeNull();
		act(() => handle.current!.toggle());
		act(() => handle.current!.close());
		expect(changed.mock.calls).toEqual([[true], [false], [true], [false]]);
	});

	it('writes the place and the trigger size it is given', () => {
		for (const [position, size] of [
			['top-start', 'mini'],
			['center', 'standard'],
			['bottom-end', 'large']
		] as const) {
			const { container, unmount } = render(<HubSpeedDial position={position} size={size} />);
			expect(container.querySelector('hub-speed-dial')!.classList.contains(`hub-speed-dial-${position}`)).toBe(true);
			expect(container.querySelector('button')!.classList.contains(`hub-fab-${size}`)).toBe(true);
			unmount();
		}
	});

	it('draws the icon, label and accent of an action, runs it and refuses it while disabled', () => {
		const chosen = vi.fn();
		const action = (disabled: boolean, color?: 'danger') => (
			<HubSpeedDialItem icon="pen" label="Edit" color={color} disabled={disabled} onItemClick={chosen} />
		);
		const { container, getByRole, rerender } = render(action(false, 'danger'));
		const button = getByRole('button', { name: 'Edit' });
		expect(container.querySelector('.hub-speed-dial-item__label')!.textContent).toBe('Edit');
		expect(button.querySelector('i.pen')).not.toBeNull();
		expect(button.style.getPropertyValue('--hub-speed-dial-item-accent')).toContain('danger');
		fireEvent.click(button);

		rerender(action(true));
		expect(button.style.getPropertyValue('--hub-speed-dial-item-accent')).toBe('');
		fireEvent.click(button);
		expect(chosen).toHaveBeenCalledOnce();
	});
});

describe('server rendering', () => {
	it('adds no listener to the document while a dial and a dropdown are painted as text', () => {
		const listened = vi.spyOn(document, 'addEventListener');
		function Menu() {
			const menu = useHubDropdown(<span>panel</span>, { defaultIsOpen: true });
			return <button {...menu.props}>menu</button>;
		}
		const html = renderToString(
			<>
				<HubSpeedDial defaultIsOpen />
				<Menu />
			</>
		);
		expect(html).toContain('hub-speed-dial-open');
		expect(listened).not.toHaveBeenCalled();
		listened.mockRestore();
	});
});
