import { EnvironmentProviders, InjectionToken, makeEnvironmentProviders } from '@angular/core';
import type { HubMilestonesConfig } from './milestones.types';

export type { HubMilestonesConfig } from './milestones.types';

/** DI token holding the resolved {@link HubMilestonesConfig}. */
export const HUB_MILESTONES_CONFIG = new InjectionToken<HubMilestonesConfig>('HUB_MILESTONES_CONFIG');

/**
 * Registers global {@link HubMilestonesConfig} defaults. Add it to the application
 * config providers:
 *
 * ```ts
 * export const appConfig: ApplicationConfig = {
 *   providers: [provideHubMilestones({ reveal: false })]
 * };
 * ```
 */
export function provideHubMilestones(config: HubMilestonesConfig = {}): EnvironmentProviders {
	return makeEnvironmentProviders([{ provide: HUB_MILESTONES_CONFIG, useValue: config }]);
}
