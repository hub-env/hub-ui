import { act, fireEvent, render } from '@testing-library/react';
import { createRef } from 'react';
import { createHubStepperTheme, HubNextButton, HubPreviousButton, HubStep, HubStepper, type HubStepperHandle } from './index';

const next = (container: HTMLElement) => container.querySelector('.hub-stepper__button--next') as HTMLButtonElement;

describe('NextButtonDirective', () => {
	it('disables itself on the last step, where there is no following step', () => {
		const ref = createRef<HubStepperHandle>();
		const { container } = render(
			<HubStepper ref={ref} nextButton={<HubNextButton>Next</HubNextButton>}>
				<HubStep title="One">One</HubStep>
				<HubStep title="Two">Two</HubStep>
			</HubStepper>
		);
		act(() => ref.current!.goTo(1));
		/* A button that is not on the page cannot be pressed. */
		expect(next(container)).toBeNull();
	});
});

describe('PreviousButtonDirective', () => {
	it('disables itself on the first step, where there is no preceding step', () => {
		const { container } = render(
			<HubStepper previousButton={<HubPreviousButton>Back</HubPreviousButton>}>
				<HubStep title="One">One</HubStep>
				<HubStep title="Two">Two</HubStep>
			</HubStepper>
		);
		expect(container.querySelector('.hub-stepper__button--back')).toBeNull();
	});
});

describe('StepperThemeService', () => {
	it('namespaces every token under --hub-stepper- on the document element', () => {
		createHubStepperTheme().setTheme({ accent: 'rebeccapurple', 'nav-gap': '1.5rem' });

		const style = document.documentElement.style;
		expect(style.getPropertyValue('--hub-stepper-accent')).toBe('rebeccapurple');
		expect(style.getPropertyValue('--hub-stepper-nav-gap')).toBe('1.5rem');
	});

	it('makes the steppers take each token over their own default', () => {
		document.getElementById('hub-stepper-theme')?.remove();
		const { setTheme } = createHubStepperTheme();
		setTheme({ accent: 'rebeccapurple' });
		setTheme({ accent: 'teal', gap: '1.5rem' });

		const sheets = document.querySelectorAll('style#hub-stepper-theme');
		expect(sheets).toHaveLength(1);
		expect(sheets[0].textContent!.match(/--hub-stepper-accent: inherit/g)).toHaveLength(1);
		expect(sheets[0].textContent).toContain('--hub-stepper-gap: inherit');
	});
});

describe('stepper class namespacing', () => {
	it('reads the animation opt-in under either spelling', () => {
		const stepper = (className?: string) => (
			<HubStepper className={className}>
				<HubStep title="One">One</HubStep>
			</HubStepper>
		);
		const { container, rerender } = render(stepper());
		/* The class is read from the element each time the stepper paints. */
		const animated = (className?: string) => {
			rerender(stepper(className));
			rerender(stepper(className));
			return container.querySelector('.hub-stepper__content--animated');
		};
		expect(animated()).toBeNull();
		expect(animated('stepper--animated')).toBeTruthy();
		expect(animated('hub-stepper--animated')).toBeTruthy();
	});
});

describe('StepperComponent', () => {
	describe('WAI-ARIA tablist semantics', () => {
		it('wires each tab to its panel with stable generated ids', () => {
			const { container } = render(
				<HubStepper>
					<HubStep title="One">One</HubStep>
					<HubStep title="Two">Two</HubStep>
				</HubStepper>
			);
			const tabs = [...container.querySelectorAll('[role="tab"]')];
			const panel = container.querySelector('[role="tabpanel"]')!;
			const ids = tabs.map((tab) => tab.id);

			expect(ids[0]).toMatch(/^hub-stepper-.+-tab-0$/);
			expect(new Set(ids).size).toBe(2);
			expect(tabs[0].getAttribute('aria-controls')).toBe(panel.id);
			expect(panel.getAttribute('aria-labelledby')).toBe(ids[0]);

			fireEvent.click(tabs[1]);
			expect(container.querySelector('[role="tabpanel"]')!.getAttribute('aria-labelledby')).toBe(ids[1]);
		});
	});
});
