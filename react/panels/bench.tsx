/** How the Angular tests of this library find what they ask for in React. */
import { forwardRef, type ElementType } from 'react';
import { hubMergeProps } from 'react-hub-ui-utils';
import { PANELS_DEFAULTS } from '../../projects/panels/src/lib/utils/panels-defaults';
import { HubPanelsConfigProvider, useHubPanelFooter, useHubPanelHeader, type HubPanelHandle } from './src/index';
import type { Glue } from '../bench/stand-in';

/** `<div hubPanelHeader>`: the element with the hook, and the attribute the test wrote, which it looks for. */
function band(useBand: () => object, attribute: string) {
	return forwardRef<HTMLElement, any>(function Band({ as, ...rest }, ref) {
		const Tag = as as ElementType;
		return <Tag {...hubMergeProps(rest, useBand())} {...{ [attribute]: '' }} ref={ref} />;
	});
}

/** A template without context arrives as the function that paints it. */
const painted = (content: any) => (typeof content === 'function' ? content({}) : content);

const glue: Record<string, Glue> = {
	HubPanelComponent: {
		slots: { '[hubPanelHeader]': 'header', '[hubPanelFooter]': 'footer' }
	},
	HubPanelHeadingDirective: { fill: (props, content) => void (props['heading'] = painted(content)) },
	HubPanelHeadingActionsDirective: { fill: (props, content) => void (props['headingActions'] = painted(content)) },
	HubPanelHeaderDirective: { react: band(useHubPanelHeader, 'hubPanelHeader') },
	HubPanelFooterDirective: { react: band(useHubPanelFooter, 'hubPanelFooter') },
	/* The template reads what it is given as the Angular panel, whose inputs are signals. */
	HubPanelsComponent: {
		props: (props) => {
			const changed = props['onPanelChange'];
			if (!changed) return props;
			const asSignals = (panel: HubPanelHandle) => ({ heading: () => panel.heading });
			return { ...props, onPanelChange: (event: any) => changed({ ...event, current: asSignals(event.current) }) };
		}
	},
	HubSidePanelComponent: {
		slots: { '[hubSidePanelHeader]': 'header', '[hubSidePanelFooter]': 'footer' }
	},
	HubPanelsConfig: {
		create: () => ({ ...PANELS_DEFAULTS }),
		provider: ([config], children) => <HubPanelsConfigProvider config={config}>{children}</HubPanelsConfigProvider>
	}
};
export default glue;
