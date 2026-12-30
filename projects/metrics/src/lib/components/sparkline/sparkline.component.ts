import { booleanAttribute, ChangeDetectionStrategy, Component, computed, inject, input, LOCALE_ID } from '@angular/core';
import {
	sparklineArrow,
	sparklineClasses,
	sparklineGeometry,
	sparklineSeries,
	sparklineStats,
	sparklineSummary,
	sparklineTone
} from './sparkline.logic';
import { HubSparklineTone, HubSparklineType } from './sparkline.types';

/**
 * Inline trend chart for a short series of numbers (a week of visits, the last
 * ten orders): a line or a row of bars drawn as SVG, with the last value
 * highlighted and, optionally, the change against the first one.
 *
 * The chart itself is `aria-hidden`; the host is a single `role="img"` named by
 * a sentence built from {@link summaryLabel}, so the direction and size of the
 * change reach assistive technology as text and never depend on colour. The
 * change indicator repeats that with an arrow and an explicit sign for the same
 * reason. Geometry is computed in a fixed `100 × 30` space and stretched by CSS,
 * with non-scaling strokes so the line weight does not follow the aspect ratio.
 *
 * @example
 * ```html
 * <hub-sparkline [values]="[120, 132, 128, 150, 171, 165, 190]" showChange label="Visits" />
 * ```
 */
@Component({
	selector: 'hub-sparkline',
	standalone: true,
	changeDetection: ChangeDetectionStrategy.OnPush,
	templateUrl: './sparkline.component.html',
	styleUrl: './sparkline.component.scss',
	host: {
		class: 'hub-sparkline',
		'[class]': 'hostClasses()',
		'[attr.role]': 'ariaLabel() ? "img" : null',
		'[attr.aria-label]': 'ariaLabel() || null'
	}
})
export class HubSparklineComponent {
	private readonly locale = inject(LOCALE_ID);

	/** Series to draw, oldest first. Non-finite entries are ignored. */
	readonly values = input<readonly number[]>([]);

	/**
	 * Optional caption for each value, in the same order. It only feeds the native
	 * tooltip of each point or bar, so it never has to carry meaning on its own.
	 */
	readonly labels = input<readonly string[]>([]);

	/** Drawing form: a polyline (`line`) or one bar per value (`bar`). */
	readonly type = input<HubSparklineType>('line');

	/** Whether the change against the first value is printed beside the chart. */
	readonly showChange = input(false, { transform: booleanAttribute });

	/**
	 * Marks a falling series as the good outcome (error rate, load time), so the
	 * change indicator paints a fall with the positive colour and a rise with the
	 * negative one.
	 */
	readonly lowerIsBetter = input(false, { transform: booleanAttribute });

	/** What the series measures. Prefixed to the spoken summary when set. */
	readonly label = input<string>('');

	/**
	 * Sentence spoken for the chart, with `{first}`, `{last}` and `{change}`
	 * replaced by the formatted first value, last value and change. The library
	 * ships no translations: pass the translated sentence from your own i18n.
	 */
	readonly summaryLabel = input<string>('Trend: from {first} to {last}, {change}');

	/** The finite values, in order. */
	private readonly series = computed(() => sparklineSeries(this.values()));

	/** First and last value plus the formatted change; `null` for an empty series. */
	protected readonly stats = computed(() => sparklineStats(this.series(), this.locale));

	/** Whether the move reads as good, bad or neutral for this series. */
	protected readonly tone = computed<HubSparklineTone>(() =>
		sparklineTone(this.stats()?.direction ?? 'flat', this.lowerIsBetter())
	);

	/** Glyph repeating the direction for readers who cannot tell the colours apart. */
	protected readonly arrow = computed(() => sparklineArrow(this.stats()?.direction));

	/** Spoken description of the chart; empty when there is nothing to draw. */
	protected readonly ariaLabel = computed(() =>
		sparklineSummary(this.stats(), this.summaryLabel(), this.label(), this.locale)
	);

	/** Shapes to draw for the current type, in the `100 × 30` space. */
	protected readonly geometry = computed(() => sparklineGeometry(this.series(), this.labels(), this.type(), this.locale));

	/** Host modifier classes: drawing form, direction and whether that direction is good. */
	protected readonly hostClasses = computed(() => sparklineClasses(this.type(), this.stats()?.direction, this.tone()));
}
