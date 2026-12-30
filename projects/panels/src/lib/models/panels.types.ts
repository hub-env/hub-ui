import type { HubPanelComponent } from '../components/panel/panel.component';

export type {
	HubPanelAppearance,
	HubPanelsHeadingLevel,
	HubPanelsTogglePosition,
	HubPanelVariant,
	PanelsType
} from './panels-look.types';

/**
 * Event emitted by {@link HubPanelsComponent.panelChange} when the user
 * activates (opens) a panel.
 */
export interface PanelChangeEvent {
	/** The newly selected panel. */
	current: HubPanelComponent;
	/**
	 * The panel that was active before the change, if any. Not provided in
	 * accordion view with `multiple`, where several panels stay open.
	 */
	prev?: HubPanelComponent;
}
