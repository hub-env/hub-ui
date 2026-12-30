import { useMemo, useState, type FocusEvent, type KeyboardEvent } from 'react';
import { HubHost, hubClassNames, useHubId } from 'react-hub-ui-utils';
import { weekdayLabels } from '../../../../projects/forms/src/lib/components/datepicker/date-utils';
import type { DatepickerEngine } from '../../../../projects/forms/src/lib/components/datepicker/datepicker-engine';
import {
	dayCells,
	monthTitle,
	panelUnit,
	periodTitle,
	shownTimes,
	type DatepickerSettings,
	type DatepickerState
} from '../../../../projects/forms/src/lib/components/datepicker/datepicker-view';
import { periodCells, periodGridKey } from '../../../../projects/forms/src/lib/components/datepicker/period-grid-view';
import {
	meridiemOf,
	otherMeridiem,
	timeFits,
	timeKey,
	timeText,
	typedUnit,
	type TimeUnit
} from '../../../../projects/forms/src/lib/components/datepicker/time-field-view';

interface PanelProps {
	settings: DatepickerSettings;
	state: DatepickerState;
	engine: DatepickerEngine;
}

interface NavProps {
	label: string;
	mark: string;
	onClick: () => void;
}

const Nav = ({ label, mark, onClick }: NavProps) => (
	<button type="button" className="hub-datepicker__nav" aria-label={label} onClick={onClick}>
		{mark}
	</button>
);

/** Twelve months or years: the panel of a coarse field, and the way to go far in the others. */
function PeriodGrid({ settings, state, engine }: PanelProps) {
	const granularity = panelUnit(settings, state.navView) === 'month' ? 'month' : 'year';
	const { focusedDate } = state;
	const cells = periodCells({
		...settings,
		granularity,
		viewDate: state.viewDate,
		focusedDate,
		selectionStart: state.start,
		selectionEnd: settings.isRange ? state.end : null,
		range: settings.isRange
	});
	const onKeyDown = (event: KeyboardEvent) =>
		periodGridKey(event, { granularity, focusedDate }, cells, {
			pick: (date) => engine.pickPeriod(date),
			focusMove: (date) => engine.movePeriodFocus(date),
			dismiss: () => engine.close()
		});
	return (
		<HubHost as="hub-datepicker-period" className="hub-datepicker__period">
			<div className="hub-datepicker__period-grid" role="grid" onKeyDown={onKeyDown}>
				{cells.map((cell) => {
					const isPicked = cell.selected || cell.rangeStart || cell.rangeEnd;
					return (
						<button
							key={cell.date.getTime()}
							type="button"
							role="gridcell"
							className={hubClassNames(
								'hub-datepicker__period-cell',
								cell.outside && 'hub-datepicker__period-cell--outside',
								cell.current && 'hub-datepicker__period-cell--current',
								isPicked && 'hub-datepicker__period-cell--selected',
								cell.rangeStart && 'hub-datepicker__period-cell--range-start',
								cell.rangeEnd && 'hub-datepicker__period-cell--range-end',
								cell.inRange && 'hub-datepicker__period-cell--in-range'
							)}
							data-time={cell.date.getTime()}
							tabIndex={cell.focused ? 0 : -1}
							aria-selected={isPicked}
							disabled={cell.disabled}
							onClick={() => engine.pickPeriod(cell.date)}
						>
							{cell.label}
						</button>
					);
				})}
			</div>
		</HubHost>
	);
}

interface TimeProps {
	settings: DatepickerSettings;
	label: string;
	value: Date;
	onChange: (value: Date) => void;
}

interface TimeBoxProps extends Omit<TimeProps, 'label'> {
	unit: TimeUnit;
	spoken?: string;
}

