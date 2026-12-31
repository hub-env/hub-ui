import { hubRunTransition, type HubOutlet, type HubOutletEntry } from 'react-hub-ui-utils';
import { createElement, isValidElement, Suspense, version, type ReactNode } from 'react';
import { MODAL_BACKDROP_OPTIONS, MODAL_WINDOW_OPTIONS } from '../../../projects/modal/src/lib/modal-ref-core';
import { restoreModalFocus } from '../../../projects/modal/src/lib/modal-window-core';
import { HUB_MODAL_DATA, HubActiveModal, HubActiveModalContext } from './active-modal';
import type { HubModalContent, HubModalContext, HubModalOptions, HubModalUpdatableOptions } from './types';
import { dressModalWindow, ModalWindow, revealModalElement, type ModalWindowHandle } from './window';

/** What `forwardRef`, `memo` and `lazy` give, which are objects and not functions. */
const WRAPPED = ['react.forward_ref', 'react.memo', 'react.lazy'].map((name) => Symbol.for(name));
const MEMO = Symbol.for('react.memo');

/** Keeps the classes of a backdrop in step with its options. `show` belongs to the transition. */
export function dressModalBackdrop(element: HTMLElement, options: HubModalOptions<any>, previous = ''): string {
	const words = (text = '') => text.split(' ').filter(Boolean);
	const animation = options.animation ?? true;
	element.classList.remove(...words(previous));
	element.classList.add('hub-modal__backdrop', ...words(options.backdropClass));
	element.classList.toggle('fade', animation);
	if (!animation) element.classList.add('show');
	return options.backdropClass ?? '';
}

/**
 * The life of one modal on the page: its window and backdrop elements, what is painted in the
 * window and the way both leave.
 */
export class ModalSession<C = any> {
	/** Root element of the window. It exists before it is appended to its container. */
	readonly host: HTMLElement = document.createElement('hub-modal-window');
	/** Element of the backdrop, unless the modal has none. */
	readonly backdrop: HTMLElement | undefined;
	/** The modal as the content sees it. */
	readonly activeModal: HubActiveModal<any>;
	/** What the content component gives to its `ref`. */
	instance: C | undefined;
	/** Dismisses the modal from inside the window. */
	onDismiss: (reason: unknown) => void = () => undefined;
	/** Called when React stops painting the window for good without the modal having closed. */
	onAbandoned: () => void = () => undefined;
	/** Called when the window has finished appearing. */
	onShown: () => void = () => undefined;
	/** Called when the window leaves the page. */
	onRemoved: () => void = () => undefined;

	#options: HubModalOptions<any>;
	#entry: HubOutletEntry | null = null;
	#window: ModalWindowHandle | null = null;
	#returnFocus: Element | null = null;
	#windowClasses = '';
	#backdropClass = '';
	#gone = false;

	/**
	 * @param content - What the modal shows.
	 * @param options - Options of the modal, defaults included.
	 * @param outlet - Where React paints it.
	 */
	constructor(
		private readonly content: HubModalContent<C>,
		options: HubModalOptions<any>,
		private readonly outlet: HubOutlet
	) {
		this.#options = { ...options };
		this.activeModal = new HubActiveModal(options.data ?? null);
		if (options.backdrop !== false) this.backdrop = document.createElement('hub-modal-backdrop');
	}

	/** Appends the backdrop and the window to a container and paints the content. */
	attach(container: Element): void {
		this.#returnFocus = document.activeElement;
		this.#dress();
		if (this.backdrop) container.appendChild(this.backdrop);
		container.appendChild(this.host);
		this.#entry = this.outlet.open(this.#paint(), this.host);
	}

	/** Changes the options of the open modal; the ones left out stay as they were. */
	update(options: HubModalUpdatableOptions): void {
		const changes = options as Record<string, unknown>;
		const next = this.#options as Record<string, unknown>;
		for (const name of [...MODAL_WINDOW_OPTIONS, ...MODAL_BACKDROP_OPTIONS])
			if (changes[name] !== undefined && changes[name] !== null) next[name] = changes[name];
		this.#dress();
		this.#entry?.update(this.#paint());
	}

