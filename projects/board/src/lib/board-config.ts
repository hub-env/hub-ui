import { EnvironmentProviders, InjectionToken, makeEnvironmentProviders } from '@angular/core';
import { HubBoardConfig, defaultHubBoardConfig } from './board-config.types';

export * from './board-config.types';

/** Resolved {@link HubBoardConfig}. The root factory keeps it injectable without any provider. */
export const HUB_BOARD_CONFIG = new InjectionToken<HubBoardConfig>('HUB_BOARD_CONFIG', {
	providedIn: 'root',
	factory: () => defaultHubBoardConfig
});

/**
 * Registers application-wide board defaults.
 *
 * @param config - Values overriding {@link defaultHubBoardConfig}; omitted keys keep their default.
 * @returns Environment providers for `bootstrapApplication` or a route.
 */
export function provideHubBoard(config: Partial<HubBoardConfig> = {}): EnvironmentProviders {
	return makeEnvironmentProviders([{ provide: HUB_BOARD_CONFIG, useValue: { ...defaultHubBoardConfig, ...config } }]);
}
