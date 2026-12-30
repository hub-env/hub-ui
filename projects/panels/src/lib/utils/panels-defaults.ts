import type { HubPanelsHeadingLevel, HubPanelsTogglePosition, PanelsType } from '../models/panels-look.types';

/** What a panels container does when neither its own settings nor the application say otherwise. */
export const PANELS_DEFAULTS: {
	type: PanelsType;
	isKeysAllowed: boolean;
	togglePosition: HubPanelsTogglePosition;
	headingLevel: HubPanelsHeadingLevel | undefined;
	ariaLabel: string;
	scrollBackwardAriaLabel: string;
	scrollForwardAriaLabel: string;
} = {
	type: 'tabs',
	isKeysAllowed: true,
	togglePosition: 'end',
	headingLevel: undefined,
	ariaLabel: 'Tabs',
	scrollBackwardAriaLabel: 'Scroll tabs backward',
	scrollForwardAriaLabel: 'Scroll tabs forward'
};
