import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { HubHost, hubClassNames } from 'react-hub-ui-utils';

export interface HubLegendProps extends HTMLAttributes<HTMLElement> {
	/** Title of the group. */
	children?: ReactNode;
	/** Adds an asterisk after the title. @default false */
	required?: boolean;
	/** Paints the title in the colour of the errors. @default false */
	invalid?: boolean;
}

/** Title of a {@link HubFieldset}, given in its `legend`, or of any other section. */
export const HubLegend = forwardRef<HTMLElement, HubLegendProps>(function HubLegend(
	{ children, required = false, invalid = false, className, ...rest },
	ref
) {
	return (
		<HubHost as="hub-legend" {...rest} ref={ref} className={hubClassNames('hub-legend-host', className)}>
			<span className={hubClassNames('hub-legend', invalid && 'hub-legend--invalid')}>
				{children}{' '}
				{required && (
					<span className="hub-legend__required" aria-hidden="true">
						*
					</span>
				)}
			</span>
		</HubHost>
	);
});
