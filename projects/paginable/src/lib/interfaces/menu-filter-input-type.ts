/**
 * Enum representing the available input types for menu filters.
 * These types define how the user can input data for filtering.
 */
export enum MenuFilterInputType {
	/**
	 * A simple text input (e.g., string, keyword).
	 */
	Text = 'text',

	/**
	 * A single numeric input (e.g., quantity, price).
	 */
	Number = 'number',

	/**
	 * A range input for numbers (e.g., min and max values).
	 */
	NumberRange = 'number-range',

	/**
	 * A single date input (e.g., created at, due date).
	 */
	Date = 'date',

	/**
	 * A range input for dates (e.g., from - to).
	 */
	DateRange = 'date-range',

	/**
	 * A boolean input for true/false filters
	 */
	Boolean = 'boolean'
}
