import type { HubPanelHandle } from './panel';

export type * from '../../../projects/panels/src/lib/models/panels-look.types';
export type { HubTabNavAppearance, HubTabNavItem } from '../../../projects/panels/src/lib/components/tab-nav/tab-nav.types';
export type {
	HubSidePanelMode,
	HubSidePanelPosition,
	HubSidePanelRole
} from '../../../projects/panels/src/lib/components/side-panel/side-panel.types';

/** The argument of `onPanelChange`. */
export interface PanelChangeEvent {
	/** Panel the user has just opened. */
	current: HubPanelHandle;
	/** Panel that was open until now; there is none when several may stay open. */
	prev?: HubPanelHandle;
}
