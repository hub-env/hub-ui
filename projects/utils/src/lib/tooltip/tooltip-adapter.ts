import { HubTooltipController } from './tooltip-controller';
import { HubTooltipAdapter, HubTooltipHandle, HubTooltipOptions } from './tooltip.types';

/**
 * Ready-made {@link HubTooltipAdapter} backed by {@link HubTooltipController}.
 *
 * Hand it to any package of the house that takes an optional tooltip, such as the badges.
 */
export const hubTooltipAdapter: HubTooltipAdapter = {
	attach(host: HTMLElement, text: string, options?: HubTooltipOptions): HubTooltipHandle {
		const controller = new HubTooltipController(host, options);
		controller.setText(text);

		return {
			update: (next: string) => controller.setText(next),
			destroy: () => controller.destroy()
		};
	}
};
