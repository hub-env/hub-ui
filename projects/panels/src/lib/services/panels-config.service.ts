import { Injectable } from '@angular/core';
import { PANELS_DEFAULTS } from '../utils/panels-defaults';

import type { HubPanelsHeadingLevel, HubPanelsTogglePosition, PanelsType } from '../models/panels.types';

/**
 * Injectable defaults for every `<hub-panels>` in the application.
 *
 * Override at any injector level to change the defaults globally or for a
 * feature subtree:
 *
 * ```ts
 * providers: [{ provide: HubPanelsConfig, useValue: { ...new HubPanelsConfig(), type: 'pills' } }]
 * ```
 */
@Injectable({ providedIn: 'root' })
export class HubPanelsConfig {
	/** Default navigation style — `'tabs'`, `'pills'` or `'accordion'`. */
	type: PanelsType = PANELS_DEFAULTS.type;

	/** Whether keyboard navigation (arrows / Home / End / Delete) is enabled. */
	isKeysAllowed = PANELS_DEFAULTS.isKeysAllowed;

	/** Accordion view: default side of the header row for the disclosure chevron. */
	togglePosition: HubPanelsTogglePosition = PANELS_DEFAULTS.togglePosition;

	/** Accordion view: level of the row headings. Unset, they are announced as the `h2` they are. */
	headingLevel?: HubPanelsHeadingLevel = PANELS_DEFAULTS.headingLevel;

	/** Accessible label announced for the panel list. */
	ariaLabel = PANELS_DEFAULTS.ariaLabel;

	/** Accessible label for the backward scroll button (scrollable mode). */
	scrollBackwardAriaLabel = PANELS_DEFAULTS.scrollBackwardAriaLabel;

	/** Accessible label for the forward scroll button (scrollable mode). */
	scrollForwardAriaLabel = PANELS_DEFAULTS.scrollForwardAriaLabel;
}
