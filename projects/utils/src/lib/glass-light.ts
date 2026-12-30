import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
	DestroyRef,
	ENVIRONMENT_INITIALIZER,
	EnvironmentProviders,
	inject,
	makeEnvironmentProviders,
	PLATFORM_ID
} from '@angular/core';
import { followPointerLight } from './glass-light-core';

/**
 * Makes the sheen of glass surfaces follow the pointer.
 *
 * The glass layer of ng-hub-ui-ds draws the sheen at `--hub-glass-light-x/-y` of each
 * `.hub-glass-surface`, by default just above its top edge, out of sight. This writes those two
 * values, in pixels, on every surface under the pointer (a card and the button on it alike) and
 * drops them when the pointer leaves, so the light only shows where the pointer is. How bright,
 * how wide and what colour it is stay in CSS (`--hub-sys-glass-light-strength`, `-size`,
 * `-color`); with the strength at 0 nothing shows.
 *
 * One passive listener per document and at most one batch of writes per frame. Nothing
 * runs on the server or for a reader who asked for reduced motion.
 *
 * @returns Environment providers to add to the application config.
 *
 * @example
 * ```ts
 * bootstrapApplication(App, { providers: [provideHubGlassLight()] });
 * ```
 */
export function provideHubGlassLight(): EnvironmentProviders {
	// ENVIRONMENT_INITIALIZER rather than provideEnvironmentInitializer(): same effect, and it keeps
	// the library's Angular floor where it is.
	return makeEnvironmentProviders([
		{
			provide: ENVIRONMENT_INITIALIZER,
			multi: true,
			useValue: () => {
				if (isPlatformBrowser(inject(PLATFORM_ID))) {
					inject(DestroyRef).onDestroy(followPointerLight(inject(DOCUMENT)));
				}
			}
		}
	]);
}
