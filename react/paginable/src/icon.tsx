import { forwardRef, type HTMLAttributes, type Ref } from 'react';
import { HubHost } from 'react-hub-ui-utils';
import { iconClasses, resolveIcon } from '../../../projects/paginable/src/lib/components/icon/icon-classes';
import type { Icon } from '../../../projects/paginable/src/lib/interfaces/paginable-table-header.shape';

/** Props of {@link HubPaginableIcon}. */
export interface HubPaginableIconProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
	/** A class list, or the icon with its set and variant. */
	config: string | Icon | undefined;
}

/** The glyph of an icon, without the element around it. */
export function iconGlyph(config: string | Icon | undefined) {
	const { type, value } = resolveIcon(config);
	return value && <i className={iconClasses(value, type) ?? undefined}> {type === 'material' ? value : ''} </i>;
}

/** An icon of Font Awesome, Bootstrap Icons or Material Symbols, as the columns and actions describe it. */
export const HubPaginableIcon = forwardRef(function HubPaginableIcon(
	{ config, ...rest }: HubPaginableIconProps,
	ref: Ref<HTMLElement>
) {
	return (
		<HubHost as="hub-paginable-icon" {...rest} ref={ref}>
			{iconGlyph(config)}
		</HubHost>
	);
});
