import { act, fireEvent, render } from '@testing-library/react';
import { createRef, StrictMode, useState } from 'react';
import { HubPanel, HubPanels, HubSidePanel, HubSidePanelContainer, useHubPanelHeader, type HubPanelsHandle } from './index';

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

	it('offers to scroll forward as soon as `scrollable` is turned on, before anything is measured', async () => {
		const demo = (scrollable: boolean) => (
			<HubPanels scrollable={scrollable}>
				<HubPanel heading="A">first</HubPanel>
				<HubPanel heading="B">second</HubPanel>
			</HubPanels>
		);
		const view = render(demo(false));
		await settle();
		view.rerender(demo(true));
		await settle();
		expect(view.container.querySelector('.hub-panels__scroll-btn--forward')).not.toBeNull();
		expect(view.container.querySelector('.hub-panels__scroll-btn--backward')).toBeNull();
	});

	it('hands the focus to the header before the last panel, and to nothing from any other', async () => {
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
		expect(document.activeElement).toBe(document.body);
	});

	it('leaves the panels where they are when `multiple` changes, until the user opens another', async () => {
		const strip = (multiple: boolean) => (
			<HubPanels multiple={multiple}>
				<HubPanel heading="One">First</HubPanel>
				<HubPanel heading="Two">Second</HubPanel>
			</HubPanels>
		);
		const { container, getByRole, rerender } = render(strip(false));
		const shown = () => [...container.querySelectorAll('.hub-panels__multiple-pane-host')].map((box) => box.textContent);

		await act(async () => rerender(strip(true)));
		expect(shown()).toEqual(['']);

		await act(async () => getByRole('tab', { name: 'Two' }).click());
		expect(shown()).toEqual(['First', 'Second']);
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
