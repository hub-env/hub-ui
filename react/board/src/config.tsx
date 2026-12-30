import { createContext, useMemo, type ReactNode } from 'react';
import { defaultHubBoardConfig, type HubBoardConfig } from '../../../projects/board/src/lib/board-config.types';

/** Defaults the boards below read. Without a provider it holds {@link defaultHubBoardConfig}. */
export const HUB_BOARD_CONFIG = createContext<HubBoardConfig>(defaultHubBoardConfig);

export interface HubBoardProviderProps extends Partial<HubBoardConfig> {
	/** The part of the application that takes these defaults. */
	children?: ReactNode;
}

/** Sets the defaults of the boards below. A key left out keeps its default, not the one of a provider above. */
export function HubBoardProvider({ children, headingLevel = defaultHubBoardConfig.headingLevel }: HubBoardProviderProps) {
	const config = useMemo(() => ({ headingLevel }), [headingLevel]);
	return <HUB_BOARD_CONFIG.Provider value={config}>{children}</HUB_BOARD_CONFIG.Provider>;
}
