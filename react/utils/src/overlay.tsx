import { useMemo, type ReactNode } from 'react';
import { OverlayEngine, type OverlayEngineConfig } from '../../../projects/utils/src/lib/overlay/overlay-engine';
import { OverlayPositionEngine } from '../../../projects/utils/src/lib/overlay/overlay-position-engine';
import { useHubLayoutEffect } from './hooks';
import { hubOutlet, useHubOutlet, type HubOutlet, type HubOutletEntry } from './outlet';

/**
 * Positions an overlay container relative to an origin element.
 * The first configured position that fits within the viewport is applied.
 */
export class OverlayPosition extends OverlayPositionEngine {}

/** Configuration options for creating an overlay instance. */
export interface OverlayConfig extends OverlayEngineConfig {
	/** Position strategy used to place the overlay container. */
	positionStrategy?: OverlayPosition;
}

/** Where an overlay lives, for the cases in which it is not the page the code runs in. */
export interface OverlayRefOptions {
	/** Document to build into, such as the one of an iframe. The global one by default. */
	document?: Document;
	/** Outlet that paints the content. The last one of the page by default. */
	outlet?: HubOutlet;
}

/** Tells the overlay when its content is on the page, which is when it has a size to be placed by. */
function OverlayContent({ children, onPainted }: { children: ReactNode; onPainted: () => void }) {
	useHubLayoutEffect(onPainted);
	return <>{children}</>;
}

/**
 * Manages a single overlay: a container and an optional backdrop on the page, with React content in
 * the container.
 */
export class OverlayRef {
	readonly #engine: OverlayEngine;
	#entry: HubOutletEntry | null = null;

	constructor(
		private readonly config: OverlayConfig = {},
		private readonly options: OverlayRefOptions = {}
	) {
		this.#engine = new OverlayEngine(config, { document: () => options.document ?? document });
	}

	/**
	 * Opens the overlay, or changes its content and places it again when it is already open.
	 *
	 * @param content What to paint. Leave it out to paint in {@link container} with a portal of yours.
	 * @returns The container of the content.
	 */
	attach(content?: ReactNode): HTMLElement {
		const container = this.#engine.attach(() => null);
		if (content !== undefined) {
			const painted = <OverlayContent onPainted={() => this.updatePosition()}>{content}</OverlayContent>;
			if (this.#entry) this.#entry.update(painted);
			else this.#entry = (this.options.outlet ?? hubOutlet()).open(painted, container);
		}
		return container;
	}

	/** The element that holds the content, or `null` before the first `attach()` and after `dispose()`. */
	get container(): HTMLElement | null {
		return this.#engine.container;
	}

	/** The configuration this overlay was created with. */
	getConfig(): OverlayConfig {
		return this.config;
	}

	/** Takes the content out of the overlay without disposing it. */
	detach(): void {
		this.#entry?.close();
		this.#entry = null;
		this.#engine.detach();
	}

	/**
	 * Registers a handler for keys pressed while this overlay is the topmost open one.
	 *
	 * An overlay opened from a click leaves the focus where it was, so its content never hears
	 * Escape by itself.
	 *
	 * @param callback Invoked with each keydown; decide there what to act on.
	 */
	onKeydown(callback: (event: KeyboardEvent) => void): void {
		this.#engine.onKeydown(callback);
	}

	/** Closes the overlay and removes everything it put on the page. */
	dispose(): void {
		this.detach();
		this.#engine.dispose();
	}

	/** Whether the overlay is open. */
	hasAttached(): boolean {
		return this.#engine.hasAttached();
	}

	/**
	 * Registers a callback for backdrop clicks.
	 * The last registered callback replaces any previous one.
	 */
	onBackdropClick(callback: () => void): void {
		this.#engine.onBackdropClick(callback);
	}

	/** Places the overlay again. It does so by itself on scroll, on resize and when its origin moves. */
	updatePosition(): void {
		this.#engine.updatePosition();
	}
}

/** Creates overlays and their position strategies. */
export interface HubOverlay {
	/** Creates an overlay, still closed. Dispose it when it is no longer needed. */
	create(config?: OverlayConfig): OverlayRef;
	/** Creates a position strategy that hangs an overlay from an element. */
	position(): OverlayPosition;
}

const overlayWith = (outlet?: () => HubOutlet): HubOverlay => ({
	create: (config = {}) => new OverlayRef(config, { outlet: outlet?.() }),
	position: () => new OverlayPosition()
});

/** Creates overlays outside a component. */
export const createHubOverlay = (): HubOverlay => overlayWith();

/** Creates overlays whose content can read the contexts of the closest `HubOutletProvider`. */
export function useHubOverlay(): HubOverlay {
	const outlet = useHubOutlet();
	return useMemo(() => overlayWith(outlet), [outlet]);
}
