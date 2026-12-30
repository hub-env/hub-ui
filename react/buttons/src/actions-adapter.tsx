import { hubOutlet } from 'react-hub-ui-utils';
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
 * to leave empty.
 */
export const hubActionsAdapter: HubActionsAdapter = {
	create(container: unknown, config: HubActionsCellConfig): HubActionsHandle {
		const entry = hubOutlet().open(<HubActionsCell config={config} />, container as Element);
		return {
			update: (next) => entry.update(<HubActionsCell config={next} />),
			destroy: () => entry.close()
		};
	}
};