/** One box of the time strip. What is typed waits in it until the focus leaves or Enter is pressed. */
function TimeBox({ settings, value, onChange, unit, spoken }: TimeBoxProps) {
	const [typed, setTyped] = useState<string | null>(null);
	const apply = (next: Date | null) => {
		if (!next || !timeFits(next, settings)) return;
		setTyped(null);
		onChange(next);
	};
	const commit = (event: FocusEvent<HTMLInputElement> | KeyboardEvent<HTMLInputElement>) => {
		const box = event.currentTarget;
		const next = typedUnit(value, unit, box.value, settings);
		apply(next);
		/* What has been refused does not stay in the box. */
		setTyped(null);
		box.value = timeText(next && timeFits(next, settings) ? next : value, unit, settings.hour12);
	};
	return (
		<input
			className="hub-datepicker__time-field"
			type="text"
			role="spinbutton"
			inputMode="numeric"
			autoComplete="off"
			size={2}
			aria-label={settings.labels[unit]}
			aria-valuenow={{ hour: value.getHours(), minute: value.getMinutes(), second: value.getSeconds() }[unit]}
			aria-valuemin={0}
			aria-valuemax={unit === 'hour' ? 23 : 59}
			aria-valuetext={spoken}
			value={typed ?? timeText(value, unit, settings.hour12)}
			onChange={(event) => setTyped(event.target.value)}
			onKeyDown={(event) => timeKey(event, value, unit, settings, apply, () => commit(event))}
			onBlur={commit}
		/>
	);
}

const Colon = () => (
	<span className="hub-datepicker__time-separator" aria-hidden="true">
		:
	</span>
);

/** The time of one end, in boxes that go up and down with the arrows. */
function TimeStrip({ settings, label, value, onChange }: TimeProps) {
	const labelId = useHubId('hub-dp-time');
	const { hour12, locale } = settings;
	const hour = timeText(value, 'hour', hour12);
	const meridiem = meridiemOf(value, locale);
	const box = { settings, value, onChange };
	return (
		<HubHost as="hub-datepicker-time" className="hub-datepicker__time">
			<span className="hub-datepicker__time-label" id={labelId}>
				{label}
			</span>
			<span className="hub-datepicker__time-fields" role="group" aria-labelledby={labelId}>
				<TimeBox {...box} unit="hour" spoken={hour12 ? `${hour} ${meridiem}` : hour} />
				<Colon />
				<TimeBox {...box} unit="minute" />
				{settings.granularity === 'second' && (
					<>
						<Colon />
						<TimeBox {...box} unit="second" />
					</>
				)}
				{hour12 && (
					<button
						type="button"
						className="hub-datepicker__time-meridiem"
						aria-label={settings.labels.meridiem}
						aria-pressed={value.getHours() >= 12}
						onClick={() => {
							const next = otherMeridiem(value);
							if (timeFits(next, settings)) onChange(next);
						}}
					>
						{meridiem}
					</button>
				)}
			</span>
		</HubHost>
	);
}

/** The six weeks of a month. */
function DayGrid({ settings, state, engine }: PanelProps) {
	const { locale, firstDayOfWeek, weekdayFormat } = settings;
	const weekdays = useMemo(
		() => weekdayLabels(locale, firstDayOfWeek, weekdayFormat),
		[locale, firstDayOfWeek, weekdayFormat]
	);
	return (
		<>
			<div className="hub-datepicker__weekdays" aria-hidden="true">
				{weekdays.map((weekday, index) => (
					<span key={index} className="hub-datepicker__weekday">
						{weekday}
					</span>
				))}
			</div>
			<div
				className="hub-datepicker__grid"
				role="grid"
				onKeyDown={(event) => engine.gridKey(event)}
				onMouseLeave={() => engine.clearPreview()}
			>
				{dayCells(settings, state).map((cell) => {
					const isPicked = cell.selected || cell.rangeStart || cell.rangeEnd;
					return (
						<button
							key={cell.date.getTime()}
							type="button"
							role="gridcell"
							className={hubClassNames(
								'hub-datepicker__cell',
								!cell.currentMonth && 'hub-datepicker__cell--outside',
								cell.today && 'hub-datepicker__cell--today',
								isPicked && 'hub-datepicker__cell--selected',
								cell.rangeStart && 'hub-datepicker__cell--range-start',
								cell.rangeEnd && 'hub-datepicker__cell--range-end',
								cell.inRange && 'hub-datepicker__cell--in-range',
								cell.preview && 'hub-datepicker__cell--preview',
								cell.previewEnd && 'hub-datepicker__cell--preview-end'
							)}
							data-time={cell.date.getTime()}
							tabIndex={cell.focused ? 0 : -1}
							aria-selected={isPicked}
							disabled={cell.disabled}
							onClick={() => engine.selectDay(cell)}
							onMouseEnter={() => engine.preview(cell)}
						>
							{cell.day}
						</button>
					);
				})}
			</div>
		</>
	);
}

