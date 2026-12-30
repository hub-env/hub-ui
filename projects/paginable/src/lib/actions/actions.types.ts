import { ViewContainerRef } from '@angular/core';
import type { HubPaginableActionsConfig, HubPaginableActionsHandle } from './actions.model';

export * from './actions.model';

/**
 * Optional, structurally-typed adapter that draws the table's row actions with a real
 * component library.
 *
 * Declared here and not imported, exactly as {@link HubPaginableFormControlsAdapter} is,
 * so `ng-hub-ui-paginable` keeps **zero hard dependency** on `ng-hub-ui-buttons`. With an
 * adapter, every button and menu in every table is the one from the design system; with
 * none, the table falls back to the markup it has always drawn, which is deprecated and
 * says so.
 *
 * `ng-hub-ui-buttons` ships a ready-made implementation (`hubActionsAdapter`).
 */
export interface HubPaginableActionsAdapter {
	/**
	 * Draws one row's actions inside `container`.
	 *
	 * @returns A handle to update or destroy them.
	 */
	create(container: ViewContainerRef, config: HubPaginableActionsConfig): HubPaginableActionsHandle;
}
