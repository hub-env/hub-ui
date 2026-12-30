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
