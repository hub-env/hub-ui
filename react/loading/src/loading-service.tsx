import { useContext, useMemo, useSyncExternalStore, createContext } from 'react';
import { hubOutlet, useHubOutlet, type HubOutlet, type HubOutletEntry } from 'react-hub-ui-utils';
import type { HubLoadingConfig, HubLoadingOptions } from '../../../projects/loading/src/lib/models/loading.types';
import { HubLoadingCounter } from '../../../projects/loading/src/lib/services/loading-counter';
import { HUB_LOADING_CONFIG, HUB_LOADING_DEFAULT_CONFIG } from './config';
import { onServer, useHubHydratingRender } from './internal';
import { HubLoading } from './loading';

/** Drives the fullscreen overlay of the application. */
export interface HubLoadingApi {
	/** Whether somebody is still waiting. */
	readonly isLoading: boolean;
	/** Adds one caller and shows the overlay. Only the options given change. */
	show(options?: HubLoadingOptions): void;
	/** Retires one caller. The overlay goes when none are left. */
	hide(): void;
	/** Removes the overlay, however many callers there are. */
	hideAll(): void;
	/** Changes what the overlay shows without counting a caller. `undefined` keeps, `null` clears. */
	update(options: HubLoadingOptions): void;
}

/** The one overlay of the page: how many wait for it and where it is painted. */
export class LoadingOverlay {
	#count = 0;
	#entry: HubOutletEntry | null = null;
	#listeners = new Set<() => void>();
	/** Defaults and outlet of whoever called last. */
	config: HubLoadingConfig = HUB_LOADING_DEFAULT_CONFIG;
	outlet: () => HubOutlet = hubOutlet;

	readonly counter = new HubLoadingCounter(
		{
			read: () => this.#count,
			write: (value) => {
				this.#count = value;
				[...this.#listeners].forEach((listener) => listener());
			}
		},
		{ mount: () => this.#mount(), apply: () => this.#entry?.update(this.#content()), unmount: () => this.#unmount() }
	);

	readonly subscribe = (listener: () => void): (() => void) => {
		this.#listeners.add(listener);
		return () => void this.#listeners.delete(listener);
	};

	readonly isLoading = (): boolean => this.#count > 0;

	#content() {
		return <HubLoading {...this.config} {...this.counter.options} mode="fullscreen" appendTo={null} />;
	}

	#mount(): void {
		if (typeof document === 'undefined') return;
		if (this.#entry) this.#entry.update(this.#content());
		else this.#entry = this.outlet().open(this.#content(), document.body);
	}

	#unmount(): void {
		this.#entry?.close();
		this.#entry = null;
	}
}

export const commonOverlay = new LoadingOverlay();
export const LoadingOverlayContext = createContext(commonOverlay);

export function loadingApi(
	overlay: LoadingOverlay,
	config: HubLoadingConfig,
	outlet: () => HubOutlet,
	isLoading: () => boolean = overlay.isLoading
): HubLoadingApi {
	const counter = () => {
		overlay.config = config;
		overlay.outlet = outlet;
		return overlay.counter;
	};
	return {
		get isLoading() {
			return isLoading();
		},
		show: (options) => counter().show(options),
		hide: () => counter().hide(),
		hideAll: () => counter().hideAll(),
		update: (options) => counter().update(options)
	};
}

/**
 * The overlay from anywhere: an HTTP client, a store, a plain function. It shares the count with
 * `useHubLoading`; the defaults are the ones given here.
 */
export function createHubLoading(config: Partial<HubLoadingConfig> = {}): HubLoadingApi {
	return loadingApi(commonOverlay, { ...HUB_LOADING_DEFAULT_CONFIG, ...config }, hubOutlet);
}

/** The fullscreen overlay, with the defaults of the closest `HubLoadingProvider`. */
export function useHubLoading(): HubLoadingApi {
	const config = useContext(HUB_LOADING_CONFIG);
	const overlay = useContext(LoadingOverlayContext);
	const outlet = useHubOutlet();
	/* Whoever reads `isLoading` while painting has to paint again when it changes. */
	useSyncExternalStore(overlay.subscribe, overlay.isLoading, onServer(overlay.isLoading, false));
	const hydrating = useHubHydratingRender();
	return useMemo(
		() => loadingApi(overlay, config, outlet, () => !hydrating() && overlay.isLoading()),
		[overlay, config, outlet, hydrating]
	);
}
