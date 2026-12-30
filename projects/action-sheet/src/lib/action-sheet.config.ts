import { EnvironmentProviders, InjectionToken, makeEnvironmentProviders } from '@angular/core';
import { HUB_ACTION_SHEET_DEFAULTS } from './action-sheet.defaults';
import { HubActionSheetConfig } from './models/action-sheet.types';

export { HUB_ACTION_SHEET_DEFAULTS };

/**
 * Application-wide defaults for every sheet. Register through
 * {@link provideHubActionSheet}; a single `open()` call still overrides them.
 */
export const HUB_ACTION_SHEET_CONFIG = new InjectionToken<HubActionSheetConfig>('HUB_ACTION_SHEET_CONFIG', {
	providedIn: 'root',
	factory: () => HUB_ACTION_SHEET_DEFAULTS
});

/**
 * Sets the defaults every sheet starts from.
 *
 * ```ts
 * providers: [provideHubActionSheet({ swipeToClose: false })];
 * ```
 */
export function provideHubActionSheet(config: Partial<HubActionSheetConfig>): EnvironmentProviders {
	return makeEnvironmentProviders([
		{
			provide: HUB_ACTION_SHEET_CONFIG,
			useValue: { ...HUB_ACTION_SHEET_DEFAULTS, ...config }
		}
	]);
}
