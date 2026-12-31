import { HubEmitter, type HubStream } from 'react-hub-ui-utils';
import { createPortalResult, guardPortalDismiss } from '../../../projects/portal/src/lib/portal-ref-core';
import type { PortalSession } from './session';
import type { HubPortalUpdatableOptions } from './types';

/**
 * A portal opened with `open()` or `toggle()`.
 *
 * `C` is what the content component gives to its `ref`, and `R` the value the portal closes with.
 */
export class HubPortalRef<C = any, R = any> {
	/** Resolves when the portal is closed and rejects when it is dismissed. */
	readonly result: Promise<R>;

	readonly #closed = new HubEmitter<R>();
	readonly #dismissed = new HubEmitter<any>();
	readonly #hidden = new HubEmitter<void>();
	readonly #shown = new HubEmitter<void>();
	readonly #resolve: (result: R) => void;
	readonly #reject: (reason?: any) => void;
	#session: PortalSession<C> | null;
	#closing = false;
	/** Set by `toggle()`, which has to know when `beforeDismiss` says no. */
	private refused?: () => void;

	/**
	 * @internal Portals are created by the stack.
	 */
	constructor(
		session: PortalSession<C>,
		private readonly beforeDismiss?: () => boolean | Promise<boolean>
	) {
		const outcome = createPortalResult<R>();
		this.result = outcome.result;
		this.#resolve = outcome.resolve;
		this.#reject = outcome.reject;
		this.#session = session;
		session.onDismiss = (reason) => this.dismiss(reason);
		/* With nothing left to paint it, as when its `HubOutletProvider` unmounts, the portal is over. */
		session.onAbandoned = () => {
			if (!this.#closing) {
				this.#dismissed.next(undefined);
				this.#reject();
			}
			this.#remove();
		};
		session.onShown = () => {
			this.#shown.next();
			this.#shown.complete();
		};
		session.activePortal.close = (result) => this.close(result);
		session.activePortal.dismiss = (reason) => this.dismiss(reason);
		session.activePortal.update = (options) => this.update(options);
	}

	/** Updates options of the open portal. */
	update(options: HubPortalUpdatableOptions): void {
		this.#session?.update(options);
	}

	/**
	 * What the content component gives to its `ref`. It is there once React has painted the content,
	 * and `undefined` when the content is not a component or the portal has closed.
	 */
	get componentInstance(): C | void {
		return this.#session?.instance;
	}

	/** Gives the value passed to `close()`. */
	get closed(): HubStream<R> {
		return this.#closed.asStream();
	}

	/** Gives the reason passed to `dismiss()`. */
	get dismissed(): HubStream<any> {
		return this.#dismissed.asStream();
	}

	/** Tells when the window has left the page. */
	get hidden(): HubStream<void> {
		return this.#hidden.asStream();
	}

	/** Tells when the window has finished appearing. It says nothing if the portal closes before. */
	get shown(): HubStream<void> {
		return this.#shown.asStream();
	}

	/** Closes the portal, which resolves {@link result}. */
	close(result?: R): void {
		if (!this.#session || this.#closing) return;
		this.#closed.next(result as R);
		this.#resolve(result as R);
		this.#remove();
	}

	/** Dismisses the portal, which rejects {@link result}, unless `beforeDismiss` says no. */
	dismiss(reason?: any): void {
		if (!this.#session || this.#closing) return;
		guardPortalDismiss(
			this.beforeDismiss,
			() => {
				// An asynchronous `beforeDismiss` may answer when the portal is already on its way out.
				if (!this.#closing) this.discard(reason);
			},
			() => this.refused?.()
		);
	}

	/** Rejects the result and takes the window away, if it ever reached the page. */
	private discard(reason: unknown): void {
		this.#dismissed.next(reason);
		this.#reject(reason);
		this.#remove();
	}

	#remove(): void {
		this.#closing = true;
		this.#session?.hide(() => {
			this.#session = null;
			this.#hidden.next();
			this.#hidden.complete();
			this.#closed.complete();
			this.#dismissed.complete();
		});
	}
}
