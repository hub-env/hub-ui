/** How the Angular tests of this library find what they ask for in React, where the name does not say it. */
import { HubBadgeTooltipProvider } from './src/index';
import type { Glue } from '../bench/stand-in';

const glue: Record<string, Glue> = {
	HubChipComponent: { slots: { '[hubChipLeading]': 'leading' } },
	provideHubBadgeTooltip: {
		provider: ([adapter], children) => <HubBadgeTooltipProvider adapter={adapter}>{children}</HubBadgeTooltipProvider>
	}
};
export default glue;
