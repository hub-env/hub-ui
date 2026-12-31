import { HubEmitter, type HubStream } from 'react-hub-ui-utils';
import { createModalResult, guardModalDismiss } from '../../../projects/modal/src/lib/modal-ref-core';
import type { ModalSession } from './session';
import type { HubModalUpdatableOptions } from './types';

/**
 * A modal opened with `open()`.
 *
 * `C` is what the content component gives to its `ref`, and `R` the value the modal closes with.
 */
export class HubModalRef<C = any, R = any> {
	/** Resolves when the modal is closed and rejects when it is dismissed. */
	readonly result: Promise<R>;

	readonly #events = {
		closed: new HubEmitter<R>(),
		dismissed: new HubEmitter<any>(),
		hidden: new HubEmitter<void>(),
		shown: new HubEmitter<void>()
	};
	readonly #outcome = createModalResult<R>();
	#session: ModalSession<C> | null;
	/** Set once the modal starts to leave; it can only leave once. */
	#closing = false;

	/**
	 * @internal Modals are created by the stack.
	 */
	constructor(
		session: ModalSession<C>,
		private readonly beforeDismiss?: () => boolean | Promise<boolean>
	) {
		this.result = this.#outcome.result;
		this.#session = session;
		session.onDismiss = (reason) => this.dismiss(reason);
		/* With nothing left to paint it, as when its `HubOutletProvider` unmounts, the modal is over. */
		session.onAbandoned = () => this.#settleDismissed(undefined);
		session.onShown = () => {
			this.#events.shown.next();
			this.#events.shown.complete();
		};
		session.activeModal.close = (result) => this.close(result);
		session.activeModal.dismiss = (reason) => this.dismiss(reason);
		session.activeModal.update = (options) => this.update(options);
	}

	/** Updates options of the open modal. */
	update(options: HubModalUpdatableOptions): void {
		this.#session?.update(options);
	}

	/**
	 * What the content component gives to its `ref`. It is there once React has painted the content,
	 * and `undefined` when the content is not a component or the modal has closed.
	 */
	get componentInstance(): C | void {
		return this.#session?.instance;
	}

	/** Gives the value passed to `close()`. */
	get closed(): HubStream<R> {
		return this.#events.closed.asStream();
	}

	/** Gives the reason passed to `dismiss()`. */
	get dismissed(): HubStream<any> {
		return this.#events.dismissed.asStream();
	}

	/** Tells when the window and the backdrop have left the page. */
	get hidden(): HubStream<void> {
		return this.#events.hidden.asStream();
	}

	/** Tells when the window has finished appearing. It says nothing if the modal closes before. */
	get shown(): HubStream<void> {
		return this.#events.shown.asStream();
	}

	/** Closes the modal, which resolves {@link result}. */
	close(result?: R): void {
		if (!this.#session || this.#closing) return;
		this.#events.closed.next(result as R);
		this.#outcome.resolve(result as R);
		this.#remove();
	}

	/** Dismisses the modal, which rejects {@link result}, unless `beforeDismiss` says no. */
	dismiss(reason?: any): void {
		if (!this.#session || this.#closing) return;
		guardModalDismiss(this.beforeDismiss, () => {
			/* An asynchronous `beforeDismiss` can answer after the modal has started to leave. */
			if (!this.#closing) this.#settleDismissed(reason);
		});
	}

	#settleDismissed(reason: unknown): void {
		this.#events.dismissed.next(reason);
		this.#outcome.reject(reason);
		this.#remove();
	}

	#remove(): void {
		this.#closing = true;
		this.#session?.hide(() => {
			const { closed, dismissed, hidden } = this.#events;
			this.#session = null;
			hidden.next();
			[hidden, closed, dismissed].forEach((stream) => stream.complete());
		});
	}
}
