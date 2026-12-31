import { createContext, useContext, useMemo, useSyncExternalStore } from 'react';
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
	/** Goes back to the configuration the application started with: the defaults plus `HUB_NAV_CONFIG`. */
	resetToDefaults(): void;
	/** The current configuration with these values over it. */
	resolve(overrides: Partial<HubNavConfig>): HubNavConfig;
}

interface ConfigStore extends HubNavConfigApi {
	subscribe(listener: () => void): () => void;
	/** What `updateConfig` has set, which wins over `HUB_NAV_CONFIG`. */
	changes(): Partial<HubNavConfig>;
}

/** The configuration of a store for an application that starts from `provided`. */
function configOver(store: ConfigStore, provided: Partial<HubNavConfig>): HubNavConfigApi {
	const resolve = (overrides: Partial<HubNavConfig>): HubNavConfig => ({
		...DEFAULT_NAV_CONFIG,
		...provided,
		...store.changes(),
		...overrides
	});
	const read = () => resolve({});
	return { ...store, getConfig: () => read, resolve };
}

function createStore(): ConfigStore {
	const listeners = new Set<() => void>();
	let changes: Partial<HubNavConfig> = {};
	const write = (next: Partial<HubNavConfig>) => {
		changes = next;
		listeners.forEach((listener) => listener());
	};
	const read = (): HubNavConfig => ({ ...DEFAULT_NAV_CONFIG, ...changes });
	return {
		getConfig: () => read,
		getDefaults: () => ({ ...DEFAULT_NAV_CONFIG }),
		updateConfig: (partial) => write({ ...changes, ...partial }),
		resetToDefaults: () => write({}),
		resolve: (overrides) => ({ ...read(), ...overrides }),
		subscribe: (listener) => {
			listeners.add(listener);
			return () => void listeners.delete(listener);
		},
		changes: () => changes
	};
}

/** Creates a configuration of its own, such as for a test. */
export function createHubNavConfig(): HubNavConfigApi {
	return createStore();
}

const common = createStore();

/**
 * The initial configuration of an application. Each option is taken from the `config` of a nav, then
 * from `updateConfig`, then from here and last from the defaults of the library.
 */
export const HUB_NAV_CONFIG = createContext<Partial<HubNavConfig>>({});

/** The configuration every nav starts from. The component follows its changes. */
export function useHubNavConfig(): HubNavConfigApi {
	const provided = useContext(HUB_NAV_CONFIG);
	useSyncExternalStore(common.subscribe, common.changes, common.changes);
	return useMemo(() => configOver(common, provided), [provided]);
}
