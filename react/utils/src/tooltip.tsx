import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
	type ReactNode,
	type RefCallback
} from 'react';
import { type OverflowWatcher, watchOverflow } from '../../../projects/utils/src/lib/tooltip/overflow-watcher';
import { hubTooltipAdapter } from '../../../projects/utils/src/lib/tooltip/tooltip-adapter';
import { HubTooltipController } from '../../../projects/utils/src/lib/tooltip/tooltip-controller';
import type {
	HubTooltipAdapter,
	HubTooltipHandle,
	HubTooltipOptions,
	HubTooltipPlacement
} from '../../../projects/utils/src/lib/tooltip/tooltip.types';
import { useHubLayoutEffect } from './hooks';

/**
 * The tooltip that components use when they need one. The one of this package by default; change it
 * with {@link HubTooltipProvider}.
 */
export const HUB_TOOLTIP_ADAPTER = createContext<HubTooltipAdapter>(hubTooltipAdapter);

export interface HubTooltipProviderProps {
	/** Tooltip to use instead of the one of this package. */
	adapter: HubTooltipAdapter;
	/** The components that use it. */
	children?: ReactNode;
}

/** Changes the tooltip of the components inside it for any other implementation. */
export function HubTooltipProvider({ adapter, children }: HubTooltipProviderProps) {
	return <HUB_TOOLTIP_ADAPTER.Provider value={adapter}>{children}</HUB_TOOLTIP_ADAPTER.Provider>;
}

const texts = new WeakMap<Element, string>();

/**
 * Text of the tooltip an element has from {@link useHubTooltip}, or an empty one. For whoever has to
 * name an element that shows only an icon.
 */
export function hubTooltipTextOf(element: Element): string {
	return texts.get(element) ?? '';
}

/** What a tooltip hook gives: the props of the element that has the tooltip. */
export interface HubTooltipProps<T extends HTMLElement> {
	/** Attaches the tooltip to the element. */
	ref: RefCallback<T>;
}

/**
 * Shows a label over an element on hover and on keyboard focus.
 *
 * The label is painted in the body, so no container can cut it, and it describes the element to a
 * screen reader while it is on screen. It needs the styles of `styles/tooltip`.
 *
 * ```tsx
 * <button {...useHubTooltip('Delete', { placement: 'right' })}>✕</button>
 * ```
 *
 * @param text Text of the label. With an empty one there is no tooltip.
 * @param options Side, times and distance.
 * @returns The props of the element. Join them to others with `hubMergeProps`.
 */
export function useHubTooltip<T extends HTMLElement = HTMLElement>(
	text: string,
	{ placement = 'top', delay = 150, showDelay = 0, offset = 8 }: HubTooltipOptions = {}
): HubTooltipProps<T> {
	const controller = useRef<HubTooltipController | null>(null);
	const host = useRef<T | null>(null);
	const configure = useRef<() => void>(() => undefined);

	useHubLayoutEffect(() => {
		configure.current = () => {
			controller.current?.setOptions({ placement, delay, showDelay, offset });
			controller.current?.setText(text);
			if (host.current) texts.set(host.current, text);
		};
		configure.current();
	}, [text, placement, delay, showDelay, offset]);

	const ref = useCallback((element: T | null) => {
		controller.current?.destroy();
		controller.current = element && new HubTooltipController(element);
		host.current = element;
		configure.current();
	}, []);

	return useMemo(() => ({ ref }), [ref]);
}

/** Options of {@link useHubOverflowTooltip}. */
export interface HubOverflowTooltipOptions {
	/** Side of the element where the label appears. @default 'top' */
	placement?: HubTooltipPlacement;
	/**
	 * CSS selector, inside the element, of the box whose text may be cut. The label still answers to
	 * the whole element. Without it, or when it matches nothing, the element measures itself.
	 */
	measure?: string;
	/** Milliseconds the pointer has to wait; keyboard focus does not. @default 0 */
	showDelay?: number;
}

/**
 * Shows a label over an element only while its text is cut, so it never repeats what can be read.
 *
 * The tooltip comes from {@link HUB_TOOLTIP_ADAPTER}.
 *
 * ```tsx
 * <span className="label" {...useHubOverflowTooltip(item.label)}>{item.label}</span>
 * ```
 *
 * @param text Text of the label.
 * @param options Side, time and which box to measure.
 * @returns The props of the element.
 */
export function useHubOverflowTooltip<T extends HTMLElement = HTMLElement>(
	text = '',
	{ placement = 'top', measure, showDelay = 0 }: HubOverflowTooltipOptions = {}
): HubTooltipProps<T> {
	const adapter = useContext(HUB_TOOLTIP_ADAPTER);
	const [host, setHost] = useState<T | null>(null);
	const [overflowing, setOverflowing] = useState(false);
	const handle = useRef<HubTooltipHandle | null>(null);
	const watcher = useRef<OverflowWatcher | null>(null);
	const selector = useRef(measure);
	const label = overflowing ? text : '';

	useEffect(() => {
		if (!host) return;
		const tooltip = adapter.attach(host, '', { placement, showDelay });
		handle.current = tooltip;
		return () => {
			tooltip.destroy();
			handle.current = null;
		};
	}, [host, adapter, placement, showDelay]);

	useEffect(() => {
		if (!host) return;
		const watching = watchOverflow(host, () => selector.current, setOverflowing);
		watcher.current = watching;
		return () => {
			watching.destroy();
			watcher.current = null;
		};
	}, [host]);

	useEffect(() => {
		selector.current = measure;
		watcher.current?.observe();
	}, [measure]);

	useEffect(() => {
		handle.current?.update(label);
	}, [label, host, adapter, placement, showDelay]);

	return useMemo(() => ({ ref: setHost }), []);
}
