/** The labels an application gives the libraries, and the languages it reads them in. */
export interface HubTranslationConfig {
	dictionaries?: Record<string, Record<string, any>>;
	language?: string;
	fallbackLanguage?: string;
}

/** The dictionary of the fallback language, English unless the configuration names another. */
function fallbackDictionary(config: HubTranslationConfig, dictionaries: Record<string, any>): Record<string, any> {
	return dictionaries[config.fallbackLanguage ?? 'en'] ?? {};
}

/** The dictionary a configuration starts with: its language, or the fallback when it has none. */
export function initialDictionary(config: HubTranslationConfig, dictionaries: Record<string, any>): Record<string, any> {
	const language = config.language ?? config.fallbackLanguage ?? 'en';
	return dictionaries[language] ?? fallbackDictionary(config, dictionaries);
}

/** Lays translations over the fallback language, so a missing label still reads as something. */
export function withFallbackDictionary(
	config: HubTranslationConfig,
	dictionaries: Record<string, any>,
	translations: Record<string, any> | null | undefined
): Record<string, any> {
	return { ...fallbackDictionary(config, dictionaries), ...(translations ?? {}) };
}
