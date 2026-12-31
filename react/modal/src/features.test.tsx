import { act, cleanup, render } from '@testing-library/react';
import {
	forwardRef,
	lazy,
	memo,
	StrictMode,
	Suspense,
	useImperativeHandle,
	useInsertionEffect,
	useState,
	type ComponentType
} from 'react';
import { renderToString } from 'react-dom/server';
import { compile, compileString } from 'sass';
import { HubOutletProvider } from 'react-hub-ui-utils';
import { HubModalConfigProvider, type HubModalConfigProviderProps } from './config';
import { useHubModal, type HubModal } from './modal';
import type { HubModalRef } from './ref';
import type { HubModalContext, HubModalOptions } from './types';

let modal: HubModal;
const Service = () => {
	modal = useHubModal();
	return null;
};

const find = (selector: string) => document.querySelector<HTMLElement>(selector);
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve)));
const open = (content: Parameters<HubModal['open']>[0] = 'Text', options: HubModalOptions = {}) => {
	const dismissed = vi.fn();
	let ref!: ReturnType<HubModal['open']>;
	act(() => {
		ref = modal.open(content, { animation: false, ...options });
		ref.result.catch(dismissed);
	});
	return { ref, dismissed };
};

/** A promise that React can wait for, and the way to keep it. */
function later<T>() {
	let resolve!: (value: T) => void;
	const promise = new Promise<T>((done) => (resolve = done));
	return { promise, resolve };
}

afterEach(async () => {
	await act(async () => modal.dismissAll());
	cleanup();
	document.body.innerHTML = '';
	vi.restoreAllMocks();
	window.history.replaceState(null, '', '/');
});

describe('the defaults of a provider', () => {
	const tree = (props: HubModalConfigProviderProps) => (
		<HubModalConfigProvider {...props}>
			<HubOutletProvider>
				<Service />
			</HubOutletProvider>
		</HubModalConfigProvider>
	);

	it('are forgotten when their prop goes away', () => {
		const { rerender } = render(tree({ size: 'xl', keyboard: false }));
		rerender(tree({}));
		open();

		expect(find('.hub-modal__dialog')!.className).toBe('hub-modal__dialog');
	});

	it('stay those of the library for a prop left undefined', async () => {
		render(tree({ dismissSelector: undefined, backdrop: undefined }));
		const { dismissed } = open(() => <button data-dismiss="modal">No</button>);
		act(() => find('[data-dismiss="modal"]')!.click());
		await settle();

		expect(dismissed).toHaveBeenCalled();
	});
});

describe('a modal whose outlet goes away', () => {
	it('is dismissed, under StrictMode too', async () => {
		const tree = (painted: boolean) => (
			<StrictMode>
				{painted && (
					<HubOutletProvider>
						<Service />
					</HubOutletProvider>
				)}
			</StrictMode>
		);
		const { rerender } = render(tree(true));
		const { dismissed } = open();
		await settle();
		expect(dismissed).not.toHaveBeenCalled();

		rerender(tree(false));
		await settle();
		expect(dismissed).toHaveBeenCalled();
		expect(document.body.classList).not.toContain('hub-modal-open');
	});
});

describe('content that is not there yet', () => {
	const app = (
		<Suspense fallback={<p className="whole-page">loading</p>}>
			<HubOutletProvider>
				<Service />
				<main>application</main>
			</HubOutletProvider>
		</Suspense>
	);

	it('is waited for inside the dialog, and takes its place when it arrives', async () => {
		const arrival = later<{ default: ComponentType }>();
		const Late = lazy(() => arrival.promise);
		render(app);
		const { dismissed } = open(Late, { headerSelector: 'h2' });

		expect(find('.whole-page')).toBeNull();
		await act(async () =>
			arrival.resolve({
				default: () => (
					<>
						<h2>
							<span>Title</span>
						</h2>
						<button>Body</button>
					</>
				)
			})
		);
		await settle();

		expect(find('.hub-modal__heading')!.textContent).toBe('Title');
		expect(find('hub-modal-window')!.classList).toContain('show');
		expect(dismissed).not.toHaveBeenCalled();
	});

	it('leaves the modal open while the whole page suspends', async () => {
		const arrival = later<void>();
		let waiting = true;
		let suspend!: () => void;
		function Page() {
			const [asked, setAsked] = useState(false);
			suspend = () => setAsked(true);
			if (asked && waiting) throw arrival.promise;
			return null;
		}
		render(
			<Suspense fallback="loading">
				<HubOutletProvider>
					<Service />
					<Page />
				</HubOutletProvider>
			</Suspense>
		);
		const { dismissed } = open();
		await act(async () => suspend());
		await settle();
		expect(dismissed).not.toHaveBeenCalled();

		waiting = false;
		await act(async () => arrival.resolve());
		await settle();
		expect(find('.hub-modal__body')!.textContent).toBe('Text');
		expect(dismissed).not.toHaveBeenCalled();
	});
});

