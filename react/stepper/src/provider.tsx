import type { ReactNode } from 'react';
import { HubTranslationProvider } from 'react-hub-ui-utils';
import type { StepperConfig } from '../../../projects/stepper/src/lib/stepper-config';
import {
	DEFAULT_FALLBACK_LANGUAGE,
	DEFAULT_LANGUAGE,
	STEPPER_DICTIONARIES
} from '../../../projects/stepper/src/lib/stepper.dictionaries';

export interface HubStepperProviderProps extends StepperConfig {
	/** Language of the built-in controls. @default 'es' */
	language?: string;
	/** Language that fills what the one in use does not have. @default 'en' */
	fallbackLanguage?: string;
	/** The part of the application that takes these labels. */
	children?: ReactNode;
}

/**
 * Gives the built-in controls their labels in the bundled languages. It is a translation provider:
 * if your application has one already, add `STEPPER_DICTIONARIES` to its dictionaries instead.
 */
export function HubStepperProvider({
	language = DEFAULT_LANGUAGE,
	fallbackLanguage = DEFAULT_FALLBACK_LANGUAGE,
	children
}: HubStepperProviderProps) {
	return (
		<HubTranslationProvider dictionaries={STEPPER_DICTIONARIES} language={language} fallbackLanguage={fallbackLanguage}>
			{children}
		</HubTranslationProvider>
	);
}
