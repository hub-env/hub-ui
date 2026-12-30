import { forwardRef, useContext, useImperativeHandle, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import {
	HUB_DROPDOWN_POSITIONS,
	HubHost,
	hubClassNames,
	useHubEvent,
	useHubLayoutEffect,
	useHubOverlay,
	type OverlayRef
} from 'react-hub-ui-utils';
import {
	DatepickerEngine,
	emptyDatepicker,
	readValue
} from '../../../../projects/forms/src/lib/components/datepicker/datepicker-engine';
import {
	datepickerSettings,
	selectionErrors,
	selectionText,
	shownErrors
} from '../../../../projects/forms/src/lib/components/datepicker/datepicker-view';
import { parseFlexible } from '../../../../projects/forms/src/lib/components/datepicker/time-utils';
import type {
	HubDatepickerGranularity,
	HubDatepickerLabels,
	HubDatepickerMode,
	HubDatepickerValueFormat,
	HubDateRange,
	HubDateValue
} from '../../../../projects/forms/src/lib/interfaces/datepicker.interface';
import { writeDatePattern } from '../../../calendar/src/date-pattern';
import { HUB_FORMS_CONFIG } from '../shared/config';
import { useFieldValue, useFormReset, useHubFieldControl, type HubFieldProps } from '../shared/field-control';
import { Attached, FieldFeedback, FieldLabel, FieldText, LabelText, type HubFieldAddons } from '../shared/field-parts';
import type { HubFieldHandle } from '../shared/form-control';
import { FormValues } from '../shared/form-values';
import type { HubFieldErrors } from '../shared/group-context';
import { hostPropsOf } from '../shared/host-props';
import { DatepickerPanel } from './datepicker-panel';

export interface HubDatepickerProps extends HubFieldProps<HubDateValue<any>>, HubFieldAddons {
	/** What is picked: a date, two dates, or two times of one day. @default 'single' */
	mode?: HubDatepickerMode;
	/** How precise the date is, from the year to the second. It decides what the calendar shows. @default 'day' */
	granularity?: HubDatepickerGranularity;
	/** What the value is made of: ISO text, a `Date`, milliseconds, or whatever a function returns. @default 'iso' */
	valueFormat?: HubDatepickerValueFormat;
	/** Reads the values that come in, `min` and `max` too. By default ISO text, a `Date` and milliseconds. */
	parse?: ((raw: unknown) => Date | null) | null;
	/** Hint shown while there is no date. */
	placeholder?: string;
	/** Language of the dates, the months and the days of the week. @default 'en-US' */
	locale?: string;
	/** First day of the week, from `0` for Sunday. */
	firstDayOfWeek?: number;
	/** Width of the days of the week. */
	weekdayFormat?: 'short' | 'narrow' | 'long';
	/**
	 * How the month is written over the calendar. The calendar is as wide as its widest part, so with
	 * `long` it changes its width from one month to another. @default 'short'
	 */
	monthFormat?: 'short' | 'long';
	/** How the date is written in the field: `Intl` options, a pattern such as `'dd/MM/yyyy HH:mm'` or a function. */
	displayFormat?: Intl.DateTimeFormatOptions | string | ((date: Date) => string);
	/** `Intl` options of the time, over those of `displayFormat`, when the date has one. */
	timeDisplayFormat?: Intl.DateTimeFormatOptions;
	/** Minutes that an arrow adds or takes away. */
	minuteStep?: number;
	/** Seconds that an arrow adds or takes away. */
	secondStep?: number;
	/** Clock of 12 or 24 hours. By default, the one of the language. */
	hourFormat?: '12' | '24';
	/** What goes between the two ends of a range. */
	rangeSeparator?: string;
	/** Earliest date, or date and time, it takes. */
	min?: string | Date | number | null;
	/** Latest date, or date and time, it takes. */
	max?: string | Date | number | null;
	/** Tells the dates that cannot be picked. */
	disabledDates?: ((date: Date) => boolean) | null;
	/** Shows the buttons that empty the field. @default true */
	clearable?: boolean;
	/** Shows the button that goes to today. @default true */
	showToday?: boolean;
	/** Closes the calendar after a pick. With a time it stays open, because there is still more to choose. @default true */
	closeOnSelect?: boolean;
	/** Texts of this field, over those of `HubFormsProvider`. */
	labels?: Partial<HubDatepickerLabels>;
	/** Shows the date but does not let it change. @default false */
	readonly?: boolean;
	/** Lets the date be typed. By default, what `HubFormsProvider` says, which is yes. */
	typeable?: boolean;
	/** Called when the calendar opens. */
	onOpened?: () => void;
	/** Called when the calendar closes. */
	onClosed?: () => void;
	/** Called with the first day of the month that comes into view. */
	onViewChange?: (date: Date) => void;
	/** Called when the field is emptied with one of its buttons. */
	onCleared?: () => void;
	/**
	 * Called with what the field finds wrong by itself, and with `null` once it is right: text that is
	 * not a date, a date out of `min` and `max`, or one of `disabledDates`. The field shows it
	 * without help. It is for a form that has to know whether it can be sent.
	 */
	onErrorsChange?: (errors: HubFieldErrors | null) => void;
}

/** Whether two values say the same. A range written in the JSX is another object each time. */
function isSameValue(one: any, other: any): boolean {
	if (Object.is(one ?? null, other ?? null)) return true;
	if (!one || !other || typeof one !== 'object' || typeof other !== 'object') return false;
	if (one instanceof Date || other instanceof Date) return Number(one) === Number(other);
	const isRange = 'start' in one && 'start' in other;
	return isRange && isSameValue(one.start, other.start) && isSameValue(one.end, other.end);
}

/** What a form sends: a range goes as two values with the same name. */
function sentValues(value: any): unknown[] {
	const ends = value && typeof value === 'object' && 'start' in value ? [value.start, value.end] : [value];
	return ends.map((end) => (end instanceof Date ? end.toISOString() : end));
}

/**
 * A date, a range of dates or a span of time within a day, typed or picked in a calendar. It goes
 * from the year to the second.
 *
 * The value is in the time zone of the reader. Up to the day it is a bare date, `2026-09-01`, and
 * with a time it has the offset of that date, `2026-09-01T09:00:00+02:00`.
 *
 * ```tsx
 * <HubDatepicker name="stay" label="Stay" mode="range" min={new Date()} />
 * ```
 */
export const HubDatepicker = forwardRef<HubFieldHandle, HubDatepickerProps>(function HubDatepicker(given, ref) {
	const { datepicker: config } = useContext(HUB_FORMS_CONFIG);
	const {
		mode = 'single',
		granularity,
		valueFormat,
		parse = null,
		placeholder = '',
		locale = 'en-US',
		firstDayOfWeek,
		weekdayFormat,
		monthFormat = 'short',
		displayFormat,
		timeDisplayFormat,
		minuteStep,
		secondStep,
		hourFormat,
		rangeSeparator,
		min = null,
		max = null,
		disabledDates = null,
		clearable = true,
		showToday = true,
		closeOnSelect = true,
		labels = {},
		readonly = false,
		typeable = config.typeable,
		prepend,
		append,
		prependContent,
		appendContent,
		onOpened,
		onClosed,
		onViewChange,
		onCleared,
		onErrorsChange,
		...props
	} = given;
	const { label, labelType = 'stacked', disabled = false, required, name } = props;
	const settings = datepickerSettings(
		{
			mode,
			granularity,
			valueFormat,
			parse,
			locale,
			firstDayOfWeek,
			weekdayFormat,
			monthFormat,
			displayFormat,
			timeDisplayFormat,
			minuteStep,
			secondStep,
			hourFormat,
			rangeSeparator,
			min: parseFlexible(min, parse),
			max: parseFlexible(max, parse),
			disabledDates,
			closeOnSelect,
			labels,
			canOpen: !disabled && !readonly,
			canType: typeable && !disabled && !readonly,
			writePattern: writeDatePattern
		},
		config
	);

	const start = props.value === undefined ? props.defaultValue : props.value;
	const [state, setState] = useState(() => ({ ...emptyDatepicker(), ...readValue(settings, start) }));
	/* A pick does several things in a row, and each one needs what the one before has left. */
	const held = useRef(state);
	const remember = (changes: Partial<typeof state>) => setState((held.current = { ...held.current, ...changes }));

	/* Neither the browser nor whoever validates the form knows about these, so the field adds them. */
	const own = selectionErrors(settings, state);
	const isTold = props.errors !== undefined || props.invalid !== undefined;
	const field = useHubFieldControl(
		isTold && own ? { ...props, errors: shownErrors({ ...props.errors, ...own }) } : props,
		(found) => (own ? shownErrors({ ...found, ...own }) : found)
	);
	const [value, change] = useFieldValue<HubDateValue<any>>(props, null, field);
	const { id } = field;

	const latest = useRef(settings);
	useHubLayoutEffect(() => {
		latest.current = settings;
	});
	/* Last value that came in or went out. Any other one comes from outside. */
	const known = useRef<unknown>(start);
	const isPublished = useRef(false);

	const overlays = useHubOverlay();
	const trigger = useRef<HTMLDivElement | null>(null);
	const overlay = useRef<OverlayRef | null>(null);
	const [box, setBox] = useState<HTMLElement | null>(null);
	const hidePanel = () => {
		overlay.current?.dispose();
		overlay.current = null;
	};
	const showPanel = () => {
		if (overlay.current || !trigger.current) return;
		const position = overlays
			.position()
			.flexibleConnectedTo(trigger.current)
			.withPositions(HUB_DROPDOWN_POSITIONS.map((one) => ({ ...one, offsetY: 4 })));
		const opened = (overlay.current = overlays.create({
			positionStrategy: position,
			hasBackdrop: true,
			backdropClass: 'hub-datepicker__backdrop',
			panelClass: 'hub-datepicker__overlay'
		}));
		opened.onBackdropClick(() => engine.close());
		/* The calendar does not take the focus, so its own keys do not hear Escape. */
		opened.onKeydown((event) => {
			if (event.key !== 'Escape') return;
			event.preventDefault();
			engine.close();
		});
		setBox(opened.attach());
	};
	const events = {
		showPanel: useHubEvent(showPanel),
		panelId: useHubEvent(() => `${id}-calendar`) as () => string,
		publish: useHubEvent((next: unknown) => {
			known.current = next;
			isPublished.current = true;
			change(next);
		}),
		touched: useHubEvent(field.touch),
		opened: useHubEvent(onOpened),
		closed: useHubEvent(onClosed),
		cleared: useHubEvent(onCleared),
		viewChanged: useHubEvent(onViewChange)
	};
	const [engine] = useState(
		() =>
			new DatepickerEngine({
				...events,
				settings: () => latest.current,
				state: () => held.current,
				remember,
				hidePanel: () => {
					hidePanel();
					setBox(null);
				}
			})
	);

	useHubLayoutEffect(() => {
		if (isSameValue(value, known.current)) return;
		known.current = value;
		engine.load(value);
	});
	/* The browser looks at the text of the input, which is the one of the new date only once it is painted. */
	useHubLayoutEffect(() => {
		if (!isPublished.current) return;
		isPublished.current = false;
		field.updateNativeErrors();
	});
	useFormReset(field.element, () => {
		known.current = props.value === undefined ? props.defaultValue : props.value;
		engine.load(known.current);
	});
	const said = JSON.stringify(own);
	const tellErrors = useHubEvent(() => onErrorsChange?.(own));
	const toldErrors = useRef('null');
	useHubLayoutEffect(() => {
		if (toldErrors.current === said) return;
		toldErrors.current = said;
		tellErrors();
	}, [said, tellErrors]);

	useHubLayoutEffect(() => {
		if (box) overlay.current?.updatePosition();
	}, [box]);
	useHubLayoutEffect(() => hidePanel, []);
	useImperativeHandle(ref, () => field.handle, [field.handle]);

	const input = useRef<HTMLInputElement | null>(null);
	const text = state.text ?? selectionText(settings, state);
	const isFloating = labelType === 'floating' && Boolean(label || required);
	const isRaised = state.focused || state.open || Boolean(text);
	const isUnlabelled = !label || labelType === 'visually-hidden';
	return (
		<>
			<HubHost
				as="hub-datepicker"
				{...hostPropsOf(props, field, 'hub-datepicker-host')}
				/* Going from the buttons to somewhere else is not having been in the field. */
				onBlur={(event: FocusEvent<HTMLElement>) =>
					event.target === input.current ? field.hostProps.onBlur(event) : props.onBlur?.(event)
				}
			>
				<div
					className={hubClassNames(
						'hub-field hub-datepicker',
						(labelType === 'horizontal' ||
							(!label && field.required) ||
							(isUnlabelled && field.showsFormTextTooltip)) &&
							'hub-field--horizontal',
						disabled && 'hub-field--disabled',
						readonly && 'hub-field--readonly',
						field.isInvalid && 'hub-field--invalid',
						field.showsValid && 'hub-field--valid'
					)}
				>
					<FieldLabel field={field} label={label} labelType={labelType} htmlFor={id} markOnly={isFloating} />
					<div className="hub-field__body">
						<Attached
							block="hub-datepicker"
							className={hubClassNames(
								isFloating && 'hub-datepicker__group--floating',
								isFloating && isRaised && 'hub-datepicker__group--raised'
							)}
							{...{ prepend, append, prependContent, appendContent }}
						>
							<div className="hub-datepicker__trigger" ref={trigger}>
								<input
									ref={input}
									className={hubClassNames(
										'hub-field__control hub-datepicker__input',
										field.isInvalid && 'hub-field__control--invalid',
										field.showsValid && 'hub-field__control--valid',
										clearable && text && 'hub-datepicker__input--clearable'
									)}
									id={id}
									type="text"
									autoComplete="off"
									readOnly={!settings.canType}
									value={text}
									placeholder={isFloating && !isRaised ? '' : placeholder}
									disabled={disabled}
									required={field.required}
									aria-invalid={field.isInvalid}
									aria-expanded={state.open}
									aria-controls={state.open ? `${id}-calendar` : undefined}
									aria-haspopup="dialog"
									onClick={() => engine.inputClicked()}
									onChange={(event) => engine.type(event.target.value)}
									onKeyDown={(event: KeyboardEvent) => event.key === 'Enter' && engine.inputEntered(event)}
									onFocus={() => remember({ focused: true })}
									onBlur={(event) => engine.inputBlurred(event.relatedTarget)}
								/>
								{clearable && text && settings.canOpen && (
									<button
										type="button"
										className="hub-datepicker__clear"
										aria-label={settings.labels.clear}
										onClick={() => engine.clear()}
									>
										&times;
									</button>
								)}
								<button
									type="button"
									className="hub-datepicker__icon"
									tabIndex={-1}
									aria-label={settings.labels.openCalendar}
									disabled={!settings.canOpen}
									onClick={() => engine.toggle()}
								/>
								{isFloating && (
									<label htmlFor={id} className="hub-field__label hub-datepicker__label--floating">
										<LabelText field={field} label={label} />
									</label>
								)}
							</div>
						</Attached>
					</div>
					<FieldText field={field} />
					<FieldFeedback field={field} />
					<FormValues name={name} disabled={disabled} values={sentValues(value as HubDateRange<unknown>)} />
				</div>
			</HubHost>
			{box &&
				createPortal(
					<DatepickerPanel id={`${id}-calendar`} {...{ settings, state, engine, showToday }} clearable={clearable} />,
					box
				)}
		</>
	);
});
