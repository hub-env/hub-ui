/** How the Angular tests of this library find what they ask for in React, where the name does not say it. */
import { iconClasses, resolveIcon } from '../../projects/paginable/src/lib/components/icon/icon-classes';
import { fireEvent } from '@testing-library/react';
import { selectionMode } from '../../projects/paginable/src/lib/components/list/list-tree';
import {
	emptyMenuFilter,
	menuFilterMatchModes
} from '../../projects/paginable/src/lib/components/menu-filter/menu-filter.logic';
import { paginatorControls } from '../../projects/paginable/src/lib/components/paginator/paginator-logic';
import { SelectionTypes } from '../../projects/paginable/src/lib/enums/selection-types';
import { hubDragDrop } from 'react-hub-ui-utils';
import { afterEach } from 'vitest';
import { isObservable, of } from 'rxjs';
import { fixTableHeaders, isFilterSet, rowActionClasses } from '../../projects/paginable/src/lib/components/table/table-logic';
import { rowFlag } from '../../projects/paginable/src/lib/utils/row-flag';
import type { Glue } from '../bench/stand-in';
import { ModalRegistry } from '../../projects/paginable/src/lib/service/modal-registry';
import { PaginationLogic } from '../../projects/paginable/src/lib/services/pagination-logic';
import { TableClientData } from '../../projects/paginable/src/lib/services/table-client-data';
import {
	HubPaginableActionsProvider,
	HubPaginableFormControlsProvider,
	HubPaginableList,
	HubPaginableProvider,
	HubTable,
	HubTableTooltipProvider
} from './src/index';
import { MenuFilter } from './src/menu-filter';

const icon: Glue = {
	instance: (_, props) => {
		const { type, value, variant } = resolveIcon(props['config']);
		return {
			type: () => type,
			value: () => value,
			variant: () => variant,
			classlist: () => iconClasses(value, type),
			content: () => (type === 'material' ? value : null)
		};
	}
};

/** The methods a test calls on the paginator to ask where its arrows lead. */
const paginator: Glue = {
	instance: (_, props) => {
		const controls = () => paginatorControls(props['page'] ?? 1, props['numberOfPages'], !!props['rtl']);
		const arrows = Object.fromEntries(
			(['first', 'previous', 'next', 'last'] as const).flatMap((name) => {
				const label = name[0].toUpperCase() + name.slice(1);
				return [
					[`get${label}ControlTarget`, () => controls()[name].target],
					[`is${label}ControlDisabled`, () => controls()[name].disabled]
				];
			})
		);
		return { ...arrows, isRtl: () => !!props['rtl'], hasKnownLastPage: () => controls().hasKnownLastPage };
	}
};

/* Angular gives each test its own drag service; the React one is shared by the whole page. */
afterEach(() => hubDragDrop.end());

/** The list, and what a test reads from its instance that follows from the props alone. */
const list: Glue = {
	react: HubPaginableList,
	instance: (_, props) => ({
		selectable: () => selectionMode(props['selectable']),
		multipleSelectable: () => selectionMode(props['selectable']) === SelectionTypes.Multiple,
		flush: () => !!props['flush'],
		/* The drag store is one for every list, which is what Angular's injected service is. */
		dragService: { target: () => hubDragDrop.target }
	})
};

/** The filter menu, which is not exported: the table is the only one that shows it. */
const menuFilter: Glue = {
	react: MenuFilter,
	instance: (_, props) => {
		const modes = () => menuFilterMatchModes(props['header']?.filter?.type);
		return {
			matchModes: modes,
			defaultValue: () => emptyMenuFilter(modes()),
			add: () => fireEvent.click(document.querySelector('.hub-filter__add-rule-btn')!),
			/* Writing no value is what the menu starts with. */
			writeValue: (value: unknown) => {
				if (value != null) throw new Error('MenuFilter takes its value as a prop');
			}
		};
	}
};

/* Templates of the table: React takes them as render props, by the column where Angular names it. */
const byColumn = (prop: string): Glue => ({
	fill: (props, content, inputs) => void (props[prop] = { ...props[prop], [inputs['header']]: content })
});
const template = (prop: string, context: (given: any) => any = (given) => given): Glue => ({
	fill: (props, content) =>
		void (props[prop] = (given: any) => (typeof content === 'function' ? content(context(given)) : content))
});

/** The table, whose toolbar is a node, and the members that follow from what it is given. */
const table: Glue = {
	react: HubTable,
	props: (props) => (typeof props['toolbar'] === 'function' ? { ...props, toolbar: props['toolbar']() } : props),
	instance: (_, props) => ({
		fixedHeaders: () => fixTableHeaders(props['headers'] ?? []),
		isFilterActive: (value: unknown) => isFilterSet(value),
		getRowActionClassList: (button: any) => rowActionClasses(button),
		isDisabled: (button: any, row: any) => {
			const flag: any = rowFlag(button.disabled, row);
			return isObservable(flag) ? flag : of(flag);
		}
	})
};

const glue: Record<string, Glue> = {
	HubTableComponent: table,
	TableComponent: table,
	provideHubPaginableActions: {
		provider: (args, children) => <HubPaginableActionsProvider adapter={args[0]}>{children}</HubPaginableActionsProvider>
	},
	provideHubPaginableFormControls: {
		provider: (args, children) => (
			<HubPaginableFormControlsProvider adapter={args[0]}>{children}</HubPaginableFormControlsProvider>
		)
	},
	HubPaginableTableCellDirective: byColumn('renderCell'),
	HubPaginableTableHeaderDirective: byColumn('renderHeader'),
	HubPaginableTableFilterDirective: byColumn('renderFilter'),
	HubPaginableListItemDirective: template('renderItem'),
	HubPaginableTableRowDirective: template('renderRow', ({ row, index }) => ({ $implicit: row, index })),
	HubPaginableTableExpandingRowDirective: template('renderExpandingRow', ({ row, colspan }) => ({ item: row, colspan })),
	HubTableCardDirective: template('renderCard', ({ data, index }) => ({ $implicit: data, index })),
	TableClientDataService: { create: () => new TableClientData(new PaginationLogic()) },
	ModalService: { create: () => new ModalRegistry() },
	HubListComponent: list,
	MenuFilterComponent: menuFilter,
	HubPaginableIconComponent: icon,
	HubIconComponent: icon,
	HubPaginatorComponent: paginator,
	PaginatorComponent: paginator,
	provideHubTableTooltip: {
		provider: (args, children) => <HubTableTooltipProvider adapter={args[0]}>{children}</HubTableTooltipProvider>
	},
	providePaginable: {
		provider: (args, children) => <HubPaginableProvider config={args[0]}>{children}</HubPaginableProvider>
	}
};

export default glue;
