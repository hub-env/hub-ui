import { act, fireEvent, render } from '@testing-library/react';
import { createRef, forwardRef, StrictMode, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { vi } from 'vitest';
import {
	HubPanel,
	HubPanels,
	HubPanelsConfigProvider,
	HubSidePanel,
	HubSidePanelContainer,
	HubTabNav,
	useHubPanelHeader,
	type HubPanelHandle,
	type HubPanelProps,
	type HubPanelsHandle,
	type HubPanelsProps
} from './index';

const tabs = (root: HTMLElement) => Array.from(root.querySelectorAll<HTMLButtonElement>('.hub-panels__nav-link'));
const settle = () => act(async () => undefined);
const nextAddress = (address: string) =>
	act(async () => {
		window.history.pushState(null, '', address);
	});

function Header() {
	return <div {...useHubPanelHeader()}>Band</div>;
}

describe('panels in React', () => {
	it('keeps a panel mounted while its block moves and leaves when the list drops it', async () => {
		function Demo({ second }: { second: boolean }) {
			return (
				<StrictMode>
					<HubPanels multiple>
						<HubPanel heading="One" header={<Header />}>
							<input defaultValue="" />
						</HubPanel>
						{second && <HubPanel heading="Two">Dos</HubPanel>}
						<HubPanel heading="Three">Tres</HubPanel>
					</HubPanels>
				</StrictMode>
			);
		}
		const view = render(<Demo second />);
		await settle();
		const field = view.container.querySelector('input')!;
		fireEvent.change(field, { target: { value: 'kept' } });

		fireEvent.click(tabs(view.container)[0]);
		await settle();
		expect(field.closest('.hub-panels__multiple-pane-host')).not.toBeNull();
		fireEvent.click(tabs(view.container)[0]);
		await settle();
		expect(view.container.querySelector('input')).toBe(field);
		expect(field.value).toBe('kept');

		view.rerender(<Demo second={false} />);
		await settle();
		view.rerender(<Demo second />);
		await settle();
		expect(tabs(view.container).map((tab) => tab.textContent?.trim())).toEqual(['One', 'Two', 'Three']);
	});

	it('moves the pane of a closed block behind the ones that are already waiting', async () => {
		const view = render(
			<HubPanels multiple defaultValue={['a', 'b']}>
				<HubPanel heading="A" value="a">
					first
				</HubPanel>
				<HubPanel heading="B" value="b">
					second
				</HubPanel>
				<HubPanel heading="C" value="c">
					third
				</HubPanel>
			</HubPanels>
		);
		await settle();
		const waiting = () =>
			Array.from(view.container.querySelectorAll('.hub-panels__content--multiple-parking > hub-panel')).map(
				(panel) => panel.textContent
			);
		expect(waiting()).toEqual(['third']);

		fireEvent.click(tabs(view.container)[0]);
		await settle();
		expect(waiting()).toEqual(['third', 'first']);
	});

	it('leaves no id behind on a panel that turns into an accordion row or a card', async () => {
		const demo = (type: 'tabs' | 'accordion' | 'card') => (
			<HubPanels type={type}>
				<HubPanel heading="A">first</HubPanel>
			</HubPanels>
		);
		const view = render(demo('tabs'));
		await settle();
		const panel = view.container.querySelector('hub-panel')!;
		expect(panel.id).not.toBe('');

		for (const type of ['accordion', 'tabs', 'card'] as const) {
			view.rerender(demo(type));
			await settle();
			expect(panel.hasAttribute('id')).toBe(type === 'tabs');
		}
	});

	it('shows no scroll button when `scrollable` is turned on and everything fits', async () => {
		const demo = (scrollable: boolean) => (
			<HubPanels scrollable={scrollable}>
				<HubPanel heading="A">first</HubPanel>
				<HubPanel heading="B">second</HubPanel>
			</HubPanels>
		);
		const view = render(demo(false));
		await settle();
		/* jsdom leaves both empty, and the measure of the frame subtracts them. */
		const scroller = view.container.querySelector<HTMLElement>('.hub-panels__nav-scroller')!;
		scroller.style.padding = '0px';
		scroller.style.border = '0px solid';
		view.rerender(demo(true));
		await settle();
		/* jsdom lays nothing out, so there is nothing to scroll to. */
		expect(view.container.querySelector('.hub-panels__scroll-btn--forward')).toBeNull();
		expect(view.container.querySelector('.hub-panels__scroll-btn--backward')).toBeNull();
	});

	it('hands the focus to the header after the removed one, and before it from the last', async () => {
		const mount = () =>
			render(
				<HubPanels>
					{['One', 'Two', 'Three'].map((name) => (
						<HubPanel key={name} heading={name} removable removeLabel={`Remove ${name}`} />
					))}
				</HubPanels>
			);

		const last = mount();
		await act(async () => last.getByLabelText('Remove Three').click());
		expect(document.activeElement).toBe(last.getByRole('tab', { name: 'Two' }));
		last.unmount();

		const first = mount();
		await act(async () => first.getByLabelText('Remove One').click());
		expect(document.activeElement).toBe(first.getByRole('tab', { name: 'Two' }));
	});

	it('moves the panels when `multiple` changes, and keeps the first one open', async () => {
		const strip = (multiple: boolean) => (
			<HubPanels multiple={multiple}>
				<HubPanel heading="One">First</HubPanel>
				<HubPanel heading="Two">Second</HubPanel>
			</HubPanels>
		);
		const { container, getByRole, rerender } = render(strip(false));
		const shown = () => [...container.querySelectorAll('.hub-panels__multiple-pane-host')].map((box) => box.textContent);

		await act(async () => rerender(strip(true)));
		expect(shown()).toEqual(['First']);

		await act(async () => getByRole('tab', { name: 'Two' }).click());
		expect(shown()).toEqual(['First', 'Second']);

		await act(async () => rerender(strip(false)));
		expect(shown()).toEqual([]);
		expect(container.querySelector('.hub-panels__panel--active')!.textContent).toBe('First');
		expect(container.querySelectorAll('.hub-panels__panel--active').length).toBe(1);
	});

	it('follows a controlled value and reports the choice of the user', async () => {
		const chosen: unknown[] = [];
		function Demo({ accept }: { accept: boolean }) {
			const [value, setValue] = useState<unknown>('b');
			return (
				<form>
					<HubPanels
						name="section"
						value={value}
						onValueChange={(next) => {
							chosen.push(next);
							if (accept) setValue(next);
						}}
					>
						<HubPanel heading="A" value="a" />
						<HubPanel heading="B" value="b" />
					</HubPanels>
				</form>
			);
		}
		const view = render(<Demo accept={false} />);
		const sent = () => new FormData(view.container.querySelector('form')!).getAll('section');
		await settle();
		expect(sent()).toEqual(['b']);

		fireEvent.click(tabs(view.container)[0]);
		await settle();
		expect(chosen).toEqual(['a']);
		expect(sent()).toEqual(['b']);

		view.rerender(<Demo accept />);
		fireEvent.click(tabs(view.container)[0]);
		await settle();
		expect(sent()).toEqual(['a']);
	});

	it('activates the routed panel of the address and draws the outlet instead of the panels', async () => {
		const handle = createRef<HubPanelsHandle>();
		window.history.replaceState(null, '', '/two');
		const view = render(
			<HubPanels ref={handle} outlet={<p className="outlet">Screen</p>}>
				<HubPanel heading="One" routerLink="/one" />
				<HubPanel heading="Two" routerLink="/two" />
			</HubPanels>
		);
		await settle();
		expect(tabs(view.container)[1].getAttribute('aria-selected')).toBe('true');
		expect(view.container.querySelector('.outlet')).not.toBeNull();
		expect(view.container.querySelectorAll('hub-panel').length).toBe(0);

		fireEvent.click(tabs(view.container)[0]);
		await settle();
		expect(window.location.pathname).toBe('/one');

		await nextAddress('/two');
		expect(tabs(view.container)[1].getAttribute('aria-selected')).toBe('true');
		view.unmount();
		window.history.replaceState(null, '', '/');
	});

	it('sets a side panel written inside another component beside the content', async () => {
		function Assistant() {
			return <HubSidePanel position="start" ariaLabel="Assistant" defaultOpen />;
		}
		const view = render(
			<StrictMode>
				<HubSidePanelContainer>
					<p>Page</p>
					<Assistant />
				</HubSidePanelContainer>
			</StrictMode>
		);
		const root = view.container.querySelector('hub-side-panel-container')!;

		expect(Array.from(root.children).map((child) => child.tagName)).toEqual(['HUB-SIDE-PANEL', 'DIV']);
		expect(() => view.unmount()).not.toThrow();
	});
});

describe('the mode of a side panel', () => {
	it('is told on mount and whenever it changes', () => {
		const told: string[] = [];
		const panel = (mode: 'side' | 'over') => (
			<HubSidePanelContainer>
				<HubSidePanel mode={mode} onEffectiveModeChange={(now) => told.push(now)} />
			</HubSidePanelContainer>
		);
		const view = render(panel('side'));

		view.rerender(panel('side'));
		view.rerender(panel('over'));

		expect(told).toEqual(['side', 'over']);
	});
});

const openRows = (root: HTMLElement) =>
	[...root.querySelectorAll('.hub-panels__accordion-btn')].map((button) => button.getAttribute('aria-expanded') === 'true');

function Rows({ second, ...props }: Partial<HubPanelsProps> & { second?: Partial<HubPanelProps> }) {
	return (
		<HubPanels type="accordion" {...props}>
			<HubPanel heading="A" value="a" />
			<HubPanel heading="B" value="b" {...second} />
			<HubPanel heading="C" value="c" />
		</HubPanels>
	);
}

describe('a value written to the accordion', () => {
	it('is read with the `multiple` of the moment', async () => {
		const view = render(<Rows value="a" />);
		view.rerender(<Rows multiple value="a" />);
		view.rerender(<Rows multiple value={['a', 'b']} />);
		await settle();
		expect(openRows(view.container)).toEqual([true, true, false]);

		view.rerender(<Rows value={['b', 'c']} />);
		await settle();
		expect(openRows(view.container)).toEqual([false, true, false]);

		view.rerender(<Rows multiple value={['b', 'c']} />);
		await settle();
		expect(openRows(view.container)).toEqual([false, true, true]);
	});

	it('leaves a disabled panel closed', async () => {
		const view = render(<Rows value="b" second={{ disabled: true }} />);
		await settle();
		expect(openRows(view.container)).toEqual([false, false, false]);
	});

	it('opens the first of two panels that share it when only one may be open', async () => {
		const view = render(<Rows value="a" second={{ value: 'a' }} />);
		await settle();
		expect(openRows(view.container)).toEqual([true, false, false]);
	});

	it('asks a panel with its own `active` once, and accepts a refusal', async () => {
		const asked: boolean[] = [];
		const view = render(<Rows value="b" second={{ active: false, onActiveChange: (next) => asked.push(next) }} />);
		await settle();
		expect(openRows(view.container)).toEqual([false, false, false]);
		expect(asked).toEqual([true]);
	});
});

describe('what reaches the page from React', () => {
	it('sends in a form the value narrowed by `bindValue`', async () => {
		const view = render(
			<form>
				<HubPanels name="section" bindValue="key" value="x">
					<HubPanel heading="A" value={{ key: 'x' }} />
					<HubPanel heading="B" value={{ key: 'y' }} />
				</HubPanels>
			</form>
		);
		await settle();
		expect(new FormData(view.container.querySelector('form')!).getAll('section')).toEqual(['x']);
	});

	it('encodes the query of a routed panel', async () => {
		const view = render(
			<HubPanels>
				<HubPanel heading="A" routerLink="/a" queryParams={{ q: 'x&y=1', none: null, tag: ['1', '2'] }} />
				<HubPanel heading="B" routerLink="/b" />
			</HubPanels>
		);
		await settle();
		fireEvent.click(tabs(view.container)[0]);
		await settle();
		expect(window.location.search).toBe('?q=x%26y%3D1&tag=1&tag=2');
		view.unmount();
		window.history.replaceState(null, '', '/');
	});

	it('reports no change when a key lands on the selected tab of a tab nav', () => {
		const changes: unknown[] = [];
		const view = render(
			<HubTabNav defaultActive={1} onActiveChange={(next) => changes.push(next)} items={[{ value: 1, label: 'One' }]} />
		);
		fireEvent.keyDown(view.getByRole('tab'), { key: 'Home' });
		expect(changes).toEqual([]);
	});

	it('draws the tabs of a tab nav whose values are objects', () => {
		const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		render(
			<HubTabNav
				items={[
					{ value: { id: 1 }, label: 'One' },
					{ value: { id: 2 }, label: 'Two' }
				]}
			/>
		);
		expect(errors).not.toHaveBeenCalled();
		errors.mockRestore();
	});

	it('names a side panel as a region by the element it points at', () => {
		const view = render(<HubSidePanel role="region" ariaLabelledBy="title" header={<h2 id="title">Assistant</h2>} />);
		expect(view.getByRole('region', { name: 'Assistant' })).not.toBeNull();
	});

	it('closes a side panel only on a plain Escape pressed inside it', () => {
		const view = render(
			<HubSidePanelContainer>
				<HubSidePanel defaultOpen>
					<input aria-label="near" />
					{createPortal(<input aria-label="far" />, document.body)}
				</HubSidePanel>
			</HubSidePanelContainer>
		);
		const panel = view.container.querySelector('hub-side-panel')!;

		fireEvent.keyDown(view.getByLabelText('far'), { key: 'Escape' });
		fireEvent.keyDown(view.getByLabelText('near'), { key: 'Escape', shiftKey: true });
		expect(panel.classList).toContain('hub-side-panel--open');

		fireEvent.keyDown(view.getByLabelText('near'), { key: 'Escape' });
		expect(panel.classList).not.toContain('hub-side-panel--open');
	});

	it('tells each activation once in StrictMode and gives the handle to a function ref', async () => {
		const told: string[] = [];
		let handle: HubPanelsHandle | null = null;
		const view = render(
			<StrictMode>
				<HubPanels ref={(given) => void (handle = given)}>
					{['A', 'B'].map((name) => (
						<HubPanel
							key={name}
							heading={name}
							onSelectPanel={() => told.push(`select ${name}`)}
							onDeselectPanel={() => told.push(`deselect ${name}`)}
						/>
					))}
				</HubPanels>
			</StrictMode>
		);
		await settle();
		fireEvent.click(tabs(view.container)[1]);
		await settle();
		expect(told).toEqual(['select A', 'deselect A', 'select B']);
		expect(handle!.element.tagName).toBe('HUB-PANELS');
	});
});

const links = (root: HTMLElement) => tabs(root).map((tab) => tab.getAttribute('aria-selected') === 'true');

const Three = forwardRef<HubPanelsHandle, Partial<HubPanelsProps> & { each?: Partial<HubPanelProps> }>(function Three(
	{ each, ...props },
	ref
) {
	return (
		<HubPanels ref={ref} {...props}>
			{['One', 'Two', 'Three'].map((name) => (
				<HubPanel key={name} heading={name} {...each} />
			))}
		</HubPanels>
	);
});

describe('the headers of a strip', () => {
	it('walk with the arrows, Home and End, and remove with Delete', async () => {
		const view = render(<Three each={{ removable: true }} />);
		await settle();
		const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });
		const focused = () => document.activeElement!.textContent!.trim();
		tabs(view.container)[0].focus();

		press('ArrowRight');
		expect(focused()).toBe('Two');
		press('End');
		expect(focused()).toBe('Three');
		press('ArrowRight');
		expect(focused()).toBe('One');
		press('Home');
		press('ArrowLeft');
		expect(focused()).toBe('Three');

		await act(async () => void press('Delete'));
		expect(tabs(view.container).map((tab) => tab.textContent!.trim())).toEqual(['One', 'Two']);
	});

	it('ignore every key with `isKeysAllowed` off', async () => {
		const view = render(<Three isKeysAllowed={false} each={{ removable: true }} />);
		await settle();
		tabs(view.container)[0].focus();

		fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
		fireEvent.keyDown(document.activeElement!, { key: 'Delete' });

		expect(document.activeElement).toBe(tabs(view.container)[0]);
		expect(tabs(view.container).length).toBe(3);
	});

	it('take their defaults from the provider above', async () => {
		const view = render(
			<HubPanelsConfigProvider config={{ type: 'pills', ariaLabel: 'Sections' }}>
				<Three />
			</HubPanelsConfigProvider>
		);
		await settle();
		expect(view.getByRole('tablist', { name: 'Sections' }).classList).toContain('hub-panels__nav--pills');
	});
});

