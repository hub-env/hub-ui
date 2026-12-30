import { useMemo } from 'react';
import { useHubOutlet } from 'react-hub-ui-utils';
import { commonPortalConfig, useHubPortalConfig, type HubPortalConfig } from './config';
import { commonPortalStack, portalStackApi, type HubPortalStackApi } from './stack';

/** Opens portals with the default options of the application. It has the methods of the stack. */
export type HubPortal = HubPortalStackApi;

/** A portal service over a stack, which adds these defaults to what it opens. */
export function createHubPortal(
	config: HubPortalConfig = commonPortalConfig,
	stack: HubPortalStackApi = portalStackApi(commonPortalStack)
): HubPortal {
	return {
		open: (content, options) => stack.open(content, { ...config, ...options }),
		toggle: (content, options) => stack.toggle(content, { ...config, ...options }),
		get activeInstances() {
			return stack.activeInstances;
		},
		dismissAll: (reason) => stack.dismissAll(reason),
		hasOpenPortals: () => stack.hasOpenPortals()
	};
}

/** The portal service, with the closest defaults and `HubOutletProvider`. */
export function useHubPortal(): HubPortal {
	const config = useHubPortalConfig();
	const outlet = useHubOutlet();
	return useMemo(() => createHubPortal(config, portalStackApi(commonPortalStack, outlet)), [config, outlet]);
}