	/** Runs the closing transitions, gives the focus back, removes both elements and calls `done`. */
	hide(done: () => void): void {
		const settings = { animation: this.#options.animation ?? true, runningTransition: 'stop' } as const;
		const fade = (element: HTMLElement) => element.classList.remove('show');
		let pending = this.backdrop ? 2 : 1;
		const left = () => {
			if (!--pending) done();
		};
		const remove = () => {
			this.host.remove();
			this.#gone = true;
			this.#entry?.close();
			this.instance = undefined;
			this.#entry = null;
			this.onRemoved();
			left();
		};
		/* A window closed before React painted it has no transition to wait for. */
		const handle = this.#window;
		if (handle) {
			let fading = 2;
			const faded = () => {
				if (!--fading) remove();
			};
			const window = hubRunTransition(this.host, fade, settings);
			const dialog = hubRunTransition(handle.dialog, () => undefined, settings);
			handle.release();
			window.subscribe(faded);
			dialog.subscribe(faded);
		} else remove();
		restoreModalFocus(document.body, this.#returnFocus);
		this.#returnFocus = null;

		const { backdrop } = this;
		if (backdrop)
			hubRunTransition(backdrop, fade, settings).subscribe(() => {
				backdrop.remove();
				left();
			});
	}

	#dress(): void {
		this.#windowClasses = dressModalWindow(this.host, this.#options, this.#windowClasses);
		if (this.backdrop) this.#backdropClass = dressModalBackdrop(this.backdrop, this.#options, this.#backdropClass);
	}

	readonly #onWindow = (handle: ModalWindowHandle | null): void => {
		this.#window = handle;
	};

	readonly #onLeft = (): void => {
		if (!this.#gone) this.onAbandoned();
	};

	readonly #onInstance = (instance: C | null): void => {
		this.instance = instance ?? undefined;
	};

	readonly #onMounted = (): void => {
		if (!this.backdrop) return;
		const animation = this.#options.animation ?? true;
		hubRunTransition(this.backdrop, revealModalElement, { animation, runningTransition: 'continue' });
	};

	#renderContent(): ReactNode {
		const content = this.content as any;
		const wrapped = !isValidElement(content) && WRAPPED.includes(content?.$$typeof);
		if (typeof content !== 'function' && !wrapped) return content || null;
		const { activeModal } = this;
		const props: HubModalContext<any> & { ref?: unknown } = {
			activeModal,
			close: (result) => activeModal.close(result),
			dismiss: (reason) => activeModal.dismiss(reason)
		};
		/* React 18 warns when a `ref` is given to a function component, also through `memo`. */
		let target = content;
		while (target.$$typeof === MEMO) target = target.type;
		if (typeof target !== 'function' || target.prototype?.isReactComponent || parseInt(version, 10) >= 19)
			props.ref = this.#onInstance;
		return createElement(content, props);
	}

	#paint(): ReactNode {
		return (
			<HubActiveModalContext.Provider value={this.activeModal}>
				<HUB_MODAL_DATA.Provider value={this.activeModal.data}>
					{/*
					 * A content that suspends, such as a lazy one, waits here: the window is arranged once it
					 * is there, and nothing above the modals is replaced by its fallback.
					 */}
					<Suspense fallback={null}>
						<ModalWindow
							ref={this.#onWindow}
							onLeft={this.#onLeft}
							options={this.#options}
							host={this.host}
							text={typeof this.content === 'string'}
							modal={this.activeModal}
							onDismiss={(reason) => this.onDismiss(reason)}
							onMounted={this.#onMounted}
							onShown={() => this.onShown()}
						>
							{this.#renderContent()}
						</ModalWindow>
					</Suspense>
				</HUB_MODAL_DATA.Provider>
			</HubActiveModalContext.Provider>
		);
	}
}
