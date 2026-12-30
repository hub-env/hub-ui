import { defaultHubCalendarFormats, type HubCalendarFormats } from './calendar-format';

/** Heading level announced by assistive technology, from `h1` to `h6`. */
export type HubCalendarHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * Application-wide defaults for `ng-hub-ui-calendar`.
 *
 * This is the calendar's counterpart of `HubFormsConfig`: settings an application states once and
 * every calendar inherits. It is **not** {@link CalendarConfig}, the `config` input, which is the
 * behaviour of one calendar — which views its switcher offers, where its hour ruler starts, whether
 * it draws week numbers. Formats are the kind of thing an application decides once; those are not.
 */
export interface HubCalendarConfig {
	/** Global date and time presentation formats. */
	formats: HubCalendarFormats;

	/** Level of the calendar title. Unset, the title is announced as the `h2` it is. */
	headingLevel?: HubCalendarHeadingLevel;
}

/** Configuration used when {@link provideHubCalendar} is not called. */
export const defaultHubCalendarConfig: HubCalendarConfig = {
	formats: defaultHubCalendarFormats
};

/** The configuration that results from what an application states, over the built-in one. */
export function resolveHubCalendarConfig(config?: HubCalendarConfigOverride): HubCalendarConfig {
	const formats: HubCalendarFormats = {
		...defaultHubCalendarConfig.formats,
		...config?.formats
	};

	return { ...defaultHubCalendarConfig, ...config, formats } as HubCalendarConfig;
}

/** A {@link HubCalendarConfig} with every section and every field optional. */
export interface HubCalendarConfigOverride {
	formats?: Partial<HubCalendarFormats>;
	headingLevel?: HubCalendarHeadingLevel;
}
