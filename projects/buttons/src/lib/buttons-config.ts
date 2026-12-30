import { EnvironmentProviders, InjectionToken, makeEnvironmentProviders } from '@angular/core';
import { HUB_BUTTONS_DEFAULTS, HubButtonsConfig } from './buttons-config.defaults';

export * from './buttons-config.defaults';

/**
 * Resolved button defaults. It has a root factory, so it is injectable even when the
 * application never calls {@link provideHubButtons}.
 *
 * A token rather than a CSS variable because each button writes its accent inline on its
 * host, which no global stylesheet rule can override.
 */
export const HUB_BUTTONS_CONFIG = new InjectionToken<HubButtonsConfig>('HUB_BUTTONS_CONFIG', {
	providedIn: 'root',
	factory: () => HUB_BUTTONS_DEFAULTS
});

/**
 * Sets the defaults every button starts from; a `color` written on a button still wins.
 * Each button reads them once, when it is created.
 *
 * ```ts
 * providers: [provideHubButtons({ color: 'dark' })];
 * ```
 *
 * @param config - Values overriding {@link HUB_BUTTONS_DEFAULTS}; omitted keys keep their default.
 * @returns Environment providers for the application bootstrap or for a route.
 */
export function provideHubButtons(config: Partial<HubButtonsConfig> = {}): EnvironmentProviders {
	return makeEnvironmentProviders([
		{
			provide: HUB_BUTTONS_CONFIG,
			useValue: { color: config.color ?? HUB_BUTTONS_DEFAULTS.color }
		}
	]);
}
