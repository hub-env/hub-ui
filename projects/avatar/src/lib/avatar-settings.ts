/**
 * What a configuration and the fallback rules decide, apart from any framework.
 */
import type { AvatarConfig } from './avatar-config';
import type { AvatarSource } from './sources/avatar-source.enum';
import type { Source } from './sources/source';

/** The configured priority first, with the sources it does not name behind it. */
export function configuredSources(config: AvatarConfig | null | undefined, defaults: AvatarSource[]): AvatarSource[] {
	const order = config?.sourcePriorityOrder;
	if (!order?.length) {
		return defaults;
	}
	const valid = [...new Set(order)].filter((source) => defaults.includes(source));
	return [...valid, ...defaults.filter((source) => !valid.includes(source))];
}

/** The configured palette, unless it is missing or empty. */
export function configuredColors(config: AvatarConfig | null | undefined, defaults: string[]): string[] {
	return config?.colors?.length ? config.colors : defaults;
}

/** The configured cache switch, or the default when it was not set. */
export function configuredDisableSrcCache(config: AvatarConfig | null | undefined, fallback: boolean): boolean {
	return config?.disableSrcCache ?? fallback;
}

/** The palette entry a text always gets, picked by the sum of its character codes. */
export function colorForText(text: string, colors: string[]): string {
	if (!text) {
		return 'transparent';
	}
	const sum = text.split('').reduce((total, letter) => total + letter.charCodeAt(0), 0);
	return colors[sum % colors.length];
}

/** Identifies a source across avatars, so a failed picture is not asked for twice. */
export function avatarSourceKey(source: Source): string {
	return source.sourceType + '-' + source.sourceId;
}
