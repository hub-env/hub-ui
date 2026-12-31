import { createContext, useContext, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import {
	initialDictionary,
	withFallbackDictionary,
	type HubTranslationConfig
} from '../../../projects/utils/src/lib/i18n/translation-core';
import {
	connectTranslationSource,
	type HubTranslationAdapterConfig,
	type HubTranslationSource
} from '../../../projects/utils/src/lib/i18n/translation-source';
import { readTranslationParams, translateKey } from '../../../projects/utils/src/lib/pipes/pipe-functions';
import { equals, getValue } from '../../../projects/utils/src/lib/util-core';
import { useHubLayoutEffect } from './hooks';
import { HubEmitter, type HubStream } from './stream';

export type { HubTranslationConfig } from '../../../projects/utils/src/lib/i18n/translation-core';
export type {
	HubTranslationAdapterConfig,
	HubTranslationOverrides,
	HubTranslationSource
} from '../../../projects/utils/src/lib/i18n/translation-source';

/** Creates the dictionary source of an application, once, when the provider starts. */
export type HubTranslationAdapterFactory = () => HubTranslationSource | HubTranslationAdapterConfig;

/** The labels of the libraries and the way to change them, as {@link useHubTranslation} gives them. */
export interface HubTranslation {
	/** Dictionaries by language, as they were configured. */
	readonly defaultTranslations: Record<string, any>;
	/** The labels in use, over those of the fallback language. */
	readonly translations: Record<string, any>;
	/** Gives the new labels each time they change. */
	readonly translationObserver: HubStream<Record<string, any>>;
	/** Goes back to the labels of the configured language. */
	initialize(): void;
	/** Reads a label by its key, which may be a path with dots. */
	getTranslation(key: string): any;
	/** Changes the labels. Those of the fallback language stay under them. */
	setTranslations(translations?: Record<string, any> | null): void;
}

/** Keeps the labels of the libraries. Create one to change them from outside your components. */
export class HubTranslationStore implements HubTranslation {
	readonly #changes = new HubEmitter<Record<string, any>>();
	#config: HubTranslationConfig;

	defaultTranslations: Record<string, any>;
	translations: Record<string, any> = {};
	readonly translationObserver = this.#changes.asStream();

	constructor(config: HubTranslationConfig = {}) {
		this.#config = config;
		this.defaultTranslations = config.dictionaries ?? {};
		this.initialize();
	}

	readonly initialize = (): void => this.setTranslations(initialDictionary(this.#config, this.defaultTranslations));

	readonly getTranslation = (key: string): any => getValue(this.translations, key);

	readonly setTranslations = (translations: Record<string, any> | null = {}): void => {
		this.translations = withFallbackDictionary(this.#config, this.defaultTranslations, translations);
		this.#changes.next(this.translations);
	};

	/** Starts again with another configuration. Nothing happens when it says the same as the last one. */
	configure(config: HubTranslationConfig): void {
		if (equals(config, this.#config)) return;
		this.#config = config;
		this.defaultTranslations = config.dictionaries ?? {};
		this.initialize();
	}

	/** @internal Lets React watch the labels. */
	readonly subscribe = (listener: () => void): (() => void) => {
		const subscription = this.#changes.subscribe(listener);
		return () => subscription.unsubscribe();
	};

	/** @internal */
	readonly getSnapshot = (): Record<string, any> => this.translations;
}

/** Creates the labels of the libraries outside a component. Hand them to `HubTranslationProvider` as `store`. */
export const createHubTranslation = (config?: HubTranslationConfig): HubTranslationStore => new HubTranslationStore(config);

/** Configuration of the closest `HubTranslationProvider`, or `null`. */
export const HUB_TRANSLATION_CONFIG = createContext<HubTranslationConfig | null>(null);

/** Optional library namespace resolved before the keys without one. */
export const HUB_TRANSLATION_PREFIX = createContext<string | null>(null);

/** Dictionary of the application, as `HubTranslationAdapterProvider` received it, or `null`. */
export const HUB_TRANSLATION_SOURCE = createContext<HubTranslationSource | HubTranslationAdapterConfig | null>(null);

const StoreContext = createContext<HubTranslationStore | null>(null);

export interface HubTranslationProviderProps extends HubTranslationConfig {
	/** Labels by language: `{ en: { … }, es: { … } }`. */
	dictionaries?: Record<string, Record<string, any>>;
	/** Language in use. Changing it changes the labels. */
	language?: string;
	/** Language that fills what the one in use does not have. English by default. */
	fallbackLanguage?: string;
	/** Labels created outside with `createHubTranslation`. The other props are ignored then. */
	store?: HubTranslationStore;
	/** Your application, or the part of it with these labels. */
	children?: ReactNode;
}

/** Gives the libraries the labels of your dictionaries. */
export function HubTranslationProvider({
	dictionaries,
	language,
	fallbackLanguage,
	store,
	children
}: HubTranslationProviderProps) {
	const config = useMemo(() => ({ dictionaries, language, fallbackLanguage }), [dictionaries, language, fallbackLanguage]);
	const [own] = useState(() => new HubTranslationStore(config));
	useHubLayoutEffect(() => own.configure(config), [own, config]);
	return (
		<HUB_TRANSLATION_CONFIG.Provider value={config}>
			<StoreContext.Provider value={store ?? own}>{children}</StoreContext.Provider>
		</HUB_TRANSLATION_CONFIG.Provider>
	);
}

export interface HubTranslationAdapterProviderProps {
	/**
	 * The dictionary of your application: something with `subscribe` that gives the labels each time
	 * the language changes, the same with a namespace and overrides, or a function that creates either.
	 * It is read once.
	 */
	source: HubTranslationSource | HubTranslationAdapterConfig | HubTranslationAdapterFactory;
	/** Your application, or the part of it with these labels. */
	children?: ReactNode;
}

/**
 * Connects the translation library of your application to every Hub UI library.
 *
 * A complete dictionary is the simple way; `overrides` connects single labels to streams of their own.
 */
export function HubTranslationAdapterProvider({ source, children }: HubTranslationAdapterProviderProps) {
	const [{ store, dictionary }] = useState(() => {
		const dictionary = typeof source === 'function' ? source() : source;
		const store = new HubTranslationStore();
		/* A source that answers at once has its labels in the first paint, on the server too. */
		connectTranslationSource(dictionary, store.setTranslations)();
		return { store, dictionary };
	});
	useHubLayoutEffect(() => connectTranslationSource(dictionary, store.setTranslations), [dictionary, store]);
	return (
		<HUB_TRANSLATION_SOURCE.Provider value={dictionary}>
			<StoreContext.Provider value={store}>{children}</StoreContext.Provider>
		</HUB_TRANSLATION_SOURCE.Provider>
	);
}

/**
 * Translates a key with the labels it is given.
 *
 * @param labels Labels to look in, such as what `useHubTranslation()` returns.
 * @param key Key of the label. An empty one is returned as it is.
 * @param params Values for the `{{placeholders}}`, as an object or written as text: `"{count: 5}"`.
 * @param prefix Namespace to look in first.
 */
export function hubTranslate(
	labels: Pick<HubTranslation, 'getTranslation'>,
	key: string,
	params?: Record<string, unknown> | string,
	prefix?: string | null
): any {
	if (!key || !key.length) return key;
	return translateKey(labels.getTranslation, key, readTranslationParams(params), prefix);
}

/**
 * The labels of the libraries, from the closest provider. The component follows their changes.
 *
 * `translate` is `hubTranslate` with those labels and the namespace of `HUB_TRANSLATION_PREFIX`.
 */
export function useHubTranslation(): HubTranslation & {
	/** Translates a key, with optional values for its placeholders. */
	translate(key: string, params?: Record<string, unknown> | string): any;
} {
	const provided = useContext(StoreContext);
	const prefix = useContext(HUB_TRANSLATION_PREFIX);
	/* Without a provider there are no labels, and what a component sets is only for itself. */
	const own = useRef<HubTranslationStore | null>(null);
	const store = provided ?? (own.current ??= new HubTranslationStore());
	const translations = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
	return useMemo(() => {
		const { defaultTranslations, translationObserver, initialize, getTranslation, setTranslations } = store;
		/* The same label is asked for on every render, and reading it means walking its path again. */
		const known = new Map<string, { params: unknown; value: any }>();
		return {
			defaultTranslations,
			translations,
			translationObserver,
			initialize,
			getTranslation,
			setTranslations,
			translate: (key, params) => {
				const last = known.get(key);
				if (last && equals(last.params, params)) return last.value;
				const value = hubTranslate(store, key, params, prefix);
				known.set(key, { params, value });
				return value;
			}
		};
	}, [store, translations, prefix]);
}
