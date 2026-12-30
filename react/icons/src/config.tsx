import { createContext, useMemo, type ReactNode } from 'react';
import { defaultHubIconsConfig } from '../../../projects/icons/src/lib/models/default-icons-config';
import type { HubIconsConfig } from '../../../projects/icons/src/lib/models/icons-config';

/** The packs the icons below read. With no provider there are none. */
export const HUB_ICONS_CONFIG = createContext<HubIconsConfig>(defaultHubIconsConfig);

/** Who hears about an icon that cannot be resolved. The console unless a provider says otherwise. */
export const HubIconsErrorContext = createContext<(error: unknown) => void>((error) => console.error(error));

export interface HubIconsProviderProps extends HubIconsConfig {
	/**
	 * Receives the error of an icon whose pack is missing or cannot draw it, to send it wherever the
	 * application reports its errors.
	 *
	 * @default console.error
	 */
	onError?: (error: unknown) => void;
	/** Everything that draws icons with these packs. */
	children?: ReactNode;
}

const logError = (error: unknown) => console.error(error);

/**
 * Registers the icon packs for the icons inside it. It replaces the packs of an outer provider.
 *
 * Keep `packs` outside the component that renders this, or the icons resolve again on every render.
 */
export function HubIconsProvider({ packs, defaultPack, onError = logError, children }: HubIconsProviderProps) {
	const config = useMemo(() => ({ ...defaultHubIconsConfig, packs, defaultPack }), [packs, defaultPack]);
	return (
		<HUB_ICONS_CONFIG.Provider value={config}>
			<HubIconsErrorContext.Provider value={onError}>{children}</HubIconsErrorContext.Provider>
		</HUB_ICONS_CONFIG.Provider>
	);
}
