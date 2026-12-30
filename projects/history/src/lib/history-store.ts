import { computed, Signal, signal } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { createHistoryCore, snapshotStates, TrackedObjectState } from './history-core';
import { HistoryStore, HistoryStoreConfig, WatchFormOptions } from './history-types';

/**
 * Creates a signal-based history store for multiple tracked objects.
 */
export function createHistoryStore<T, K = string | number>(config: HistoryStoreConfig<T, K> = {}): HistoryStore<T, K> {
	const tracked = signal<Map<K, TrackedObjectState<T>>>(new Map());
	const states = computed<Map<K, T>>(() => snapshotStates(tracked()));
	const { timeline, watchValues } = createHistoryCore<T, K>(config, {
		get: () => tracked(),
		set: (next) => tracked.set(next)
	});

	/**
	 * Watches form value changes and automatically commits updates.
	 */
	function watchForm(id: K, form: FormGroup, options?: WatchFormOptions): () => void {
		return watchValues(id, form.valueChanges, options);
	}

	return {
		...timeline,
		states: states as Signal<Map<K, T>>,
		watchForm
	};
}
