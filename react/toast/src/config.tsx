import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { HubToastConfig } from '../../../projects/toast/src/lib/models/toast-config.types';
import { HUB_TOAST_DEFAULT_CONFIG } from '../../../projects/toast/src/lib/services/toast-defaults';
import { resolveHubToastConfig } from '../../../projects/toast/src/lib/services/toast-stack';

export { HUB_TOAST_DEFAULT_CONFIG };

/** The options the toasts opened inside start from. */
export const HUB_TOAST_CONFIG = createContext<Partial<HubToastConfig>>({});

export interface HubToastProviderProps extends Partial<HubToastConfig> {
	/** Everything whose toasts start from these options. */
	children?: ReactNode;
}

/** Sets the default options of the toasts opened inside it, over {@link HUB_TOAST_DEFAULT_CONFIG}. */
export function HubToastProvider({ children, ...config }: HubToastProviderProps) {
	/* By content, so the service stays the same while the values do, and a prop left `undefined` keeps its default. */
	const key = JSON.stringify(config);
	const value = useMemo<Partial<HubToastConfig>>(
		() => Object.fromEntries(Object.entries(config).filter(([, option]) => option !== undefined)),
		[key]
	);
	return <HUB_TOAST_CONFIG.Provider value={value}>{children}</HUB_TOAST_CONFIG.Provider>;
}

/** Reads and merges toast options. */
export interface HubToastConfigApi {
	/** The library defaults with the overrides of the application on top. */
	readonly defaults: HubToastConfig;
	/** The options of one toast: the defaults with what the call asks for on top. */
	resolve(perCall?: Partial<HubToastConfig>): HubToastConfig;
}

/** The same as {@link useHubToastConfig}, outside a component. */
export function createHubToastConfig(override: Partial<HubToastConfig> = {}): HubToastConfigApi {
	return {
		get defaults() {
			const set = Object.entries(override).filter(([, value]) => value !== undefined);
			return { ...HUB_TOAST_DEFAULT_CONFIG, ...Object.fromEntries(set) };
		},
		resolve: (perCall) => resolveHubToastConfig(HUB_TOAST_DEFAULT_CONFIG, override, perCall)
	};
}

/** The toast options of the closest {@link HubToastProvider}. */
export function useHubToastConfig(): HubToastConfigApi {
	const override = useContext(HUB_TOAST_CONFIG);
	return useMemo(() => createHubToastConfig(override), [override]);
}
