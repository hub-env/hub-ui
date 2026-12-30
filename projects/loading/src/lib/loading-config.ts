import { EnvironmentProviders, InjectionToken, makeEnvironmentProviders } from '@angular/core';
import { HUB_LOADING_DEFAULT_CONFIG } from './loading-defaults';
import { HubLoadingConfig } from './models/loading.types';

export { HUB_LOADING_DEFAULT_CONFIG } from './loading-defaults';

/**
 * Resolved defaults shared by `<hub-loading>` and `HubLoadingService`.
 *
 * Declared with a root factory so the token is always injectable, even when the
 * application never calls {@link provideHubLoading}.
 */
export const HUB_LOADING_CONFIG = new InjectionToken<HubLoadingConfig>('HUB_LOADING_CONFIG', {
	providedIn: 'root',
	factory: () => HUB_LOADING_DEFAULT_CONFIG
});

/**
 * Registers application-wide loading defaults — typically the brand image, the
 * preferred variant and a translated label — so individual call sites stay bare.
 *
 * @param config - Values overriding {@link HUB_LOADING_DEFAULT_CONFIG}; omitted keys keep their default.
 * @returns Environment providers for the application bootstrap.
 */
export function provideHubLoading(config: Partial<HubLoadingConfig> = {}): EnvironmentProviders {
	return makeEnvironmentProviders([
		{
			provide: HUB_LOADING_CONFIG,
			useValue: { ...HUB_LOADING_DEFAULT_CONFIG, ...config }
		}
	]);
}
