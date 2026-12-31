import { inject, Injectable, InjectionToken, Provider } from '@angular/core';
import type { HubToastConfig } from '../models/toast.types';
import { HUB_TOAST_DEFAULT_CONFIG } from './toast-defaults';
import { resolveHubToastConfig } from './toast-stack';

export { HUB_TOAST_DEFAULT_CONFIG } from './toast-defaults';

/** Injection token for the global toast configuration. */
export const HUB_TOAST_CONFIG = new InjectionToken<Partial<HubToastConfig>>('HUB_TOAST_CONFIG');

/**
 * Registers the toast library providers.
 * Call inside `ApplicationConfig.providers` or a route's `providers` array.
 *
 * @param config - Partial global defaults merged over {@link HUB_TOAST_DEFAULT_CONFIG}.
 *
 * @example
 * ```typescript
 * export const appConfig: ApplicationConfig = {
 *   providers: [provideToast({ timeOut: 3000, progressBar: true })]
 * };
 * ```
 */
export function provideToast(config: Partial<HubToastConfig> = {}): Provider[] {
	return [{ provide: HUB_TOAST_CONFIG, useValue: config }];
}

/**
 * Resolves per-toast config by merging global defaults, the provider override,
 * and any per-call overrides. Injected by `HubToastService`.
 */
@Injectable({ providedIn: 'root' })
export class HubToastConfigService {
	private readonly _override = inject(HUB_TOAST_CONFIG, { optional: true }) ?? {};

	/** Returns the merged global config (default ← provider override). */
	get defaults(): HubToastConfig {
		const set = Object.entries(this._override).filter(([, value]) => value !== undefined);
		return { ...HUB_TOAST_DEFAULT_CONFIG, ...Object.fromEntries(set) };
	}

	/**
	 * Merges global defaults with per-call overrides into a final config.
	 *
	 * @param perCall - Per-call partial overrides.
	 * @returns Fully resolved config for one toast.
	 */
	resolve(perCall: Partial<HubToastConfig> = {}): HubToastConfig {
		return resolveHubToastConfig(HUB_TOAST_DEFAULT_CONFIG, this._override, perCall);
	}
}
