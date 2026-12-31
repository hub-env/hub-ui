import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { HubTranslationProvider } from 'react-hub-ui-utils';
import { DEFAULT_CORE_CONFIG } from '../../../projects/paginable/src/lib/constants/default-config';
import { PAGINABLE_DICTIONARIES } from '../../../projects/paginable/src/lib/paginable.dictionaries';
import { PaginationLogic } from '../../../projects/paginable/src/lib/services/pagination-logic';
import { reduceStateDefault, type ReducedStateDefault } from '../../../projects/paginable/src/lib/state-default';
import { mergeDeep } from '../../../projects/utils/src/lib/util-core';
import type { PaginableStateDefault, PaginableTableConfig, ResolvedStateDefault } from './types';

/** A component as React tells them apart: an object (`memo`, `lazy`, `forwardRef`) or a capitalised function. */
function isStateComponent(value: unknown): boolean {
	if (typeof value === 'object') return !!value && '$$typeof' in value;
	/* A minifier may give a loader declared on its own a capital, but it keeps its `import()`. */
	return typeof value === 'function' && /^[A-Z]/.test(value.name) && !/\bimport\(/.test(String(value));
}

/**
 * Runs a loader. A minifier renames functions, so what was taken for one may be a component: it
 * answers with no promise, or throws for using hooks outside React, and then it is the component.
 */
export function loadStateComponent(
	loader: () => Promise<ResolvedStateDefault['component']>
): Promise<ResolvedStateDefault['component']> {
	try {
		const answer = loader();
		if (typeof answer?.then === 'function') return answer;
	} catch {
		/* A component that uses hooks. */
	}
	return Promise.resolve(loader as unknown as ResolvedStateDefault['component']);
}

/** Reduces every way of declaring a default state to one shape. */
export function normalizeStateDefault(value: PaginableStateDefault | null | undefined) {
	return reduceStateDefault<ResolvedStateDefault['component']>(value, isStateComponent);
}

/** The configuration given to the closest {@link HubPaginableProvider}, merged by the services. */
export const PaginableConfigService = createContext<PaginableTableConfig | null>(null);

/** The configuration in force and what is read from it. */
export interface HubPaginable {
	config: Required<PaginableTableConfig>;
	readonly mapping: any;
	/** Merges the given configuration over the library defaults again. */
	initialize(): void;
}

/** Creates the configuration service outside a component. */
export function createHubPaginable(config: PaginableTableConfig = DEFAULT_CORE_CONFIG): HubPaginable {
	const service = {
		config: undefined as unknown as Required<PaginableTableConfig>,
		get mapping() {
			return service.config.mapping;
		},
		initialize() {
			service.config = mergeDeep(DEFAULT_CORE_CONFIG, config) as Required<PaginableTableConfig>;
		}
	};
	service.initialize();
	return service;
}

/** The components an application set for its loading, error and no-results states. */
export interface HubPaginableDefaults {
	loading(): ResolvedStateDefault | null;
	error(): ResolvedStateDefault | null;
	noResults(): ResolvedStateDefault | null;
	/** Runs the loaders. The provider calls it on mount. */
	preload(): Promise<void>;
	/** Calls `listener` when a loaded component becomes available. */
	subscribe(listener: () => void): () => void;
}

type StateKey = 'loading' | 'error' | 'noResults';

/** Creates the defaults service outside a component. */
export function createHubPaginableDefaults(paginable: HubPaginable = createHubPaginable()): HubPaginableDefaults {
	const states = paginable.config.states ?? {};
	const listeners = new Set<() => void>();
	const resolved: Record<StateKey, ResolvedStateDefault | null> = { loading: null, error: null, noResults: null };
	const pending: Array<[StateKey, ReducedStateDefault<ResolvedStateDefault['component']>]> = [];
	const publish = (key: StateKey, component: ResolvedStateDefault['component'], inputs: ResolvedStateDefault['inputs']) => {
		resolved[key] = { component, inputs };
		listeners.forEach((listener) => listener());
	};

	for (const key of ['loading', 'error', 'noResults'] as const) {
		const normalized = normalizeStateDefault(states[key]);
		if (normalized?.component) publish(key, normalized.component, normalized.inputs);
		else if (normalized) pending.push([key, normalized]);
	}

	return {
		loading: () => resolved.loading,
		error: () => resolved.error,
		noResults: () => resolved.noResults,
		preload: async () => {
			await Promise.all(
				pending.map(async ([key, { loader, inputs }]) => {
					if (loader && !resolved[key]) publish(key, await loadStateComponent(loader), inputs);
				})
			);
		},
		subscribe: (listener) => {
			listeners.add(listener);
			return () => void listeners.delete(listener);
		}
	};
}

/** Slices, searches and orders a collection held in the browser. */
export interface HubPagination extends PaginationLogic {}

/** Creates the pagination service outside a component. */
export function createHubPagination(): HubPagination {
	return new PaginationLogic();
}

/** The two services a provider shares with everything below it. */
export interface HubPaginableCore {
	paginable: HubPaginable;
	defaults: HubPaginableDefaults;
}

/** Creates what {@link HubPaginableProvider} gives, for use without it. */
export function paginableCoreProviders(config?: PaginableTableConfig): HubPaginableCore {
	const paginable = createHubPaginable(config);
	return { paginable, defaults: createHubPaginableDefaults(paginable) };
}

const CoreContext = createContext<HubPaginableCore | null>(null);
let shared: HubPaginableCore | null = null;
const sharedCore = () => (shared ??= paginableCoreProviders());
const sharedPagination = createHubPagination();

/** Props of {@link HubPaginableProvider}. */
export interface HubPaginableProviderProps {
	/** Configuration of the tables, lists and paginators below. It is read when the provider mounts. */
	config?: PaginableTableConfig;
	/** The part of the application that takes this configuration. */
	children?: ReactNode;
}

/** Configures the library for what is inside it and gives the built-in texts in the bundled languages. */
export function HubPaginableProvider({ config, children }: HubPaginableProviderProps) {
	const [core] = useState(() => paginableCoreProviders(config));
	useEffect(() => void core.defaults.preload(), [core]);
	return (
		<PaginableConfigService.Provider value={config ?? null}>
			<CoreContext.Provider value={core}>
				<HubTranslationProvider
					dictionaries={PAGINABLE_DICTIONARIES}
					language={core.paginable.config.language ?? 'en'}
					fallbackLanguage="en"
				>
					{children}
				</HubTranslationProvider>
			</CoreContext.Provider>
		</PaginableConfigService.Provider>
	);
}

/** The services of the closest provider, or the common ones without it. */
function useCore(): HubPaginableCore {
	const provided = useContext(CoreContext);
	const config = useContext(PaginableConfigService);
	/* A configuration given through the context alone, without the provider, still counts. */
	const own = useMemo(() => (!provided && config ? paginableCoreProviders(config) : null), [provided, config]);
	return provided ?? own ?? sharedCore();
}

/** The configuration service in force. */
export function useHubPaginable(): HubPaginable {
	return useCore().paginable;
}

/** The default state components in force. The component renders again when a loader finishes. */
export function useHubPaginableDefaults(): HubPaginableDefaults {
	const { defaults } = useCore();
	useSyncExternalStore(defaults.subscribe, defaults.loading, defaults.loading);
	useSyncExternalStore(defaults.subscribe, defaults.error, defaults.error);
	useSyncExternalStore(defaults.subscribe, defaults.noResults, defaults.noResults);
	return defaults;
}

/** The pagination service. */
export function useHubPagination(): HubPagination {
	return sharedPagination;
}
