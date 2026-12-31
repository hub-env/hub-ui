import { act, fireEvent, render } from '@testing-library/react';
import { createRef, StrictMode, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { HubStep, HubStepper, HubSubmitButton, type HubStepperHandle } from './index';

function Counter() {
	const [count, setCount] = useState(0);
	return (
		<button type="button" data-testid="count" onClick={() => setCount(count + 1)}>
			{count}
		</button>
	);
}

const titles = (container: HTMLElement) =>
	[...container.querySelectorAll('.hub-stepper__nav-title')].map((title) => title.textContent);

describe('HubStepper in React', () => {
	it('keeps the state of a step while another one is shown', () => {
		const ref = createRef<HubStepperHandle>();
		const { container, getByTestId } = render(
			<StrictMode>
				<HubStepper ref={ref}>
					<HubStep title="One">
						<Counter />
					</HubStep>
					<HubStep title="Two">Second</HubStep>
				</HubStepper>
			</StrictMode>
		);
		fireEvent.click(getByTestId('count'));
		act(() => ref.current!.goTo(1));
		expect(container.querySelector('[data-testid="count"]')).toBeNull();

		act(() => ref.current!.goTo(0));
		expect(getByTestId('count').textContent).toBe('1');
	});

	it('changes the content in one go, without leaving the panel empty', async () => {
		const ref = createRef<HubStepperHandle>();
		const { container } = render(
			<HubStepper ref={ref}>
				<HubStep title="One">First</HubStep>
				<HubStep title="Two">Second</HubStep>
			</HubStepper>
		);
		const changes: MutationRecord[] = [];
		const observer = new MutationObserver((records) => changes.push(...records));
		observer.observe(container.querySelector('.hub-stepper__content-panel')!, { childList: true });

		act(() => ref.current!.goTo(1));
		act(() => ref.current!.goTo(0));
		changes.push(...observer.takeRecords());
		observer.disconnect();

		expect(changes.map((change) => [change.removedNodes.length, change.addedNodes.length])).toEqual([
			[1, 1],
			[1, 1]
		]);
	});

	it('orders steps that are wrapped, added and removed by where they are written', () => {
		const Wrapped = ({ title }: { title: string }) => <HubStep title={title}>{title}</HubStep>;
		const stepper = (...names: string[]) => (
			<HubStepper>
				{names.map((name) => (
					<Wrapped key={name} title={name} />
				))}
			</HubStepper>
		);
		const { container, rerender } = render(stepper('One', 'Three'));
		expect(titles(container)).toEqual(['One', 'Three']);

		rerender(stepper('One', 'Two', 'Three'));
		expect(titles(container)).toEqual(['One', 'Two', 'Three']);

		rerender(stepper('Two', 'Three'));
		expect(titles(container)).toEqual(['Two', 'Three']);
	});

	it('paints the rail and the active step on the server', () => {
		const html = renderToString(
			<HubStepper>
				<HubStep title="One">First content</HubStep>
				<HubStep title="Two">Second content</HubStep>
			</HubStepper>
		);
		expect(html).toContain('First content');
		expect(html).not.toContain('Second content');
		expect(html.match(/role="tab"/g)).toHaveLength(2);
	});

	it('completes from a button of your own', () => {
		const onCompleted = vi.fn();
		const { getByText } = render(
			<HubStepper onCompleted={onCompleted} submitButton={<HubSubmitButton>Pay</HubSubmitButton>}>
				<HubStep title="One">One</HubStep>
			</HubStepper>
		);
		fireEvent.click(getByText('Pay'));
		expect(onCompleted).toHaveBeenCalledTimes(1);
	});
});
