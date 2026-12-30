import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { hubOutlet, useHubOutlet, type HubOutlet } from '../../utils/src/outlet';
import { HUB_ACTION_SHEET_DEFAULTS } from '../../../projects/action-sheet/src/lib/action-sheet.defaults';
import { resolveActionSheetOptions } from '../../../projects/action-sheet/src/lib/components/action-sheet/action-sheet-view';
import type {
	HubActionSheetConfig,
	HubActionSheetOptions
} from '../../../projects/action-sheet/src/lib/models/action-sheet.types';
import { HubActionSheetRef } from './ref';
import { HostedActionSheet, type HubActionSheetHandle } from './sheet';

/** The defaults every sheet below starts from. */
export const HUB_ACTION_SHEET_CONFIG = createContext<HubActionSheetConfig>(HUB_ACTION_SHEET_DEFAULTS);

export interface HubActionSheetProviderProps extends Partial<HubActionSheetConfig> {
	/** Part of the application whose sheets take these defaults. */
	children?: ReactNode;
}

/** Sets the defaults of the sheets opened inside it. A single `open()` call still overrides them. */
export function HubActionSheetProvider({ children, ...config }: HubActionSheetProviderProps) {
	/* By content, so the service stays the same while the values do. */
	const key = JSON.stringify(config);
	const value = useMemo(() => ({ ...HUB_ACTION_SHEET_DEFAULTS, ...JSON.parse(key) }), [key]);
	return <HUB_ACTION_SHEET_CONFIG.Provider value={value}>{children}</HUB_ACTION_SHEET_CONFIG.Provider>;
}

/** Opens action sheets. */
export interface HubActionSheet {
	/**
	 * Puts a sheet on the page and returns the handle to its outcome. What `options` leaves out
	 * comes from the defaults.
	 */
	open<D = unknown>(options: HubActionSheetOptions<D>): HubActionSheetRef<D>;
}

/** The service, for use outside a component. */
export function createHubActionSheet(
	config: Partial<HubActionSheetConfig> = {},
	outlet: () => HubOutlet = hubOutlet
): HubActionSheet {
	const defaults = { ...HUB_ACTION_SHEET_DEFAULTS, ...config };
	return {
		open<D = unknown>(options: HubActionSheetOptions<D>) {
			const ref = new HubActionSheetRef<D>();
			/* Read before the sheet takes the focus, to give it back afterwards. */
			const previouslyFocused = document.activeElement as HTMLElement | null;
			let sheet: HubActionSheetHandle | null = null;
			const host = document.body.appendChild(document.createElement('hub-action-sheet'));
			const entry = outlet().open(
				<HostedActionSheet
					ref={(handle) => void (sheet = handle)}
					host={host}
					options={resolveActionSheetOptions(defaults, options)}
					sheetRef={ref}
				/>,
				host
			);
			ref.registerTeardown(() => {
				const leave = () => {
					entry.close();
					host.remove();
					previouslyFocused?.focus?.();
				};
				if (sheet) sheet.playExit(leave);
				else leave();
			});
			return ref;
		}
	};
}

/** The service, with the closest defaults. */
export function useHubActionSheet(): HubActionSheet {
	const config = useContext(HUB_ACTION_SHEET_CONFIG);
	const outlet = useHubOutlet();
	return useMemo(() => createHubActionSheet(config, outlet), [config, outlet]);
}
