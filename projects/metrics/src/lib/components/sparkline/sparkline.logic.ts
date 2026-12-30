import type { HubSparklineDirection, HubSparklineTone, HubSparklineType } from './sparkline.types';

/** Logical drawing area of the SVG; CSS stretches it to the `--hub-sparkline-*` size. */
const WIDTH = 100;
const HEIGHT = 30;
/** Vertical breathing room so a stroke at the extremes is not cut by the viewBox. */
const PADDING = 2;
/** Share of each slot a bar fills; the rest is the gap between bars. */
const BAR_FILL = 0.7;
/** Shortest bar drawn, so a zero value still leaves something to hover and highlight. */
const MIN_BAR_HEIGHT = 1;

/** Figures derived from the series: the two ends and how far apart they are. */
export interface SparklineStats {
	first: number;
	last: number;
	direction: HubSparklineDirection;
	/** Signed change, as a percentage of the first value, or the absolute difference when it is zero. */
	change: string;
}

/** One drawn point of the line form. */
export interface SparklinePoint {
	x: number;
	y: number;
	last: boolean;
	title: string | null;
}

/** One drawn bar of the bar form. */
export interface SparklineBar {
	x: number;
	y: number;
	width: number;
	height: number;
	last: boolean;
	title: string | null;
}

/** Keeps the path data short; two decimals are far below a pixel at any realistic size. */
function round(value: number): number {
	return Math.round(value * 100) / 100;
}

/** Formats with the given locale so separators and the sign follow the reader's language. */
function format(locale: string, value: number, options: Intl.NumberFormatOptions): string {
	return new Intl.NumberFormat(locale, options).format(value);
}

/** The finite values, in order. */
export function sparklineSeries(values: readonly number[]): number[] {
	return values.filter((value) => Number.isFinite(value));
}

/** First and last value plus the formatted change; `null` for an empty series. */
export function sparklineStats(series: readonly number[], locale: string): SparklineStats | null {
	if (!series.length) {
		return null;
	}
	const first = series[0];
	const last = series[series.length - 1];
	const delta = last - first;
	const change =
		first === 0
			? format(locale, delta, { signDisplay: 'exceptZero', maximumFractionDigits: 2 })
			: format(locale, delta / Math.abs(first), {
					style: 'percent',
					signDisplay: 'exceptZero',
					maximumFractionDigits: 1
				});
	return { first, last, direction: delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat', change };
}

/** Whether the move reads as good, bad or neutral for this series. */
export function sparklineTone(direction: HubSparklineDirection, lowerIsBetter: boolean): HubSparklineTone {
	if (direction === 'flat') {
		return 'neutral';
	}
	return (direction === 'up') !== lowerIsBetter ? 'positive' : 'negative';
}

/** Glyph repeating the direction for readers who cannot tell the colours apart. */
export function sparklineArrow(direction: HubSparklineDirection | undefined) {
	return direction === 'up' ? '\u25B2' : direction === 'down' ? '\u25BC' : '\u2013';
}

/** Spoken description of the chart; empty when there is nothing to draw. */
export function sparklineSummary(stats: SparklineStats | null, summaryLabel: string, label: string, locale: string): string {
	if (!stats) {
		return '';
	}
	const summary = summaryLabel
		.replace('{first}', format(locale, stats.first, { maximumFractionDigits: 2 }))
		.replace('{last}', format(locale, stats.last, { maximumFractionDigits: 2 }))
		.replace('{change}', stats.change);
	return label ? `${label}. ${summary}` : summary;
}

/** Shapes to draw for the current type, in the `100 × 30` space. */
export function sparklineGeometry(
	series: readonly number[],
	labels: readonly string[],
	type: HubSparklineType,
	locale: string
): { path: string; points: SparklinePoint[]; bars: SparklineBar[] } {
	const title = (index: number): string | null =>
		labels[index] ? `${labels[index]}: ${format(locale, series[index], { maximumFractionDigits: 2 })}` : null;

	if (type === 'bar') {
		return { path: '', points: [], bars: bars(series, title) };
	}
	const drawn = points(series, title);
	const path = drawn.length > 1 ? drawn.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ') : '';
	return { path, points: drawn, bars: [] };
}

/** Host modifier classes: drawing form, direction and whether that direction is good. */
export function sparklineClasses(
	type: HubSparklineType,
	direction: HubSparklineDirection | undefined,
	tone: HubSparklineTone
): string {
	return ['hub-sparkline', `hub-sparkline--${type}`, `hub-sparkline--${direction ?? 'flat'}`, `hub-sparkline--${tone}`].join(
		' '
	);
}

/** Points of the line form, scaled between the series minimum and maximum. */
function points(series: readonly number[], title: (index: number) => string | null): SparklinePoint[] {
	const min = Math.min(...series);
	const range = Math.max(...series) - min;
	return series.map((value, index) => ({
		x: series.length === 1 ? WIDTH / 2 : round((index / (series.length - 1)) * WIDTH),
		y: range === 0 ? HEIGHT / 2 : round(HEIGHT - PADDING - ((value - min) / range) * (HEIGHT - 2 * PADDING)),
		last: index === series.length - 1,
		title: title(index)
	}));
}

/** Bars of the bar form, standing on the zero line (or the series edge when it never crosses zero). */
function bars(series: readonly number[], title: (index: number) => string | null): SparklineBar[] {
	const floor = Math.min(0, ...series);
	const ceiling = Math.max(0, ...series);
	const range = ceiling - floor || 1;
	const scale = (value: number): number => HEIGHT - PADDING - ((value - floor) / range) * (HEIGHT - 2 * PADDING);
	const slot = WIDTH / series.length;
	const width = slot * BAR_FILL;
	const zero = scale(0);

	return series.map((value, index) => {
		const top = scale(value);
		const height = Math.max(MIN_BAR_HEIGHT, Math.abs(zero - top));
		return {
			x: round(index * slot + (slot - width) / 2),
			y: round(value >= 0 ? zero - height : zero),
			width: round(width),
			height: round(height),
			last: index === series.length - 1,
			title: title(index)
		};
	});
}
