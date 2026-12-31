import { createHubScrollBar, HubEmitter, hubFocusTrap, type HubOutlet, type HubStream } from 'react-hub-ui-utils';
import { ModalBackStack } from '../../../projects/modal/src/lib/modal-back-core';
import { ModalDismissReasons } from '../../../projects/modal/src/lib/modal-dismiss-reasons';
import { ModalStackCore } from '../../../projects/modal/src/lib/modal-stack-core';
import { watchNavigation } from './navigation';
import { HubModalRef } from './ref';
import { ModalSession } from './session';
import type { HubModalContent, HubModalOptions } from './types';

/**
 * The open modals of an application, with what they lock in the page. Options are taken as given;
 * the service is what adds the defaults.
 */
export class ModalStack {
	readonly #activeInstances = new HubEmitter<HubModalRef[]>();
	readonly #core = new ModalStackCore<HubModalRef>(
		{
			document: () => document,
			hideScrollBar: () => createHubScrollBar().hide(),
			trapFocus: (element) => hubFocusTrap(element)
		},
		(refs) => this.#activeInstances.next(refs)
	);
	readonly #closeOnNavigation = new WeakSet<HubModalRef>();
	#stopWatching: (() => void) | null = null;
	#back: ModalBackStack<HubModalRef> | null = null;

	/** Gives the open modals every time one opens or leaves. */
	get activeInstances(): HubStream<HubModalRef[]> {
		return this.#activeInstances.asStream();
	}

	/** Opens a modal on top of the ones already open. */
	open<C, R>(content: HubModalContent<C>, options: HubModalOptions<any>, outlet: HubOutlet): HubModalRef<C, R> {
		const core = this.#core;
		const container = core.containerFor(options.container);
		core.hideScrollBar();
		const session = new ModalSession<C>(content, options, outlet);
		const ref = new HubModalRef<C, R>(session, options.beforeDismiss);
		session.onRemoved = () => core.removeWindow(session.host);
		session.attach(container);
		core.lift(session.host, session.backdrop);
		core.register(ref);
		core.addWindow(session.host);

		if (options.closeOnNavigation !== false) {
			this.#closeOnNavigation.add(ref);
			this.#stopWatching ??= watchNavigation(window, () => this.#dismissOnNavigation());
		}
		if (options.closeOnBack !== false) {
			this.#back ??= new ModalBackStack<HubModalRef>(window);
			this.#back.track(ref);
		}
		const settled = () => {
			if (!core.hasOpenModals()) this.#stopNavigation();
		};
		ref.result.then(settled, settled);
		ref.hidden.subscribe(() => core.releaseWhenEmpty());
		core.lockBody();
		return ref;
	}

	/** Dismisses every open modal with this reason. */
	dismissAll(reason?: any): void {
		this.#core.dismissAll(reason);
	}

	/** Whether any modal is open. */
	hasOpenModals(): boolean {
		return this.#core.hasOpenModals();
	}

	/** Removes what the stack listens to in the page. */
	destroy(): void {
		this.#stopNavigation();
		this.#back?.destroy();
		this.#back = null;
	}

	#stopNavigation(): void {
		this.#stopWatching?.();
		this.#stopWatching = null;
	}

	#dismissOnNavigation(): void {
		/* Taken now: a modal opened on the new screen has to stay. */
		const left = this.#core.refs.filter((ref) => this.#closeOnNavigation.has(ref));
		/* Later, because a router may move while React inserts styles, when nothing can be updated. */
		queueMicrotask(() => left.forEach((ref) => ref.dismiss(ModalDismissReasons.NAVIGATION)));
	}
}

/** The stack of the application. */
export const commonModalStack = /* @__PURE__ */ new ModalStack();
