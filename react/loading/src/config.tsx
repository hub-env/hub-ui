import { createContext, useMemo, type ReactNode } from 'react';
import { HUB_LOADING_DEFAULT_CONFIG } from '../../../projects/loading/src/lib/loading-defaults';
import type { HubLoadingConfig } from '../../../projects/loading/src/lib/models/loading.types';
import { withGiven } from './internal';

export { HUB_LOADING_DEFAULT_CONFIG };

/** The defaults of the indicators inside. */
export const HUB_LOADING_CONFIG = createContext<HubLoadingConfig>(HUB_LOADING_DEFAULT_CONFIG);

export interface HubLoadingProviderProps extends Partial<HubLoadingConfig> {
	/** Everything whose indicators start from these defaults. */
	children?: ReactNode;
}

/** Sets the defaults of the indicators inside it, such as the brand image or a translated label. */
export function HubLoadingProvider({ children, ...props }: HubLoadingProviderProps) {
	const merged = withGiven(HUB_LOADING_DEFAULT_CONFIG, props);
	const { message, variant, image, imageAnimation, size, color, backdrop, ariaLabel } = merged;
	/* The same object while nothing changes, so the methods of `useHubLoading` stay the same too. */
	const value = useMemo(
		() => ({ message, variant, image, imageAnimation, size, color, backdrop, ariaLabel }),
		[message, variant, image, imageAnimation, size, color, backdrop, ariaLabel]
	);
	return <HUB_LOADING_CONFIG.Provider value={value}>{children}</HUB_LOADING_CONFIG.Provider>;
}
