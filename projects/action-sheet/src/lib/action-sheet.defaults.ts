import type { HubActionSheetConfig } from './models/action-sheet.types';

/** What a sheet does when the caller says nothing. */
export const HUB_ACTION_SHEET_DEFAULTS: HubActionSheetConfig = {
	backdropDismiss: true,
	keyboard: true,
	swipeToClose: true,
	animation: true
};
