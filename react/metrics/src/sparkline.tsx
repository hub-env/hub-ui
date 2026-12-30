import { forwardRef, type HTMLAttributes } from 'react';
import { HubHost, hubClassNames } from 'react-hub-ui-utils';
import * as logic from '../../../projects/metrics/src/lib/components/sparkline/sparkline.logic';
import type { HubSparklineType } from '../../../projects/metrics/src/lib/components/sparkline/sparkline.types';

export interface HubSparklineProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
	/** Series to draw, oldest first. Entries that are not finite are ignored. @default [] */
	values?: readonly number[];
	/** Caption of each value, in the same order, for the native tooltip of its point or bar. @default [] */
	labels?: readonly string[];
	/** A polyline (`line`) or one bar per value (`bar`). @default 'line' */
	type?: HubSparklineType;
	/** Prints the change against the first value beside the chart. @default false */
	showChange?: boolean;
	/** Reads a falling series as the good outcome, as for error rates or load times. @default false */
	lowerIsBetter?: boolean;
	/** What the series measures. It goes before the spoken summary. @default '' */
	label?: string;
	/**
	 * Sentence spoken for the chart, with `{first}`, `{last}` and `{change}` replaced by the formatted
	 * figures. Pass it already translated.
	 *
	 * @default 'Trend: from {first} to {last}, {change}'
	 */
	summaryLabel?: string;
	/** Locale that formats the figures. @default 'en-US' */
	locale?: string;
}

/**
 * Inline trend chart for a short series: a line or a row of bars, with the last value highlighted
 * and, optionally, the change against the first one.
 *
 * The drawing is hidden from assistive technology and the root is an image named by a sentence, so
 * the direction of the change never depends on colour.
 */
export const HubSparkline = forwardRef<HTMLElement, HubSparklineProps>(function HubSparkline(
	{
		values = [],
		labels = [],
		type = 'line',
		showChange = false,
		lowerIsBetter = false,
		label = '',
		summaryLabel = 'Trend: from {first} to {last}, {change}',
		locale = 'en-US',
		className,
		...rest
	},
	ref
) {
	const series = logic.sparklineSeries(values);
	const stats = logic.sparklineStats(series, locale);
	const tone = logic.sparklineTone(stats?.direction ?? 'flat', lowerIsBetter);
	const summary = logic.sparklineSummary(stats, summaryLabel, label, locale);
	const { path, points, bars } = logic.sparklineGeometry(series, labels, type, locale);

	return (
		<HubHost
			as="hub-sparkline"
			{...rest}
			ref={ref}
			className={hubClassNames(logic.sparklineClasses(type, stats?.direction, tone), className)}
			role={summary ? 'img' : rest.role}
			aria-label={summary || rest['aria-label']}
		>
			<svg
				className="hub-sparkline__svg"
				viewBox="0 0 100 30"
				preserveAspectRatio="none"
				aria-hidden="true"
				focusable="false"
			>
				{type === 'line' ? (
					<>
						{path && <path className="hub-sparkline__line" d={path} />}
						{points.map((point, index) => (
							<path
								key={index}
								className={hubClassNames('hub-sparkline__point', point.last && 'hub-sparkline__point--last')}
								d={`M${point.x} ${point.y}l0.01 0`}
							>
								{point.title && <title>{point.title}</title>}
							</path>
						))}
					</>
				) : (
					bars.map(({ last, title, ...box }, index) => (
						<rect
							key={index}
							className={hubClassNames('hub-sparkline__bar', last && 'hub-sparkline__bar--last')}
							{...box}
						>
							{title && <title>{title}</title>}
						</rect>
					))
				)}
			</svg>
			{showChange && stats && (
				<span className="hub-sparkline__change" aria-hidden="true">
					<span className="hub-sparkline__arrow">{logic.sparklineArrow(stats.direction)}</span>
					<span className="hub-sparkline__delta">{stats.change}</span>
				</span>
			)}
		</HubHost>
	);
});
