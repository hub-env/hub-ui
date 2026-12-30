import { createContext, type ReactNode } from 'react';
import type { HubBreadcrumbTooltipAdapter } from '../../../projects/breadcrumbs/src/lib/breadcrumb-tooltip/breadcrumb-tooltip.types';

/** The tooltip of the truncated labels. With `null` they use the native `title` attribute. */
export const HUB_BREADCRUMB_TOOLTIP_ADAPTER = createContext<HubBreadcrumbTooltipAdapter | null>(null);

export interface HubBreadcrumbTooltipProviderProps {
	/** Tooltip for the breadcrumbs inside, such as `hubTooltipAdapter` of `react-hub-ui-utils`. */
	adapter: HubBreadcrumbTooltipAdapter;
	/** Everything whose breadcrumbs use this tooltip. */
	children?: ReactNode;
}

/** Changes the native `title` of the truncated labels inside it for a richer tooltip. */
export function HubBreadcrumbTooltipProvider({ adapter, children }: HubBreadcrumbTooltipProviderProps) {
	return <HUB_BREADCRUMB_TOOLTIP_ADAPTER.Provider value={adapter}>{children}</HUB_BREADCRUMB_TOOLTIP_ADAPTER.Provider>;
}
