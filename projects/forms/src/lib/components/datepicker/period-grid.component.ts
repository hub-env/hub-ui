import { ChangeDetectionStrategy, Component, computed, input, output, ViewEncapsulation } from '@angular/core';
import { HubDatepickerGranularity, HubDatepickerLabels } from '../../interfaces/datepicker.interface';
import { PeriodCell, periodCells, periodGridKey, periodPageStart } from './period-grid-view';

export { decadeStart } from './datepicker-view';
export type { PeriodCell } from './period-grid-view';

/**
 * The coarse-unit panel of `<hub-datepicker>`: a 12-cell grid of months, or of years.
 *
 * Internal to the datepicker and not part of the public API. It mirrors the day grid's keyboard
 * model at a coarser step (`←/→` ±1, `↑/↓` ±3 for one row, `Home`/`End` to the row ends,
 * `PageUp`/`PageDown` to the previous or next year / block) so the two panels do not ask the user
 * to learn different calendars.
 */
@Component({
	selector: 'hub-datepicker-period',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	host: { class: 'hub-datepicker__period' },
	template: `
		<div class="hub-datepicker__period-grid" role="grid" (keydown)="onKeydown($event)">
			@for (cell of cells(); track cell.date.getTime()) {
				<button
					type="button"
					role="gridcell"
					class="hub-datepicker__period-cell"
					[class.hub-datepicker__period-cell--outside]="cell.outside"
					[class.hub-datepicker__period-cell--current]="cell.current"
					[class.hub-datepicker__period-cell--selected]="cell.selected || cell.rangeStart || cell.rangeEnd"
					[class.hub-datepicker__period-cell--range-start]="cell.rangeStart"
					[class.hub-datepicker__period-cell--range-end]="cell.rangeEnd"
					[class.hub-datepicker__period-cell--in-range]="cell.inRange"
					[attr.data-time]="cell.date.getTime()"
					[attr.tabindex]="cell.focused ? 0 : -1"
					[attr.aria-selected]="cell.selected || cell.rangeStart || cell.rangeEnd"
					[disabled]="cell.disabled"
					(click)="pick.emit(cell.date)"
				>
					{{ cell.label }}
				</button>
			}
		</div>
	`
})
export class HubDatepickerPeriodGridComponent {
	/** Which coarse unit the grid renders. */
	readonly granularity = input.required<Extract<HubDatepickerGranularity, 'year' | 'month'>>();

	/** Any date inside the year (for months) or the block (for years) being shown. */
	readonly viewDate = input.required<Date>();

	/** Cell holding keyboard focus. */
	readonly focusedDate = input.required<Date>();

	/** Selected point, or range start. */
	readonly selectionStart = input<Date | null>(null);

	/** Range end, or `null` outside `range` mode. */
	readonly selectionEnd = input<Date | null>(null);

	/** Whether the picker is in `range` mode. */
	readonly range = input(false);

	/** BCP-47 locale, used for month names. */
	readonly locale = input.required<string>();

	readonly min = input<Date | null>(null);
	readonly max = input<Date | null>(null);

	/** Resolved labels (unused today, kept so the grid can gain aria text without a new input). */
	readonly labels = input.required<HubDatepickerLabels>();

	/** Emits the first instant of the picked period. */
	readonly pick = output<Date>();

	/** Emits the date that should receive focus after an arrow key. */
	readonly focusMove = output<Date>();

	/** Emits when `Escape` is pressed. */
	readonly dismiss = output<void>();

	/** First period of the currently displayed page — January for months, the padding year for years. */
	protected readonly pageStart = computed<Date>(() => periodPageStart(this.granularity(), this.viewDate()));

	protected readonly cells = computed<PeriodCell[]>(() =>
		periodCells({
			granularity: this.granularity(),
			viewDate: this.viewDate(),
			focusedDate: this.focusedDate(),
			selectionStart: this.selectionStart(),
			selectionEnd: this.selectionEnd(),
			range: this.range(),
			locale: this.locale(),
			min: this.min(),
			max: this.max()
		})
	);

	/**
	 * Keyboard navigation, mirroring the day grid one unit coarser.
	 *
	 * @param event - The originating key event (handled on the grid container).
	 */
	protected onKeydown(event: KeyboardEvent): void {
		periodGridKey(event, { granularity: this.granularity(), focusedDate: this.focusedDate() }, this.cells(), {
			pick: (date) => this.pick.emit(date),
			focusMove: (date) => this.focusMove.emit(date),
			dismiss: () => this.dismiss.emit()
		});
	}
}
