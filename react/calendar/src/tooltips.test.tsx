/** The Angular tests that ask each tooltip directive for its text, told through what a page can see. */
import { act, createRef } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { HUB_TOOLTIP_ADAPTER, hubTooltipTextOf, type HubTooltipAdapter } from 'react-hub-ui-utils';
import { HubCalendar, type HubCalendarHandle, type HubCalendarProps } from './calendar';
import type { CalendarEvent } from '../../../projects/calendar/src/lib/models/calendar-event';
import { CalendarViewType } from '../../../projects/calendar/src/lib/models/calendar-view';

const baseDate = new Date(2026, 6, 15);

const events: CalendarEvent[] = [
	{ id: 'a', title: 'Company offsite', start: new Date(2026, 6, 15), allDay: true },
	{ id: 'b', title: 'Team sync', start: new Date(2026, 6, 15, 9, 0), end: new Date(2026, 6, 15, 10, 0) },
	{ id: 'c', title: 'Client call', start: new Date(2026, 6, 15, 11, 0), end: new Date(2026, 6, 15, 12, 0) },
	{ id: 'd', title: 'Design review', start: new Date(2026, 6, 15, 15, 0), end: new Date(2026, 6, 15, 16, 0) },
	{ id: 'e', title: 'Retro', start: new Date(2026, 6, 15, 17, 0), end: new Date(2026, 6, 15, 18, 0) }
];

/** The text each element's tooltip was last given. */
const texts = new Map<HTMLElement, string>();
const adapter: HubTooltipAdapter = {
	attach(host, text) {
		texts.set(host, text);
		return { update: (next) => void texts.set(host, next), destroy: () => void texts.delete(host) };
	}
};

let root: Root;
let page: HTMLElement;
const handle = createRef<HubCalendarHandle>();

function render(props: HubCalendarProps = {}) {
	act(() =>
		root.render(
			<HUB_TOOLTIP_ADAPTER.Provider value={adapter}>
				<HubCalendar ref={handle} selectedDate={baseDate} events={events} {...props} />
			</HUB_TOOLTIP_ADAPTER.Provider>
		)
	);
}

const all = (selector: string) => [...page.querySelectorAll<HTMLElement>(selector)];
const chips = () => all('.hub-calendar__event');
/** Chips whose tooltip speaks. Titles are made to overflow, and nothing else is. */
const speaking = () => chips().filter((chip) => texts.get(chip));
const spoken = () => speaking().map((chip) => texts.get(chip)!);
const hourOf = (id: string) =>
	handle.current!.getEventTime(
		events.find((one) => one.id === id)!,
		baseDate
	);
const clockOf = (id: string, locale = 'en') =>
	new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(events.find((one) => one.id === id)!.start);
const moreChip = () => page.querySelector<HTMLElement>('.hub-calendar__more')!;
const dayList = () => hubTooltipTextOf(moreChip());

/** jsdom lays nothing out: only the title box reports text wider than itself. */
const cut = {
	configurable: true,
	get(this: HTMLElement) {
		return this.classList.contains('hub-calendar__event-title') ? 100 : 0;
	}
};

beforeEach(() => {
	(globalThis as Record<string, unknown>)['IS_REACT_ACT_ENVIRONMENT'] = true;
	Object.defineProperty(HTMLElement.prototype, 'scrollWidth', cut);
	texts.clear();
	page = document.body.appendChild(document.createElement('div'));
	root = createRoot(page);
	render();
});

afterEach(() => {
	act(() => root.unmount());
	page.remove();
	delete (HTMLElement.prototype as unknown as Record<string, unknown>)['scrollWidth'];
});

describe('calendar event tooltips', () => {
	describe('Truncation is measured where the text is cut', () => {
		it('covers the whole chip, and measures the title inside it', () => {
			expect(speaking()).toEqual(chips());
			expect(speaking().every((chip) => chip.querySelector('.hub-calendar__event-title'))).toBe(true);
		});

		it('does the same in the week view, for the all-day strip and the hour grid alike', () => {
			render({ view: CalendarViewType.WEEK });

			expect(speaking()).toHaveLength(5);
			expect(speaking()).toEqual(chips());
		});

		it('does the same in the day view', () => {
			render({ view: CalendarViewType.DAY });

			expect(speaking()).toHaveLength(5);
			expect(speaking()).toEqual(chips());
		});

		it('gives every chip a tooltip, not only the all-day ones', () => {
			expect(spoken()).toHaveLength(3);
		});

		it('announces the whole row, title and hour, not just the half that was clipped', () => {
			expect(spoken()).toEqual(['Company offsite', `Team sync · ${hourOf('b')}`, `Client call · ${hourOf('c')}`]);
		});

		it('carries the hour into the week and day views as well', () => {
			render({ view: CalendarViewType.WEEK });

			expect(spoken()).toContain('Company offsite');
			expect(spoken()).toContain(`Retro · ${hourOf('e')}`);
		});

		it('listens on the element every part of the chip lives inside', () => {
			const host = speaking().find((chip) => chip.querySelector('.hub-calendar__event-time'))!;
			const parts = ['.hub-calendar__event-dot', '.hub-calendar__event-title', '.hub-calendar__event-time'].map(
				(selector) => host.querySelector(selector)
			);

			expect(parts.every((part) => part !== null)).toBe(true);
		});

		it('has one tooltip per chip, not one per part of it', () => {
			expect([...texts.keys()].filter((host) => host.closest('.hub-calendar__event'))).toEqual(chips());
		});
	});

	describe('The "+N more" chip names what it hides', () => {
		it('lists the whole day: the all-day event named, the timed ones under their hour', () => {
			expect(dayList()).toBe(
				[
					'All day: Company offsite',
					`- ${clockOf('b')}: Team sync`,
					`- ${clockOf('c')}: Client call`,
					`- ${clockOf('d')}: Design review`,
					`- ${clockOf('e')}: Retro`
				].join('\n')
			);
		});

		it('writes the minutes here even where the chip abbreviates them away', () => {
			expect(hourOf('b')).not.toContain(':');
			expect(dayList()).toContain(`- ${clockOf('b')}: Team sync`);
			expect(clockOf('b')).toContain(':');
		});

		it('starts straight at the bullets when the day holds nothing all-day', () => {
			render({ events: events.filter((event) => !event.allDay) });

			expect(dayList().startsWith('- ')).toBe(true);
			expect(dayList()).not.toContain('All day');
		});

		it('heads one line per all-day event, so every line is one event', () => {
			render({
				events: [
					events[0],
					{ id: 'f', title: 'Bank holiday', start: new Date(2026, 6, 15), allDay: true },
					...events.slice(1)
				]
			});

			expect(dayList().split('\n').slice(0, 2)).toEqual(['All day: Company offsite', 'All day: Bank holiday']);
		});

		it('translates the all-day heading rather than printing it in English', () => {
			render({ locale: 'es' });

			expect(dayList().split('\n')[0]).toBe('Todo el día: Company offsite');
			expect(dayList()).toContain(`- ${clockOf('e', 'es')}: Retro`);
		});
	});
});

describe('hub-calendar compact month', () => {
	describe('Compact cells', () => {
		it('leaves a consumer day-cell template in charge where one is given', () => {
			render({ compact: true, renderDayCell: ({ day }) => <span className="own">{day.date.getDate()}</span> });

			expect(all('.hub-calendar__day .own')).toHaveLength(42);
			expect(all('.hub-calendar__day-marker')).toHaveLength(0);
		});
	});
});
