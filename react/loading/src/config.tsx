import { createContext, type ReactNode } from 'react';
import { HUB_LOADING_DEFAULT_CONFIG } from '../../../projects/loading/src/lib/loading-defaults';
import type { HubLoadingConfig } from '../../../projects/loading/src/lib/models/loading.types';

export { HUB_LOADING_DEFAULT_CONFIG };

/** The defaults of the indicators inside. */
export const HUB_LOADING_CONFIG = createContext<HubLoadingConfig>(HUB_LOADING_DEFAULT_CONFIG);

export interface HubLoadingProviderProps extends Partial<HubLoadingConfig> {
	/** Everything whose indicators start from these defaults. */
	children?: ReactNode;
}

/** Sets the defaults of the indicators inside it, such as the brand image or a translated label. */
export function HubLoadingProvider({ children, ...config }: HubLoadingProviderProps) {
	return (
		<HUB_LOADING_CONFIG.Provider value={{ ...HUB_LOADING_DEFAULT_CONFIG, ...config }}>
			{children}
		</HUB_LOADING_CONFIG.Provider>
	);
}
