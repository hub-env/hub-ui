import type { PaginableActionButtonShape } from '../../../projects/paginable/src/lib/interfaces/paginable-action-button.shape';
import type { PaginableTableDropdownShape } from '../../../projects/paginable/src/lib/interfaces/paginable-table-dropdown.shape';
import type {
	PaginableColumnResizeEventShape,
	PaginableTableHeaderShape
} from '../../../projects/paginable/src/lib/interfaces/paginable-table-header.shape';
import type { HubSubscribable } from 'react-hub-ui-utils';
import type { HubPaginableText } from './async';

export type { HubPaginableText } from './async';

/** An action of a row or of the batch bar. Its texts may arrive later. */
export interface PaginableActionButton<T = any> extends PaginableActionButtonShape<T, HubPaginableText> {}

/** A menu of actions of a row. Its texts may arrive later. */
export interface PaginableTableDropdown extends PaginableTableDropdownShape<HubPaginableText, PaginableActionButton> {}

/**
 * A column of a table. Its title and its visibility may arrive later, and so may the options of a
 * dropdown filter.
 */
export interface PaginableTableHeader extends PaginableTableHeaderShape<
	HubPaginableText,
	PaginableActionButton | PaginableTableDropdown,
	HubSubscribable<boolean>,
	HubSubscribable<any[]>
> {}

/** A finished resize of a column: a released drag or one key press. */
export interface PaginableColumnResizeEvent extends PaginableColumnResizeEventShape<PaginableTableHeader> {}

export type { Icon } from '../../../projects/paginable/src/lib/interfaces/paginable-table-header.shape';
export type * from '../../../projects/paginable/src/lib/interfaces/paginable-table-ordination';
export type { ListClickEvent } from '../../../projects/paginable/src/lib/interfaces/item-click-event';
export type { ListSortEvent } from '../../../projects/paginable/src/lib/interfaces/list-sort-event';
export type * from '../../../projects/paginable/src/lib/interfaces/paginable-resource';
export type * from '../../../projects/paginable/src/lib/interfaces/paginable-table-options';
export type * from '../../../projects/paginable/src/lib/interfaces/table-row';
export type * from '../../../projects/paginable/src/lib/interfaces/table-row-event';
export type * from '../../../projects/paginable/src/lib/interfaces/filter-change-event';
export * from '../../../projects/paginable/src/lib/interfaces/column-filter-event';
