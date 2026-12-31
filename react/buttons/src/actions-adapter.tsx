import { hubOutlet, type HubOutlet } from 'react-hub-ui-utils';
import type {
	HubActionsAdapter,
	HubActionsCellConfig,
	HubActionsHandle
} from '../../../projects/buttons/src/lib/integrations/actions.types';
import { HubActionsCell } from './actions-cell';

/**
 * Draws a host library's row actions with this library's button and dropdown. The host describes
 * each row's actions in neutral terms, so neither package imports the other.
 *
 * The container given to `create` is the element the actions are painted in, which the host has
 * to leave empty. The third argument is the outlet of the host, so the buttons read its contexts;
 * without it they are painted in the outlet of the page.
 */
export const hubActionsAdapter: HubActionsAdapter = {
	create(container: unknown, config: HubActionsCellConfig, outlet: HubOutlet = hubOutlet()): HubActionsHandle {
		const entry = outlet.open(<HubActionsCell config={config} />, container as Element);
		return {
			update: (next) => entry.update(<HubActionsCell config={next} />),
			destroy: () => entry.close()
		};
	}
};