describe('the provider of the defaults', () => {
	it('keeps the value from above for an option given as `undefined`', async () => {
		const view = render(
			<HubPanelsConfigProvider config={{ type: undefined, ariaLabel: undefined }}>
				<Three />
			</HubPanelsConfigProvider>
		);
		await settle();
		expect(view.getByRole('tablist', { name: 'Tabs' }).classList).toContain('hub-panels__nav--tabs');
	});
});

describe('the methods of the container', () => {
	it('select, toggle and remove panels, and report the change with the previous one', async () => {
		const given: HubPanelHandle[] = [];
		const removed: ReactNode[] = [];
		const changes: ReactNode[][] = [];
		const handle = createRef<HubPanelsHandle>();
		const view = render(
			<HubPanels ref={handle} onPanelChange={({ prev, current }) => changes.push([prev?.heading, current.heading])}>
				{['One', 'Two', 'Three', 'Four'].map((name, index) => (
					<HubPanel
						key={name}
						heading={name}
						ref={(panel) => void (panel && (given[index] = panel))}
						onRemoved={(panel) => removed.push(panel.heading)}
					/>
				))}
			</HubPanels>
		);
		await settle();

		await act(async () => handle.current!.selectPanel(given[1]));
		expect(links(view.container)).toEqual([false, true, false, false]);
		expect(changes).toEqual([['One', 'Two']]);

		await act(async () => handle.current!.togglePanel(given[1]));
		expect(links(view.container)).toEqual([false, false, false, false]);

		await act(async () => handle.current!.removePanel(given[0]));
		expect(removed).toEqual(['One']);
		expect(tabs(view.container).length).toBe(3);

		await act(async () => handle.current!.removePanelAndRefocus(given[3]));
		expect(removed).toEqual(['One', 'Four']);
		expect(document.activeElement).toBe(tabs(view.container)[1]);
	});

	it('leaves a controlled panel to its owner', async () => {
		function Demo() {
			const [active, setActive] = useState(true);
			return (
				<>
					<button onClick={() => setActive((own) => !own)}>flip</button>
					<HubPanels type="accordion">
						<HubPanel heading="One" active={active} onActiveChange={setActive} />
					</HubPanels>
				</>
			);
		}
		const view = render(<Demo />);
		await settle();
		expect(openRows(view.container)).toEqual([true]);

		fireEvent.click(view.getByText('flip'));
		await settle();
		expect(openRows(view.container)).toEqual([false]);

		fireEvent.click(view.getByRole('button', { name: 'One' }));
		await settle();
		expect(openRows(view.container)).toEqual([true]);
	});
});

