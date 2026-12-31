import { createContext, useContext, useRef, useState, type ReactNode, type RefCallback } from 'react';
import { useHubControlled, useHubEvent, useHubLayoutEffect, useHubOutletScope, type HubOutlet } from 'react-hub-ui-utils';
import { focusControl, nameAdapterControl } from '../../../projects/paginable/src/lib/form-controls/control-name';
import type {
	HubPaginableControlConfig,
	HubPaginableControlHandle,
	HubPaginableControlKind,
	HubPaginableControlLabelType,
	HubPaginableControlOption
} from '../../../projects/paginable/src/lib/form-controls/form-controls.model';

export type * from '../../../projects/paginable/src/lib/form-controls/form-controls.model';

/** Stands for «the person has changed nothing since the last value written». */
const NOTHING_EMITTED = Symbol('nothing-emitted');

/** Draws the inputs and selects of a table with a component library. */
export interface HubPaginableFormControlsAdapter {
	/**
	 * Creates one control inside `container`, which is left to it.
	 *
	 * @param outlet Paints in the tree of the table, so what is opened in it reads the contexts there.
	 */
	create(container: Element, config: HubPaginableControlConfig, outlet?: HubOutlet): HubPaginableControlHandle;
}

/** The form controls adapter in force, or `null` to draw native controls. */
export const HUB_PAGINABLE_FORM_CONTROLS = createContext<HubPaginableFormControlsAdapter | null>(null);

/** Props of {@link HubPaginableFormControlsProvider}. */
export interface HubPaginableFormControlsProviderProps {
	/** Draws the controls of the tables below. */
	adapter: HubPaginableFormControlsAdapter;
	/** The part of the application that uses it. */
	children?: ReactNode;
}

/** Sets who draws the inputs and selects of the tables inside it. */
export function HubPaginableFormControlsProvider({ adapter, children }: HubPaginableFormControlsProviderProps) {
	return <HUB_PAGINABLE_FORM_CONTROLS.Provider value={adapter}>{children}</HUB_PAGINABLE_FORM_CONTROLS.Provider>;
}

/** Options of {@link useHubPaginableControl}. */
export interface HubPaginableControlOptions {
	/** Value of the control, when the application keeps it. */
	value?: unknown;
	/** Value at first, when the control keeps it. @default '' */
	defaultValue?: unknown;
	/** Called when the person changes the value. */
	onValueChange?: (value: unknown) => void;
	/** Native input type of an `input` control. @default 'text' */
	controlType?: string;
	/** Placeholder text. */
	placeholder?: string;
	/** Name of the control, for the adapter to draw as a `<label>`. */
	label?: string;
	/** How the adapter should show the label. */
	labelType?: HubPaginableControlLabelType | '';
	/** Accessible name, given to the control if the adapter left it without one. */
	ariaLabel?: string;
	/** Extra CSS class of the control. */
	cssClass?: string;
	/** Options of a `select` control. */
	options?: ReadonlyArray<HubPaginableControlOption>;
}

/**
 * Draws one control through the adapter of {@link HubPaginableFormControlsProvider}. Its value
 * follows afterwards, and it is created again when its options change. Without an adapter it does nothing.
 *
 * @param kind Whether it is a text-like input or a select.
 * @returns Props for the element the control is drawn in, which has to be left empty.
 */
export function useHubPaginableControl<E extends Element = HTMLElement>(
	kind: HubPaginableControlKind,
	options: HubPaginableControlOptions = {}
): { ref: RefCallback<E> } {
	const adapter = useContext(HUB_PAGINABLE_FORM_CONTROLS);
	const outlet = useHubOutletScope();
	const [container, ref] = useState<E | null>(null);
	const [value, setValue] = useHubControlled<unknown>(options.value, options.defaultValue ?? '', options.onValueChange);
	const handle = useRef<HubPaginableControlHandle | null>(null);
	const emitted = useRef<unknown>(NOTHING_EMITTED);
	/* Compared by content, because a list written in the JSX is new on every render. */
	const drawnOptions = JSON.stringify(options.options ?? []);
	const refocus = useRef(false);
	const change = useHubEvent((next: unknown) => {
		emitted.current = next;
		setValue(next);
	});

	useHubLayoutEffect(() => {
		if (!adapter || !container) return;
		const {
			controlType = 'text',
			placeholder = '',
			label = '',
			labelType,
			ariaLabel = '',
			cssClass = '',
			options: choices = []
		} = options;
		const config: HubPaginableControlConfig = {
			kind,
			value,
			type: controlType,
			placeholder,
			label,
			labelType: labelType || undefined,
			ariaLabel,
			cssClass,
			options: choices,
			onValueChange: change
		};
		handle.current = adapter.create(container, config, outlet);

		const name = ariaLabel || label;
		let observer: MutationObserver | null = null;
		const settle = () => {
			const named = !name || nameAdapterControl(Array.from(container.children), name);
			if (refocus.current) {
				focusControl(container);
				refocus.current = !container.contains(container.ownerDocument.activeElement);
			}
			return named && !refocus.current;
		};
		/* The adapter may paint after returning. */
		if (!settle()) {
			observer = new MutationObserver(() => settle() && observer?.disconnect());
			observer.observe(container, { childList: true, subtree: true });
		}
		return () => {
			observer?.disconnect();
			refocus.current = container.contains(container.ownerDocument.activeElement);
			handle.current?.destroy();
			handle.current = null;
		};
	}, [adapter, container, drawnOptions]);

	useHubLayoutEffect(() => {
		/* Writing back what the person has just typed would move the caret. */
		if (value !== emitted.current) handle.current?.setValue(value);
		/* Only the echo is skipped: the same value arriving later is written like any other. */
		emitted.current = NOTHING_EMITTED;
	}, [value]);

	return { ref };
}
