import { createContext } from 'react';
import type { HubFieldFeedbackPlacement } from '../../../projects/utils/src/lib/field-feedback-types';

export type { HubFieldFeedbackPlacement } from '../../../projects/utils/src/lib/field-feedback-types';

/**
 * Lets a container decide where the form fields inside it show their validation messages.
 *
 * Under the control is right in a form and wrong in a grid: in a table cell the message makes the
 * row taller and pushes every row below it. A container that lays fields out as cells provides
 * `'tooltip'`, and each field then keeps its message for a tooltip on hover.
 */
export const HUB_FIELD_FEEDBACK = createContext<HubFieldFeedbackPlacement | null>(null);