describe('content wrapped in memo', () => {
	it('opens without warnings', () => {
		const errors = vi.spyOn(console, 'error');
		render(
			<HubOutletProvider>
				<Service />
			</HubOutletProvider>
		);
		open(memo(() => <p>Memo</p>));

		expect(find('.hub-modal__body')!.textContent).toBe('Memo');
		expect(errors).not.toHaveBeenCalled();
	});
});

describe('a router that moves while React inserts styles, as that of Next does', () => {
	it('dismisses the modal without warnings', async () => {
		const errors = vi.spyOn(console, 'error');
		let go!: () => void;
		function Router() {
			const [url, setUrl] = useState('/');
			go = () => setUrl('/next');
			useInsertionEffect(() => {
				if (url !== '/') window.history.pushState(null, '', url);
			}, [url]);
			return null;
		}
		render(
			<HubOutletProvider>
				<Service />
				<Router />
			</HubOutletProvider>
		);
		const { dismissed } = open();
		await act(async () => go());
		await settle();

		expect(dismissed).toHaveBeenCalledWith(2);
		expect(errors).not.toHaveBeenCalled();
	});
});

describe('content with a React `autoFocus`', () => {
	it('keeps the focus after its part moves to the footer', () => {
		render(
			<HubOutletProvider>
				<Service />
			</HubOutletProvider>
		);
		open(
			<>
				<input />
				<div data-footer>
					<button>Cancel</button>
					<button autoFocus>Delete</button>
				</div>
			</>,
			{ footerSelector: '[data-footer]' }
		);

		expect(find('.hub-modal__footer')!.textContent).toBe('CancelDelete');
		expect(document.activeElement!.textContent).toBe('Delete');
	});
});

describe('a modal and the rest of the page', () => {
	const app = (
		<HubOutletProvider>
			<Service />
		</HubOutletProvider>
	);

	it('gives the content its ref, and takes new options while open', () => {
		render(app);
		const { ref } = open('Text', { ariaLabelledBy: 'title' });
		act(() => ref.update({ size: 'lg', variant: 'danger', ariaDescribedBy: 'body', backdropClass: 'dim' }));

		const window = find('hub-modal-window')!;
		expect(window.getAttribute('aria-labelledby')).toBe('title');
		expect(window.getAttribute('aria-describedby')).toBe('body');
		expect(window.classList).toContain('hub-modal--danger');
		expect(find('.hub-modal__dialog')!.classList).toContain('hub-modal__dialog--lg');
		expect(find('hub-modal-backdrop')!.classList).toContain('dim');
	});

	it('renders on the server with a provider of defaults', () => {
		expect(
			renderToString(
				<HubModalConfigProvider size="lg">
					<HubOutletProvider>
						<Service />
						<main>application</main>
					</HubOutletProvider>
				</HubModalConfigProvider>
			)
		).toContain('application');
	});
});

describe('hub-modal-theme mixin', () => {
	it('writes only the tokens it is given', () => {
		const { css } = compileString("@use 'modal-theme' as *; .branded { @include hub-modal-theme($accent: red); }", {
			loadPaths: ['projects/modal/src/lib/styles/mixins']
		});
		expect(css.replace(/\s+/g, ' ')).toBe('.branded { --hub-modal-accent: red; }');
	});
});

