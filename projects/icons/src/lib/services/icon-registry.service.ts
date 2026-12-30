import { inject, Injectable } from '@angular/core';
import { HubIconRenderSpec } from '../models/icon-render-spec';
import { iconCssVars, resolveIcon } from './icon-reference';
import { HUB_ICONS_CONFIG } from './icons-config';

/**
 * Resolves icon references to {@link HubIconRenderSpec}s using the packs
 * registered via `provideHubIcons()`. Supports the `pack:variant:name`
 * (or `pack:name`) shorthand in the `name`, with explicit `pack` / `variant`
 * inputs taking precedence.
 */
@Injectable({ providedIn: 'root' })
export class HubIconRegistry {
	readonly #config = inject(HUB_ICONS_CONFIG);

	/**
	 * Resolves an icon to its render spec.
	 *
	 * @param name - Icon name, optionally in `pack:variant:name` / `pack:name` form.
	 * @param pack - Explicit pack key (overrides a shorthand pack and `defaultPack`).
	 * @param variant - Explicit variant (overrides a shorthand variant and the pack default).
	 * @returns The render spec for the icon.
	 * @throws If no pack can be determined or the pack key is unknown.
	 */
	resolve(name: string, pack?: string, variant?: string): HubIconRenderSpec {
		return resolveIcon(this.#config, 'Set `defaultPack` in provideHubIcons() or pass a [pack].', name, pack, variant);
	}

	/**
	 * Returns the `cssVars` bridge of the pack that would handle the given
	 * reference, if any. The reference is expanded exactly as {@link resolve}
	 * expands it, so the bridge always comes from the pack that draws the icon —
	 * including when the pack only travels inside the `pack:variant:name`
	 * shorthand instead of the explicit `pack` argument.
	 *
	 * @param pack - Explicit pack key; wins over a shorthand pack and `defaultPack`.
	 * @param name - Icon name, optionally in `pack:variant:name` / `pack:name` form.
	 * @returns The pack's CSS-variable bridge, or `undefined`.
	 */
	cssVars(pack?: string, name?: string): Readonly<Record<string, string>> | undefined {
		return iconCssVars(this.#config, pack, name);
	}
}
