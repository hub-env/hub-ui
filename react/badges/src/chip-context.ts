import { createContext } from 'react';
import type { HubChipSelectionMode, HubChipSetApi } from '../../../projects/badges/src/lib/models/chip-selection';

/** The set a chip reports its toggles to. `null` for a chip on its own. */
export const HUB_CHIP_SET = createContext<HubChipSetApi | null>(null);

/** What the chips of a set read to know whether they are selected. A new object asks them to read it again. */
export const HubChipSelectionContext = createContext<{ value: unknown; mode: HubChipSelectionMode } | null>(null);
