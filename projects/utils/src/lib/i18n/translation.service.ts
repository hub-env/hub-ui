import { Injectable, inject } from '@angular/core';
import { Subject } from 'rxjs';
import { getValue } from '../util-core';
import { initialDictionary, withFallbackDictionary, type HubTranslationConfig } from './translation-core';
import { HUB_TRANSLATION_CONFIG } from './translation.tokens';

@Injectable()
export class HubTranslationService {
	#config: HubTranslationConfig = inject(HUB_TRANSLATION_CONFIG, { optional: true }) ?? {};

	defaultTranslations: Record<string, string | any> = this.#config.dictionaries ?? {};

	translations!: Record<string, string>;

	private translationSource = new Subject<any>();

	translationObserver = this.translationSource.asObservable();

	constructor() {
		this.initialize();
	}

	initialize() {
		this.setTranslations(initialDictionary(this.#config, this.defaultTranslations));
	}

	/**
	 * Retrieves a value from a translations object based on a given key.
	 */
	getTranslation(key: string): any {
		return getValue(this.translations, key);
	}

	/**
	 * Merges fallback translations with the provided translations and updates observers.
	 */
	setTranslations(translations: Record<string, string> | any = {}) {
		this.translations = withFallbackDictionary(this.#config, this.defaultTranslations, translations);
		this.translationSource.next(this.translations);
	}
}
