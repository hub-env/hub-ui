import { act, fireEvent, render } from '@testing-library/react';
import { createRef, StrictMode, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { HubNextButton, HubStep, HubStepper, HubSubmitButton, type HubStepperHandle, type HubStepperProps } from './index';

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

const content = (container: HTMLElement) => container.querySelector('.hub-stepper__content-panel')!.textContent;

describe('steps that arrive or leave later', () => {
	it('keep the order they are written in inside a fragment', () => {
		const stepper = (first: boolean) => (
			<HubStepper>
				<>
					{first && <HubStep title="Zero">zero</HubStep>}
					<HubStep title="One">one</HubStep>
				</>
			</HubStepper>
		);
		const { container, rerender } = render(stepper(false));

		rerender(stepper(true));

		expect(titles(container)).toEqual(['Zero', 'One']);
		expect(content(container)).toBe('zero');
	});

	it('never leave in the panel the content of a step that is not the active one', () => {
		function Group({ extra }: { extra: boolean }) {
			return (
				<>
					<HubStep title="One">one</HubStep>
					{extra && <HubStep title="Two">two</HubStep>}
				</>
			);
		}
		const stepper = (extra: boolean) => (
			<HubStepper>
				<Group extra={extra} />
			</HubStepper>
		);
		const { container, rerender } = render(stepper(false));

		rerender(stepper(true));

		expect(titles(container)).toEqual(['One', 'Two']);
		expect(content(container)).toBe('one');
	});

	it('are not moved to by a guard that answers after the stepper is gone', async () => {
		let answer!: (allowed: boolean) => void;
		const moved = vi.fn();
		const view = render(
			<StrictMode>
				<HubStepper beforeStepChange={() => new Promise((resolve) => (answer = resolve))} onNextStep={moved}>
					<HubStep title="One" />
					<HubStep title="Two" />
				</HubStepper>
			</StrictMode>
		);
		fireEvent.click(next(view.container));
		view.unmount();

		await act(async () => answer(true));

		expect(moved).not.toHaveBeenCalled();
	});
});

const next = (container: HTMLElement) => container.querySelector('.hub-stepper__button--next')!;

describe('a button of the stepper painted as another tag', () => {
	it('does not move while it is disabled', () => {
		const ref = createRef<HubStepperHandle>();
		const { getByText } = render(
			<HubStepper ref={ref} nextButton={<HubNextButton as="a">Go</HubNextButton>}>
				<HubStep title="One" valid={false} />
				<HubStep title="Two" />
			</HubStepper>
		);

		fireEvent.click(getByText('Go'));

		expect(getByText('Go').getAttribute('aria-disabled')).toBe('true');
		expect(ref.current!.currentIndex).toBe(0);
	});
});

describe('the handle and the built-in controls', () => {
	const three = (ref: React.Ref<HubStepperHandle>, props: Partial<HubStepperProps> = {}) => (
		<HubStepper ref={ref} {...props}>
			<HubStep title="One">one</HubStep>
			<HubStep title="Two">two</HubStep>
			<HubStep disabled>three</HubStep>
		</HubStepper>
	);

	it('tell where the stepper is and whether a step can be moved to', () => {
		const ref = createRef<HubStepperHandle>();
		render(three(ref));
		expect(ref.current!.currentStep?.title).toBe('One');
		expect([0, 1, 2, 3].map((index) => ref.current!.canNavigateTo(index))).toEqual([true, true, false, false]);

		act(() => ref.current!.goToNext());
		expect(ref.current!.currentIndex).toBe(1);
		expect(ref.current!.currentStep?.title).toBe('Two');
		act(() => ref.current!.goToPrevious());
		expect(ref.current!.currentIndex).toBe(0);
	});

	it('move with Continue and Back and complete with Submit, in the labels given', () => {
		const completed = vi.fn();
		const view = render(
			<HubStepper
				onCompleted={completed}
				continueLabel="Onward"
				backLabel="Return"
				submitLabel="Send"
				options={{ rtl: true }}
			>
				<HubStep title="One">one</HubStep>
				<HubStep title="Two">two</HubStep>
			</HubStepper>
		);
		fireEvent.click(view.getByRole('button', { name: 'Onward' }));
		expect(content(view.container)).toBe('two');
		fireEvent.click(view.getByRole('button', { name: 'Return' }));
		expect(content(view.container)).toBe('one');
		fireEvent.click(view.getByRole('button', { name: 'Onward' }));
		fireEvent.click(view.getByRole('button', { name: 'Send' }));
		expect(completed).toHaveBeenCalledTimes(1);
		expect(view.container.querySelector('hub-stepper')!.classList).toContain('hub-stepper--rtl');
	});

	it('read the status of a ticked marker as `inOrderLabel` says, and cut long titles when asked', () => {
		const ref = createRef<HubStepperHandle>();
		const view = render(three(ref, { nav: 'track', inOrderLabel: 'Done', truncateTitles: true }));
		act(() => ref.current!.goTo(1));
		expect(view.container.querySelector('.hub-stepper__track-status')!.textContent).toBe('Done');
		expect(view.container.querySelector('hub-stepper')!.classList).toContain('hub-stepper--truncate-titles');
		expect(titlesOfTrack(view.container)).toEqual(['One', 'Two', 'Step 3']);
	});
});

const titlesOfTrack = (container: HTMLElement) =>
	[...container.querySelectorAll('.hub-stepper__track-title')].map((title) => title.textContent);
