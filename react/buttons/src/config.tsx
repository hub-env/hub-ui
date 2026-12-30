import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { HUB_BUTTONS_DEFAULTS, type HubButtonsConfig } from '../../../projects/buttons/src/lib/buttons-config.defaults';
import type { HubSemanticColor } from '../../../projects/buttons/src/lib/models/button.types';

/**
 * Defaults the buttons start from. It is a context and not a CSS variable because each button
 * writes its accent inline on itself, which no global stylesheet rule can override.
 */
export const HUB_BUTTONS_CONFIG = createContext<HubButtonsConfig>(HUB_BUTTONS_DEFAULTS);

export interface HubButtonsProviderProps {
	/** Accent of the buttons, FAB and speed dial that set no `color` of their own. @default 'primary' */
	color?: HubSemanticColor;
	/** The part of the application the defaults apply to. */
	children?: ReactNode;
}

/**
 * Sets the defaults every button inside starts from; a `color` written on a button still wins.
 * Each button reads them once, when it is created.
 *
 * ```tsx
 * <HubButtonsProvider color="dark">
 *   <App />
 * </HubButtonsProvider>
 * ```
 */
export function HubButtonsProvider({ color = HUB_BUTTONS_DEFAULTS.color, children }: HubButtonsProviderProps) {
	const config = useMemo(() => ({ color }), [color]);
	return <HUB_BUTTONS_CONFIG.Provider value={config}>{children}</HUB_BUTTONS_CONFIG.Provider>;
}

/** The accent a button uses: the one it is given, or the default it found when it was created. */
export function useHubButtonColor(color: HubSemanticColor | undefined): HubSemanticColor {
	const config = useContext(HUB_BUTTONS_CONFIG);
	const [initial] = useState(config.color);
	return color ?? initial;
}
