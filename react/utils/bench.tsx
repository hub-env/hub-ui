/** How the Angular tests of this library find what they ask for in React, where the name does not say it. */
import type { ReactNode } from 'react';
import {
	hubIsObject,
	hubIsString,
	HubTranslationAdapterProvider,
	HubTranslationProvider,
	HubTranslationStore,
	useHubTranslation,
	type HubOverlay,
	type OverlayConfig
} from './src/index';
import { settle } from '../bench/act';
import type { Glue } from '../bench/stand-in';
import { contentOf } from '../bench/template';

const stores = new WeakMap<object, HubTranslationStore>();
/** The labels of a service that a test made up, the same each time it is asked for. */
function storeOf(service: any): HubTranslationStore {
	if (!stores.has(service)) stores.set(service, createStore(service));
	return stores.get(service)!;
}
function createStore(service: any): HubTranslationStore {
	const store = new HubTranslationStore();
	let labels = {};
	return Object.assign(store, {
		getTranslation: (key: string) => service.getTranslation(key),
		getSnapshot: () => labels,
		subscribe: (listener: () => void) => {
			const subscription = service.translationObserver?.subscribe(() => {
				labels = {};
				listener();
			});
			return () => subscription?.unsubscribe();
		}
	});
}

/** The overlay as Angular gives it: painted when `attach()` returns. */
const painted = (overlay: HubOverlay) => ({
	...overlay,
	create: (config?: OverlayConfig) => {
		const ref = overlay.create(config);
		for (const name of ['attach', 'detach', 'dispose', 'updatePosition'] as const) {
			const original: any = ref[name].bind(ref);
			(ref as any)[name] = (...args: any[]) =>
				settle(() => original(...(name === 'attach' ? [contentOf(args[0])] : args)));
		}
		return ref;
	}
});

const useTranslatePipe = (key: string, params?: Record<string, unknown> | string) => useHubTranslation().translate(key, params);

const glue: Record<string, Glue> = {
	HUB_TRANSLATION_CONFIG: {
		provider: ([config], children) => <HubTranslationProvider {...config}>{children}</HubTranslationProvider>
	},
	HubTranslationService: {
		provider: ([service], children: ReactNode) => (
			<HubTranslationProvider store={storeOf(service)}>{children}</HubTranslationProvider>
		)
	},
	provideHubTranslationAdapter: {
		provider: ([source], children) => (
			<HubTranslationAdapterProvider source={source}>{children}</HubTranslationAdapterProvider>
		)
	},
	HubTranslatePipe: { react: useTranslatePipe },
	/* Their short names belong to other functions of the package. */
	IsObjectPipe: { react: hubIsObject },
	IsStringPipe: { react: hubIsString },
	OverlayService: { instance: (overlay) => (overlay ? painted(overlay) : {}) }
};
export default glue;
