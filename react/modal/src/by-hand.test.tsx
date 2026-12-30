import { act, cleanup } from '@testing-library/react';
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { createHubModalConfig } from './config';
import { modalService, type HubModal } from './modal';
import { ModalStack } from './stack';
import { dressModalWindow, ModalWindow } from './window';
import { ModalDismissReasons } from '../../../projects/modal/src/lib/modal-dismiss-reasons';
import { HubModalPlacement } from '../../../projects/modal/src/lib/modal-placement';

let stack: ModalStack;
let modal: HubModal;

beforeEach(() => {
	stack = new ModalStack();
	modal = modalService(createHubModalConfig(), stack);
});

afterEach(async () => {
	await act(async () => stack.dismissAll());
	stack.destroy();
	cleanup();
	document.body.innerHTML = '';
	vi.restoreAllMocks();
	window.history.replaceState(null, '', '/');
});

const reasonOf = (result: Promise<unknown>) => result.then(() => 'closed').catch((dismissal) => dismissal);
const open = (options: Parameters<HubModal['open']>[1] = {}) => {
	let ref!: ReturnType<HubModal['open']>;
	act(() => void (ref = modal.open('Content', { animation: false, ...options })));
	return ref;
};
/** What a router does: it moves with the history and tells nobody. */
const go = (url: string) => act(() => window.history.pushState(null, '', url));

describe('HubModal', () => {
	it('should delegate opening to the stack with merged config options', () => {
		const opened = vi.spyOn(stack, 'open').mockReturnValue({} as never);
		const config = createHubModalConfig({ animation: false, backdrop: 'static' });
		const options = { size: 'lg', windowClass: 'custom-window', placement: HubModalPlacement.End };

		modalService(config, stack).open('Content', options);

		expect(opened).toHaveBeenCalledWith(
			'Content',
			expect.objectContaining({ animation: false, backdrop: 'static', ...options }),
			expect.anything()
		);
		opened.mockRestore();
	});

	it('should delegate dismissAll to the stack', () => {
		const dismissed = vi.spyOn(stack, 'dismissAll');
		modal.dismissAll('cancel');
		expect(dismissed).toHaveBeenCalledWith('cancel');
	});

	it('should delegate hasOpenModals to the stack', () => {
		const asked = vi.spyOn(stack, 'hasOpenModals').mockReturnValue(true);
		expect(modal.hasOpenModals()).toBe(true);
		expect(asked).toHaveBeenCalled();
		asked.mockRestore();
	});
});

describe('hub-modal-dialog', () => {
	describe('content resize observation', () => {
		let notify: () => void;
		const disconnect = vi.fn();
		let OriginalObserver: typeof ResizeObserver;

		beforeEach(() => {
			OriginalObserver = window.ResizeObserver;
			window.ResizeObserver = class {
				constructor(callback: () => void) {
					notify = callback;
				}
				observe() {}
				disconnect = disconnect;
			} as unknown as typeof ResizeObserver;
		});

		afterEach(() => {
			window.ResizeObserver = OriginalObserver;
		});

		it('defers the measurement to the next frame and drops a pending one on destroy', async () => {
			const host = document.body.appendChild(document.createElement('hub-modal-window'));
			dressModalWindow(host, {});
			const root = createRoot(host);
			const nothing = () => undefined;
			const props = { options: {}, host, modal: { close: nothing, dismiss: nothing }, onDismiss: nothing };
			await act(async () => root.render(createElement(ModalWindow, props)));
			const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
			await frame();

			const box = host.querySelector<HTMLElement>('.hub-modal__content')!;
			const measure = vi.spyOn(box, 'getBoundingClientRect');

			notify();
			notify();
			expect(measure).not.toHaveBeenCalled();

			await frame();
			expect(measure).toHaveBeenCalledTimes(1);

			notify();
			act(() => root.unmount());
			await frame();
			expect(measure).toHaveBeenCalledTimes(1);
			expect(disconnect).toHaveBeenCalled();
		});
	});
});

describe('closing on navigation', () => {
	it('dismisses the dialog when the URL changes, saying why', async () => {
		const reason = reasonOf(open().result);

		go('/somewhere-else');

		await expect(reason).resolves.toBe(ModalDismissReasons.NAVIGATION);
	});

	it('ignores a change that only moves the anchor', async () => {
		go('/a-screen');
		const settled = vi.fn();
		open().result.then(settled, settled);

		go('/a-screen#a-section');
		await Promise.resolve();

		expect(settled).not.toHaveBeenCalled();
	});

	it('still dismisses when the path changes under an anchored URL', async () => {
		go('/a-screen#a-section');
		const reason = reasonOf(open().result);

		go('/another-screen#a-section');

		await expect(reason).resolves.toBe(ModalDismissReasons.NAVIGATION);
	});

	it('leaves the dialog alone when the consumer opts out', async () => {
		const settled = vi.fn();
		open({ closeOnNavigation: false }).result.then(settled, settled);

		go('/somewhere-else');
		await Promise.resolve();

		expect(settled).not.toHaveBeenCalled();
	});

	it('closes every dialog in the stack, not only the first', async () => {
		const first = reasonOf(open().result);
		const second = reasonOf(open().result);

		go('/somewhere-else');

		await expect(first).resolves.toBe(ModalDismissReasons.NAVIGATION);
		await expect(second).resolves.toBe(ModalDismissReasons.NAVIGATION);
	});

	it("leaves the application's own URL listeners intact", () => {
		open().result.catch(() => {});

		const heard = vi.fn();
		window.addEventListener('popstate', heard);

		act(() => void window.dispatchEvent(new PopStateEvent('popstate')));

		expect(heard).toHaveBeenCalledTimes(1);
		window.removeEventListener('popstate', heard);
	});
});

describe('closing on navigation, with hash routing', () => {
	const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 50)));

	it('keeps the dialog underneath when the top one closes after a navigation', async () => {
		go('#/home');
		const first = open();
		act(() => first.close());
		await settle();

		go('#/orders');
		const underneath = vi.fn();
		open().result.then(underneath, underneath);
		const top = open();
		act(() => top.close());
		await settle();

		expect(underneath).not.toHaveBeenCalled();
	});

	it('dismisses the dialog on every navigation, not only the first', async () => {
		for (const url of ['#/one', '#/two', '#/three']) {
			const reason = reasonOf(open().result);

			go(url);

			await expect(reason).resolves.toBe(ModalDismissReasons.NAVIGATION);
		}
	});
});
