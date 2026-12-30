import { EnvironmentProviders, InjectionToken, makeEnvironmentProviders } from '@angular/core';
import {
	defaultHubCalendarConfig,
	resolveHubCalendarConfig,
	type HubCalendarConfig,
	type HubCalendarConfigOverride
} from '../models/calendar-config';

export { defaultHubCalendarConfig } from '../models/calendar-config';
export type { HubCalendarConfig, HubCalendarConfigOverride, HubCalendarHeadingLevel } from '../models/calendar-config';

/**
 * Injection token holding the resolved {@link HubCalendarConfig}.
 *
 * Falls back to {@link defaultHubCalendarConfig} when no provider is registered, so the library
 * works out of the box without bootstrapping — the same contract `HUB_FORMS_CONFIG` offers.
 */
export const HUB_CALENDAR_CONFIG = new InjectionToken<HubCalendarConfig>('HUB_CALENDAR_CONFIG', {
	providedIn: 'root',
	factory: () => defaultHubCalendarConfig
});

/**
 * Registers application-wide calendar defaults.
 *
 * @param config - Partial configuration; unspecified fields keep their defaults.
 * @returns Environment providers to add to `bootstrapApplication` (or a route's providers).
 *
 * @example
 * ```ts
 * bootstrapApplication(App, {
 *   providers: [
 *     provideHubCalendar({
 *       formats: { hourFormat: '24', weekdayFormat: 'narrow' }
 *     })
 *   ]
 * });
 * ```
 */
export function provideHubCalendar(config?: HubCalendarConfigOverride): EnvironmentProviders {
	return makeEnvironmentProviders([{ provide: HUB_CALENDAR_CONFIG, useValue: resolveHubCalendarConfig(config) }]);
}
