import { EnvironmentProviders, makeEnvironmentProviders, Provider, provideAppInitializer, inject } from '@angular/core';
import { HUB_TRANSLATION_CONFIG, HubTranslationService } from 'ng-hub-ui-utils';
import { PAGINABLE_DICTIONARIES } from './paginable.dictionaries';
import { PaginableTableConfig } from './interfaces/paginable-table-config';
import { HubPaginableDefaultsService } from './services/paginable-defaults.service';
import { HubPaginableService } from './services/paginable.service';
import { PaginableConfigService } from './services/paginate-config.service';

export { PAGINABLE_DICTIONARIES };

/**
 * Core provider set shared by {@link providePaginable} and the legacy
 * `HubUITableModule.forRoot`. Includes the config token, services, translation
 * wiring, and an app initializer that pre-resolves lazy default-state
 * components so their chunks are loaded before first render.
 *
 * @param config Optional paginable configuration.
 * @returns A flat array of providers.
 */
export function paginableCoreProviders(config?: PaginableTableConfig): (Provider | EnvironmentProviders)[] {
	return [
		{ provide: PaginableConfigService, useValue: config ?? {} },
		HubPaginableService,
		HubPaginableDefaultsService,
		{
			provide: HUB_TRANSLATION_CONFIG,
			useFactory: (paginableService: HubPaginableService) => ({
				dictionaries: PAGINABLE_DICTIONARIES,
				language: paginableService.config.language ?? 'en',
				fallbackLanguage: 'en'
			}),
			deps: [HubPaginableService]
		},
		HubTranslationService,
		provideAppInitializer(() => inject(HubPaginableDefaultsService).preload())
	];
}

/**
 * Standalone-friendly entry point. Register in `bootstrapApplication` providers
 * (or a route's `providers`) to configure the paginable library, including
 * application-wide default state components.
 *
 * ```ts
 * import { providePaginable } from 'ng-hub-ui-paginable';
 *
 * providers: [
 *   providePaginable({
 *     defaults: {
 *       paginate: true,
 *       perPage: 25,
 *       perPageOptions: [25, 50, 100]
 *     }
 *   })
 * ];
 * ```
 *
 * @param config Optional paginable configuration.
 * @returns Environment providers for the paginable library.
 */
export function providePaginable(config?: PaginableTableConfig): EnvironmentProviders {
	return makeEnvironmentProviders(paginableCoreProviders(config));
}
