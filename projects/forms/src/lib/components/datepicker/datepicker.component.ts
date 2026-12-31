import { formatDate, KeyValuePipe, NgTemplateOutlet } from '@angular/common';
import {
	afterNextRender,
	booleanAttribute,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	computed,
	effect,
	untracked,
	inject,
	Injector,
	input,
	LOCALE_ID,
	contentChild,
	numberAttribute,
	output,
	DestroyRef,
	ElementRef,
	signal,
	TemplateRef,
	ViewContainerRef,
	viewChild,
	ViewEncapsulation
} from '@angular/core';
import { ValidationErrors, ValidatorFn } from '@angular/forms';
import { HUB_DROPDOWN_POSITIONS, HubTooltipDirective, OverlayRef, OverlayService } from 'ng-hub-ui-utils';
import { HubLabelType, HubLabelTypes } from '../../interfaces/common.interface';
import {
	HubDatepickerGranularity,
	HubDatepickerLabels,
	HubDatepickerMode,
	HubDatepickerValueFormat,
	HubDateValue
} from '../../interfaces/datepicker.interface';
import { HUB_FORMS_CONFIG } from '../../services/forms-config';
import { HubAppendDirective } from '../../directives/append.directive';
import { HubPrependDirective } from '../../directives/prepend.directive';
import { HubFieldControl } from '../../shared/hub-field-control';
import { toAddonList } from '../../utils/addons';
import { weekdayLabels } from './date-utils';
import { DatepickerEngine, emptyDatepicker } from './datepicker-engine';
import {
	DatepickerCell,
	DatepickerSettings,
	datepickerSettings,
	DatepickerState,
	dayCells,
	monthTitle,
	panelUnit,
	periodTitle,
	previewBand,
	selectionText,
	shownErrors,
	shownTimes
} from './datepicker-view';
import { HubDatepickerPeriodGridComponent } from './period-grid.component';
import { HubDatepickerTimeFieldComponent } from './time-field.component';
import { parseFlexible, startOfUnit } from './time-utils';

/**
 * Accessible, fully customizable date / range picker built from scratch on native `Date` + CDK
 * Overlay (no date dependency). Shares the `ng-hub-ui-forms` conventions (CVA, auto error display,
 * label, helper text, `--hub-datepicker-*` theming) and adds:
 *
 * - `single` and `range` selection (`mode`).
 * - A granularity axis from a whole year down to a second (`granularity`), which also selects the
 *   panel: `year` and `month` render a 12-cell period grid, `day` and finer render the calendar
 *   (plus a time strip from `hour` onwards).
 * - Three independent format axes: `parse` (how values come in), `valueFormat` (what the bound
 *   control holds) and `displayFormat` (what the user reads).
 * - `min` / `max` bounds — honouring the time, not just the day — and a `disabledDates` predicate.
 * - Keyboard navigation (arrows, Home/End, PageUp/Down, Enter, Escape) in every panel.
 * - Typing: the input accepts the date by hand (`typeable`, on by default). The text is parsed
 *   on blur or Enter; text that is not a date leaves the value `null`, stays visible so it can be
 *   fixed, and raises `hubDatepickerParse`. `min`, `max` and `disabledDates` also validate as
 *   `hubDatepickerMin`, `hubDatepickerMax` and `hubDatepickerDisabled`.
 * - `Today`, `Clear` and — while picking a time — `Done` shortcuts.
 * - Full i18n: locale-driven month, weekday and AM/PM names plus overridable `labels`,
 *   `displayFormat`, `weekdayFormat`, `firstDayOfWeek` and `rangeSeparator` — per instance or
 *   globally via {@link provideHubForms}.
 *
 * ## The zone of the emitted value
 *
 * Every calculation happens in **the reader's local zone, by date parts**. At `day` granularity
 * and coarser the value is a bare ISO date (`2026-09-01`) with no zone attached, exactly as it has
 * always been. From `hour` onwards it is a full ISO 8601 timestamp carrying **the local wall clock
 * and the offset of that very date** — `2026-09-01T09:00:00+02:00` in Madrid in September,
 * `+01:00` for the same clock in January. A consumer that wants UTC converts losslessly with
 * `new Date(value).toISOString()`.
 *
 * @example
 * ```html
 * <!-- unchanged default: a plain YYYY-MM-DD string -->
 * <hub-datepicker formControlName="stay" mode="range" label="Stay" [min]="today" />
 *
 * <!-- an access window: each endpoint carries its own time -->
 * <hub-datepicker formControlName="window" mode="range" granularity="minute" [minuteStep]="15" />
 * ```
 */
