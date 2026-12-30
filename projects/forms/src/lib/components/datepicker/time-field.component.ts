import { ChangeDetectionStrategy, Component, computed, input, model, ViewEncapsulation } from '@angular/core';
import { HubDatepickerGranularity, HubDatepickerLabels } from '../../interfaces/datepicker.interface';
import {
	meridiemOf,
	otherMeridiem,
	TimeFieldSettings,
	timeFits,
	timeKey,
	timeText,
	TimeUnit,
	typedUnit
} from './time-field-view';

/**
 * The time strip of `<hub-datepicker>`: hour, minute and (at second granularity) second, plus an
 * AM/PM toggle on a 12-hour clock.
 *
 * Internal to the datepicker and not part of the public API. It exists as a component rather than
 * inline template because `range` mode renders it twice — once per endpoint — and duplicating a
 * keyboard model is how the two halves drift apart.
 *
 * Each field is an ARIA `spinbutton`: arrows step by the configured amount, `PageUp`/`PageDown`
 * jump a full cycle of the next unit up, `Home`/`End` reach the extremes, and a typed value is
 * committed on blur or `Enter`. A step that would take the value outside `[min, max]` is refused
 * rather than clamped, so holding an arrow cannot silently walk past a bound.
 *
 * The emitted `Date` keeps the calendar day of the incoming one; only the time changes.
 */
@Component({
	selector: 'hub-datepicker-time',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	host: { class: 'hub-datepicker__time' },
	template: `
		<span class="hub-datepicker__time-label" [id]="labelId">{{ label() }}</span>

		<span class="hub-datepicker__time-fields" role="group" [attr.aria-labelledby]="labelId">
			<input
				class="hub-datepicker__time-field"
				type="text"
				role="spinbutton"
				inputmode="numeric"
				autocomplete="off"
				size="2"
				[attr.aria-label]="labels().hour"
				[attr.aria-valuenow]="value().getHours()"
				[attr.aria-valuemin]="0"
				[attr.aria-valuemax]="23"
				[attr.aria-valuetext]="hourValueText()"
				[value]="displayHours()"
				(keydown)="onKeydown($event, 'hour')"
				(blur)="commit($event, 'hour')"
			/>

			<span class="hub-datepicker__time-separator" aria-hidden="true">:</span>

			<input
				class="hub-datepicker__time-field"
				type="text"
				role="spinbutton"
				inputmode="numeric"
				autocomplete="off"
				size="2"
				[attr.aria-label]="labels().minute"
				[attr.aria-valuenow]="value().getMinutes()"
				[attr.aria-valuemin]="0"
				[attr.aria-valuemax]="59"
				[value]="text('minute')"
				(keydown)="onKeydown($event, 'minute')"
				(blur)="commit($event, 'minute')"
			/>

			@if (showsSeconds()) {
				<span class="hub-datepicker__time-separator" aria-hidden="true">:</span>

				<input
					class="hub-datepicker__time-field"
					type="text"
					role="spinbutton"
					inputmode="numeric"
					autocomplete="off"
					size="2"
					[attr.aria-label]="labels().second"
					[attr.aria-valuenow]="value().getSeconds()"
					[attr.aria-valuemin]="0"
					[attr.aria-valuemax]="59"
					[value]="text('second')"
					(keydown)="onKeydown($event, 'second')"
					(blur)="commit($event, 'second')"
				/>
			}

			@if (hour12()) {
				<button
					type="button"
					class="hub-datepicker__time-meridiem"
					[attr.aria-label]="labels().meridiem"
					[attr.aria-pressed]="isPm()"
					(click)="toggleMeridiem()"
				>
					{{ meridiemLabel() }}
				</button>
			}
		</span>
	`
})
export class HubDatepickerTimeFieldComponent {
	/** The date whose time is being edited. Only the time-of-day is ever changed. */
	readonly value = model.required<Date>();

	/** Row label ("Start time", "End time", "Time"). */
	readonly label = input<string>('');

	/** Precision in play — `second` reveals the third field. */
	readonly granularity = input.required<HubDatepickerGranularity>();

	/** BCP-47 locale, used for the AM/PM wording. */
	readonly locale = input.required<string>();

	/** Whether to render a 12-hour clock with a meridiem toggle. */
	readonly hour12 = input.required<boolean>();

	/** Minute increment. */
	readonly minuteStep = input.required<number>();

	/** Second increment. */
	readonly secondStep = input.required<number>();

	/** Earliest allowed instant, or `null`. */
	readonly min = input<Date | null>(null);

	/** Latest allowed instant, or `null`. */
	readonly max = input<Date | null>(null);

	/** Resolved labels. */
	readonly labels = input.required<HubDatepickerLabels>();

	/** Links the row label to the field group. */
	protected readonly labelId = `hub-dp-time-${Math.random().toString(36).slice(2, 9)}`;

	protected readonly showsSeconds = computed(() => this.granularity() === 'second');
	protected readonly isPm = computed(() => this.value().getHours() >= 12);
	protected readonly meridiemLabel = computed(() => meridiemOf(this.value(), this.locale()));

	protected readonly displayHours = computed(() => timeText(this.value(), 'hour', this.hour12()));

	/** Spoken form of the hour, so a 12-hour clock announces its day period too. */
	protected readonly hourValueText = computed(() =>
		this.hour12() ? `${this.displayHours()} ${this.meridiemLabel()}` : this.displayHours()
	);

	/** What a box shows. */
	protected text(field: TimeUnit): string {
		return timeText(this.value(), field, this.hour12());
	}

	/**
	 * Spinbutton keyboard model, shared by the three fields.
	 *
	 * @param event - The originating key event.
	 * @param field - Which field it came from.
	 */
	protected onKeydown(event: KeyboardEvent, field: TimeUnit): void {
		timeKey(
			event,
			this.value(),
			field,
			this.#settings(),
			(next) => this.#apply(next),
			() => this.commit(event, field)
		);
	}

	/**
	 * Commits a typed value, ignoring anything that is not a number in range and restoring the
	 * field to the model on the way out.
	 *
	 * @param event - The blur or `Enter` event.
	 * @param field - Which field it came from.
	 */
	protected commit(event: Event, field: TimeUnit): void {
		const input = event.target as HTMLInputElement;

		this.#apply(typedUnit(this.value(), field, input.value, this.#settings()));

		// Re-render from the model: a rejected or clamped entry must not linger in the box.
		input.value = this.text(field);
	}

	/** Flips AM↔PM by moving the hour half a day. */
	protected toggleMeridiem(): void {
		this.#apply(otherMeridiem(this.value()));
	}

	/** Writes a candidate time to the model, unless it would leave the bounds. */
	#apply(next: Date | null): void {
		if (next && timeFits(next, this.#settings())) {
			this.value.set(next);
		}
	}

	#settings(): TimeFieldSettings {
		return {
			hour12: this.hour12(),
			minuteStep: this.minuteStep(),
			secondStep: this.secondStep(),
			min: this.min(),
			max: this.max()
		};
	}
}
