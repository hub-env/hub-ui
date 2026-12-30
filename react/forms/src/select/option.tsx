import {
	Children,
	createContext,
	forwardRef,
	isValidElement,
	useContext,
	useRef,
	type HTMLAttributes,
	type ReactNode
} from 'react';
import { HubHost, hubMergeRefs, useHubLayoutEffect } from 'react-hub-ui-utils';
import type { DeclaredOption } from '../../../../projects/forms/src/lib/select/engine/lib/select-engine/select-core';

/** The select around the options that are written as its children. */
export interface OptionList {
	/** Notes an option that is on its box, or changes the one it had. */
	put(element: HTMLElement, option: DeclaredOption): void;
	remove(element: HTMLElement): void;
}
export const OptionListContext = createContext<OptionList | null>(null);

export interface HubOptionProps extends Omit<HTMLAttributes<HTMLElement>, 'value'> {
	/** Value of the option. */
	value?: any;
	/** Stops the option from being picked. @default false */
	disabled?: boolean;
	/** Text of the option. Only the text of what is written here is used. */
	children?: ReactNode;
}

/**
 * An option written as a child of a `HubSelect`, for a list that is known beforehand.
 *
 * ```tsx
 * <HubSelect label="Size"><HubOption value="s">Small</HubOption><HubOption value="m">Medium</HubOption></HubSelect>
 * ```
 */
export const HubOption = forwardRef<HTMLElement, HubOptionProps>(function HubOption(
	{ value, disabled = false, className, children, ...rest },
	ref
) {
	const list = useContext(OptionListContext);
	const element = useRef<HTMLElement | null>(null);
	useHubLayoutEffect(() => {
		const node = element.current;
		if (node) list?.put(node, { value, disabled, label: (node.textContent ?? '').trim(), classes: className ?? '' });
	});
	useHubLayoutEffect(() => {
		const node = element.current;
		return () => {
			if (node) list?.remove(node);
		};
	}, [list]);
	return (
		<HubHost {...rest} as="hub-option" ref={hubMergeRefs(element, ref)} className={className}>
			{children}
		</HubHost>
	);
});

/** The text of what is written in JSX, without painting it. */
function textOf(node: ReactNode): string {
	return Children.toArray(node)
		.map((one) => {
			if (isValidElement<{ children?: ReactNode }>(one)) return textOf(one.props.children);
			return typeof one === 'object' ? '' : String(one);
		})
		.join('');
}

/** The options that are direct children of a select, for the first paint and for the server, where nothing has registered. */
export function writtenOptions(children: ReactNode): DeclaredOption[] {
	return Children.toArray(children).flatMap((child) =>
		isValidElement<HubOptionProps>(child) && child.type === HubOption
			? [
					{
						value: child.props.value,
						disabled: child.props.disabled ?? false,
						label: textOf(child.props.children).trim(),
						classes: child.props.className ?? ''
					}
				]
			: []
	);
}
