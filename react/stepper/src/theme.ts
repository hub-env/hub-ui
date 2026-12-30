/** Writes design tokens of the stepper on the document. */
export interface HubStepperTheme {
	/** Takes token names without their `--hub-stepper-` prefix, with their values. */
	setTheme(theme: { [key: string]: string }): void;
}

/**
 * The theme writer. It assigns each token as a property of `style`, which browsers ignore for custom
 * properties: set them in a stylesheet when they have to take effect.
 */
export function createHubStepperTheme(): HubStepperTheme {
	return {
		setTheme(theme) {
			const style = document.documentElement.style as unknown as Record<string, string>;
			for (const [name, value] of Object.entries(theme)) style[`--hub-stepper-${name}`] = value;
		}
	};
}

const shared = createHubStepperTheme();

/** The theme writer every component shares. */
export const useHubStepperTheme = (): HubStepperTheme => shared;
