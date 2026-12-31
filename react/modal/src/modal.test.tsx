import { act, cleanup, render, waitFor } from '@testing-library/react';
import { StrictMode, useContext, useState } from 'react';
import { HubHost, HubOutletProvider } from 'react-hub-ui-utils';
import { HUB_MODAL_DATA, useHubActiveModal } from './active-modal';
import { useHubModal, type HubModal } from './modal';

let modal: HubModal;
const Service = () => {
	modal = useHubModal();
	return null;
};

const mount = () =>
	render(
		<StrictMode>
			<HubOutletProvider>
				<Service />
			</HubOutletProvider>
		</StrictMode>
	);

const find = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const click = (selector: string) => act(() => find(selector).click());

let update: (step: number) => void;

/** Content whose slots change while the modal is open. */
function Steps() {
	const [step, setStep] = useState(0);
	update = setStep;
	return (
		<>
			<div data-header>
				<h2>Step {step}</h2>
				{step > 0 && <small>changed</small>}
			</div>
			{step < 2 && <div data-footer>{step ? 'second' : 'first'}</div>}
			<p>Body {step}</p>
			{step === 2 && <p className="late">late</p>}
		</>
	);
}

const slots = { headerSelector: '[data-header]', footerSelector: '[data-footer]', animation: false };

afterEach(async () => {
	await act(async () => modal.dismissAll());
	cleanup();
	document.body.innerHTML = '';
});

describe('content that changes while the modal is open', () => {
	it('keeps every part in its box', () => {
		mount();
		act(() => void modal.open(Steps, slots).result.catch(() => {}));
		expect(find('.hub-modal__heading').textContent).toBe('Step 0');
		expect(find('.hub-modal__footer').textContent).toBe('first');

		act(() => update(1));
		expect(find('.hub-modal__heading').textContent).toBe('Step 1changed');
		expect(find('.hub-modal__footer').textContent).toBe('second');
		expect(find('.hub-modal__body').textContent).toBe('Body 1');

		act(() => update(2));
		expect(find('.hub-modal__footer').textContent).toBe('');
		expect(find('.hub-modal__body').textContent).toBe('Body 2late');

		act(() => update(0));
		expect(find('.hub-modal__heading').textContent).toBe('Step 0');
	});
});

describe('a component of the house inside a modal', () => {
	it('keeps the pieces it draws, and only what the content writes goes to the footer', () => {
		mount();
		const content = (
			<HubHost as="hub-stepper">
				<div className="hub-stepper__title">Title</div>
				<div className="hub-stepper__controls">Back</div>
				<div className="controls">Save</div>
			</HubHost>
		);
		act(
			() =>
				void modal
					.open(content, {
						...slots,
						headerSelector: '.hub-stepper__title',
						footerSelector: '.hub-stepper__controls, .controls'
					})
					.result.catch(() => {})
		);
		expect(find('.hub-modal__body .hub-stepper__title').textContent).toBe('Title');
		expect(find('.hub-modal__footer').textContent).toBe('BackSave');
	});
});

describe('footerSelector across a nested component', () => {
	it('waits for a control bar that appears later', async () => {
		mount();
		let show!: () => void;
		/* Stands for a component of the house that draws its buttons behind a condition. */
		function Controls() {
			const [shown, setShown] = useState(false);
			show = () => setShown(true);
			return shown ? (
				<div className="late__controls">
					<button type="button">Next</button>
				</div>
			) : null;
		}
		act(
			() => void modal.open(<Controls />, { footerSelector: '.late__controls', animation: false }).result.catch(() => {})
		);
		expect(find('.hub-modal__footer').textContent).toBe('');

		act(() => show());

		await waitFor(() => expect(find('.hub-modal__footer').textContent).toBe('Next'));
		expect(document.querySelector('.hub-modal__body .late__controls')).toBeNull();
	});
});

describe('a modal opened under StrictMode', () => {
	it('gives the content the modal and its data, and leaves the page as it was', async () => {
		mount();
		const trigger = document.body.appendChild(document.createElement('button'));
		trigger.focus();
		function Content() {
			const active = useHubActiveModal<string>()!;
			const data = useContext(HUB_MODAL_DATA);
			return (
				<button className="done" onClick={() => active.close(`${active.data} ${data}`)}>
					Done
				</button>
			);
		}
		let ref!: ReturnType<HubModal['open']>;
		act(() => void (ref = modal.open(Content, { data: 'payload', animation: false })));
		expect(document.body.classList).toContain('hub-modal-open');
		expect(document.activeElement).toBe(find('.done'));

		click('.done');
		await expect(ref.result).resolves.toBe('payload payload');
		await act(() => new Promise((resolve) => setTimeout(resolve)));

		expect(document.querySelector('hub-modal-window, hub-modal-backdrop')).toBeNull();
		expect(document.body.classList).not.toContain('hub-modal-open');
		expect(document.activeElement).toBe(trigger);
	});

	it('tells the reason of a dismissal by Escape and by the backdrop', async () => {
		mount();
		const reasons: unknown[] = [];
		const open = () => {
			act(() => void modal.open('Text', { animation: false }).result.catch((reason) => reasons.push(reason)));
		};

		open();
		act(() => void find('hub-modal-window').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
		await act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
		open();
		click('hub-modal-window');
		await act(async () => {});

		expect(reasons).toEqual([1, 0]);
	});
});
