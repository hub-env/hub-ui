import { forwardRef, type CSSProperties, type HTMLAttributes } from 'react';
import { HubHost, hubClassNames } from 'react-hub-ui-utils';
import { meterBand, meterValueText, resolveMeter } from '../../../projects/metrics/src/lib/components/meter/meter.logic';

export interface HubMeterProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
	/** Current measurement, on the `[min, max]` scale. @default 0 */
	value?: number;
	/** Lower bound of the scale. @default 0 */
	min?: number;
	/** Upper bound of the scale. @default 1 */
	max?: number;
	/** Upper limit of the low region. `min` when left out. */
	low?: number;
	/** Lower limit of the high region. `max` when left out. */
	high?: number;
	/** Preferred point of the range. The midpoint when left out. */
	optimum?: number;
	/** What is measured. The gauge has no text of its own, so this is its accessible name. @default '' */
	label?: string;
}

/**
 * Graded gauge bar with the semantics of the HTML `<meter>`: the fill takes the colour of the band
 * the value falls in relative to `optimum`.
 */
export const HubMeter = forwardRef<HTMLElement, HubMeterProps>(function HubMeter(
	{ value = 0, min = 0, max = 1, low, high, optimum, label = '', className, style, ...rest },
	ref
) {
	const resolved = resolveMeter({ value, min, max, low, high, optimum });
	const band = meterBand(resolved);

	return (
		<HubHost
			as="hub-meter"
			role="meter"
			{...rest}
			ref={ref}
			className={hubClassNames('hub-meter', `hub-meter--${band}`, className)}
			data-band={band}
			style={{ '--hub-meter-value': `${resolved.percent}%`, ...style } as CSSProperties}
			aria-valuemin={resolved.min}
			aria-valuemax={resolved.max}
			aria-valuenow={resolved.value}
			aria-valuetext={meterValueText(resolved.percent, band)}
			aria-label={label || rest['aria-label']}
		>
			<span className="hub-meter__track">
				<span className="hub-meter__indicator" />
			</span>
		</HubHost>
	);
});
