import { createContext, type ReactNode } from 'react';
import type { HubBadgeTooltipAdapter } from '../../../projects/badges/src/lib/badge-tooltip/badge-tooltip.types';

/** The tooltip the badges use. With `null` they use the native `title` attribute. */
export const HUB_BADGE_TOOLTIP_ADAPTER = createContext<HubBadgeTooltipAdapter | null>(null);

export interface HubBadgeTooltipProviderProps {
	/** Tooltip for the badges inside, such as `hubTooltipAdapter` of `react-hub-ui-utils`. */
	adapter: HubBadgeTooltipAdapter;
	/** Everything whose badges use this tooltip. */
	children?: ReactNode;
}

/** Changes the native `title` of the badges inside it for a richer tooltip. */
export function HubBadgeTooltipProvider({ adapter, children }: HubBadgeTooltipProviderProps) {
	return <HUB_BADGE_TOOLTIP_ADAPTER.Provider value={adapter}>{children}</HUB_BADGE_TOOLTIP_ADAPTER.Provider>;
}