interface DatepickerPanelProps extends PanelProps {
	/** Identifier the input names the calendar by, because it opens far from the field. */
	id: string;
	clearable: boolean;
	showToday: boolean;
}

/** What a date field opens: a calendar, or a grid of months or years, with its times and its shortcuts. */
export function DatepickerPanel({ id, settings, state, engine, clearable, showToday }: DatepickerPanelProps) {
	const { labels, emitsRange, hasTime } = settings;
	const { viewDate, navView } = state;
	const unit = panelUnit(settings, navView);
	const title = unit === 'day' ? monthTitle(settings, viewDate) : periodTitle(unit, viewDate);
	const times = shownTimes(settings, state);
	const parts = { settings, state, engine };
	return (
		<div className="hub-datepicker__panel hub-glass-surface" role="dialog" id={id} aria-label={title}>
			{unit !== 'day' ? (
				<>
					<header className="hub-datepicker__header">
						<Nav label={labels.previousYear} mark="‹" onClick={() => engine.shiftPeriod(-1)} />
						<span className="hub-datepicker__title" aria-live="polite">
							{unit === 'month' ? (
								<button
									type="button"
									className="hub-datepicker__title-button"
									aria-label={`${title}, ${labels.chooseYear}`}
									onClick={() => engine.showView('year')}
								>
									{title}
								</button>
							) : (
								title
							)}
						</span>
						<Nav label={labels.nextYear} mark="›" onClick={() => engine.shiftPeriod(1)} />
					</header>
					<PeriodGrid {...parts} />
				</>
			) : (
				<>
					<header className="hub-datepicker__header">
						<div className="hub-datepicker__nav-group">
							<Nav label={labels.previousYear} mark="«" onClick={() => engine.shiftMonth(-12)} />
							<Nav label={labels.previousMonth} mark="‹" onClick={() => engine.shiftMonth(-1)} />
						</div>
						<span className="hub-datepicker__title" aria-live="polite">
							<button
								type="button"
								className="hub-datepicker__title-button"
								aria-label={`${title}, ${labels.chooseMonth}`}
								onClick={() => engine.showView('month')}
							>
								{title}
							</button>
						</span>
						<div className="hub-datepicker__nav-group">
							<Nav label={labels.nextMonth} mark="›" onClick={() => engine.shiftMonth(1)} />
							<Nav label={labels.nextYear} mark="»" onClick={() => engine.shiftMonth(12)} />
						</div>
					</header>
					<DayGrid {...parts} />
				</>
			)}
			{hasTime && !navView && (
				<div className="hub-datepicker__times">
					<TimeStrip
						settings={settings}
						label={emitsRange ? labels.startTime : labels.time}
						value={times.start}
						onChange={(next) => engine.changeTime('start', next)}
					/>
					{emitsRange && (
						<TimeStrip
							settings={settings}
							label={labels.endTime}
							value={times.end}
							onChange={(next) => engine.changeTime('end', next)}
						/>
					)}
				</div>
			)}
			{(showToday || clearable || hasTime) && (
				<footer className="hub-datepicker__footer">
					{showToday && (
						<button type="button" className="hub-datepicker__action" onClick={() => engine.goToToday()}>
							{labels.today}
						</button>
					)}
					{clearable && (
						<button type="button" className="hub-datepicker__action" onClick={() => engine.clear()}>
							{labels.clear}
						</button>
					)}
					{hasTime && (
						<button
							type="button"
							className="hub-datepicker__action hub-datepicker__action--primary"
							onClick={() => engine.close()}
						>
							{labels.done}
						</button>
					)}
				</footer>
			)}
		</div>
	);
}
