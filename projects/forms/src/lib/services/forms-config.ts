import { EnvironmentProviders, InjectionToken, makeEnvironmentProviders } from '@angular/core';
import { DeepPartial, defaultHubFormsConfig, HubFormsConfig, resolveHubFormsConfig } from './forms-defaults';

export { defaultHubFormsConfig } from './forms-defaults';
export type {
	HubFeedbackAnimation,
	HubFeedbackAnimationClasses,
	HubFeedbackAnimationPreset,
	HubFormsConfig
} from './forms-defaults';

/**
 * Injection token holding the resolved {@link HubFormsConfig}.
 *
 * Falls back to {@link defaultHubFormsConfig} when no provider is registered, so the library works
 * out of the box without bootstrapping.
 */
export const HUB_FORMS_CONFIG = new InjectionToken<HubFormsConfig>('HUB_FORMS_CONFIG', {
	providedIn: 'root',
	factory: () => defaultHubFormsConfig
});

/**
 * Registers a global configuration for `ng-hub-ui-forms`.
 *
 * @param config - Partial configuration; unspecified fields keep their defaults.
 * @returns Environment providers to add to `bootstrapApplication` (or a route's providers).
 *
 * @example
 * ```ts
 * bootstrapApplication(App, {
 *   providers: [
 *     provideHubForms({
 *       invalidFeedbackTemplateFn: (key) => myI18n.translate(`errors.${key}`)
 *     })
 *   ]
 * });
 * ```
 */
export function provideHubForms(config?: DeepPartial<HubFormsConfig>): EnvironmentProviders {
	return makeEnvironmentProviders([{ provide: HUB_FORMS_CONFIG, useValue: resolveHubFormsConfig(config) }]);
}
