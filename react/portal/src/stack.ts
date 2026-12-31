import { useMemo } from 'react';
import {
	createHubScrollBar,
	HubEmitter,
	hubFocusTrap,
	hubOutlet,
	useHubOutlet,
	type HubOutlet,
	type HubStream
} from 'react-hub-ui-utils';
import { PortalStackCore } from '../../../projects/portal/src/lib/portal-stack-core';
import { HubPortalRef } from './ref';
import { PortalSession } from './session';
import type { HubPortalContent, HubPortalOptions } from './types';

/** The methods of the portal stack. */
export interface HubPortalStackApi {
	/** Opens a portal on top of the ones already open. */
	open<C = any, R = any>(content: HubPortalContent<C>, options?: HubPortalOptions): HubPortalRef<C, R>;
	/** Dismisses the open portals and shows this one once they are gone. */
	toggle<C = any, R = any>(content: HubPortalContent<C>, options?: HubPortalOptions): HubPortalRef<C, R>;
	/** Gives the open portals every time one opens or leaves. */
	readonly activeInstances: HubStream<HubPortalRef[]>;
	/** Dismisses every open portal with this reason. */
	dismissAll(reason?: any): void;
	/** Whether any portal is open. */
	hasOpenPortals(): boolean;
}

/**
 * The open portals of an application, with what they lock in the page. Options are taken as given;
 * `HubPortal` is the one that adds the defaults.
 */
export class HubPortalStack {
	readonly #activeInstances = new HubEmitter<HubPortalRef[]>();
	readonly #core = new PortalStackCore<HubPortalRef>(
		{
			document: () => document,
			hideScrollBar: () => createHubScrollBar().hide(),
			trapFocus: (element) => hubFocusTrap(element)
		},
		/* A new list each time: state that is handed the same array again does not repaint. */
		(refs) => this.#activeInstances.next([...refs])
	);

	/** Gives the open portals every time one opens or leaves. */
	get activeInstances(): HubStream<HubPortalRef[]> {
		return this.#activeInstances.asStream();
	}

	/** Opens a portal on top of the ones already open. */
	open<C = any, R = any>(
		content: HubPortalContent<C>,
		options: HubPortalOptions = {},
		outlet: HubOutlet = hubOutlet()
	): HubPortalRef<C, R> {
		const { ref, show } = this.#prepare<C, R>(content, options, outlet);
		show();
		return ref;
	}

	/** Dismisses the open portals and shows this one once they are gone. */
	toggle<C = any, R = any>(
		content: HubPortalContent<C>,
		options: HubPortalOptions = {},
		outlet: HubOutlet = hubOutlet()
	): HubPortalRef<C, R> {
		const { ref, show } = this.#prepare<C, R>(content, options, outlet);
		this.#core.replaceAll(
			(portal, hidden, refused) => {
				/* On completion, which also answers for a portal that has just closed without animation. */
				portal.hidden.subscribe(undefined, hidden);
				portal['refused'] = refused;
			},
			show,
			() => ref['discard']('toggle')
		);
		return ref;
	}

	/** Dismisses every open portal with this reason. */
	dismissAll(reason?: any): void {
		this.#core.dismissAll(reason);
	}

	/** Whether any portal is open. */
	hasOpenPortals(): boolean {
		return this.#core.hasOpenPortals();
	}

	#prepare<C, R>(content: HubPortalContent<C>, options: HubPortalOptions, outlet: HubOutlet) {
		const container = this.#core.containerFor(options.container);
		this.#core.hideScrollBar();
		const session = new PortalSession<C>(content, options, outlet);
		const ref = new HubPortalRef<C, R>(session, options.beforeDismiss);
		ref.hidden.subscribe(() => this.#core.releaseWhenEmpty());
		const show = () => {
			if (!session.attach(container, () => this.#core.removeWindow(session.host))) return;
			this.#core.register(ref);
			this.#core.addWindow(session.host);
			this.#core.lockBody();
		};
		return { ref, show };
	}
}

/** Creates a stack of its own, apart from the one of the application. */
export const createHubPortalStack = (): HubPortalStack => new HubPortalStack();

/** The stack of the application. */
export const commonPortalStack = /* @__PURE__ */ createHubPortalStack();

/** A stack whose portals are painted by the outlet asked for, when there is one. */
export function portalStackApi(stack: HubPortalStack, outlet?: () => HubOutlet): HubPortalStackApi {
	return {
		open: (content, options) => stack.open(content, options, outlet?.()),
		toggle: (content, options) => stack.toggle(content, options, outlet?.()),
		get activeInstances() {
			return stack.activeInstances;
		},
		dismissAll: (reason) => stack.dismissAll(reason),
		hasOpenPortals: () => stack.hasOpenPortals()
	};
}

/** The stack of the application, whose portals read the contexts of the closest `HubOutletProvider`. */
export function useHubPortalStack(): HubPortalStackApi {
	const outlet = useHubOutlet();
	return useMemo(() => portalStackApi(commonPortalStack, outlet), [outlet]);
}
