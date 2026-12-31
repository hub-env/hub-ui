import { createContext, useContext, useState, type ReactNode } from 'react';
import { MODAL_DEFAULTS } from '../../../projects/modal/src/lib/modal-defaults';
import type { HubModalPlacement } from '../../../projects/modal/src/lib/modal-placement';
import type { HubModalOptions } from './types';

/** Options every modal starts from. Change them to change them for every modal opened later. */
export interface HubModalConfig extends HubModalOptions<any> {
	/** Whether opening and closing are animated. */
	animation: boolean;
	/** Whether there is a backdrop, or a static one. */
	backdrop: boolean | 'static';
	/** Accessible name of the close button. */
	closeAriaLabel: string;
	/** Whether the header has a close button. */
	closeButton: boolean;
	/** Whether the Back button closes a modal. */
	closeOnBack: boolean;
	/** Whether a change of page dismisses a modal. */
	closeOnNavigation: boolean;
	/** Where the dialog sits. */
	placement: HubModalPlacement;
	/** Whether the dialog opens as a drawer. */
	offcanvas: boolean;
	/** Whether the dialog fills the screen. */
	fullscreen: NonNullable<HubModalOptions['fullscreen']>;
	/** Whether `Escape` dismisses a modal. */
	keyboard: boolean;
	/** Elements of the content that dismiss the modal when clicked. */
	dismissSelector: string;
	/** Elements of the content that close the modal when clicked. */
	closeSelector: string;
}

/** Creates a set of default options, starting from those of the library. */
export function createHubModalConfig(defaults?: HubModalOptions<any>): HubModalConfig {
	return { animation: true, ...MODAL_DEFAULTS, ...defaults };
}

/** The defaults of the application, the ones that apply without a provider. */
export const commonModalConfig = /* @__PURE__ */ createHubModalConfig();

/** Default options of the modals opened under it. */
export const HubModalConfigContext = createContext<HubModalConfig>(commonModalConfig);

/** Props of {@link HubModalConfigProvider}. */
export interface HubModalConfigProviderProps extends HubModalOptions<any> {
	/** The part of the application these defaults apply to. */
	children?: ReactNode;
}

/** Sets the default options of the modals opened by the components under it. */
export function HubModalConfigProvider({ children, ...defaults }: HubModalConfigProviderProps) {
	const [config] = useState(() => createHubModalConfig());
	const [written] = useState(() => new Set<string>());
	/*
	 * Only what the props say is written, so a default changed by hand on the object lasts while no
	 * prop speaks of it. A prop left `undefined` says nothing.
	 */
	const given = Object.fromEntries(Object.entries(defaults).filter(([, value]) => value !== undefined));
	const values = config as unknown as Record<string, unknown>;
	for (const name of written)
		if (!(name in given)) {
			values[name] = (createHubModalConfig() as unknown as Record<string, unknown>)[name];
			written.delete(name);
		}
	Object.keys(given).forEach((name) => written.add(name));
	Object.assign(config, given);
	return <HubModalConfigContext.Provider value={config}>{children}</HubModalConfigContext.Provider>;
}

/** The default options that apply here. */
export function useHubModalConfig(): HubModalConfig {
	return useContext(HubModalConfigContext);
}
