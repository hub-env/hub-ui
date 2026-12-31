import { DOCUMENT } from '@angular/common';
import { CSP_NONCE, Injectable, Renderer2, RendererFactory2, RendererStyleFlags2, inject } from '@angular/core';
import { inheritStepperTokens } from './stepper-theme';

/**
 * Applies runtime CSS variable overrides for the stepper design tokens.
 */
@Injectable({
	providedIn: 'root'
})
export class StepperThemeService {
	/** Angular renderer used to update root-level CSS variables safely. */
	private renderer: Renderer2;

	/** Injected document token; SSR-safe alternative to the global `document`. */
	private readonly document = inject(DOCUMENT);

	/** Nonce of the content security policy, for the sheet the steppers read the theme through. */
	private readonly nonce = inject(CSP_NONCE, { optional: true });

	/**
	 * Creates a renderer instance for dynamic style updates.
	 *
	 * @param rendererFactory Angular renderer factory.
	 */
	constructor(rendererFactory: RendererFactory2) {
		this.renderer = rendererFactory.createRenderer(null, null);
	}

	/**
	 * Applies the provided stepper theme map to CSS custom properties of the document, which every
	 * stepper then takes over its defaults. A `variant` still decides the accent of its own stepper.
	 *
	 * @param theme Key-value map of stepper token names and CSS values.
	 */
	setTheme(theme: { [key: string]: string }) {
		inheritStepperTokens(this.document, Object.keys(theme), this.nonce);
		Object.keys(theme).forEach((key) => {
			this.renderer.setStyle(
				this.document.documentElement,
				`--hub-stepper-${key}`,
				theme[key],
				RendererStyleFlags2.DashCase
			);
		});
	}
}
