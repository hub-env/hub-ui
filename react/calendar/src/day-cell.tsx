import type { HTMLAttributes } from 'react';
import { useHubTooltip } from 'react-hub-ui-utils';

export interface DayCellProps extends HTMLAttributes<HTMLDivElement> {
	/** Text shown over the cell, or an empty one for none. */
	tooltip: string;
}

/** A cell of the month grid, with the tooltip the compact calendar gives it. */
export function DayCell({ tooltip, ...props }: DayCellProps) {
	const hover = useHubTooltip<HTMLDivElement>(tooltip);
	return <div {...hover} {...props} />;
}
