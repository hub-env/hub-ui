import { HubSemanticColor } from './models/button.types';

/** Defaults shared by the buttons of an application. */
export interface HubButtonsConfig {
	/**
	 * Accent used by the buttons, the FAB and the speed dial when an instance sets no `color`
	 * of its own. Takes the same open set as that option.
	 */
	color: HubSemanticColor;
}

/** What the buttons do when an application configures nothing. */
export const HUB_BUTTONS_DEFAULTS: HubButtonsConfig = {
	color: 'primary'
};
