import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import { HUB_TRANSLATION_CONFIG, HubTranslationService } from 'ng-hub-ui-utils';
import { StepperConfig } from './stepper-config';
import { DEFAULT_FALLBACK_LANGUAGE, DEFAULT_LANGUAGE, STEPPER_DICTIONARIES } from './stepper.dictionaries';

export { STEPPER_DICTIONARIES } from './stepper.dictionaries';

/**
 * Standalone entry point for the stepper: registers the bundled `en` / `es` / `ca` / `eu` /
 * `gl` / `ast` / `an` / `de` / `zh` / `ar` dictionaries and the `HubTranslationService` that
 * the built-in Back / Continue / Submit controls resolve their text through.
 *
 * ```ts
 * import { provideHubStepper } from 'ng-hub-ui-stepper';
 *
 * bootstrapApplication(AppComponent, {
 * 	providers: [provideHubStepper({ language: 'en' })]
 * });
 * ```
 *
 * It writes `HUB_TRANSLATION_CONFIG`, which is a single application-wide token: an app that
 * also calls `provideHubTranslation()` at the root should register the stepper languages in
 * that call — `STEPPER_DICTIONARIES` is exported for exactly that — or scope this one to the
 * route that owns the wizard, or the later provider wins and the other library loses its
 * dictionaries.
 *
 * @param config Optional language and fallback language override.
 * @returns Environment providers for the stepper library.
 */
export function provideHubStepper(config?: StepperConfig): EnvironmentProviders {
	return makeEnvironmentProviders([
		{
			provide: HUB_TRANSLATION_CONFIG,
			useValue: {
				dictionaries: STEPPER_DICTIONARIES,
				language: config?.language ?? DEFAULT_LANGUAGE,
				fallbackLanguage: config?.fallbackLanguage ?? DEFAULT_FALLBACK_LANGUAGE
			}
		},
		HubTranslationService
	]);
}