describe('what open() and its ref do', () => {
	const mount = () =>
		render(
			<HubOutletProvider>
				<Service />
			</HubOutletProvider>
		);

	it('opens a component or a function, and closes with a result its promise and streams give', async () => {
		mount();
		const heard: unknown[] = [];
		let finish!: (result: string) => void;
		const Body = forwardRef<string, HubModalContext<{ name: string }>>(function Body({ activeModal, close }, ref) {
			useImperativeHandle(ref, () => 'instance');
			finish = close;
			return <p>{activeModal.data.name}</p>;
		});
		let ref!: HubModalRef;
		act(() => void (ref = modal.open(Body, { animation: false, data: { name: 'Ada' } })));
		ref.closed.subscribe((value) => heard.push(['closed', value]));
		ref.hidden.subscribe(() => heard.push(['hidden']));

		expect(find('.hub-modal__body')!.textContent).toBe('Ada');
		expect(ref.componentInstance).toBe('instance');

		act(() => finish('saved'));
		await expect(ref.result).resolves.toBe('saved');
		await settle();
		expect(heard).toEqual([['closed', 'saved'], ['hidden']]);
	});

	it('says when it has appeared, and why it was dismissed', async () => {
		mount();
		const heard: unknown[] = [];
		const { ref } = open(({ dismiss }) => <button onClick={() => dismiss('no')}>No</button>);
		ref.shown.subscribe(() => heard.push('shown'));
		ref.dismissed.subscribe((reason) => heard.push(reason));
		await settle();
		act(() => find('.hub-modal__body button')!.click());
		await settle();

		expect(heard).toContain('no');
	});

	it('asks beforeDismiss, and leaves Escape and the backdrop out when told', async () => {
		mount();
		const kept = open('Text', { beforeDismiss: () => false });
		act(() => kept.ref.dismiss('no'));
		await settle();
		expect(kept.dismissed).not.toHaveBeenCalled();
		act(() => kept.ref.close());

		const bare = open('Text', { keyboard: false, backdrop: false });
		expect(find('hub-modal-backdrop')).toBeNull();
		act(() => void find('hub-modal-window')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
		act(() => find('hub-modal-window')!.click());
		await act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
		expect(bare.dismissed).not.toHaveBeenCalled();
	});

	it('goes into its container, stacks, and leaves with dismissAll', async () => {
		mount();
		const container = document.body.appendChild(document.createElement('section'));
		const first = open(<button>first</button>, { container, size: 'huge', centered: true });
		const second = open(<button>second</button>);

		expect(container.querySelector('.hub-modal__dialog--huge.hub-modal__dialog--centered')).not.toBeNull();
		expect(document.activeElement!.textContent).toBe('second');
		expect(container.getAttribute('aria-hidden')).toBe('true');
		expect(modal.hasOpenModals()).toBe(true);

		await act(async () => modal.dismissAll('all'));
		await settle();
		expect(first.dismissed).toHaveBeenCalledWith('all');
		expect(second.dismissed).toHaveBeenCalledWith('all');
		expect(modal.hasOpenModals()).toBe(false);
	});
});

describe('the stylesheet of the modal', () => {
	const css = compile('projects/modal/src/lib/modal.scss').css.replace(/\s+/g, ' ');

	it('lays the heading out from its tokens', () => {
		for (const token of ['heading-direction', 'heading-align-items', 'heading-gap', 'header-align-items'])
			expect(css).toContain(`var(--hub-modal-${token}`);
	});

	it('derives the accent roles on the dialog element, with the top bar off', () => {
		const dialog = css.slice(css.indexOf(':where(.hub-modal) {'));
		for (const role of ['emphasis', 'subtle', 'on', 'border']) expect(dialog).toContain(`--hub-modal-accent-${role}: `);
		expect(dialog).toContain('--hub-modal-accent-bar-width: 0;');
		expect(css).toContain('height: var(--hub-modal-accent-bar-width, 0)');
	});
});
