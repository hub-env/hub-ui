/**
 * Represents an operation in a diff patch.
 */
export interface HistoryPatchOperation {
	/** Operation kind: set a value or remove a value at path. */
	op: 'set' | 'remove';
	/** Path represented as object keys/array indexes. */
	path: Array<string | number>;
	/** Value to write when op is set. */
	value?: unknown;
}

/**
 * Defines a single history entry with forward and backward patches.
 */
export interface HistoryEntry {
	/** Optional label set by caller for UX and debugging. */
	label?: string;
	/** Unix epoch in milliseconds for entry creation. */
	timestamp: number;
	/** Patch that moves from previous state to next state. */
	forward: HistoryPatchOperation[];
	/** Patch that moves from next state back to previous state. */
	backward: HistoryPatchOperation[];
	/** Approximate memory footprint used for retention rules. */
	bytes: number;
}

/**
 * Provides optional metadata for commit operations.
 */
export interface HistoryCommitOptions {
	/** Optional label used in history metadata and UI. */
	label?: string;
	/**
	 * Moment the change happened, as a `Date` or Unix epoch milliseconds. Defaults to the moment of
	 * the commit; set it when the entry records something that took place earlier, such as a visit
	 * entered after the fact. Entries stay in commit order, so undo and redo are not affected.
	 * An invalid date makes `commit` throw instead of storing a wrong one.
	 */
	timestamp?: Date | number;
}

/**
 * Configures how object keys are obtained and how memory limits are enforced.
 */
export interface HistoryStoreConfig<T, K> {
	/** Maximum number of entries per object history. */
	maxEntries?: number;
	/** Maximum approximate bytes per object history. */
	maxBytes?: number;
	/** Optional custom key resolver for object-driven helpers. */
	keySelector?: (state: T) => K;
	/** Optional custom diff strategy provided by consumers. */
	diff?: (previous: T, next: T) => HistoryPatchOperation[];
	/** Optional custom patch strategy provided by consumers. */
	patch?: (current: T, operations: HistoryPatchOperation[]) => T;
}

/**
 * Exposes readonly metadata for history introspection.
 */
export interface HistoryMetadata {
	/** Current pointer where -1 means base snapshot with no entry applied. */
	pointer: number;
	/** Total entries retained in memory. */
	length: number;
	/** Accumulated approximate bytes retained in memory. */
	bytes: number;
	/** Human-readable entries metadata. */
	entries: Array<Pick<HistoryEntry, 'label' | 'timestamp' | 'bytes'>>;
}

/**
 * Defines options for automatic form watching.
 */
export interface WatchFormOptions {
	/** Optional label used for each automatic commit. */
	label?: string;
	/** Whether to ignore the first value emission from form changes. */
	skipInitial?: boolean;
}
