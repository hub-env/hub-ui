import { forwardRef, type CSSProperties, type HTMLAttributes } from 'react';
import { HubHost, hubClassNames, resolveHubAccent } from 'react-hub-ui-utils';
import {
	clampProgress,
	progressClasses,
	progressPercent
} from '../../../projects/metrics/src/lib/components/progress/progress.logic';
import type { HubProgressSize } from '../../../projects/metrics/src/lib/components/progress/progress.types';
import type { HubMetricsColor } from '../../../projects/metrics/src/lib/models/metrics.types';

export interface HubProgressProps extends Omit<HTMLAttributes<HTMLElement>, 'color' | 'children'> {
	/** Current progress, on the `[0, max]` scale. @default 0 */
	value?: number;
	/** Upper bound of the scale. @default 100 */
	max?: number;
	/** Loops the bar for work of unknown duration and drops `aria-valuenow`. @default false */
	indeterminate?: boolean;
	/**
	 * Accent of the indicator: a semantic name, a registered accent or any CSS colour. Without it the
	 * `--hub-progress-accent` token decides.
	 */
	color?: HubMetricsColor;
	/** Thickness of the bar. @default 'md' */
	size?: HubProgressSize;
	/** Prints the rounded percentage next to the bar. @default false */
	showValue?: boolean;
	/** What the bar measures, printed before it and used as its accessible name. @default '' */
	label?: string;
}

/** Linear progress bar for a read-only value, determinate or not. */
export const HubProgress = forwardRef<HTMLElement, HubProgressProps>(function HubProgress(
	{
		value = 0,
		max = 100,
		indeterminate = false,
		color,
		size = 'md',
		showValue = false,
		label = '',
		className,
		style,
		...rest
	},
	ref
) {
	const percent = progressPercent(value, max, indeterminate);

	return (
		<HubHost
			as="hub-progress"
			role="progressbar"
			{...rest}
			ref={ref}
			className={hubClassNames(progressClasses(size, indeterminate), className)}
			style={
				{
					'--hub-progress-accent': resolveHubAccent(color) ?? undefined,
					'--hub-progress-value': `${percent}%`,
					...style
				} as CSSProperties
			}
			aria-valuemin={0}
			aria-valuemax={max}
			aria-valuenow={indeterminate ? undefined : clampProgress(value, max)}
			aria-label={label || rest['aria-label']}
			aria-busy={indeterminate || undefined}
		>
			{label && <span className="hub-progress__label">{label}</span>}
			<span className="hub-progress__track">
				<span className="hub-progress__indicator" />
			</span>
			{showValue && !indeterminate && <span className="hub-progress__value">{`${Math.round(percent)}%`}</span>}
		</HubHost>
	);
});
