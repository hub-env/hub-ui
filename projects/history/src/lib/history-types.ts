import { Signal } from '@angular/core';
import { FormGroup } from '@angular/forms';
import type { HistoryCommitOptions, HistoryMetadata, WatchFormOptions } from './history-data.types';

export * from './history-data.types';

/**
 * Represents the public API of the history store.
 */
export interface HistoryStore<T, K> {
	/** Reactive dictionary of current states keyed by object id. */
	readonly states: Signal<Map<K, T>>;
	/** Registers a new tracked object with its initial state. */
	registerObject(id: K, initialState: T): void;
	/** Registers using a configured key selector. */
	registerFromObject(initialState: T): K;
	/** Commits a new state snapshot for an existing object id. */
	commit(id: K, newState: T, options?: HistoryCommitOptions): boolean;
	/** Commits using configured key selector. */
	commitFromObject(newState: T, options?: HistoryCommitOptions): boolean;
	/** Reverts one step back for the selected object id. */
	undo(id: K): boolean;
	/** Re-applies one step forward when redo history still exists. */
	redo(id: K): boolean;
	/** Returns whether undo is currently possible for object id. */
	canUndo(id: K): boolean;
	/** Returns whether redo is currently possible for object id. */
	canRedo(id: K): boolean;
	/** Returns current immutable state for object id. */
	getState(id: K): T | undefined;
	/** Returns readonly metadata for object history. */
	history(id: K): HistoryMetadata;
	/** Begins a transaction that merges multiple commits into one entry. */
	beginTransaction(id: K, label?: string): void;
	/** Ends an open transaction and stores a single consolidated entry. */
	endTransaction(id: K): boolean;
	/** Watches a reactive form and auto-commits value changes for the object id. */
	watchForm(id: K, form: FormGroup, options?: WatchFormOptions): () => void;
	/** Clears all history entries for a given object and keeps current state as base. */
	clearHistory(id: K): void;
}
