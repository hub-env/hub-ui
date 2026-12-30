import { createContext, useCallback, useContext, useRef, type ReactNode, type RefCallback } from 'react';
import { useHubLayoutEffect } from 'react-hub-ui-utils';
import { TableTooltip } from '../../../projects/paginable/src/lib/table-tooltip/table-tooltip-logic';
import type { HubTableTooltipAdapter } from '../../../projects/paginable/src/lib/table-tooltip/table-tooltip.types';

/** What draws the labels of the controls of the table. Without one they are native `title` attributes. */
export const HUB_TABLE_TOOLTIP_ADAPTER = createContext<HubTableTooltipAdapter | null>(null);

/** Props of {@link HubTableTooltipProvider}. */
export interface HubTableTooltipProviderProps {
	/** Draws the labels, with whatever tooltip the application uses. */
	adapter: HubTableTooltipAdapter;
	/** The part of the application that uses it. */
	children?: ReactNode;
}

/** Sets the tooltip of the controls of the tables and lists inside it. */
export function HubTableTooltipProvider({ adapter, children }: HubTableTooltipProviderProps) {
	return <HUB_TABLE_TOOLTIP_ADAPTER.Provider value={adapter}>{children}</HUB_TABLE_TOOLTIP_ADAPTER.Provider>;
}

/**
 * Labels a control: a tooltip, and an accessible name when the control shows no text.
 *
 * @param text What the control does.
 * @returns Props for the element of the control.
 */
export function useHubTableTooltip<T extends HTMLElement = HTMLElement>(
	text: string | null | undefined = ''
): { ref: RefCallback<T> } {
	const adapter = useContext(HUB_TABLE_TOOLTIP_ADAPTER);
	const element = useRef<T | null>(null);
	const label = useRef<TableTooltip | null>(null);
	const latest = useRef('');
	latest.current = (text ?? '').toString().trim();

	useHubLayoutEffect(() => {
		if (element.current) label.current?.apply(element.current, latest.current);
	}, [text]);

	const ref = useCallback(
		(node: T | null) => {
			label.current?.destroy();
			element.current = node;
			label.current = node && new TableTooltip(adapter);
			if (node) label.current!.apply(node, latest.current);
		},
		[adapter]
	);

	return { ref };
}