@Component({
	selector: 'hub-datepicker',
	imports: [
		NgTemplateOutlet,
		KeyValuePipe,
		HubDatepickerTimeFieldComponent,
		HubDatepickerPeriodGridComponent,
		HubTooltipDirective
	],
	templateUrl: './datepicker.component.html',
	styleUrl: './datepicker.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	host: {
		'[class]': 'classlist()',
		'[class.hub-datepicker-host]': 'true'
	}
})
export class HubDatepickerComponent extends HubFieldControl {
	readonly #localeId = inject(LOCALE_ID);
	readonly #overlays = inject(OverlayService);
	readonly #viewContainerRef = inject(ViewContainerRef);
	readonly #destroyRef = inject(DestroyRef);
	readonly #injector = inject(Injector);
	readonly #changeDetector = inject(ChangeDetectorRef);

	/** The field's own box: what the calendar hangs off. */
	private readonly _trigger = viewChild.required<ElementRef<HTMLElement>>('trigger');

	/** The calendar, rendered into the overlay rather than into the field. */
	private readonly _panel = viewChild.required<TemplateRef<unknown>>('panel');

	/** Live overlay while the calendar is up; `null` when it is closed. */
	#overlayRef: OverlayRef | null = null;

	constructor() {
		super();
		// The panel lives in `document.body`, outside this component's own tree, so nothing removes
		// it when the field goes away: a datepicker destroyed while open would leave its calendar
		// on screen, attached to a field that no longer exists.
		this.#destroyRef.onDestroy(() => this.#closeOverlay());
		// Bounds and the disabled predicate are inputs that can change under a value that is
		// already set, so the control has to be judged again when they do.
		effect(() => {
			this._minDate();
			this._maxDate();
			this.disabledDates();
			this._granularity();
			untracked(() => this.#revalidate());
		});
	}
	readonly #config = inject(HUB_FORMS_CONFIG).datepicker;

	protected readonly _labelTypes = HubLabelTypes;

	/**
	 * The selection, as local `Date`s. This — not the serialized value — is the component's single
	 * source of truth: keeping `Date`s means the emitted shape is derived once, on the way out, and
	 * a `valueFormat` change never has to round-trip through a string.
	 */
	protected readonly _start = signal<Date | null>(null);
	protected readonly _end = signal<Date | null>(null);

	/**
	 * Time-of-day held for each endpoint while no day has been picked yet, so the time strip is
	 * editable from the moment the panel opens and the choice survives the first day click.
	 */
	protected readonly _startDraft = signal<Date>(startOfUnit(new Date(), 'day'));
	protected readonly _endDraft = signal<Date>(startOfUnit(new Date(), 'day'));

	/** Month (or year / block) currently shown in the panel. */
	protected readonly _viewDate = signal<Date>(new Date());

	/** Date that currently holds keyboard focus inside the grid. */
	protected readonly _focusedDate = signal<Date>(new Date());

	/**
	 * Cell a half-open range is currently being measured against — the pointer's, or the one
	 * keyboard navigation last moved to.
	 *
	 * Fed by both so the two input methods give the same affordance, and held separately from
	 * `_focusedDate` rather than derived from it: focus survives the pointer leaving the grid,
	 * and a band that stayed lit across the whole panel while the cursor was elsewhere would be
	 * claiming an end the user is no longer choosing.
	 */
	protected readonly _previewTarget = signal<Date | null>(null);

	/** Whether the calendar overlay is open. */
	protected readonly _open = signal(false);

	/**
	 * Coarse grid the header title has opened on top of the panel's own one, or `null` while the
	 * panel shows what its granularity asks for. Only a way to move the view: picking a month or a
	 * year here never selects anything.
	 */
	protected readonly _navView = signal<'month' | 'year' | null>(null);

	/**
	 * What the user has typed and not yet committed; `null` while the input just shows the value.
	 * Kept after a failed parse so the text can be fixed instead of being wiped.
	 */
	protected readonly _text = signal<string | null>(null);

	/** The parse error of the committed text, read by the validator. */
	readonly #parseError = signal<DatepickerState['parseError']>(null);

	/** Last range actually published, so an abandoned half-selection has somewhere to return to. */
	readonly #committed = signal<DatepickerState['committed']>({ start: null, end: null });

	// ── Inputs ──────────────────────────────────────────────────────────────────

	/** Selection mode (`single` or `range`). */
	readonly mode = input<HubDatepickerMode>('single');

	/**
	 * Precision each picked point carries. Also selects the panel. Defaults to `day`, which is the
	 * behaviour every existing call site already has.
	 */
	readonly granularity = input<HubDatepickerGranularity | undefined>(undefined);

	/** How a picked point is serialized into the bound control. Defaults to `'iso'`. */
	readonly valueFormat = input<HubDatepickerValueFormat | undefined>(undefined);

	/**
	 * Consumer-supplied parser for incoming values, overriding the built-in detection (ISO string
	 * of any width, `Date`, or epoch milliseconds). Applies to `min` and `max` too.
	 */
	readonly parse = input<((raw: unknown) => Date | null) | null>(null);

	/** Label text. */
	readonly label = input<string>('');

	/** Label display type (`stacked`, `horizontal`). */
	readonly labelType = input<HubLabelType>(this._labelTypes.Stacked);

	/** Placeholder shown when nothing is selected. */
	readonly placeholder = input<string>('');

	/** BCP-47 locale for the display value and month/weekday names. */
	readonly locale = input<string>(this.#localeId || 'en-US');

	/** First weekday (0 = Sunday, 1 = Monday…). Falls back to the global config. */
	readonly firstDayOfWeek = input<number | undefined, unknown>(undefined, {
		transform: (v) => (v == null ? undefined : numberAttribute(v))
	});

	/** Weekday header width. Falls back to the global config. */
	readonly weekdayFormat = input<'short' | 'narrow' | 'long' | undefined>(undefined);

	/**
	 * How the month is written in the panel's header.
	 *
	 * `short` by default, and that default is what keeps the panel still: the panel is as
	 * wide as its widest child, and with the month spelled out that child was the header —
	 * so the calendar grew and shrank as you paged through the year while the day grid it
	 * frames never moved. Measured in Spanish at 1rem: «Septiembre de 2026» needs 152px
	 * against the 104px the header has left over once the two nav groups have taken theirs,
	 * so nothing but an abbreviation fits. Ask for `long` where the panel has room and the
	 * spelled-out month is worth the movement.
	 */
	readonly monthFormat = input<'short' | 'long'>('short');

	/**
	 * How the selected value is displayed in the input. Accepts `Intl` options (the original
	 * contract), an Angular date pattern such as `'dd/MM/yyyy HH:mm'`, or a formatting function.
	 * Falls back to the global config.
	 */
	readonly displayFormat = input<Intl.DateTimeFormatOptions | string | ((date: Date) => string) | undefined>(undefined);

	/**
	 * `Intl` options composed **over** {@link displayFormat} once the granularity carries a time, so
	 * the day part of the display keeps whatever `displayFormat` already said.
	 */
	readonly timeDisplayFormat = input<Intl.DateTimeFormatOptions | undefined>(undefined);

	/** Minute increment of the minute spinbutton. Falls back to the global config. */
	readonly minuteStep = input<number | undefined, unknown>(undefined, {
		transform: (v) => (v == null ? undefined : numberAttribute(v))
	});

	/** Second increment of the second spinbutton. Falls back to the global config. */
	readonly secondStep = input<number | undefined, unknown>(undefined, {
		transform: (v) => (v == null ? undefined : numberAttribute(v))
	});

	/** Force a 12- or 24-hour clock. Defaults to whatever the locale wants. */
	readonly hourFormat = input<'12' | '24' | undefined>(undefined);

	/** Separator between the two dates of a range. Falls back to the global config. */
	readonly rangeSeparator = input<string | undefined>(undefined);

	/** Earliest selectable instant (ISO string, `Date` or epoch millis). */
	readonly min = input<string | Date | number | null>(null);

	/** Latest selectable instant (ISO string, `Date` or epoch millis). */
	readonly max = input<string | Date | number | null>(null);

	/** Predicate marking individual dates as non-selectable. */
	readonly disabledDates = input<((date: Date) => boolean) | null>(null);

	/** Whether to show the clear shortcut. */
	readonly clearable = input(true, { transform: booleanAttribute });

	/** Whether to show the "today" shortcut. */
	readonly showToday = input(true, { transform: booleanAttribute });

	/**
	 * Whether picking closes the calendar. Honoured at `day` granularity and coarser; a
	 * time-carrying granularity always keeps the panel open, because closing on the day click would
	 * strand the time controls the user has not reached yet.
	 */
	readonly closeOnSelect = input(true, { transform: booleanAttribute });

	/** Per-instance label overrides (merged over the global config). */
	readonly labels = input<Partial<HubDatepickerLabels>>({});

	/** Whether the picker is read-only. */
	readonly readonly = input(false, { transform: booleanAttribute });

	/**
	 * Whether the date can be typed into the input. Defaults to the global
	 * {@link HubDatepickerConfig.typeable}; `readonly` and `disabled` still win.
	 */
	readonly typeable = input(this.#config.typeable, { transform: booleanAttribute });

	/** Extra CSS classes applied to the host element. */
	readonly classlist = input<string>('');

	/** Text shown before the control as a group addon. A string is one; an array a run. */
	readonly prepend = input<string | string[]>('');

	/** Text shown after the control as a group addon. See {@link prepend}. */
	readonly append = input<string | string[]>('');

	/** Projected content attached to the leading edge (`[hubPrepend]`). */
	protected readonly _prependTpl = contentChild(HubPrependDirective, { read: TemplateRef });

	/** Projected content attached to the trailing edge (`[hubAppend]`). */
	protected readonly _appendTpl = contentChild(HubAppendDirective, { read: TemplateRef });

	/** Normalized addon lists. */
	protected readonly _prependAddons = computed<string[]>(() => toAddonList(this.prepend()));
	protected readonly _appendAddons = computed<string[]>(() => toAddonList(this.append()));

	/** Whether anything is attached to each edge, which squares off that side. */
	protected readonly hasPrepend = computed<boolean>(() => this._prependAddons().length > 0 || !!this._prependTpl());
	protected readonly hasAppend = computed<boolean>(() => this._appendAddons().length > 0 || !!this._appendTpl());

	// ── Outputs ─────────────────────────────────────────────────────────────────

	/** Emits whenever the value changes. */
	readonly valueChange = output<HubDateValue<any>>();

	/** Emits when the calendar opens. */
	readonly opened = output<void>();

	/** Emits when the calendar closes. */
	readonly closed = output<void>();

	/** Emits the first day of the displayed month when navigating. */
	readonly viewChange = output<Date>();

	/** Emits when the value is cleared. */
	readonly cleared = output<void>();

	// ── Resolved config (input ?? global) ────────────────────────────────────────

	/** Everything the field goes by: its inputs and, for what they do not say, the global config. */
	readonly #settings = computed<DatepickerSettings>(() =>
		datepickerSettings(
			{
				mode: this.mode(),
				granularity: this.granularity(),
				valueFormat: this.valueFormat(),
				parse: this.parse(),
				locale: this.locale(),
				firstDayOfWeek: this.firstDayOfWeek(),
				weekdayFormat: this.weekdayFormat(),
				monthFormat: this.monthFormat(),
				displayFormat: this.displayFormat(),
				timeDisplayFormat: this.timeDisplayFormat(),
				minuteStep: this.minuteStep(),
				secondStep: this.secondStep(),
				hourFormat: this.hourFormat(),
				rangeSeparator: this.rangeSeparator(),
				min: this._minDate(),
				max: this._maxDate(),
				disabledDates: this.disabledDates(),
				closeOnSelect: this.closeOnSelect(),
				labels: this.labels(),
				canOpen: !this.disabled() && !this.readonly(),
				canType: this._typeable(),
				writePattern: formatDate
			},
			this.#config
		)
	);

	/** Everything the field holds, as one thing. */
	readonly #state = computed<DatepickerState>(() => ({
		start: this._start(),
		end: this._end(),
		startDraft: this._startDraft(),
		endDraft: this._endDraft(),
		viewDate: this._viewDate(),
		focusedDate: this._focusedDate(),
		previewTarget: this._previewTarget(),
		open: this._open(),
		navView: this._navView(),
		text: this._text(),
		parseError: this.#parseError(),
		committed: this.#committed(),
		focused: this._focused()
	}));

	protected readonly _labels = computed<HubDatepickerLabels>(() => this.#settings().labels);
	protected readonly _firstDayOfWeek = computed(() => this.#settings().firstDayOfWeek);
	protected readonly _weekdayFormat = computed(() => this.#settings().weekdayFormat);
	protected readonly _displayFormat = computed(() => this.#settings().displayFormat);
	protected readonly _timeDisplayFormat = computed(() => this.#settings().timeDisplayFormat);
	protected readonly _rangeSeparator = computed(() => this.#settings().rangeSeparator);
	/**
	 * Precision each point carries.
	 *
	 * `day-time-range` raises anything coarser than an hour: the mode is defined as a day plus
	 * two times within it, so a granularity carrying no time contradicts it, and the mode is the
	 * more specific of the two statements. Raising it keeps a misconfigured control usable
	 * instead of rendering two time strips that cannot exist.
	 */
	protected readonly _granularity = computed<HubDatepickerGranularity>(() => this.#settings().granularity);
	protected readonly _valueFormat = computed(() => this.#settings().valueFormat);
	protected readonly _minuteStep = computed(() => this.#settings().minuteStep);
	protected readonly _secondStep = computed(() => this.#settings().secondStep);
	protected readonly _hourFormat = computed(() => this.#settings().hourFormat);

	protected readonly _minDate = computed(() => parseFlexible(this.min(), this.parse()));
	protected readonly _maxDate = computed(() => parseFlexible(this.max(), this.parse()));

	// ── Derived panel state ───────────────────────────────────────────────────────

	/** Whether the granularity carries a time-of-day, and so shows the time strip. */
	protected readonly _hasTime = computed(() => this.#settings().hasTime);

	/** Whether the granularity is coarser than a day, and so uses the period grid. */
	protected readonly _isPeriod = computed(() => this.#settings().isPeriod);

	/** Unit the panel grid is showing right now: the browsing grid when one is open, else its own. */
	protected readonly _panelUnit = computed<'day' | 'month' | 'year'>(() => panelUnit(this.#settings(), this._navView()));

	/**
	 * Whether the day grid picks TWO days. False in `day-time-range`, which picks one — the
	 * grid then behaves exactly as it does in `single` mode, and the second point is a time
	 * rather than a date.
	 */
	protected readonly _isRange = computed(() => this.#settings().isRange);

	/** One date, two times within it. */
	protected readonly _isDayTimeRange = computed(() => this.#settings().isDayTimeRange);

	/**
	 * Whether the value is a {@link HubDateRange} — true for both two-ended modes. Kept apart
	 * from {@link _isRange} because the two questions have different answers here: the value has
	 * two ends, but the day grid only ever picks one day.
	 */
	protected readonly _emitsRange = computed(() => this.#settings().emitsRange);

	protected readonly _hour12 = computed(() => this.#settings().hour12);

	protected readonly rangeStart = computed<Date | null>(() => this._start());
	protected readonly rangeEnd = computed<Date | null>(() => (this._isRange() ? this._end() : null));

	/**
	 * Time shown in the start row — the selection when there is one, the draft until then.
	 *
	 * The draft is clamped into `[min, max]` before it is shown. Without this it starts at local
	 * midnight, which a bound like `min="now"` puts out of range from the outset — and since a step
	 * that would leave the bounds is refused, *every* arrow press would then be refused and the
	 * spinbuttons would read as dead until a day was picked.
	 */
	protected readonly startTimeValue = computed<Date>(() => shownTimes(this.#settings(), this.#state()).start);

	protected readonly endTimeValue = computed<Date>(() => shownTimes(this.#settings(), this.#state()).end);

	/**
	 * Whether the input is focused. Tracked rather than read from `:focus` because the calendar
	 * is an overlay: opening it moves focus out of the input, and a label driven by the pseudo
	 * class would drop back over the value at exactly the moment the reader is choosing a date.
	 */
	private readonly _focused = signal<boolean>(false);

	/** Whether the label is laid inside the control rather than stacked above it. */
	protected readonly showsFloatingLabel = computed<boolean>(
		() => this.labelType() === this._labelTypes.Floating && (!!this.label() || !!this.required())
	);

	/**
	 * Whether the floating label sits lifted rather than standing in for the placeholder. The
	 * open panel counts alongside focus and a value: while the calendar is up the field is in
	 * use, and a label sliding back down under it would read as the value being cleared.
	 */
	protected readonly isLabelRaised = computed<boolean>(() => this._focused() || this._open() || !!this.inputText());

	/** Tracks focus for {@link isLabelRaised}. */
	protected setFocused(focused: boolean): void {
		this._focused.set(focused);
	}

	/** Whether the input takes typed text. */
	protected readonly _typeable = computed(() => this.typeable() && !this.readonly() && !this.disabled());

	/** What the input shows: the text being typed, or else the formatted value. */
	protected readonly inputText = computed<string>(() => this._text() ?? this.displayValue());

	/** Locale-formatted display string for the input. */
	protected readonly displayValue = computed<string>(() => selectionText(this.#settings(), this.#state()));

	protected readonly weekdays = computed<string[]>(() =>
		weekdayLabels(this.locale(), this._firstDayOfWeek(), this._weekdayFormat())
	);

	protected readonly monthYearLabel = computed<string>(() => monthTitle(this.#settings(), this._viewDate()));

	/** Header title of the period panel: the year for months, the decade for years. */
	protected readonly periodLabel = computed<string>(() => periodTitle(this._panelUnit(), this._viewDate()));

	/**
	 * The band a half-open range would take if it closed right now, ordered low to high.
	 *
	 * Only a range with a start and no end has one: before the first pick there is no anchor to
	 * measure from, and once both ends are committed the preview has nothing left to say. The
	 * target is normalized against the anchor because a range can be drawn backwards — picking
	 * the later day first and sweeping left is as natural as the other way round.
	 */
	protected readonly previewRange = computed<{ from: Date; to: Date } | null>(() =>
		previewBand(this.#settings(), this.#state())
	);

	/** Enriched 6×7 grid for the displayed month. */
	protected readonly grid = computed<DatepickerCell[]>(() => dayCells(this.#settings(), this.#state()));

	/** Every signal of the state by its name, for the engine to read and write them together. */
	readonly #signals = {
		start: this._start,
		end: this._end,
		startDraft: this._startDraft,
		endDraft: this._endDraft,
		viewDate: this._viewDate,
		focusedDate: this._focusedDate,
		previewTarget: this._previewTarget,
		open: this._open,
		navView: this._navView,
		text: this._text,
		parseError: this.#parseError,
		committed: this.#committed,
		focused: this._focused
	};

	/** What the field does with a pick, a key or a text. The value and the overlay stay here. */
	readonly #engine = new DatepickerEngine({
		settings: () => this.#settings(),
		state: () => this.#state(),
		remember: (changes) => {
			for (const [name, value] of Object.entries(changes)) {
				(this.#signals[name as keyof DatepickerState] as { set(value: unknown): void }).set(value);
			}
		},
		showPanel: () => this.#openOverlay(),
		hidePanel: () => this.#closeOverlay(),
		panelId: () => `${this.id}-calendar`,
		publish: (value) => this.#publish(value),
		touched: () => this.onTouched?.(),
		opened: () => this.opened.emit(),
		closed: () => this.closed.emit(),
		cleared: () => this.cleared.emit(),
		viewChanged: (date) => this.viewChange.emit(date)
	});

	// ── CVA ───────────────────────────────────────────────────────────────────────

	writeValue(value: unknown): void {
		this.#engine.load(value);
	}

	// ── Validation ────────────────────────────────────────────────────────────────

	/**
	 * The component injects `NgControl` itself to be its own accessor, so an `NG_VALIDATORS`
	 * provider pointing back at it would be a circular dependency. The validator is added to the
	 * bound control instead, and removed when the field goes away.
	 */
	override ngAfterContentInit(): void {
		super.ngAfterContentInit();

		const control = this._control?.control;

		if (!control) {
			return;
		}

		control.addValidators(this.#validator);
		this.#revalidate();
		this.#destroyRef.onDestroy(() => control.removeValidators(this.#validator));
	}

	/**
	 * Without a reactive control the base class derives errors from native validity only, which
	 * knows nothing about parsing or bounds.
	 */
	protected override updateNativeErrors(target?: EventTarget | null): void {
		super.updateNativeErrors(target);

		const own = this._control ? null : this.#engine.errors();

		if (own) {
			this._nativeErrors.set({ ...this._nativeErrors(), ...own });
		}
	}

	/**
	 * Text that is not a date leaves the value null, which also trips `required`. Saying "required" to
	 * someone who just typed would be wrong, so the parse error stands alone in the messages; the
	 * control keeps both keys.
	 */
	override get errors(): ValidationErrors | null {
		return shownErrors(super.errors);
	}

	readonly #validator: ValidatorFn = () => this.#engine.errors();

	/** Re-runs the validators of a control that already holds a value. */
	#revalidate(): void {
		const control = this._control?.control;

		if (control && control.value != null) {
			control.updateValueAndValidity({ emitEvent: false });
			this.#changeDetector.markForCheck();
		}
	}

	// ── Typing ─────────────────────────────────────────────────────────────────────

	/** A click on a typeable input opens the calendar but never closes it: it may be placing the caret. */
	protected onInputClick(): void {
		this.#engine.inputClicked();
	}

	/** Keeps the typed text and lets the calendar follow it while it already reads as a date. */
	protected onInput(event: Event): void {
		this.#engine.type((event.target as HTMLInputElement).value);
	}

	/** Commits what was typed unless focus only moved into the field's own calendar. */
	protected onInputBlur(event: FocusEvent): void {
		this.#engine.inputBlurred(event.relatedTarget);
		this.handleBlur(event);
	}

	/** Enter commits pending text instead of submitting the form around the field. */
	protected onInputEnter(event: Event): void {
		this.#engine.inputEntered(event);
	}

	// ── Panel ──────────────────────────────────────────────────────────────────────

	/** Opens the calendar (no-op when disabled/read-only). */
	protected open(): void {
		this.#engine.open();
	}

	/**
	 * Puts the calendar on screen, hung off the field's own box.
	 *
	 * `start` and `end` in the position list are logical, and the strategy reads the direction from
	 * the origin — so a field inside an RTL container opens its calendar against the right edge
	 * without a second list of positions. The offset mirrors what this component asked the CDK for
	 * before the swap, so any visual difference means the swap is wrong rather than better.
	 */
	#openOverlay(): void {
		if (this.#overlayRef) {
			return;
		}

		const position = this.#overlays
			.position()
			.flexibleConnectedTo(this._trigger().nativeElement)
			.withPositions(HUB_DROPDOWN_POSITIONS.map((p) => ({ ...p, offsetY: 4 })));

		const ref = this.#overlays.create({
			positionStrategy: position,
			hasBackdrop: true,
			backdropClass: 'hub-datepicker__backdrop',
			panelClass: 'hub-datepicker__overlay'
		});

		ref.onBackdropClick(() => this.close());
		// The panel does not take focus — opened from a click, focus stays where it was — so the
		// grid's own keydown never hears Escape. The overlay listens on the document and tells the
		// topmost open one, which is how the CDK behaved before the swap.
		ref.onKeydown((event) => {
			if (event.key === 'Escape') {
				event.preventDefault();
				this.close();
			}
		});
		ref.attach(this._panel(), this.#viewContainerRef);
		this.#overlayRef = ref;
	}

	/** Takes the calendar off screen and releases the overlay it lived in. */
	#closeOverlay(): void {
		this.#overlayRef?.dispose();
		this.#overlayRef = null;
	}

	/** Closes the calendar and marks the control as touched. */
	protected close(): void {
		this.#engine.close();
	}

	/** Toggles the calendar. */
	protected toggleCalendar(): void {
		this.#engine.toggle();
	}

	/** Shifts the displayed month by `delta` and emits {@link viewChange}. */
	protected shiftMonth(delta: number): void {
		this.#engine.shiftMonth(delta);
	}

	/** Shifts the period panel by one page: a year for months, a decade for years. */
	protected shiftPeriod(delta: number): void {
		this.#engine.shiftPeriod(delta);
	}

	/**
	 * Opens a month or year grid from the header title so the view can jump straight to a far
	 * month or year instead of paging there one step at a time.
	 *
	 * The title that was clicked is replaced by the grid, so focus is handed to the grid's own cell:
	 * left alone it would fall back to the page and a keyboard user would lose their place.
	 *
	 * @param unit - The grid to open.
	 */
	protected showView(unit: 'month' | 'year'): void {
		this.#engine.showView(unit);
	}

	/**
	 * Handles a pick from the period grid: selects when the grid is the panel's own, and otherwise
	 * descends one level (year to month, month to the day grid) towards the date being looked for.
	 *
	 * @param date - First instant of the picked period.
	 */
	protected onPeriodPick(date: Date): void {
		this.#engine.pickPeriod(date);
	}

	/** Jumps the view to today (and focuses it). */
	protected goToToday(): void {
		this.#engine.goToToday();
	}

	/** Clears the value. */
	protected clear(): void {
		this.#engine.clear();
	}

	// ── Selection ───────────────────────────────────────────────────────────────────

	/**
	 * Selects a day cell. In `single` mode it sets the value; in `range` mode it sets the start
	 * (resetting the range) or completes it, keeping start ≤ end.
	 *
	 * @param cell - The picked cell.
	 */
	protected selectDay(cell: DatepickerCell): void {
		this.#engine.selectDay(cell);
	}

	/**
	 * Measures the pending range against the cell under the pointer.
	 *
	 * A disabled cell is skipped rather than cleared: sweeping across a blocked day on the way
	 * to a valid one would otherwise make the band flicker off and back on.
	 *
	 * @param cell - The cell the pointer entered.
	 */
	protected previewDay(cell: DatepickerCell): void {
		this.#engine.preview(cell);
	}

	/** Drops the pending band — the pointer left the grid, or the range is no longer half-open. */
	protected clearPreview(): void {
		this.#engine.clearPreview();
	}

	/**
	 * Selects a period cell (a month or a year) from the coarse panel.
	 *
	 * @param date - First instant of the picked period.
	 */
	protected selectPeriod(date: Date): void {
		this.#engine.selectPeriod(date);
	}

	/** Writes a new start time, emitting only once a day has actually been picked. */
	protected onStartTimeChange(next: Date): void {
		this.#engine.changeTime('start', next);
	}

	/** Writes a new end time, emitting only once the range end has actually been picked. */
	protected onEndTimeChange(next: Date): void {
		this.#engine.changeTime('end', next);
	}

	/**
	 * Keyboard navigation within the day grid.
	 *
	 * @param event - The originating keyboard event (handled on the grid container).
	 */
	protected onGridKeydown(event: KeyboardEvent): void {
		this.#engine.gridKey(event);
	}

	/** Moves the period grid's focus without selecting. */
	protected onPeriodFocusMove(date: Date): void {
		this.#engine.movePeriodFocus(date);
	}

	// ── Internals ─────────────────────────────────────────────────────────────────

	/** Hands a value to the control and the output, and refreshes native errors when unbound. */
	#publish(value: unknown): void {
		this.onChange?.(value);
		this.valueChange.emit(value as HubDateValue<any>);

		if (!this._control) {
			// The browser reads the text of the box, which shows the new date only once it is painted.
			afterNextRender(() => this.updateNativeErrors(), { injector: this.#injector });
		}
	}
}
