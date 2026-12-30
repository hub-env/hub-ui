import { InjectionToken } from '@angular/core';
import { HubChipSetApi } from './chip-selection';

export type { HubChipSelectionMode, HubChipSetApi } from './chip-selection';

/**
 * DI token carrying the enclosing `hub-chip-set` contract. Optional: a standalone
 * `hub-chip` used outside a set simply resolves `null`.
 */
export const HUB_CHIP_SET = new InjectionToken<HubChipSetApi>('HUB_CHIP_SET');
