/** Writes design tokens of the stepper on the document. */
export interface HubStepperTheme {
	/** Takes token names without their `--hub-stepper-` prefix, with their values. */
	setTheme(theme: { [key: string]: string }): void;
}

/** The theme writer. It sets each token as a custom property of the root element. */
export function createHubStepperTheme(): HubStepperTheme {
	return {
		setTheme(theme) {
			const { style } = document.documentElement;
			for (const [name, value] of Object.entries(theme)) style.setProperty(`--hub-stepper-${name}`, value);
		}
	};
}

const shared = createHubStepperTheme();

/** The theme writer every component shares. */
export const useHubStepperTheme = (): HubStepperTheme => shared;
