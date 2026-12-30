import { forwardRef, useMemo, useState, type HTMLAttributes, type ReactNode } from 'react';
import { HubHost, hubClassNames, useHubEvent } from 'react-hub-ui-utils';
import { toggledSetValue, type HubChipSelectionMode } from '../../../projects/badges/src/lib/models/chip-selection';
import { HUB_CHIP_SET, HubChipSelectionContext } from './chip-context';

export interface HubChipSetProps extends Omit<HTMLAttributes<HTMLElement>, 'defaultValue'> {
	/** The chips. */
	children?: ReactNode;
	/** Whether one chip or several can be selected. @default 'single' */
	selectionMode?: HubChipSelectionMode;
	/**
	 * The `value` of the selected chip, or in `multiple` mode the array of them. Give it together
	 * with `onValueChange`.
	 */
	value?: unknown;
	/** Selection to start with when `value` is not given. */
	defaultValue?: unknown;
	/** Called with the new selection when a chip is toggled. */
	onValueChange?: (value: unknown) => void;
}

/** Chips that share one selection. */
export const HubChipSet = forwardRef<HTMLElement, HubChipSetProps>(function HubChipSet(
	{ children, selectionMode = 'single', value, defaultValue, onValueChange, className, ...rest },
	ref
) {
	const [own, setOwn] = useState(defaultValue);
	/*
	 * `undefined` also means "nothing selected", so once a value has been given the set stays
	 * controlled by it.
	 */
	const [controlled, setControlled] = useState(value !== undefined);
	if (!controlled && value !== undefined) setControlled(true);
	const current = controlled || value !== undefined ? value : own;
	/* Makes the chips read the selection again after a toggle the owner of `value` did not accept. */
	const [toggles, setToggles] = useState(0);

	const notifyToggle = useHubEvent((chip: unknown, selected: boolean) => {
		const next = toggledSetValue(current, selectionMode, chip, selected);
		setOwn(() => next);
		setToggles((count) => count + 1);
		onValueChange?.(next);
	});
	const api = useMemo(() => ({ notifyToggle }), [notifyToggle]);
	const selection = useMemo(() => ({ value: current, mode: selectionMode }), [current, selectionMode, toggles]);

	return (
		<HubHost as="hub-chip-set" role="group" {...rest} ref={ref} className={hubClassNames('hub-chip-set', className)}>
			<HUB_CHIP_SET.Provider value={api}>
				<HubChipSelectionContext.Provider value={selection}>{children}</HubChipSelectionContext.Provider>
			</HUB_CHIP_SET.Provider>
		</HubHost>
	);
});
