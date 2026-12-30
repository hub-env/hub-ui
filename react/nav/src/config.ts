import { createContext, useSyncExternalStore } from 'react';
import type { HubNavConfig } from '../../../projects/nav/src/models/nav-config.model';
import { DEFAULT_NAV_CONFIG } from '../../../projects/nav/src/services/nav-config-defaults';

/** Configuration shared by every nav. */
export interface HubNavConfigApi {
	/** Gives a function that reads the current configuration. */
	getConfig(): () => HubNavConfig;
	/** A copy of the default values. */
	getDefaults(): HubNavConfig;
	/** Merges values into the current configuration. */
	updateConfig(partial: Partial<HubNavConfig>): void;
	/** Goes back to the default values. */
	resetToDefaults(): void;
	/** The current configuration with these values over it. */
	resolve(overrides: Partial<HubNavConfig>): HubNavConfig;
}

interface ConfigStore extends HubNavConfigApi {
	subscribe(listener: () => void): () => void;
	snapshot(): HubNavConfig;
}

/** Creates a configuration of its own, such as for a test. */
export function createHubNavConfig(): HubNavConfigApi {
	const listeners = new Set<() => void>();
	let current: HubNavConfig = { ...DEFAULT_NAV_CONFIG };
	const read = () => current;
	const write = (next: HubNavConfig) => {
		current = next;
		listeners.forEach((listener) => listener());
	};
	const store: ConfigStore = {
		getConfig: () => read,
		getDefaults: () => ({ ...DEFAULT_NAV_CONFIG }),
		updateConfig: (partial) => write({ ...current, ...partial }),
		resetToDefaults: () => write({ ...DEFAULT_NAV_CONFIG }),
		resolve: (overrides) => ({ ...current, ...overrides }),
		subscribe: (listener) => {
			listeners.add(listener);
			return () => void listeners.delete(listener);
		},
		snapshot: read
	};
	return store;
}

const common = createHubNavConfig() as ConfigStore;

/** The configuration every nav starts from. The component follows its changes. */
export function useHubNavConfig(): HubNavConfigApi {
	useSyncExternalStore(common.subscribe, common.snapshot, common.snapshot);
	return common;
}

/** Initial configuration of an application. `HubNav` does not read it: use `useHubNavConfig`. */
export const HUB_NAV_CONFIG = createContext<Partial<HubNavConfig>>({});
