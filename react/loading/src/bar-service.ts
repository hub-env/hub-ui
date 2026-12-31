import { createContext, useContext, useMemo, useRef, useSyncExternalStore } from 'react';
import { HUB_LOADING_BAR_DEFAULT_CONFIG } from '../../../projects/loading/src/lib/loading-bar-defaults';
import type { HubLoadingBarConfig } from '../../../projects/loading/src/lib/models/loading-bar.types';
import { HubLoadingBarEngine } from '../../../projects/loading/src/lib/services/loading-bar-engine';
import { onServer, useHubHydratingRender } from './internal';

/** Drives the loading bar of the page. Callers are counted, so each `start()` needs its `complete()`. */
export interface HubLoadingBarApi {
	/** Current fill, 0–100. */
	readonly progress: number;
	/** Whether the bar is on screen, which includes the moment it takes to finish. */
	readonly isVisible: boolean;
	/** Whether somebody is still waiting, painted or not. */
	readonly isActive: boolean;
	/** Adds one caller. */
	start(): void;
	/** Retires one caller, and finishes the bar when none are left. */
	complete(): void;
	/** Retires every caller and finishes the bar. */
	completeAll(): void;
	/** Shows an exact value at once, clamped to 0–100. */
	set(value: number): void;
	/** Advances at once by the amount, or by what the trickle curve says. */
	inc(amount?: number): void;
	/** Removes the bar and forgets every caller, with no animation. */
	reset(): void;
}

/** The state of one bar, with the behaviour that moves it. */
export class LoadingBarState {
	#pending = 0;
	#progress = 0;
	#visible = false;
	#listeners = new Set<() => void>();
	config: HubLoadingBarConfig = HUB_LOADING_BAR_DEFAULT_CONFIG;

	readonly subscribe = (listener: () => void): (() => void) => {
		this.#listeners.add(listener);
		return () => void this.#listeners.delete(listener);
	};

	readonly progress = (): number => this.#progress;
	readonly isVisible = (): boolean => this.#visible;
	readonly isActive = (): boolean => this.#pending > 0;

	readonly engine = new HubLoadingBarEngine({
		pending: { read: () => this.#pending, write: (value) => this.#change(() => (this.#pending = value)) },
		progress: { read: () => this.#progress, write: (value) => this.#change(() => (this.#progress = value)) },
		visible: { read: () => this.#visible, write: (value) => this.#change(() => (this.#visible = value)) },
		config: () => this.config,
		isBrowser: typeof document !== 'undefined',
		outside: (work) => work()
	});

	#change(write: () => void): void {
		write();
		[...this.#listeners].forEach((listener) => listener());
	}
}

export const commonBar = new LoadingBarState();
export const LoadingBarContext = createContext(commonBar);

type BarReads = Pick<LoadingBarState, 'progress' | 'isVisible' | 'isActive'>;

function barApi(state: LoadingBarState, reads: BarReads = state): HubLoadingBarApi {
	const { start, complete, completeAll, set, inc, reset } = state.engine;
	return {
		get progress() {
			return reads.progress();
		},
		get isVisible() {
			return reads.isVisible();
		},
		get isActive() {
			return reads.isActive();
		},
		start,
		complete,
		completeAll,
		set,
		inc,
		reset
	};
}

/** The loading bar from anywhere: an HTTP client, a router, a plain function. */
export function createHubLoadingBar(): HubLoadingBarApi {
	return barApi(commonBar);
}

/**
 * The loading bar of the page.
 *
 * The component renders again when `isActive` or `isVisible` change. It follows `progress`, which
 * moves several times a second, only if it reads it while rendering.
 */
export function useHubLoadingBar(): HubLoadingBarApi {
	const state = useContext(LoadingBarContext);
	const followsProgress = useRef(false);
	const snapshot = () => `${state.isActive()} ${state.isVisible()} ${followsProgress.current ? state.progress() : ''}`;
	useSyncExternalStore(state.subscribe, snapshot, onServer(snapshot, 'false false '));
	const hydrating = useHubHydratingRender();
	return useMemo(
		() =>
			barApi(state, {
				progress: () => {
					followsProgress.current = true;
					return hydrating() ? 0 : state.progress();
				},
				isVisible: () => !hydrating() && state.isVisible(),
				isActive: () => !hydrating() && state.isActive()
			}),
		[state, hydrating]
	);
}
