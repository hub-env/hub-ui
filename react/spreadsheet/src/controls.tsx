/**
 * Drawing the list of a cell with a richer control, without the package depending on the library
 * it comes from.
 */
import { createContext, useContext, useRef, useState, type ReactNode, type RefCallback } from 'react';
import { useHubLayoutEffect, useHubOutletScope, type HubOutlet } from 'react-hub-ui-utils';
import type {
	HubSpreadsheetControlConfig,
	HubSpreadsheetControlHandle
} from '../../../projects/spreadsheet/src/lib/editors/editor-adapter.shapes';

/** Draws the list of a cell with your own component. */
export interface HubSpreadsheetControlsAdapter {
	/**
	 * Creates a control inside `container`.
	 *
	 * @param outlet Paints in the tree of the sheet, so what is opened in it reads the contexts there.
	 * @returns A handle to update or destroy it.
	 */
	create(container: Element, config: HubSpreadsheetControlConfig, outlet?: HubOutlet): HubSpreadsheetControlHandle;
}

/** The control adapter in force, or `null` to draw the native list. */
export const HUB_SPREADSHEET_CONTROLS = createContext<HubSpreadsheetControlsAdapter | null>(null);

/** Props of {@link HubSpreadsheetControlsProvider}. */
export interface HubSpreadsheetControlsProviderProps {
	/** Creates the control of a cell when it opens. */
	adapter: HubSpreadsheetControlsAdapter;
	/** The part of the application that uses it. */
	children?: ReactNode;
}

/** Sets who draws the lists of the sheets inside it. A column in `renderEditor` keeps its own. */
export function HubSpreadsheetControlsProvider({ adapter, children }: HubSpreadsheetControlsProviderProps) {
	return <HUB_SPREADSHEET_CONTROLS.Provider value={adapter}>{children}</HUB_SPREADSHEET_CONTROLS.Provider>;
}

/**
 * Creates one control through the adapter of {@link HubSpreadsheetControlsProvider} and destroys it
 * with its element. The config is read once: a cell editor lives for one decision.
 *
 * @returns Props for the element the control is drawn in, which has to be left empty.
 */
export function useHubSpreadsheetControl<E extends Element = HTMLElement>(
	hubSpreadsheetControl: HubSpreadsheetControlConfig
): { ref: RefCallback<E> } {
	const adapter = useContext(HUB_SPREADSHEET_CONTROLS);
	const outlet = useHubOutletScope();
	const [container, ref] = useState<E | null>(null);
	const config = useRef(hubSpreadsheetControl);
	/* Read when the element appears: an adapter written inline is a new object on every paint. */
	const creator = useRef(adapter);

	creator.current = adapter;

	useHubLayoutEffect(() => {
		if (!container) {
			return;
		}

		const handle = creator.current?.create(container, config.current, outlet);

		return () => handle?.destroy();
	}, [container]);

	return { ref };
}
