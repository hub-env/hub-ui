import { createContext, useContext, useMemo, type ReactNode } from 'react';
import {
	selectConfigDefaults,
	type SelectConfig
} from '../../../../projects/forms/src/lib/select/engine/lib/services/select-config';

/** Texts and behaviour that every select shares unless it says otherwise. */
export type HubSelectConfig = SelectConfig;

/** What every select below shares. {@link HubSelectConfigProvider} changes it. */
export const HUB_SELECT_CONFIG = createContext<HubSelectConfig>(selectConfigDefaults);

export interface HubSelectConfigProviderProps extends Partial<HubSelectConfig> {
	/** The part of the application whose selects use these settings. */
	children?: ReactNode;
}

/**
 * Sets the texts and the behaviour of the selects inside it. What it leaves out keeps the value of
 * the closest provider around it, or the one of the library.
 *
 * ```tsx
 * <HubSelectConfigProvider notFoundText={t('select.empty')} clearAllText={t('select.clear')}>…</HubSelectConfigProvider>
 * ```
 */
export function HubSelectConfigProvider({ children, ...given }: HubSelectConfigProviderProps) {
	const around = useContext(HUB_SELECT_CONFIG);
	const written = Object.entries(given).filter(([, value]) => value !== undefined);
	const key = JSON.stringify(written);
	const config = useMemo<HubSelectConfig>(() => ({ ...around, ...Object.fromEntries(JSON.parse(key)) }), [around, key]);
	return <HUB_SELECT_CONFIG.Provider value={config}>{children}</HUB_SELECT_CONFIG.Provider>;
}

/** The texts and the behaviour that a select in this place has. */
export const useHubSelectConfig = (): HubSelectConfig => useContext(HUB_SELECT_CONFIG);
