import { createContext, useMemo, type ReactNode } from 'react';
import type { HubMilestonesConfig } from '../../../projects/milestones/src/lib/milestones.types';

/** The defaults the timelines below read. `null` with no provider. */
export const HUB_MILESTONES_CONFIG = createContext<HubMilestonesConfig | null>(null);

export interface HubMilestonesProviderProps extends HubMilestonesConfig {
	/** Everything that shows timelines with these defaults. */
	children?: ReactNode;
}

/**
 * Sets the defaults of every timeline inside it. It replaces those of an outer provider.
 *
 * Keep `stateLabels` outside the component that renders this, or every milestone renders again.
 */
export function HubMilestonesProvider({ reveal, stateLabels, children }: HubMilestonesProviderProps) {
	const config = useMemo(() => ({ reveal, stateLabels }), [reveal, stateLabels]);
	return <HUB_MILESTONES_CONFIG.Provider value={config}>{children}</HUB_MILESTONES_CONFIG.Provider>;
}
