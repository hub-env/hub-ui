import { ViewContainerRef } from '@angular/core';
import type { HubSpreadsheetControlConfig, HubSpreadsheetControlHandle } from './editor-adapter.shapes';

export type {
	HubSpreadsheetControlConfig,
	HubSpreadsheetControlHandle,
	HubSpreadsheetControlLabelType,
	HubSpreadsheetControlOption
} from './editor-adapter.shapes';

/**
 * Optional, structurally typed adapter that renders a cell's list with a richer control.
 *
 * Declared here rather than imported, so the library keeps no dependency at all on whatever
 * provides it. With no adapter registered the sheet draws its native list; with one, every list
 * column upgrades at once.
 */
export interface HubSpreadsheetControlsAdapter {
	/**
	 * Creates a control inside `container`.
	 *
	 * @returns A handle to update or destroy it.
	 */
	create(container: ViewContainerRef, config: HubSpreadsheetControlConfig): HubSpreadsheetControlHandle;
}
