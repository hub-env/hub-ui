import { forwardRef, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { HubHost, hubClassNames } from 'react-hub-ui-utils';
import {
	RING_PATH_LENGTH,
	ringBand,
	ringFraction,
	ringLength
} from '../../../projects/metrics/src/lib/components/ring/ring.logic';
import type { HubRingThresholds } from '../../../projects/metrics/src/lib/components/ring/ring.types';

export interface HubRingProps extends HTMLAttributes<HTMLElement> {
	/** Caption under the percentage. It is decoration and does not name the gauge. */
	children?: ReactNode;
	/** Score, as a `0..1` ratio or a `0..max` figure. @default 0 */
	value?: number;
	/** Upper bound the value is measured against. @default 1 */
	max?: number;
	/** Diameter, in pixels or as any CSS length. Without it the `--hub-ring-size` token decides. */
	size?: number | string;
	/** Stroke width, in pixels or as any CSS length. Without it `--hub-ring-thickness` decides. */
	thickness?: number | string;
	/** Values that recolour the arc as low or high. */
	thresholds?: HubRingThresholds;
	/** Prints the rounded percentage in the centre. @default true */
	showValue?: boolean;
	/** Accessible name of the gauge. Neither the caption nor the percentage can give it one. @default '' */
	label?: string;
}

const circle = { cx: '50', cy: '50', r: '44', pathLength: RING_PATH_LENGTH };

/** Circular gauge that draws a normalized score as an SVG arc. */
export const HubRing = forwardRef<HTMLElement, HubRingProps>(function HubRing(
	{ children, value = 0, max = 1, size, thickness, thresholds, showValue = true, label = '', className, style, ...rest },
	ref
) {
	const fraction = ringFraction(value, max);
	const percentage = `${Math.round(fraction * 100)}%`;

	return (
		<HubHost
			as="hub-ring"
			role="meter"
			{...rest}
			ref={ref}
			className={hubClassNames('hub-ring', `hub-ring--${ringBand(value, thresholds)}`, className)}
			style={
				{
					'--hub-ring-size': ringLength(size) ?? undefined,
					'--hub-ring-thickness': ringLength(thickness) ?? undefined,
					...style
				} as CSSProperties
			}
			aria-valuemin={0}
			aria-valuemax={max}
			// The clamped ratio, so an overshoot never reports a value outside the range.
			aria-valuenow={fraction * max}
			aria-valuetext={percentage}
			aria-label={label || rest['aria-label']}
		>
			<svg className="hub-ring__svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
				<circle className="hub-ring__track" {...circle} />
				<circle
					className="hub-ring__indicator"
					{...circle}
					strokeDasharray={RING_PATH_LENGTH}
					strokeDashoffset={RING_PATH_LENGTH * (1 - fraction)}
				/>
			</svg>
			<span className="hub-ring__caption">
				{showValue && <span className="hub-ring__value">{percentage}</span>}
				{children}
			</span>
		</HubHost>
	);
});
