import type { HubOutlet, HubOutletEntry } from 'react-hub-ui-utils';
import { createElement, isValidElement, Suspense, version, type ReactNode } from 'react';
import { PORTAL_WINDOW_OPTIONS } from '../../../projects/portal/src/lib/portal-window-core';
import { HubActivePortal, HubActivePortalContext } from './active-portal';
import type { HubPortalContent, HubPortalContext, HubPortalOptions, HubPortalUpdatableOptions } from './types';
import { dressPortalWindow, PortalWindow, type PortalWindowHandle } from './window';

const COMPONENT_WRAPPERS = ['react.forward_ref', 'react.memo', 'react.lazy'].map((name) => Symbol.for(name));

/** Whether the content has to be rendered as a component, and not painted as it is. */
const isComponent = (content: any): boolean =>
	typeof content === 'function' || (!isValidElement(content) && COMPONENT_WRAPPERS.includes(content?.$$typeof));

/** React 18 warns when a `ref` is given to a function component, also through `memo`. */
const takesRef = (content: any): boolean =>
	content?.$$typeof === Symbol.for('react.memo')
		? takesRef(content.type)
		: typeof content !== 'function' || Boolean(content.prototype?.isReactComponent) || parseInt(version, 10) >= 19;

/**
 * The life of one portal on the page: its window element, what is painted in it and the way it
 * leaves.
 */
export class PortalSession<C = any> {
	/** Root element of the window. It exists before the window is appended to its container. */
	readonly host: HTMLElement = document.createElement('hub-portal-window');
	/** The portal as the content sees it. */
	readonly activePortal = new HubActivePortal();
	/** What the content component gives to its `ref`. */
	instance: C | undefined;
	/** Dismisses the portal from inside the window. */
	onDismiss: (reason: unknown) => void = () => undefined;
	/** Called when React stops painting the window for good without the portal having closed. */
	onAbandoned: () => void = () => undefined;
	/** Called when the window has finished appearing. */
	onShown: () => void = () => undefined;

	#options: HubPortalOptions;
	#entry: HubOutletEntry | null = null;
	#window: PortalWindowHandle | null = null;
	#mounted = 0;
	#returnFocus: Element | null = null;
	#windowClass = '';
	#removed: () => void = () => undefined;
	#gone = false;
	readonly #content: HubPortalContent<C>;

	/**
	 * @param content - What the portal shows.
	 * @param options - Options of the portal, defaults included.
	 * @param outlet - Where React paints it.
	 */
	constructor(
		content: HubPortalContent<C>,
		options: HubPortalOptions,
		private readonly outlet: HubOutlet
	) {
		this.#content = content;
		this.#options = { ...options };
	}

	/**
	 * Appends the window to its container and paints it.
	 *
	 * @param container - Element the window goes into.
	 * @param removed - Called when the window leaves the page.
	 * @returns `false` when the portal was closed before its turn came, and nothing is added.
	 */
	attach(container: Element, removed: () => void): boolean {
		if (this.#gone) return false;
		this.#removed = removed;
		this.#returnFocus = document.activeElement;
		this.#dress();
		container.appendChild(this.host);
		this.#entry = this.outlet.open(this.#paint(), this.host);
		return true;
	}

	/** Changes the options the window reads; the ones left out stay as they were. */
	update(options: HubPortalUpdatableOptions): void {
		const changes = options as Record<string, unknown>;
		const next = this.#options as Record<string, unknown>;
		for (const name of PORTAL_WINDOW_OPTIONS)
			if (changes[name] !== undefined && changes[name] !== null) next[name] = changes[name];
		if (this.#entry) {
			this.#dress();
			this.#entry.update(this.#paint());
		}
	}

	/** Runs the closing transition, removes the window and calls `done`. */
	hide(done: () => void): void {
		const remove = () => {
			this.#gone = true;
			this.host.remove();
			this.#entry?.close();
			this.#entry = null;
			this.instance = undefined;
			this.#removed();
			this.#removed = () => undefined;
			done();
		};
		/* A window closed before React painted it has no transition to wait for. */
		if (this.#window) this.#window.hide(remove);
		else remove();
	}

	#dress(): void {
		this.#windowClass = dressPortalWindow(this.host, this.#options, this.#windowClass);
	}

	readonly #onWindow = (handle: PortalWindowHandle | null): void => {
		this.#window = handle;
	};

	readonly #onMount = (): (() => void) => {
		this.#mounted++;
		return () => {
			this.#mounted--;
			/* StrictMode unmounts and mounts again at once, so the check waits for that. */
			queueMicrotask(() => {
				if (!this.#mounted && !this.#gone) this.onAbandoned();
			});
		};
	};

	readonly #onInstance = (instance: C | null): void => {
		this.instance = instance ?? undefined;
	};

	#renderContent(): ReactNode {
		const content = this.#content as any;
		if (!isComponent(content)) return content || null;
		const { activePortal } = this;
		const props: HubPortalContext & { ref?: unknown } = {
			activePortal,
			close: (result) => activePortal.close(result),
			dismiss: (reason) => activePortal.dismiss(reason)
		};
		if (takesRef(content)) props.ref = this.#onInstance;
		return createElement(content, props);
	}

	#paint(): ReactNode {
		return (
			<HubActivePortalContext.Provider value={this.activePortal}>
				{/*
				 * A content that suspends, such as a lazy one, waits here: the window is arranged once it is
				 * there, and nothing above the portals is replaced by its fallback.
				 */}
				<Suspense fallback={null}>
					<PortalWindow
						{...this.#options}
						ref={this.#onWindow}
						onMount={this.#onMount}
						host={this.host}
						returnFocus={this.#returnFocus}
						portal={this.activePortal}
						onDismiss={(reason) => this.onDismiss(reason)}
						onShown={() => this.onShown()}
					>
						{this.#renderContent()}
					</PortalWindow>
				</Suspense>
			</HubActivePortalContext.Provider>
		);
	}
}
