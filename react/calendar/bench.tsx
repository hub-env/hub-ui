/** How the Angular tests of this library find what they ask for in React, where the name does not say it. */
import type { Glue } from '../bench/stand-in';
import { HubCalendarProvider } from './src/index';

const provider: Glue['provider'] = ([config], children) => <HubCalendarProvider {...config}>{children}</HubCalendarProvider>;

/** A template of the test becomes the render prop of the calendar it is written in. */
const fill = (prop: string): Glue => ({
	fill: (props, content) => {
		props[prop] = content;
	}
});

const glue: Record<string, Glue> = {
	HubCalendarEventTemplateDirective: fill('renderEvent'),
	HubCalendarDayCellTemplateDirective: fill('renderDayCell'),
	HubCalendarEmptyStateTemplateDirective: fill('renderEmptyState'),
	provideHubCalendar: { provider }
};
export default glue;
