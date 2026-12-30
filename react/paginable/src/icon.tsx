import { forwardRef, type HTMLAttributes, type Ref } from 'react';
import { HubHost } from 'react-hub-ui-utils';
import { iconClasses, resolveIcon } from '../../../projects/paginable/src/lib/components/icon/icon-classes';
import type { Icon } from '../../../projects/paginable/src/lib/interfaces/paginable-table-header';

/** Props of {@link HubPaginableIcon}. */
export interface HubPaginableIconProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
	/** A class list, or the icon with its set and variant. */
	config: string | Icon | undefined;
}

/** An icon of Font Awesome, Bootstrap Icons or Material Symbols, as the columns and actions describe it. */
export const HubPaginableIcon = forwardRef(function HubPaginableIcon(
	{ config, ...rest }: HubPaginableIconProps,
	ref: Ref<HTMLElement>
) {
	const { type, value } = resolveIcon(config);
	return (
		<HubHost as="hub-paginable-icon" {...rest} ref={ref}>
			{value && <i className={iconClasses(value, type) ?? undefined}> {type === 'material' ? value : ''} </i>}
		</HubHost>
	);
});
