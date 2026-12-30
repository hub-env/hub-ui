import { HubIconPack } from './icon-pack';

/**
 * Configuration of the icons for the whole application: the available packs and,
 * optionally, the pack used when a call site omits `pack`.
 */
export interface HubIconsConfig {
	/** Pack key used when `<hub-icon>` / `[hubIcon]` does not specify one. */
	readonly defaultPack?: string;
	/** Registered packs, keyed by the name referenced at call sites. */
	readonly packs: Readonly<Record<string, HubIconPack>>;
}
