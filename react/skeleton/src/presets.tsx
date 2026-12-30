import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { HubSkeletonPreset } from '../../../projects/skeleton/src/lib/models/hub-skeleton.types';
import { mergeHubSkeletonPresets } from '../../../projects/skeleton/src/lib/utils/hub-skeleton-view';

/** Groups of custom presets that the skeletons below can use, the outermost first. */
export const HUB_SKELETON_PRESETS = createContext<readonly (readonly HubSkeletonPreset[])[]>([]);

export interface HubSkeletonPresetsProviderProps {
	/** Presets to add to the catalogue. One with the name of an existing preset replaces it. */
	presets: readonly HubSkeletonPreset[];
	/** Part of the application that can use them. */
	children?: ReactNode;
}

/** Registers custom presets for the skeletons inside it. Providers add up, and the inner one wins. */
export function HubSkeletonPresetsProvider({ presets, children }: HubSkeletonPresetsProviderProps) {
	const outer = useContext(HUB_SKELETON_PRESETS);
	const groups = useMemo(() => [...outer, presets], [outer, presets]);
	return <HUB_SKELETON_PRESETS.Provider value={groups}>{children}</HUB_SKELETON_PRESETS.Provider>;
}

/** The catalogue of presets: the bundled ones and those registered on top. */
export interface HubSkeletonPresetRegistry {
	/** All presets by name. */
	readonly presets: ReadonlyMap<string, HubSkeletonPreset>;
	/** The preset with this name, if there is one. */
	getPreset(name: string): HubSkeletonPreset | undefined;
}

/** A catalogue with these groups of custom presets, for use outside a component. */
export function createHubSkeletonPresetRegistry(
	groups: readonly (readonly HubSkeletonPreset[])[] = []
): HubSkeletonPresetRegistry {
	const presets = mergeHubSkeletonPresets(groups);
	return { presets, getPreset: (name) => presets.get(name) };
}

/** The catalogue that applies where it is called. */
export function useHubSkeletonPresetRegistry(): HubSkeletonPresetRegistry {
	const groups = useContext(HUB_SKELETON_PRESETS);
	return useMemo(() => createHubSkeletonPresetRegistry(groups), [groups]);
}
