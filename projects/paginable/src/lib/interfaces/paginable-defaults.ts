/**
 * Application-wide default values for the paginable components.
 *
 * Every field is an input of a component, and is applied unless that component states its own.
 */
export interface PaginableDefaults {
	/**
	 * Default for the `paginate` input. When unset, the table falls back to `true`
	 * (automatic client-side pagination for plain arrays) and the list to `false`.
	 */
	paginate?: boolean;

	/** Default page size (`perPage`). */
	perPage?: number;

	/** Default selectable page sizes (`perPageOptions`). */
	perPageOptions?: number[];

	/** Default position of the table's pagination controls (`paginationPosition`). */
	paginationPosition?: 'bottom' | 'top' | 'both';

	/** Whether the table's "showing X of Y" info line is shown (`paginationInfo`). */
	paginationInfo?: boolean;

	/** Whether the table renders its global search box (`searchable`). */
	searchable?: boolean;

	/** Debounce in milliseconds for the table's search / filter changes (`debounce`). */
	debounce?: number;

	/** Whether the table's columns can be resized by default (`resizableColumns`). */
	resizableColumns?: boolean;
}
