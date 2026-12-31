import { inject, Injectable, InjectionToken, signal } from '@angular/core';
import { HubNavConfig } from '../models/nav-config.model';
import { DEFAULT_NAV_CONFIG } from './nav-config-defaults';

/**
 * Injection token for providing global nav configuration at application startup.
 *
 * Each option is taken from the `config` input of a nav, then from {@link HubNavConfigService.updateConfig},
 * then from this token and last from the defaults of the library. Provide it at application level: the
 * service that reads it is a root one.
 *
 * @example
 * ```typescript
 * import { HUB_NAV_CONFIG } from 'ng-hub-ui-nav';
 *
 * export const appConfig: ApplicationConfig = {
 *   providers: [
 *     {
 *       provide: HUB_NAV_CONFIG,
 *       useValue: {
 *         orientation: 'vertical',
 *         dropdownTrigger: 'hover',
 *         collapseBreakpoint: 768
 *       }
 *     }
 *   ]
 * };
 * ```
 */
export const HUB_NAV_CONFIG = new InjectionToken<Partial<HubNavConfig>>('HUB_NAV_CONFIG');

/**
 * Global configuration service for `hub-nav` components.
 * Provides centralized configuration management with signal-based reactivity.
 *
 * @example
 * ```typescript
 * const configService = inject(HubNavConfigService);
 * configService.updateConfig({ orientation: 'vertical' });
 * const config = configService.getConfig();
 * ```
 */
@Injectable({
	providedIn: 'root'
})
export class HubNavConfigService {
	/** The defaults of the library with what the application provides in {@link HUB_NAV_CONFIG}. */
	readonly #initial: HubNavConfig = { ...DEFAULT_NAV_CONFIG, ...inject(HUB_NAV_CONFIG, { optional: true }) };

	/** Signal containing the current global configuration. */
	private config = signal<HubNavConfig>(this.#initial);

	/**
	 * Returns the current configuration as a readonly signal.
	 *
	 * @returns Readonly signal with the current `HubNavConfig`.
	 */
	getConfig() {
		return this.config.asReadonly();
	}

	/**
	 * Returns the default configuration values.
	 *
	 * @returns A copy of the default `HubNavConfig`.
	 */
	getDefaults(): HubNavConfig {
		return { ...DEFAULT_NAV_CONFIG };
	}

	/**
	 * Merges the given partial configuration into the current config.
	 *
	 * @param partial - Partial configuration to merge.
	 */
	updateConfig(partial: Partial<HubNavConfig>): void {
		this.config.update((current) => ({
			...current,
			...partial
		}));
	}

	/**
	 * Goes back to the configuration the application started with: the defaults plus {@link HUB_NAV_CONFIG}.
	 */
	resetToDefaults(): void {
		this.config.set(this.#initial);
	}

	/**
	 * Resolves a complete config by merging defaults with the given partial overrides.
	 * Used internally by `hub-nav` to merge component-level inputs with global defaults.
	 *
	 * @param overrides - Partial configuration from the component input.
	 * @returns A complete `HubNavConfig`.
	 */
	resolve(overrides: Partial<HubNavConfig>): HubNavConfig {
		return {
			...this.config(),
			...overrides
		};
	}
}
