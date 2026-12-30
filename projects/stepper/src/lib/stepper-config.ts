/**
 * Language and texts of the steppers of an application.
 */
export interface StepperConfig {
	/**
	 * Active language code (e.g. "en", "es").
	 */
	language?: string;

	/**
	 * Fallback language code when the key is missing.
	 */
	fallbackLanguage?: string;
}
