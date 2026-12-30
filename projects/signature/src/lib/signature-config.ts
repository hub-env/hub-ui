import { EnvironmentProviders, InjectionToken, makeEnvironmentProviders } from '@angular/core';
import { defaultHubSignatureConfig, HubSignatureConfig, HubSignatureConfigOverride } from './utils/signature-labels';

export { defaultHubSignatureConfig, defaultHubSignatureLabels } from './utils/signature-labels';
export type {
	HubSignatureConfig,
	HubSignatureConfigOverride,
	HubSignatureLabel,
	HubSignatureLabels,
	HubSignatureLabelSource,
	HubSignatureResolvedLabels
} from './utils/signature-labels';

/** Injectable configuration token so applications can localize action labels once. */
export const HUB_SIGNATURE_CONFIG = new InjectionToken<HubSignatureConfig>('HUB_SIGNATURE_CONFIG', {
	providedIn: 'root',
	factory: () => defaultHubSignatureConfig
});

/**
 * Configures global static or reactive action-label overrides.
 * For application i18n, use the shared `provideHubTranslationAdapter()` provider from `ng-hub-ui-utils` instead.
 *
 * @param config - Labels to override; omitted values retain the English fallback.
 * @returns Environment providers for the application bootstrap.
 */
export function provideHubSignature(config: HubSignatureConfigOverride = {}): EnvironmentProviders {
	return makeEnvironmentProviders([
		{
			provide: HUB_SIGNATURE_CONFIG,
			useValue: { labels: { ...config.labels } }
		}
	]);
}
