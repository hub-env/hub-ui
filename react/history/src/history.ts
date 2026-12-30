import { useSyncExternalStore } from 'react';
import {
	createHistoryCore,
	snapshotStates,
	type HistoryTimeline,
	type HistoryValues,
	type TrackedObjectState
} from '../../../projects/history/src/lib/history-core';
import type { HistoryStoreConfig, WatchFormOptions } from '../../../projects/history/src/lib/history-data.types';

/** A form, or anything shaped like one, whose changes can be recorded. */
export interface HistoryForm {
	/** Pushes the whole value of the form on each change. */
	readonly valueChanges: HistoryValues;
}

/** Undo and redo over several objects, each with its own timeline. */
export interface HistoryStore<T, K> extends HistoryTimeline<T, K> {
	/** A copy of the current state of each object by id. The same map until something changes. */
	states(): Map<K, T>;
	/** Calls the listener after every change. Returns the function that stops it. */
	subscribe(listener: () => void): () => void;
	/** Commits every value the form pushes. Returns the function that stops watching. */
	watchForm(id: K, form: HistoryForm, options?: WatchFormOptions): () => void;
}

/**
 * Creates a history store for several tracked objects. It works outside React; inside a component,
 * create it once and read it with `useHistoryStates`.
 */
export function createHistoryStore<T, K = string | number>(config: HistoryStoreConfig<T, K> = {}): HistoryStore<T, K> {
	let tracked = new Map<K, TrackedObjectState<T>>();
	let snapshot: { of: typeof tracked; states: Map<K, T> } | undefined;
	const listeners = new Set<() => void>();
	const { timeline, watchValues } = createHistoryCore<T, K>(config, {
		get: () => tracked,
		set: (next) => {
			tracked = next;
			[...listeners].forEach((listener) => listener());
		}
	});

	return {
		...timeline,
		states() {
			// `useSyncExternalStore` needs the same value while nothing changes.
			if (snapshot?.of !== tracked) snapshot = { of: tracked, states: snapshotStates(tracked) };
			return snapshot.states;
		},
		subscribe(listener) {
			listeners.add(listener);
			return () => void listeners.delete(listener);
		},
		watchForm: (id, form, options) => watchValues(id, form.valueChanges, options)
	};
}

/**
 * Renders the component again after every change of the store and gives the current states, so what
 * it reads with `canUndo`, `history` and the rest stays up to date.
 *
 * @param store A store that lives across renders.
 */
export function useHistoryStates<T, K>(store: HistoryStore<T, K>): Map<K, T> {
	return useSyncExternalStore(store.subscribe, store.states, store.states);
}
