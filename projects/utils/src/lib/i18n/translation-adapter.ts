import {
	DestroyRef,
	EnvironmentProviders,
	inject,
	InjectionToken,
	makeEnvironmentProviders,
	provideAppInitializer
} from '@angular/core';
import { connectTranslationSource, type HubTranslationAdapterConfig, type HubTranslationSource } from './translation-source';
import { HubTranslationService } from './translation.service';

export type { HubTranslationAdapterConfig, HubTranslationOverrides, HubTranslationSource } from './translation-source';

/** Factory evaluated in Angular's injection context to connect an external translation service. */
export type HubTranslationAdapterFactory = () => HubTranslationSource | HubTranslationAdapterConfig;

/** Internal token holding the application's external dictionary source. */
export const HUB_TRANSLATION_SOURCE: InjectionToken<
	HubTranslationAdapterConfig | HubTranslationSource<Record<string, unknown>>
> = new InjectionToken('HUB_TRANSLATION_SOURCE');

/**
 * Connects an external reactive translation source to every Hub UI library using HubTranslationService.
 * The provider owns the subscription lifetime. A complete `HUB` dictionary is the simple default;
 * `overrides` lets applications deliberately connect individual labels to arbitrary service streams.
 *
 * @param factory - Creates a reactive dictionary or a namespaced dictionary with explicit overrides.
 * @returns Environment providers for the Hub UI translation bridge.
 */
export function provideHubTranslationAdapter(factory: HubTranslationAdapterFactory): EnvironmentProviders {
	return makeEnvironmentProviders([
		HubTranslationService,
		{ provide: HUB_TRANSLATION_SOURCE, useFactory: factory },
		provideAppInitializer(() => {
			const translations = inject(HubTranslationService);
			inject(DestroyRef).onDestroy(
				connectTranslationSource(inject(HUB_TRANSLATION_SOURCE), (next) => translations.setTranslations(next))
			);
		})
	]);
}