describe('what a panel takes', () => {
	it('matches the value of a form with `compareWith`', async () => {
		const view = render(
			<HubPanels
				type="accordion"
				value={{ id: 2 }}
				compareWith={(a, b) => (a as { id: number }).id === (b as { id?: number }).id}
			>
				<HubPanel heading="A" value={{ id: 1 }} />
				<HubPanel heading="B" value={{ id: 2 }} />
			</HubPanels>
		);
		await settle();
		expect(openRows(view.container)).toEqual([false, true]);
	});

	it('pairs the header and the content by its `id`, and keeps a collapsed row inert', async () => {
		const view = render(
			<HubPanels type="accordion">
				<HubPanel id="faq" heading={<em>Rich</em>}>
					Answer
				</HubPanel>
			</HubPanels>
		);
		await settle();
		const header = view.getByRole('button', { name: 'Rich' });
		const region = view.container.querySelector('#faq')!;
		expect(header.querySelector('em')).not.toBeNull();
		expect(header.id).toBe('faq-link');
		expect(header.getAttribute('aria-controls')).toBe('faq');
		expect(header.getAttribute('aria-expanded')).toBe('false');
		expect(region.getAttribute('aria-labelledby')).toBe('faq-link');
		expect(region.hasAttribute('inert')).toBe(true);

		fireEvent.click(header);
		await settle();
		expect(header.getAttribute('aria-expanded')).toBe('true');
		expect(region.hasAttribute('inert')).toBe(false);
	});

	it('adds `customClass` to the tab and to the pane', async () => {
		const view = render(<Three each={{ customClass: 'mine' }} />);
		await settle();
		expect(view.container.querySelectorAll('.hub-panels__nav-item.mine').length).toBe(3);
		expect(view.container.querySelectorAll('hub-panel.mine').length).toBe(3);
	});

	it('tints, flushes and fills a card', () => {
		const view = render(<HubPanel variant="success" flush fill />);
		const card = view.container.querySelector<HTMLElement>('hub-panel')!;
		expect(card.classList).toContain('hub-panels__panel--flush');
		expect(card.classList).toContain('hub-panels__panel--fill');
		expect(card.getAttribute('data-variant')).toBe('success');
		expect(card.style.getPropertyValue('--hub-panels-card-accent')).toContain('--hub-sys-color-success');
	});

	it('compares the query of the address only under `pathMatch="full"`', async () => {
		window.history.replaceState(null, '', '/a?tab=2');
		const view = render(
			<HubPanels>
				<HubPanel heading="One" routerLink="/a" queryParams={{ tab: '1' }} pathMatch="full" />
				<HubPanel heading="Two" routerLink="/a" queryParams={{ tab: '2' }} pathMatch="full" />
			</HubPanels>
		);
		await settle();
		expect(links(view.container)).toEqual([false, true]);
		view.unmount();
		window.history.replaceState(null, '', '/');
	});

	it('gives a tab of a tab nav the `id` of its item', () => {
		const view = render(<HubTabNav justified items={[{ value: 'a', label: 'A', id: 'first' }]} />);
		expect(view.getByRole('tab').id).toBe('first');
		expect(view.getByRole('tablist').classList).toContain('hub-tab-nav__nav--justified');
	});
});
