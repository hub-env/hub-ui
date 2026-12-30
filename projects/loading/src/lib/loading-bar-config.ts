import { EnvironmentProviders, InjectionToken, makeEnvironmentProviders } from '@angular/core';
import { HUB_LOADING_BAR_DEFAULT_CONFIG } from './loading-bar-defaults';
import { HubLoadingBarConfig } from './models/loading-bar.types';

export { HUB_LOADING_BAR_DEFAULT_CONFIG, hubLoadingBarTrickle } from './loading-bar-defaults';

/**
 * Resolved defaults shared by `<hub-loading-bar>` and `HubLoadingBarService`.
 *
 * Declared with a root factory so the token is always injectable, even when the
 * application never calls {@link provideHubLoadingBar}.
 */
export const HUB_LOADING_BAR_CONFIG = new InjectionToken<HubLoadingBarConfig>('HUB_LOADING_BAR_CONFIG', {
	providedIn: 'root',
	factory: () => HUB_LOADING_BAR_DEFAULT_CONFIG
});

/**
 * Registers application-wide loading-bar defaults — the accent, the pacing, the
 * translated label — so individual call sites stay bare.
 *
 * @param config - Values overriding {@link HUB_LOADING_BAR_DEFAULT_CONFIG}; omitted keys keep their default.
 * @returns Environment providers for the application bootstrap.
 */
export function provideHubLoadingBar(config: Partial<HubLoadingBarConfig> = {}): EnvironmentProviders {
	return makeEnvironmentProviders([
		{
			provide: HUB_LOADING_BAR_CONFIG,
			useValue: { ...HUB_LOADING_BAR_DEFAULT_CONFIG, ...config }
		}
	]);
}
