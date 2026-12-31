import { createElement, type ComponentType, type ReactNode, type RefAttributes } from 'react';
import { hubOutlet, type HubOutlet, type HubOutletEntry } from './outlet';
import { HubEmitter, hubStreamOf, type HubStream } from './stream';
import { hubRunTransition } from './transitions';

/** The window a {@link PopupService} has open. */
export interface HubPopupWindow<Props> {
	/** Root element of the window, or `null` until React has painted it. */
	readonly element: HTMLElement | null;
	/** Changes some props of the window and keeps the rest. */
	setProps(props: Partial<Props>): void;
}

/** Where a popup is painted. */
export interface PopupServiceOptions {
	/** Element the window is added to; the body by default. */
	container?: HTMLElement;
	/** Outlet that paints it. The last one of the page by default. */
	outlet?: HubOutlet;
}

/**
 * Opens and closes a window component, one at a time, with the transition of its `show` class.
 *
 * @typeParam Props Props of the window. It has to pass its `ref` to its root element.
 */
export class PopupService<Props extends object = object> {
	#entry: HubOutletEntry | null = null;
	#element: HTMLElement | null = null;
	#props: Partial<Props> = {};
	#content: ReactNode;
	#whenPainted: Array<(element: HTMLElement) => void> = [];
	readonly #windowRef: HubPopupWindow<Props>;

	/**
	 * @param window Component of the window. The content arrives as its children.
	 * @param options Where to paint it.
	 */
	constructor(
		private readonly window: ComponentType<Props & { children?: ReactNode } & RefAttributes<HTMLElement>>,
		private readonly options: PopupServiceOptions = {}
	) {
		const element = () => this.#element;
		this.#windowRef = {
			get element() {
				return element();
			},
			setProps: (props) => {
				this.#props = { ...this.#props, ...props };
				this.#entry?.update(this.#paint());
			}
		};
	}

	/**
	 * Opens the window, or gives the one already open.
	 *
	 * @param content What it holds, or a function that paints it.
	 * @param context What that function receives.
	 * @param animation Whether to wait for the transition.
	 * @returns The window, and a stream that tells when it has finished appearing.
	 */
	open<Context>(
		content?: ReactNode | ((context: Context) => ReactNode),
		context?: Context,
		animation = false
	): { windowRef: HubPopupWindow<Props>; transition$: HubStream<void> } {
		if (!this.#entry) {
			this.#content = typeof content === 'function' ? content(context as Context) : content;
			this.#entry = (this.options.outlet ?? hubOutlet()).open(this.#paint(), this.options.container ?? document.body);
		}
		const transition = new HubEmitter<void>();
		const show = (element: HTMLElement) =>
			hubRunTransition(element, ({ classList }) => classList.add('show'), {
				animation,
				runningTransition: 'continue'
			}).subscribe(
				() => transition.next(),
				() => transition.complete()
			);
		if (this.#element) show(this.#element);
		else this.#whenPainted.push(show);
		return { windowRef: this.#windowRef, transition$: transition.asStream() };
	}

	/**
	 * Closes the window.
	 *
	 * @param animation Whether to wait for the transition before removing it.
	 * @returns A stream that tells when it is gone.
	 */
	close(animation = false): HubStream<void> {
		const element = this.#element;
		if (!this.#entry || !element) {
			this.#remove();
			return hubStreamOf(undefined);
		}
		const closed = new HubEmitter<void>();
		let gone = false;
		hubRunTransition(element, ({ classList }) => classList.remove('show'), {
			animation,
			runningTransition: 'stop'
		}).subscribe(
			() => {
				this.#remove();
				gone = true;
				closed.next();
			},
			() => closed.complete()
		);
		return gone ? hubStreamOf(undefined) : closed.asStream();
	}

	#paint(): ReactNode {
		return createElement(
			this.window,
			{ ...(this.#props as Props), ref: this.#onElement } as Props & RefAttributes<HTMLElement>,
			this.#content
		);
	}

	readonly #onElement = (element: HTMLElement | null): void => {
		this.#element = element;
		if (element) this.#whenPainted.splice(0).forEach((work) => work(element));
	};

	#remove(): void {
		this.#entry?.close();
		this.#entry = null;
		/* React lets go of the element later, and a window opened right away must not take it for its own. */
		this.#element = null;
		this.#whenPainted = [];
	}
}
