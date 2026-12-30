import type { CalendarViewType } from './calendar-view';

/**
 * Context the calendar hands to an empty-state template.
 */
export interface HubCalendarEmptyStateContext {
	/**
	 * Dates the calendar is showing: the first and last day drawn, including the days of the
	 * neighbouring months a month grid pads with. In the year view it is the first day of the
	 * first month to the last day of the last one.
	 */
	range: { start: Date; end: Date };

	/**
	 * The view being shown, so one template can word itself for a week and for a month.
	 */
	view: CalendarViewType;
}
