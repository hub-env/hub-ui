import { useContext, useMemo } from 'react';
import { defaultHubIconsConfig } from '../../../projects/icons/src/lib/models/default-icons-config';
import type { HubIconRenderSpec } from '../../../projects/icons/src/lib/models/icon-render-spec';
import type { HubIconsConfig } from '../../../projects/icons/src/lib/models/icons-config';
import { iconCssVars, resolveIcon } from '../../../projects/icons/src/lib/services/icon-reference';
import { HUB_ICONS_CONFIG } from './config';

const MISSING_PACK = 'Set `defaultPack` in HubIconsProvider or pass a `pack`.';

/** Resolves icon references with the registered packs. */
export interface HubIconRegistry {
	/**
	 * @param name Icon name, optionally as `pack:variant:name` or `pack:name`.
	 * @param pack Pack key, which wins over the shorthand and over `defaultPack`.
	 * @param variant Variant, which wins over the shorthand and over the default of the pack.
	 * @throws When no pack can be determined or the key is unknown.
	 */
	resolve(name: string, pack?: string, variant?: string): HubIconRenderSpec;
	/** The custom properties of the pack that would draw the reference, if it declares any. */
	cssVars(pack?: string, name?: string): Readonly<Record<string, string>> | undefined;
}

/** Creates a registry outside a component. */
export function createHubIconRegistry(config: HubIconsConfig = defaultHubIconsConfig): HubIconRegistry {
	return {
		resolve: (name, pack, variant) => resolveIcon(config, MISSING_PACK, name, pack, variant),
		cssVars: (pack, name) => iconCssVars(config, pack, name)
	};
}

/** The registry of the closest `HubIconsProvider`. */
export function useHubIconRegistry(): HubIconRegistry {
	const config = useContext(HUB_ICONS_CONFIG);
	return useMemo(() => createHubIconRegistry(config), [config]);
}
