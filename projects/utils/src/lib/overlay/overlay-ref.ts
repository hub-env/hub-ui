import {
	ApplicationRef,
	ComponentRef,
	createComponent,
	EmbeddedViewRef,
	NgZone,
	TemplateRef,
	Type,
	ViewContainerRef
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import type { OverlayConfig } from './overlay-config';
import { OverlayEngine } from './overlay-engine';

/**
 * Manages a single overlay instance created by {@link OverlayService}.
 * Creates a container and optional backdrop in `document.body` and attaches
 * either a template or component as the overlay content.
 */
export class OverlayRef {
	private readonly _engine: OverlayEngine;
	private _viewRef: EmbeddedViewRef<unknown> | null = null;
	private _componentRef: ComponentRef<unknown> | null = null;

	constructor(
		private _config: OverlayConfig,
		private _appRef: ApplicationRef
	) {
		this._engine = new OverlayEngine(_config, {
			// Taken from the application's own injector rather than from the global `document`, which
			// does not exist on a server render.
			document: () => _appRef.injector.get(DOCUMENT),
			// Outside Angular's zone, or a zone-based application would run change detection on every
			// frame an overlay is open.
			quietly: (work) => {
				const zone = _appRef.injector.get(NgZone, null);
				return zone ? zone.runOutsideAngular(work) : work();
			}
		});
	}

	/**
	 * Attaches content to the overlay.
	 *
	 * If the overlay is already attached, it only updates the position strategy
	 * and returns the existing content element.
	 *
	 * @param content Template or component type to attach.
	 * @param viewContainerRef View container used to create embedded views for templates.
	 * @returns The attached content element (first root node).
	 * @throws When a {@link TemplateRef} is provided without a {@link ViewContainerRef}.
	 */
	attach(content: TemplateRef<unknown> | Type<unknown>, viewContainerRef?: ViewContainerRef): HTMLElement {
		return this._engine.attach(() => this._paint(content, viewContainerRef));
	}

	/** Creates the view of the content, or reuses the one a template already has. */
	private _paint(content: TemplateRef<unknown> | Type<unknown>, viewContainerRef?: ViewContainerRef): HTMLElement {
		if (content instanceof TemplateRef) {
			if (!viewContainerRef) {
				throw new Error('ViewContainerRef is required when attaching a TemplateRef');
			}
			// Only create and attach view if not already created
			if (!this._viewRef) {
				this._viewRef = viewContainerRef.createEmbeddedView(content);
				this._viewRef.detectChanges();
			}
			return this._viewRef.rootNodes[0] as HTMLElement;
		}

		this._destroyComponent();
		this._componentRef = createComponent(content, {
			environmentInjector: this._appRef.injector
		});
		this._appRef.attachView(this._componentRef.hostView);
		return (this._componentRef.hostView as EmbeddedViewRef<unknown>).rootNodes[0] as HTMLElement;
	}

	/** Destroys the component in the overlay, if the content was one. */
	private _destroyComponent(): void {
		if (!this._componentRef) {
			return;
		}
		this._appRef.detachView(this._componentRef.hostView);
		this._componentRef.destroy();
		this._componentRef = null;
	}

	/** The configuration this overlay was created with. */
	getConfig(): OverlayConfig {
		return this._config;
	}

	/**
	 * Detaches the content from the overlay container without disposing the overlay.
	 */
	detach(): void {
		this._engine.detach();
	}

	/**
	 * Registers a handler for keys pressed while this overlay is the topmost open one.
	 *
	 * Needed because an overlay rarely holds focus: opened from a click it leaves focus where it
	 * was, so a component listening on its own host never hears Escape. Set it before `attach()`,
	 * or right after — the listener is registered on attach and released on detach.
	 *
	 * @param callback Invoked with each keydown; decide there what to act on.
	 */
	onKeydown(callback: (event: KeyboardEvent) => void): void {
		this._engine.onKeydown(callback);
	}

	/**
	 * Disposes the overlay and cleans up all allocated resources.
	 */
	dispose(): void {
		this._engine.detach();

		// Destroy view ref if exists
		if (this._viewRef) {
			this._viewRef.destroy();
			this._viewRef = null;
		}
		this._destroyComponent();

		this._engine.dispose();
	}

	/**
	 * Checks whether content is currently attached to the overlay.
	 */
	hasAttached(): boolean {
		return this._engine.hasAttached();
	}

	/**
	 * Registers a callback for backdrop clicks.
	 * The last registered callback replaces any previous one.
	 *
	 * @param callback Function to call when the backdrop is clicked.
	 */
	onBackdropClick(callback: () => void): void {
		this._engine.onBackdropClick(callback);
	}

	/**
	 * Re-applies the configured position strategy to the overlay container.
	 */
	updatePosition(): void {
		this._engine.updatePosition();
	}
}
