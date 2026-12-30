import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { AvatarConfig } from '../../../projects/avatar/src/lib/avatar-config';
import { defaultColors, defaultSources } from '../../../projects/avatar/src/lib/avatar-defaults';
import {
	avatarSourceKey,
	colorForText,
	configuredColors,
	configuredSources
} from '../../../projects/avatar/src/lib/avatar-settings';
import { AvatarSource } from '../../../projects/avatar/src/lib/sources/avatar-source.enum';
import type { Source } from '../../../projects/avatar/src/lib/sources/source';

/** A request a custom service may answer with instead of a promise. An Observable of rxjs is one. */
export interface HubAvatarRequest {
	/** Calls `next` with the response, or `error` when there is none. */
	subscribe(next: (response: unknown) => void, error?: (reason: unknown) => void): { unsubscribe(): void };
}

/** The rules the avatars follow, and what they remember about the pictures that failed. */
export interface HubAvatarService {
	/** Source types, the one tried first at the start. */
	avatarSources: AvatarSource[];
	/** Colours the initials take their background from. */
	avatarColors: string[];
	/** Asks an address for the data of an avatar, as GitHub serves it. */
	fetchAvatar(avatarUrl: string): Promise<unknown>;
	/** The colour a text always gets. */
	getRandomColor(avatarText: string): string;
	/** Negative when the first type is tried before the second. */
	compareSources(sourceType1: AvatarSource, sourceType2: AvatarSource): number;
	/** Whether the type is one an avatar knows. */
	isSource(source: string): boolean;
	/** Whether the type is painted as text. */
	isTextAvatar(sourceType: AvatarSource): boolean;
	/** Whether this picture has already failed to load. */
	sourceHasFailedBefore(source: Source): boolean;
	/** Remembers that this picture failed, so no avatar asks for it again. */
	markSourceAsFailed(source: Source): void;
}

/** A service of your own for {@link HubAvatarProvider}; it may answer with a promise or a request. */
export type HubAvatarServiceOverride = Omit<HubAvatarService, 'fetchAvatar'> & {
	fetchAvatar(avatarUrl: string): Promise<unknown> | HubAvatarRequest;
};

/** A service of its own, for use outside a component. */
export function createHubAvatar(config: AvatarConfig = {}): HubAvatarService {
	const failed = new Set<string>();
	const service: HubAvatarService = {
		avatarSources: configuredSources(config, defaultSources),
		avatarColors: configuredColors(config, defaultColors),
		fetchAvatar: async (avatarUrl) => {
			const response = await fetch(avatarUrl);
			if (!response.ok) throw new Error(`Avatar request failed with status ${response.status}`);
			return response.json();
		},
		getRandomColor: (avatarText) => colorForText(avatarText, service.avatarColors),
		compareSources: (first, second) => service.avatarSources.indexOf(first) - service.avatarSources.indexOf(second),
		isSource: (source) => service.avatarSources.includes(source as AvatarSource),
		isTextAvatar: (sourceType) => sourceType === AvatarSource.INITIALS || sourceType === AvatarSource.VALUE,
		sourceHasFailedBefore: (source) => failed.has(avatarSourceKey(source)),
		markSourceAsFailed: (source) => void failed.add(avatarSourceKey(source))
	};
	return service;
}

interface AvatarSetup {
	readonly config: AvatarConfig;
	readonly service: HubAvatarServiceOverride;
}

const SetupContext = createContext<AvatarSetup | null>(null);

/* Shared by every avatar with no provider above, so a picture that failed is not asked for again. */
let common: AvatarSetup | null = null;
const commonSetup = (): AvatarSetup => (common ??= { config: {}, service: createHubAvatar() });

/** The configuration and the service that apply where it is called. */
export function useHubAvatarSetup(): AvatarSetup {
	return useContext(SetupContext) ?? commonSetup();
}

/** The avatar service of the closest {@link HubAvatarProvider}, or the common one. */
export function useHubAvatar(): HubAvatarService {
	/* A custom service reaches here as it is; only the avatars care how it answers. */
	return useHubAvatarSetup().service as HubAvatarService;
}

export interface HubAvatarProviderProps extends AvatarConfig {
	/** Replaces the service, to fetch avatars your own way. */
	service?: HubAvatarServiceOverride;
	/** Part of the application it applies to. */
	children?: ReactNode;
}

/** Configures the avatars inside it: source priority, palette and image cache. */
export function HubAvatarProvider({ colors, sourcePriorityOrder, disableSrcCache, service, children }: HubAvatarProviderProps) {
	/* By content, so arrays written inline do not forget what failed on every render. */
	const key = JSON.stringify({ colors, sourcePriorityOrder, disableSrcCache });
	const config = useMemo<AvatarConfig>(() => JSON.parse(key), [key]);
	const own = useMemo(() => createHubAvatar(config), [config]);
	const setup = useMemo(() => ({ config, service: service ?? own }), [config, service, own]);
	return <SetupContext.Provider value={setup}>{children}</SetupContext.Provider>;
}
