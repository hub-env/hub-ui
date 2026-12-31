import { createContext, useMemo, type ReactNode } from 'react';
import {
	defaultHubFormsConfig,
	resolveHubFormsConfig,
	type DeepPartial,
	type HubFormsConfig
} from '../../../../projects/forms/src/lib/services/forms-defaults';

/** Messages, motion and labels of every field below. {@link HubFormsProvider} changes them. */
export const HUB_FORMS_CONFIG = createContext<HubFormsConfig>(defaultHubFormsConfig);

export interface HubFormsProviderProps {
	/** The part of the application whose fields use these settings. */
	children?: ReactNode;
	/** Builds the message of a validation error. HTML is allowed. */
	invalidFeedbackTemplateFn?: HubFormsConfig['invalidFeedbackTemplateFn'];
	/** Shows the success state of the fields that are touched and valid. @default false */
	showValid?: boolean;
	/** How the messages under a field appear and go. @default 'collapse' */
	feedbackAnimation?: HubFormsConfig['feedbackAnimation'];
	/** Labels, formats and first day of the week of the datepicker. */
	datepicker?: DeepPartial<HubFormsConfig['datepicker']>;
	/** Labels of the file field. */
	fileInput?: Partial<HubFormsConfig['fileInput']>;
	/** Labels of the password field: the show and hide button, Caps Lock, strength. */
	password?: Partial<HubFormsConfig['password']>;
	/** Palette and labels of the colour field. */
	color?: Partial<HubFormsConfig['color']>;
}

/**
 * Sets the defaults of the fields inside it. What it leaves out keeps the value of the library.
 *
 * ```tsx
 * <HubFormsProvider invalidFeedbackTemplateFn={(key) => t(`errors.${key}`)}>…</HubFormsProvider>
 * ```
 */
export function HubFormsProvider({ children, ...config }: HubFormsProviderProps) {
	const { invalidFeedbackTemplateFn, showValid, feedbackAnimation, datepicker, fileInput, password, color } = config;
	const resolved = useMemo(() => {
		const given = { invalidFeedbackTemplateFn, showValid, feedbackAnimation, datepicker, fileInput, password, color };
		const written = Object.entries(given).filter(([, value]) => value !== undefined);
		return resolveHubFormsConfig(Object.fromEntries(written) as DeepPartial<HubFormsConfig>);
	}, [invalidFeedbackTemplateFn, showValid, feedbackAnimation, datepicker, fileInput, password, color]);
	return <HUB_FORMS_CONFIG.Provider value={resolved}>{children}</HUB_FORMS_CONFIG.Provider>;
}
