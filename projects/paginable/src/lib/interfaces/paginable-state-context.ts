/**
 * Runtime context handed to a state component's input factory when a default
 * component is rendered for the loading / error / no-results states.
 */
export interface PaginableStateContext {
	/** Number of columns the state cell spans (table only; undefined for list). */
	colspan?: number;
	/** Error captured while loading data. Only populated for the error state. */
	error?: unknown;
	/** Active filter values, when relevant (no-results state). */
	filters?: Record<string, unknown>;
}
