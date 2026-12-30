/** How the Angular tests of this library find what they ask for in React, where the name does not say it. */
import { forwardRef, useImperativeHandle, useRef, type ElementType } from 'react';
import { hubMergeProps } from 'react-hub-ui-utils';
import { useHubDropdown } from './src/index';
import type { Glue } from '../bench/stand-in';

/** `[hubDropdown]` on an element: what somebody using the hook writes. */
const DropdownTrigger = forwardRef<unknown, any>(function DropdownTrigger(
	{
		as,
		children,
		hubDropdown,
		placement,
		trigger,
		closeOnSelect,
		disabled,
		offsetY,
		panelClass,
		isOpen,
		onIsOpenChange,
		onOpened,
		onClosed,
		...rest
	},
	ref
) {
	const element = useRef<HTMLElement | null>(null);
	const dropdown = useHubDropdown(hubDropdown, {
		placement,
		trigger,
		closeOnSelect,
		disabled,
		offsetY,
		panelClass,
		isOpen,
		onIsOpenChange,
		onOpened,
		onClosed
	});
	useImperativeHandle(ref, () => ({
		get element() {
			return element.current;
		},
		open: dropdown.open,
		close: dropdown.close,
		toggle: dropdown.toggle
	}));
	const Tag = as as ElementType;
	return (
		<>
			<Tag {...hubMergeProps(rest, { ref: element }, dropdown.props)}>{children}</Tag>
			{dropdown.panel}
		</>
	);
});

const glue: Record<string, Glue> = {
	HubDropdownDirective: { react: DropdownTrigger },
	HubFabComponent: { slots: { '[slot=icon]': 'icon', '[slot=label]': 'label' } },
	HubSpeedDialComponent: { slots: { '[hubTrigger]': 'triggerContent' } }
};
export default glue;
