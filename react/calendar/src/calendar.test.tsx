import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { createRef, lazy, Suspense, useState } from 'react';
import { createPortal } from 'react-dom';
import { compileString } from 'sass';
import { createHubTranslation, HubTranslationProvider } from 'react-hub-ui-utils';
import { HubCalendar, type HubCalendarHandle } from './calendar';
import type { CalendarEvent } from '../../../projects/calendar/src/lib/models/calendar-event';
import { CalendarViewType } from '../../../projects/calendar/src/lib/models/calendar-view';

const july = new Date(2026, 6, 15);
const title = (container: HTMLElement) => container.querySelector('.hub-calendar__title')!.textContent;
const cell = (container: HTMLElement) => container.querySelector<HTMLElement>('.hub-calendar__day[tabindex="0"]')!;

afterEach(() => {
	cleanup();
	vi.restoreAllMocks();
});

describe('hub-calendar events that share a key', () => {
	const shared: CalendarEvent[] = [
		{ id: 1, title: 'Without a twin', start: new Date(2026, 6, 15), allDay: true },
		{ title: 'Takes the place one', start: new Date(2026, 6, 15), allDay: true },
		{ id: 'weekly', title: 'First repeat', start: new Date(2026, 6, 15, 9) },
		{ id: 'weekly', title: 'Second repeat', start: new Date(2026, 6, 15, 11) }
	];

	for (const view of [CalendarViewType.MONTH, CalendarViewType.WEEK, CalendarViewType.DAY]) {
		it(`draws each one once in the ${view} view, without warnings, also after the list changes`, () => {
			const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
			const { container, rerender } = render(<HubCalendar view={view} selectedDate={july} events={shared} />);
			rerender(<HubCalendar view={view} selectedDate={july} events={[shared[3], shared[1]]} />);

			const drawn = [...container.querySelectorAll('.hub-calendar__event-title')].map((one) => one.textContent);
			expect(drawn).toEqual(['Takes the place one', 'Second repeat']);
			expect(errors).not.toHaveBeenCalled();
		});
	}
});

describe('hub-calendar moves that follow each other', () => {
	it('starts from the date on screen when the parent does not take the new one', () => {
		const onDateChange = vi.fn();
		const { getByLabelText } = render(<HubCalendar selectedDate={july} onDateChange={onDateChange} />);
		fireEvent.click(getByLabelText('Next'));
		fireEvent.click(getByLabelText('Next'));

		expect(onDateChange.mock.calls.map(([date]) => date.getMonth())).toEqual([7, 7]);
	});

	it('moves by the view set just before through the ref', () => {
		const ref = createRef<HubCalendarHandle>();
		const onSelectedDateChange = vi.fn();
		render(<HubCalendar ref={ref} defaultSelectedDate={july} onSelectedDateChange={onSelectedDateChange} />);
		act(() => {
			ref.current!.setView(CalendarViewType.DAY);
			ref.current!.next();
		});

		expect(onSelectedDateChange).toHaveBeenLastCalledWith(new Date(2026, 6, 16));
	});

	it('does not report the view already on screen', () => {
		const onViewChange = vi.fn();
		const { getByText } = render(<HubCalendar onViewChange={onViewChange} />);
		fireEvent.click(getByText('Month'));
		expect(onViewChange).not.toHaveBeenCalled();

		fireEvent.click(getByText('Week'));
		expect(onViewChange.mock.calls).toEqual([[CalendarViewType.WEEK]]);
	});
});

describe('hub-calendar keyboard focus', () => {
	it('is not taken again when content inside suspends and comes back', async () => {
		let arrive!: () => void;
		const Late = lazy(
			() =>
				new Promise<{ default: () => null }>((resolve) => {
					arrive = () => resolve({ default: () => null });
				})
		);
		function Page() {
			const [late, setLate] = useState(false);
			return (
				<>
					<button type="button" onClick={() => setLate(true)}>
						elsewhere
					</button>
					<Suspense fallback="loading">
						<HubCalendar defaultSelectedDate={july} />
						{late && <Late />}
					</Suspense>
				</>
			);
		}
		const { container, getByText } = render(<Page />);
		fireEvent.keyDown(cell(container), { key: 'ArrowRight' });
		expect(document.activeElement).toBe(cell(container));

		const elsewhere = getByText('elsewhere');
		elsewhere.focus();
		fireEvent.click(elsewhere);
		await act(async () => arrive());

		expect(document.activeElement).toBe(elsewhere);
	});
});

