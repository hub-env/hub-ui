/**

 * @description Directive to define a custom template for the empty state of the calendar.
 */

import { Directive, inject, TemplateRef } from '@angular/core';

import type { HubCalendarEmptyStateContext } from '../models/calendar-empty-state';

export type { HubCalendarEmptyStateContext } from '../models/calendar-empty-state';

/**
 * Directive to define what the calendar shows when the visible period holds no events.
 * Use it on an ng-template to put an illustration and an action over the empty grid.
 *
 * The template is drawn centred over the view without hiding it: the days, hours and header
 * stay readable and clickable around the content, so the consumer can still pick a day.
 * It is not rendered in the `compact` calendar, which has no room for it.
 *
 * The template context provides:
 * - `range`: `{ start, end }`, the first and last visible date
 * - `view`: the current `CalendarViewType`
 *
 * @example Basic usage
 * ```html
 * <hub-calendar [events]="events()">
 *   <ng-template emptyStateTpt let-range="range" let-view="view">
 *     <p>Nothing planned this {{ view }}.</p>
 *     <button type="button" (click)="addEvent(range.start)">Add event</button>
 *   </ng-template>
 * </hub-calendar>
 * ```
 */
@Directive({
	selector: '[emptyStateTpt]',
	standalone: true
})
export class HubCalendarEmptyStateTemplateDirective {
	/**
	 * Reference to the template that will be used as the empty state.
	 * Injected automatically when the directive is applied to an ng-template.
	 */
	readonly template = inject(TemplateRef<HubCalendarEmptyStateContext>);
}
