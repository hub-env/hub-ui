import { PaginationState } from './pagination-state';

/**
 * A resource with its data, loading state and failure, described by its shape rather than imported.
 *
 * Structural typing costs nothing: the resource object of a framework and any hand-rolled object
 * with these three readers satisfy it, so this package does not have to depend on a version that
 * ships one. It is the route the actions adapter between paginable and buttons already takes.
 *
 * @template T The type of the records the resource yields.
 */
export interface HubPaginableResource<T = any> {
	/** The collection, in either shape `[data]` accepts: a plain array or a paginated object. */
	value: () => Array<T> | PaginationState<T> | null | undefined;

	/** Whether a request is in flight. Drives the component's loading state. */
	isLoading: () => boolean;

	/** The failure the last request produced, if any. Drives the component's error state. */
	error: () => unknown;
}
