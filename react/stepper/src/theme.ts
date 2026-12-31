import { inheritStepperTokens } from '../../../projects/stepper/src/lib/services/stepper-theme';

/** Writes design tokens of the stepper on the document. */
export interface HubStepperTheme {
	/** Takes token names without their `--hub-stepper-` prefix, with their values. */
	setTheme(theme: { [key: string]: string }): void;
}

/** The theme writer. It sets each token on the root element, and every stepper takes it over its default. */
export function createHubStepperTheme(): HubStepperTheme {
	return {
		setTheme(theme) {
			const { style } = document.documentElement;
			inheritStepperTokens(document, Object.keys(theme));
			for (const [name, value] of Object.entries(theme)) style.setProperty(`--hub-stepper-${name}`, value);
		}
	};
}

const shared = createHubStepperTheme();

/** The theme writer every component shares. */
export const useHubStepperTheme = (): HubStepperTheme => shared;
