import { createContext, useMemo, type ReactNode } from 'react';
import {
	defaultHubSignatureConfig,
	type HubSignatureConfig,
	type HubSignatureLabels
} from '../../../projects/signature/src/lib/utils/signature-labels';

/** Labels shared by every signature field. {@link HubSignatureProvider} changes them. */
export const HUB_SIGNATURE_CONFIG = createContext<HubSignatureConfig>(defaultHubSignatureConfig);

export interface HubSignatureProviderProps {
	/** The part of the application that gets these labels. */
	children?: ReactNode;
	/** Labels to override, fixed or as streams. The ones left out keep the English text. */
	labels?: Partial<HubSignatureLabels>;
}

/**
 * Overrides the labels of the signature fields inside it. For the translations of an application,
 * `HubTranslationAdapterProvider` of `react-hub-ui-utils` reaches every Hub UI package at once.
 *
 * ```tsx
 * <HubSignatureProvider labels={{ clear: 'Erase' }}>…</HubSignatureProvider>
 * ```
 */
export function HubSignatureProvider({ children, labels }: HubSignatureProviderProps) {
	const config = useMemo(() => ({ labels: { ...labels } }), [labels]);
	return <HUB_SIGNATURE_CONFIG.Provider value={config}>{children}</HUB_SIGNATURE_CONFIG.Provider>;
}
