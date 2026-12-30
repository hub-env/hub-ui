import { createContext } from 'react';
import type { PanelsController } from './controller';
import type { HubPanelsHeadingLevel, HubPanelsTogglePosition, PanelsType } from './types';

/** What a panel reads from its container. */
export interface PanelsContextValue {
	controller: PanelsController;
	type: PanelsType;
	togglePosition: HubPanelsTogglePosition;
	headingLevel?: HubPanelsHeadingLevel;
	disabled: boolean;
	/** The strip is left out because it would hold a single tab. */
	tabless: boolean;
	onHeaderKeyDown: (event: React.KeyboardEvent, key: number) => void;
}

/** `null` outside a container and inside a panel, so a panel written there is a card of its own. */
export const PanelsContext = createContext<PanelsContextValue | null>(null);
