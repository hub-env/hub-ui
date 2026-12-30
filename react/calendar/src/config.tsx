import { createContext, useMemo, type ReactNode } from 'react';
import {
	defaultHubCalendarConfig,
	resolveHubCalendarConfig,
	type HubCalendarConfig,
	type HubCalendarConfigOverride
} from '../../../projects/calendar/src/lib/models/calendar-config';

/** Defaults of every calendar below a `HubCalendarProvider`, or the built-in ones without it. */
export const HUB_CALENDAR_CONFIG = createContext<HubCalendarConfig>(defaultHubCalendarConfig);

export interface HubCalendarProviderProps extends HubCalendarConfigOverride {
	/** The part of the application the defaults apply to. */
	children?: ReactNode;
}

/** Sets the formats and the heading level of every calendar below it. */
export function HubCalendarProvider({ formats, headingLevel, children }: HubCalendarProviderProps) {
	const config = useMemo(() => resolveHubCalendarConfig({ formats, headingLevel }), [formats, headingLevel]);
	return <HUB_CALENDAR_CONFIG.Provider value={config}>{children}</HUB_CALENDAR_CONFIG.Provider>;
}
