import { ViewContainerRef } from '@angular/core';
import type { HubPaginableControlConfig, HubPaginableControlHandle } from './form-controls.model';

export * from './form-controls.model';

/**
 * Optional, structurally-typed adapter that renders the table's primitive
 * controls with a richer component set.
 *
 * Defined here (not imported) so `ng-hub-ui-paginable` keeps **zero hard
 * dependency** on `ng-hub-ui-forms`: with no adapter the table renders native
 * `<input>` / `<select>`; with one, every control upgrades automatically.
 * `ng-hub-ui-forms` ships a ready-made implementation (`hubFormControlAdapter`).
 */
export interface HubPaginableFormControlsAdapter {
	/**
	 * Creates a control inside `container` from the given `config`.
	 * @returns A handle to update or destroy the control.
	 */
	create(container: ViewContainerRef, config: HubPaginableControlConfig): HubPaginableControlHandle;
}
