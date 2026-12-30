import { createContext, useContext, useState, type ReactNode } from 'react';
import { PORTAL_DEFAULTS } from '../../../projects/portal/src/lib/portal-stack-core';
import type { HubPortalOptions } from './types';

/** Options every portal starts from. Change them to change them for every portal opened later. */
export interface HubPortalConfig extends HubPortalOptions {
	/** Whether opening and closing are animated. */
	animation: boolean;
	/** Whether `Escape` dismisses a portal. */
	keyboard: boolean;
	/** Elements of the content that dismiss the portal when clicked. */
	dismissSelector: string;
	/** Elements of the content that close the portal when clicked. */
	closeSelector: string;
}

/** Creates a set of default options, starting from those of the library. */
export function createHubPortalConfig(defaults?: HubPortalOptions): HubPortalConfig {
	return { ...PORTAL_DEFAULTS, ...defaults };
}

/** The defaults of the application, the ones that apply without a provider. */
export const commonPortalConfig = /* @__PURE__ */ createHubPortalConfig();

/** Default options of the portals opened under it. */
export const HubPortalConfigContext = createContext<HubPortalConfig>(commonPortalConfig);

/** Props of {@link HubPortalConfigProvider}. */
export interface HubPortalConfigProviderProps extends HubPortalOptions {
	/** The part of the application these defaults apply to. */
	children?: ReactNode;
}

/** Sets the default options of the portals opened by the components under it. */
export function HubPortalConfigProvider({ children, ...defaults }: HubPortalConfigProviderProps) {
	const [config] = useState(() => createHubPortalConfig());
	Object.assign(config, PORTAL_DEFAULTS, defaults);
	return <HubPortalConfigContext.Provider value={config}>{children}</HubPortalConfigContext.Provider>;
}

/** The default options that apply here. */
export function useHubPortalConfig(): HubPortalConfig {
	return useContext(HubPortalConfigContext);
}
