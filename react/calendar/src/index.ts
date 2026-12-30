export { CALENDAR_I18N } from '../../../projects/calendar/src/lib/i18n/calendar-i18n';
export type { CalendarDay, CalendarMonth, CalendarWeek } from '../../../projects/calendar/src/lib/models/calendar-day';
export type { CalendarEvent, CalendarEventPlacement } from '../../../projects/calendar/src/lib/models/calendar-event';
export {
	CalendarViewType,
	DEFAULT_CALENDAR_CONFIG,
	type CalendarConfig
} from '../../../projects/calendar/src/lib/models/calendar-view';
export {
	defaultHubCalendarFormats,
	resolveCalendarHour12,
	type HubCalendarDateFormat,
	type HubCalendarFormats
} from '../../../projects/calendar/src/lib/models/calendar-format';
export {
	defaultHubCalendarConfig,
	type HubCalendarConfig,
	type HubCalendarConfigOverride,
	type HubCalendarHeadingLevel
} from '../../../projects/calendar/src/lib/models/calendar-config';
export type { HubCalendarEmptyStateContext } from '../../../projects/calendar/src/lib/models/calendar-empty-state';
export * from './calendar';
export { HUB_CALENDAR_CONFIG, HubCalendarProvider, type HubCalendarProviderProps } from './config';
