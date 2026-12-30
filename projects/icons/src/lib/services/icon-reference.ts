import { HubIconRenderSpec } from '../models/icon-render-spec';
import { HubIconPack } from '../models/icon-pack';
import { HubIconsConfig } from '../models/icons-config';

/** Parsed icon reference after expanding the `pack:variant:name` shorthand. */
interface ResolvedRef {
	pack?: string;
	variant?: string;
	name: string;
}

/**
 * Expands the `pack:variant:name` / `pack:name` shorthand, honouring explicit
 * `pack` / `variant` arguments over the shorthand parts.
 */
function parse(name: string, pack?: string, variant?: string): ResolvedRef {
	if (name.includes(':')) {
		const parts = name.split(':');
		if (parts.length >= 3) {
			return { pack: pack ?? parts[0], variant: variant ?? parts[1], name: parts.slice(2).join(':') };
		}
		if (parts.length === 2) {
			return { pack: pack ?? parts[0], variant, name: parts[1] };
		}
	}
	return { pack, variant, name };
}

/**
 * Looks up a pack by key (or the default), with actionable errors.
 *
 * @param config - Registered packs.
 * @param missingHint - How to fix a missing pack, in the words of the framework that asks.
 * @param pack - Pack key, if the reference carries one.
 */
function findPack(config: HubIconsConfig, missingHint: string, pack?: string): HubIconPack {
	const key = pack ?? config.defaultPack;
	if (!key) {
		throw new Error(`[ng-hub-ui-icons] No icon pack specified and no \`defaultPack\` configured. ${missingHint}`);
	}
	const resolved = config.packs[key];
	if (!resolved) {
		const registered = Object.keys(config.packs).join(', ') || '(none)';
		throw new Error(`[ng-hub-ui-icons] Unknown icon pack "${key}". Registered packs: ${registered}.`);
	}
	return resolved;
}

/**
 * Resolves an icon to its render spec with the packs of a configuration.
 *
 * @throws If no pack can be determined or the pack key is unknown.
 */
export function resolveIcon(
	config: HubIconsConfig,
	missingHint: string,
	name: string,
	pack?: string,
	variant?: string
): HubIconRenderSpec {
	const ref = parse(name, pack, variant);
	return findPack(config, missingHint, ref.pack).resolve(ref.name, ref.variant);
}

/** The `cssVars` bridge of the pack that would draw the reference, if it has one. */
export function iconCssVars(
	config: HubIconsConfig,
	pack?: string,
	name?: string
): Readonly<Record<string, string>> | undefined {
	const key = parse(name ?? '', pack).pack ?? config.defaultPack;
	return key ? config.packs[key]?.cssVars : undefined;
}
