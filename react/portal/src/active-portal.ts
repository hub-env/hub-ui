import { createContext, useContext } from 'react';
import type { HubPortalUpdatableOptions } from './types';

/**
 * The portal as its own content sees it. The content receives it as the `activePortal` prop, and
 * any component inside can ask for it with {@link useHubActivePortal}.
 */
export class HubActivePortal {
	/** Updates options of the open portal. */
	update(options: HubPortalUpdatableOptions): void {}
	/** Closes the portal, which resolves `HubPortalRef.result` with this value. */
	close(result?: any): void {}
	/** Dismisses the portal, which rejects `HubPortalRef.result` with this reason. */
	dismiss(reason?: any): void {}
}

/** Gives the components inside a portal the portal they are in. */
export const HubActivePortalContext = createContext<HubActivePortal | null>(null);

/** The portal the component is in, or `null` outside one. */
export function useHubActivePortal(): HubActivePortal | null {
	return useContext(HubActivePortalContext);
}
