import { createContext, useContext, useRef, useState, type ReactNode, type RefCallback } from 'react';
import { useHubLayoutEffect, useHubOutletScope, type HubOutlet } from 'react-hub-ui-utils';
import {
	actionsConfig,
	buttonSources,
	describeButton,
	describeButtonAction,
	describeMenu,
	menuItems,
	menuSources
} from '../../../projects/paginable/src/lib/actions/actions.logic';
import type {
	HubPaginableActionsConfig,
	HubPaginableActionsHandle,
	HubPaginableMenuPlacement
} from '../../../projects/paginable/src/lib/actions/actions.model';
import type { TableRowEvent } from '../../../projects/paginable/src/lib/interfaces/table-row-event';
import { watchAll } from './async';
import type { PaginableActionButton, PaginableTableDropdown } from './interfaces';

export type * from '../../../projects/paginable/src/lib/actions/actions.model';

/**
 * Draws the actions of a row with a component library. `hubActionsAdapter` of
 * `react-hub-ui-buttons` is one.
 */
export interface HubPaginableActionsAdapter {
	/**
	 * Draws the actions of one row inside `container`, which is left to it.
	 *
	 * @param outlet Paints in the tree of the table, so what is opened in it reads the contexts there.
	 */
	create(container: Element, config: HubPaginableActionsConfig, outlet?: HubOutlet): HubPaginableActionsHandle;
}

/** The actions adapter in force, or `null` to draw the built-in buttons. */
export const HUB_PAGINABLE_ACTIONS = createContext<HubPaginableActionsAdapter | null>(null);

/** Props of {@link HubPaginableActionsProvider}. */
export interface HubPaginableActionsProviderProps {
	/** Draws the row actions of the tables below. */
	adapter: HubPaginableActionsAdapter;
	/** The part of the application that uses it. */
	children?: ReactNode;
}

/** Sets who draws the row actions of the tables inside it. */
export function HubPaginableActionsProvider({ adapter, children }: HubPaginableActionsProviderProps) {
	return <HUB_PAGINABLE_ACTIONS.Provider value={adapter}>{children}</HUB_PAGINABLE_ACTIONS.Provider>;
}

/** Options of {@link useHubPaginableActions}. */
export interface HubPaginableActionsOptions<T = any> {
	/** The row the actions act on. */
	row?: TableRowEvent<T>;
	/** Whether there is only room for one «more» trigger. @default false */
	collapsed?: boolean;
	/** Name of that trigger, already translated. */
	moreLabel?: string;
	/** Where the folded menu opens. */
	placement?: HubPaginableMenuPlacement;
	/** Runs an action instead of calling its handler with the row, as a batch bar needs. */
	invoke?: ((action: PaginableActionButton) => void) | null;
	/** Refuses every action at once. @default false */
	disabled?: boolean;
}

/** One declaration as the answers it waits for and what it makes of them. */
function plan(action: PaginableActionButton | PaginableTableDropdown, options: HubPaginableActionsOptions) {
	const { row, invoke, disabled = false } = options;
	const context = { row, invoke, disabled };
	const items = menuItems(action) as ReadonlyArray<PaginableActionButton>;

	if (!items.length) {
		const button = action as PaginableActionButton;
		const own = buttonSources(button, row);
		return {
			sources: [...own, button.holdLabel],
			build: (values: any[]) => describeButtonAction(button, describeButton(button, values, context), values[own.length])
		};
	}

	const menu = action as PaginableTableDropdown;
	const own = menuSources(menu, row);
	const inner = items.map((item) => buttonSources(item, row));
	return {
		sources: [...own, ...inner.flat()],
		build: (values: any[]) => {
			let at = own.length;
			const described = items.map((item, index) =>
				describeButton(item, values.slice(at, (at += inner[index].length)), context)
			);
			return describeMenu(menu, values.slice(0, own.length), described, disabled);
		}
	};
}

/**
 * Draws the actions of one row through the adapter of {@link HubPaginableActionsProvider}. The
 * adapter gets them resolved for the row: without the hidden ones and with plain values. Without an
 * adapter it does nothing.
 *
 * @param actions What a column declares in its `buttons`.
 * @returns Props for the element the actions are drawn in, which has to be left empty.
 */
export function useHubPaginableActions<T = any, E extends Element = HTMLElement>(
	actions: ReadonlyArray<PaginableActionButton | PaginableTableDropdown>,
	options: HubPaginableActionsOptions<T> = {}
): { ref: RefCallback<E> } {
	const adapter = useContext(HUB_PAGINABLE_ACTIONS);
	const outlet = useHubOutletScope();
	const [container, ref] = useState<E | null>(null);
	const handle = useRef<HubPaginableActionsHandle | null>(null);
	const { row, collapsed = false, moreLabel, placement, invoke, disabled = false } = options;

	useHubLayoutEffect(
		() => () => {
			handle.current?.destroy();
			handle.current = null;
		},
		[adapter, container]
	);

	useHubLayoutEffect(() => {
		if (!adapter || !container) return;
		const parts = (actions ?? []).map((action) => plan(action, { row, invoke, disabled }));
		return watchAll(
			parts.flatMap((part) => part.sources),
			(values) => {
				let at = 0;
				const described = parts.map((part) => part.build(values.slice(at, (at += part.sources.length))));
				const config = actionsConfig(described, { collapsed, moreLabel, placement });
				if (handle.current) handle.current.update(config);
				else handle.current = adapter.create(container, config, outlet);
			}
		);
	}, [adapter, container, actions, row, collapsed, moreLabel, placement, invoke, disabled]);

	return { ref };
}
