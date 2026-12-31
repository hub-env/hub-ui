import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { PANELS_DEFAULTS } from '../../../projects/panels/src/lib/utils/panels-defaults';

/** Defaults of every panels container under a {@link HubPanelsConfigProvider}. */
export type HubPanelsConfig = typeof PANELS_DEFAULTS;

/** Holds the defaults of the panels containers below. */
export const HubPanelsConfigContext = createContext<HubPanelsConfig>(PANELS_DEFAULTS);

/** Props of {@link HubPanelsConfigProvider}. */
export interface HubPanelsConfigProviderProps {
	/** Values that replace the defaults; the rest are inherited from the provider above. */
	config: Partial<HubPanelsConfig>;
	/** Everything whose panels take these defaults. */
	children?: ReactNode;
}

/** Changes the defaults of the panels containers inside it. */
export function HubPanelsConfigProvider({ config, children }: HubPanelsConfigProviderProps) {
	const inherited = useContext(HubPanelsConfigContext);
	/* An option left `undefined`, as a forwarded prop is, keeps the value from above. */
	const value = useMemo(() => {
		const given = Object.fromEntries(Object.entries(config).filter(([, own]) => own !== undefined));
		return { ...inherited, ...given };
	}, [inherited, config]);
	return <HubPanelsConfigContext.Provider value={value}>{children}</HubPanelsConfigContext.Provider>;
}

/** The defaults that apply here. */
export function useHubPanelsConfig(): HubPanelsConfig {
	return useContext(HubPanelsConfigContext);
}