describe('hub-calendar content painted outside it', () => {
	const events: CalendarEvent[] = [{ id: 'a', title: 'Offsite', start: july }];
	const menu = () => createPortal(<button type="button">menu</button>, document.body);

	for (const slot of ['renderDayCell', 'renderEvent'] as const) {
		it(`does not take a click or a key from a portal of ${slot} as its own`, () => {
			const onDayClick = vi.fn();
			const onEventClick = vi.fn();
			const { getAllByText } = render(
				<HubCalendar
					defaultSelectedDate={july}
					events={events}
					onDayClick={onDayClick}
					onEventClick={onEventClick}
					{...{ [slot]: menu }}
				/>
			);
			fireEvent.click(getAllByText('menu')[0]);
			const typed = fireEvent.keyDown(getAllByText('menu')[0], { key: 'Enter' });

			expect(typed).toBe(true);
			expect(onDayClick).not.toHaveBeenCalled();
			expect(onEventClick).not.toHaveBeenCalled();
		});
	}
});

describe('hub-calendar dates', () => {
	it('keeps its title on the month it is given', () => {
		const { container, rerender } = render(<HubCalendar selectedDate={july} />);
		expect(title(container)).toBe('July 2026');

		rerender(<HubCalendar selectedDate={new Date(2026, 7, 1)} />);
		expect(title(container)).toBe('August 2026');
	});
});

describe('hub-calendar what an application gives it', () => {
	const timed: CalendarEvent = { id: 'a', title: 'Review', start: new Date(2026, 6, 15, 9), cssClass: () => 'own' };
	const chip = (container: HTMLElement) => container.querySelector<HTMLElement>('.hub-calendar__event')!;

	it('goes back to today with the Today button', () => {
		const onDateChange = vi.fn();
		const { container, getByText } = render(<HubCalendar defaultSelectedDate={july} onDateChange={onDateChange} />);
		fireEvent.click(getByText('Today'));

		expect(onDateChange.mock.calls[0][0].toDateString()).toBe(new Date().toDateString());
		expect(container.querySelector('.hub-calendar__day--selected.hub-calendar__day--today')).not.toBeNull();
	});

	it('puts the classes of eventClass and of the event on its chip', () => {
		const { container, rerender } = render(<HubCalendar selectedDate={july} events={[timed]} eventClass="all" />);
		expect(chip(container).className).toContain('all own');

		rerender(<HubCalendar selectedDate={july} events={[timed]} eventClass={(event) => `is-${event.id}`} />);
		expect(chip(container).className).toContain('is-a own');
	});

	it('draws the inside of an event with renderEvent', () => {
		const { container } = render(
			<HubCalendar selectedDate={july} events={[timed]} renderEvent={({ event }) => <b>{event.title}!</b>} />
		);
		expect(chip(container).innerHTML).toBe('<b>Review!</b>');
	});

	it('reports a dropped event with its old and its new date', () => {
		const onEventDrop = vi.fn();
		const { container } = render(<HubCalendar selectedDate={july} events={[timed]} onEventDrop={onEventDrop} />);
		const target = container.querySelectorAll<HTMLElement>('.hub-calendar__day')[20];
		fireEvent.dragStart(chip(container));
		fireEvent.drop(target);

		const [drop] = onEventDrop.mock.calls[0];
		expect(drop.event).toBe(timed);
		expect(drop.previousDate).toEqual(timed.start);
		expect(target.getAttribute('aria-label')).toContain(`${drop.newDate.getDate()},`);
	});

	it('neither drags nor drops with dragAndDropEnabled off', () => {
		const onEventDrop = vi.fn();
		const { container } = render(
			<HubCalendar
				selectedDate={july}
				events={[timed]}
				config={{ dragAndDropEnabled: false }}
				onEventDrop={onEventDrop}
			/>
		);
		expect(chip(container).getAttribute('draggable')).toBe('false');
		expect(fireEvent.dragStart(chip(container))).toBe(false);
		fireEvent.drop(container.querySelector('.hub-calendar__day')!);
		expect(onEventDrop).not.toHaveBeenCalled();
	});

	it('writes English for a language it does not bundle', () => {
		const { getByText } = render(<HubCalendar selectedDate={july} locale="xx-unknown" />);
		expect(getByText('Today')).toBeTruthy();
		expect(getByText('July 2026')).toBeTruthy();
	});

	it('reads its labels from the dictionary of the application, old branch included, and follows it', () => {
		const store = createHubTranslation();
		const { queryByText } = render(
			<HubTranslationProvider store={store}>
				<HubCalendar selectedDate={july} />
			</HubTranslationProvider>
		);
		act(() => store.setTranslations({ HUBUI: { CALENDAR: { today: 'Now' } } }));
		expect(queryByText('Now')).not.toBeNull();

		act(() => store.setTranslations({ calendar: { today: 'At once' } }));
		expect(queryByText('At once')).not.toBeNull();
	});
});

describe('hub-calendar-theme mixin', () => {
	it('writes only the tokens it is given', () => {
		const { css } = compileString("@use 'calendar-theme' as *; .planner { @include hub-calendar-theme($accent: red); }", {
			loadPaths: ['projects/calendar/src/lib/styles/mixins']
		});
		expect(css.replace(/\s+/g, ' ')).toBe('.planner { --hub-calendar-accent: red; }');
	});
});
