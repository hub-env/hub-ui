# react-hub-ui-calendar

[Español](./README.es.md) | **English**

[![npm version](https://img.shields.io/npm/v/react-hub-ui-calendar.svg)](https://www.npmjs.com/package/react-hub-ui-calendar)
[![license](https://img.shields.io/npm/l/react-hub-ui-calendar.svg)](LICENSE)

A calendar component for React with month, week, day and year views, native drag-and-drop rescheduling, custom rendering and internationalization.

## Documentation and Live Examples

This package is part of [Hub UI](https://hubui.dev/en/?framework=react), a collection of component libraries for Angular and React.

- Docs: https://hubui.dev/en/calendar/overview/?framework=react
- Live examples: https://hubui.dev/en/calendar/examples/?framework=react
- Hub UI: https://hubui.dev/en/?framework=react
- Hub UI on GitHub (issues, roadmap and contributing): https://github.com/hub-env/hub-ui

## 🧩 Library Family `react-hub-ui`

This library is part of the **react-hub-ui** ecosystem:

- [**react-hub-ui-action-sheet**](https://www.npmjs.com/package/react-hub-ui-action-sheet)
- [**react-hub-ui-avatar**](https://www.npmjs.com/package/react-hub-ui-avatar)
- [**react-hub-ui-badges**](https://www.npmjs.com/package/react-hub-ui-badges)
- [**react-hub-ui-board**](https://www.npmjs.com/package/react-hub-ui-board)
- [**react-hub-ui-breadcrumbs**](https://www.npmjs.com/package/react-hub-ui-breadcrumbs)
- [**react-hub-ui-buttons**](https://www.npmjs.com/package/react-hub-ui-buttons)
- [**react-hub-ui-calendar**](https://www.npmjs.com/package/react-hub-ui-calendar) ← You are here
- [**react-hub-ui-forms**](https://www.npmjs.com/package/react-hub-ui-forms)
- [**react-hub-ui-history**](https://www.npmjs.com/package/react-hub-ui-history)
- [**react-hub-ui-icons**](https://www.npmjs.com/package/react-hub-ui-icons)
- [**react-hub-ui-loading**](https://www.npmjs.com/package/react-hub-ui-loading)
- [**react-hub-ui-metrics**](https://www.npmjs.com/package/react-hub-ui-metrics)
- [**react-hub-ui-milestones**](https://www.npmjs.com/package/react-hub-ui-milestones)
- [**react-hub-ui-modal**](https://www.npmjs.com/package/react-hub-ui-modal)
- [**react-hub-ui-nav**](https://www.npmjs.com/package/react-hub-ui-nav)
- [**react-hub-ui-paginable**](https://www.npmjs.com/package/react-hub-ui-paginable)
- [**react-hub-ui-panels**](https://www.npmjs.com/package/react-hub-ui-panels)
- [**react-hub-ui-portal**](https://www.npmjs.com/package/react-hub-ui-portal)
- [**react-hub-ui-signature**](https://www.npmjs.com/package/react-hub-ui-signature)
- [**react-hub-ui-skeleton**](https://www.npmjs.com/package/react-hub-ui-skeleton)
- [**react-hub-ui-sortable**](https://www.npmjs.com/package/react-hub-ui-sortable)
- [**react-hub-ui-spreadsheet**](https://www.npmjs.com/package/react-hub-ui-spreadsheet)
- [**react-hub-ui-stepper**](https://www.npmjs.com/package/react-hub-ui-stepper)
- [**react-hub-ui-toast**](https://www.npmjs.com/package/react-hub-ui-toast)
- [**react-hub-ui-utils**](https://www.npmjs.com/package/react-hub-ui-utils)

## 📑 Table of Contents

- [Features](#-features)
- [Installation](#-installation)
- [Quick Start](#-quick-start)
- [Examples](#-examples)
- [API Reference](#-api-reference)
- [Accessibility](#-accessibility)
- [Styling](#-styling)
- [Support & License](#-support--license)

## ✨ Features

- **Multiple View Types**: Month, Week, Day, and Year views
- **Compact mini-month**: `compact` draws a whole month in about 250px — no toolbar, locale-derived day initials, and a dot on every day that holds events
- **Week Numbers**: optional leading column in month view (`config.showWeekNumbers`), numbered from the configured first day of the week
- **All-Day Events**: `allDay` events get a labelled strip of their own above the week and day hour grids; in month view the contrast is inverted instead — timed events show their start time behind a coloured dot, all-day ones keep the filled bar
- **Timed Events on the Hour Grid**: in week and day views a timed event occupies the band its own clock gives it — the top follows `start`, the height follows the duration — and events that overlap share the column in equal side-by-side bands
- **Native Drag & Drop**: Reschedule events by dragging to different days
- **Custom rendering**: `renderEvent`, `renderDayCell` and `renderEmptyState`
- **Internationalization**: Built-in English and Spanish, extensible for any language
- **CSS Variables**: Complete styling customization via CSS custom properties
- **TypeScript**: Full type definitions with the CalendarViewType enum
- **Accessible**: WAI-ARIA month grid with full keyboard navigation and labelled controls
- **Overflow tooltip**: events that clip their title with an ellipsis reveal the full text on hover (hub-ui tooltip by default, swappable with `HubTooltipProvider`; requires `@use 'react-hub-ui-utils/styles/tooltip';`)
- **Lightweight**: No external dependencies (native HTML5 drag-and-drop)

## 📦 Installation

```bash
npm install react-hub-ui-calendar react-hub-ui-utils
```

```tsx
import 'react-hub-ui-calendar/styles.css';
```

`react` and `react-dom` 18 or later are needed too. `ng-hub-ui-ds` is an **optional** peer dependency (`>=22.14.1`). Install it to give the calendar the shared `--hub-sys-*` token palette and dark mode; without it every token read falls back to the built-in default and the calendar renders unchanged.

## 🚀 Quick Start

```tsx
import { useState } from 'react';
import { HubCalendar, CalendarViewType, type CalendarEvent } from 'react-hub-ui-calendar';
import 'react-hub-ui-calendar/styles.css';

const events: CalendarEvent[] = [
	{ id: '1', title: 'Team Meeting', start: new Date(), end: new Date(Date.now() + 2 * 60 * 60 * 1000) }
];

export function CalendarDemo() {
	const [view, setView] = useState(CalendarViewType.MONTH);

	return (
		<HubCalendar
			events={events}
			view={view}
			onViewChange={setView}
			onEventClick={(event) => console.log('Event clicked:', event)}
			onDayClick={(day) => console.log('Day clicked:', day)}
		/>
	);
}
```

## 📚 Examples

### Basic Calendar

```tsx
import { HubCalendar, type CalendarEvent } from 'react-hub-ui-calendar';

const events: CalendarEvent[] = [
	{ id: '1', title: 'Meeting', start: new Date() },
	{ id: '2', title: 'Lunch', start: new Date(), allDay: true }
];

export const BasicCalendar = () => <HubCalendar events={events} />;
```

### View Types

`view` with `onViewChange` keeps the view in your state; `defaultView` only sets the first one.

```tsx
const [view, setView] = useState(CalendarViewType.MONTH);

return (
	<>
		<HubCalendar events={events} view={view} onViewChange={setView} />
		<button onClick={() => setView(CalendarViewType.WEEK)}>Week</button>
		<button onClick={() => setView(CalendarViewType.YEAR)}>Year</button>
	</>
);
```

### Custom Templates

```tsx
<HubCalendar
	events={events}
	renderEvent={({ event }) => (
		<div className={event.data?.important ? 'custom-event important' : 'custom-event'}>{event.title}</div>
	)}
	renderDayCell={({ day }) => (
		<div className="custom-day">
			<span className="day-number">{day.date.getDate()}</span>
			{day.events.length > 0 && <span className="badge">{day.events.length}</span>}
		</div>
	)}
/>
```

### Drag and Drop

```tsx
const [events, setEvents] = useState<CalendarEvent[]>([{ id: '1', title: 'Movable Event', start: new Date() }]);

return (
	<HubCalendar
		events={events}
		config={{ dragAndDropEnabled: true }}
		onEventDrop={({ event, newDate }) =>
			setEvents((current) => current.map((e) => (e.id === event.id ? { ...e, start: newDate } : e)))
		}
	/>
);
```

### Configuration

```tsx
const config: CalendarConfig = {
	weekStartsOn: 1, // Monday
	showWeekNumbers: true,
	dayStartHour: 8,
	dayEndHour: 18,
	availableViews: [CalendarViewType.MONTH, CalendarViewType.WEEK, CalendarViewType.DAY],
	dragAndDropEnabled: true
};

return <HubCalendar events={events} config={config} />;
```

### Internationalization

```tsx
// Using built-in translations
<HubCalendar events={events} locale="es" />
```

Your own dictionary goes in `HubTranslationProvider`, from `react-hub-ui-utils`, under `HUBUI.CALENDAR`:

```tsx
import { HubTranslationProvider } from 'react-hub-ui-utils';

const dictionaries = {
	es: {
		HUBUI: {
			CALENDAR: {
				weekdays: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
				today: 'Hoy',
				month: 'Mes',
				allDay: 'Todo el día',
				moreEvents: '+{count} más',
				eventCount: '{count} eventos'
			}
		}
	}
};

<HubTranslationProvider dictionaries={dictionaries} language="es">
	<HubCalendar events={events} locale="es" />
</HubTranslationProvider>;
```

The other keys are `weekdaysFull`, `months`, `monthsShort`, `previous`, `next`, `week`, `day`, `year`, `weekAbbr` and `weekNumberLabel`.

#### External translation libraries

The calendar looks under `HUBUI.CALENDAR.*` first and falls back to the top-level `calendar.*` branch. Pass the dictionary of your translation library to `HubTranslationProvider` and the active language to `locale`; the calendar redraws when the dictionary changes.

### Event Handling

```tsx
const [view, setView] = useState(CalendarViewType.MONTH);
const [selectedDate, setSelectedDate] = useState(new Date());

return (
	<HubCalendar
		events={events}
		view={view}
		onViewChange={setView}
		selectedDate={selectedDate}
		onSelectedDateChange={setSelectedDate}
		onEventClick={(event) => openDetails(event)}
		onDayClick={(day) => createEvent(day)}
		onEventDrop={({ event, newDate }) => save(event, newDate)}
		onDateChange={(date) => loadEvents(date)}
	/>
);
```

## 📖 API Reference

### Props

| Prop                                   | Type                                                               | Default                                  | Description                                                                                                                                                                                                                                                                  |
| -------------------------------------- | ------------------------------------------------------------------ | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `events`                               | `CalendarEvent[]`                                                  | `[]`                                     | Events to display on the calendar                                                                                                                                                                                                                                            |
| `view` / `defaultView`                 | `CalendarViewType`                                                 | `MONTH`                                  | Current view, held by you or only its first value                                                                                                                                                                                                                            |
| `selectedDate` / `defaultSelectedDate` | `Date`                                                             | `new Date()`                             | Selected date, held by you or only its first value                                                                                                                                                                                                                           |
| `config`                               | `CalendarConfig`                                                   | `{}`                                     | Configuration options                                                                                                                                                                                                                                                        |
| `eventClass`                           | `string \| Function`                                               | -                                        | CSS class(es) for events                                                                                                                                                                                                                                                     |
| `weekStartsOn`                         | `0-6`                                                              | `config.weekStartsOn`                    | Day the week starts on (0 = Sunday); overrides `config.weekStartsOn`                                                                                                                                                                                                         |
| `locale`                               | `string`                                                           | `'en'`                                   | Language code for translations                                                                                                                                                                                                                                               |
| `headingLevel`                         | `1 \| 2 \| 3 \| 4 \| 5 \| 6`                                       | -                                        | Heading level announced for the title; the titles inside the views take the next one. Unset, the title is an `h2`                                                                                                                                                            |
| `variant`                              | `string`                                                           | `'primary'`                              | Semantic accent: `primary` / `secondary` / `success` / `danger` / `warning` / `info` / `neutral` / `light` / `dark`, or any `--hub-sys-color-*` name                                                                                                                         |
| `height`                               | `number \| string`                                                 | -                                        | A number in pixels, any CSS length, or `auto` to grow instead of scrolling. Unset, it fills its container                                                                                                                                                                    |
| `compact`                              | `boolean`                                                          | `false`                                  | Mini-month: no toolbar, locale initials as weekday headers, a dot instead of chips, the whole month in about 250px                                                                                                                                                           |
| `displayFormat`                        | `Intl.DateTimeFormatOptions \| string \| ((date: Date) => string)` | -                                        | How the header title writes the month and year. The year view keeps its year                                                                                                                                                                                                 |
| `timeDisplayFormat`                    | `Intl.DateTimeFormatOptions`                                       | `{ hour: 'numeric', minute: '2-digit' }` | Clock used in the chip and day tooltips, composed with `hourFormat`                                                                                                                                                                                                          |
| `eventTimeFormat`                      | `Intl.DateTimeFormatOptions \| string \| ((date: Date) => string)` | -                                        | Hour a month chip prints; unset it keeps the abbreviation (`9 AM`)                                                                                                                                                                                                           |
| `slotLabelFormat`                      | `Intl.DateTimeFormatOptions \| string \| ((date: Date) => string)` | -                                        | Labels down the hour ruler of the week and day views                                                                                                                                                                                                                         |
| `hourFormat`                           | `'12' \| '24'`                                                     | -                                        | Forces the clock everywhere; unset, the locale decides                                                                                                                                                                                                                       |
| `weekdayFormat`                        | `'short' \| 'narrow' \| 'long'`                                    | `'short'`                                | Width of the weekday column headers                                                                                                                                                                                                                                          |
| `monthFormat`                          | `'short' \| 'long'`                                                | `'long'`                                 | How the month is written in the header and on the year cards                                                                                                                                                                                                                 |
| `yearLayout`                           | `'cards' \| 'days'`                                                | `'cards'`                                | Month cards with an event count, or mini-months with every day and up to 3 event dots                                                                                                                                                                                        |
| `rangeStart` / `rangeEnd`              | `Date \| null`                                                     | `null`                                   | Days outside this window are disabled in the `'days'` year layout, and the year view draws from the month holding `rangeStart` to the one holding `rangeEnd` (max 24). One bound gives twelve months from it or ending at it; none gives the calendar year of `selectedDate` |
| `navigation`                           | `boolean`                                                          | `true`                                   | Draws the previous / today / next buttons                                                                                                                                                                                                                                    |
| `yearDayClass`                         | `(day: CalendarDay) => string \| null`                             | -                                        | Extra classes per day cell in the `'days'` year layout; the cell reads `--hub-calendar-year-day-bg` / `-fg`                                                                                                                                                                  |

The HTML attributes of the root (`className`, `style`, `id`, `data-*`) are accepted too.

### Ref

A `ref` receives a `HubCalendarHandle`: `element`, `goToToday()`, `previous()`, `next()`, `setView(view)`, `onEventClick(event, e)`, `onDayClick(day)`, `getTimedEventPlacements(day)`, `weeks`, `months`, `getEventTime(event, date)` and `getDayEventsTooltip(day)`.

### Year view by days

`yearLayout="days"` turns the year view into a grid of mini-months. Each day shows up to three dots, one per event covering it (multi-day events count on every day). A dot takes the event's `cssClass` / `eventClass` and is painted with `--hub-calendar-event-bg`, so a class can colour it (or draw it hollow). Days carry an accessible label and a native tooltip with the event titles. A click, `Enter` or `Space` calls `onDayClick` and `onDayActivate`; the view does not drill into the month. `rangeStart` and `rangeEnd` set the span, so a school year is two dates; the header names it (`2026–2027`) when it crosses years, and the days of the first and last month that the period does not cover are disabled. Without a range, previous / next move the plain year.

Two custom properties shape a dot from a class of yours: `--hub-calendar-year-dot-bg` (fill) and `--hub-calendar-year-dot-ring` (a `box-shadow`, e.g. `inset 0 0 0 1px currentColor`). A transparent fill plus a ring gives a hollow dot.

```tsx
<HubCalendar
	view={CalendarViewType.YEAR}
	yearLayout="days"
	selectedDate={schoolYearStart}
	events={closures}
	rangeStart={schoolYear.start}
	rangeEnd={schoolYear.end}
	onDayActivate={({ day, element }) => openMenu(day, element)}
/>
```

```css
.closure {
	--hub-calendar-event-bg: #dc3545;
}
.holiday {
	--hub-calendar-event-bg: #198754;
}
```

### Sizing the calendar

`height` is the supported way to give a calendar a size. Sizing it from a stylesheet needs an element selector on `hub-calendar`, and a `display: block` that travels beside a height unstacks the flex column the internal scrolling is built on: the hour grid then grows to its full day instead of scrolling inside the calendar.

```tsx
<HubCalendar events={events} height={600} />
<HubCalendar events={events} height="auto" />
<HubCalendar events={events} height="60vh" />
```

With a height set, the hour grid scrolls in the week and day views, with the day headers and the all-day strip staying put, and the grid scrolls in the month view under a pinned weekday row. Left unset, the calendar fills its container.

To size every calendar in an application at once, set `--hub-calendar-height` on `:root`; a `height` prop on one instance still wins.

### The compact mini-month

A height alone does not make a calendar fit: a day cell asks for 80px and a week row for 100px, so six rows cost six hundred pixels before a date is drawn.

`compact` is the variant that fits. It takes the toolbar away, drops both floors, narrows the weekday headers to the locale's own initials and swaps the event chips for a dot. The month caption stays.

```tsx
<HubCalendar compact events={deadlines} height={250} />
```

The grid is six rows in every month, so it never jumps as the month is paged. Navigation stays yours, through the `ref`:

```tsx
const calendar = useRef<HubCalendarHandle>(null);

return (
	<>
		<button type="button" onClick={() => calendar.current?.previous()}>
			‹
		</button>
		<HubCalendar ref={calendar} compact events={deadlines} />
		<button type="button" onClick={() => calendar.current?.next()}>
			›
		</button>
	</>
);
```

The day initials come from `Intl`, not from slicing a translated name: Spanish gives **M** for Martes and **X** for Miércoles. An explicit `weekdayFormat` still wins.

A day that holds events carries a dot, read off the same `events`. The dot is hidden from assistive technology; the count is appended to the cell's accessible name instead.

### A narrow calendar stacks its header

The header lays out as three tracks — navigation, title, view switcher — with the two extremes sharing
the free space equally, so the month is centred on the calendar itself rather than on the gap its
neighbours happen to leave. Below **48rem of calendar width** the three no longer fit on one row, and
the header stacks: the title takes a row of its own, still centred, and the two button groups take the
next one. That row wraps in turn, so a four-view switcher that will not fit beside the navigation drops
below it instead of past the calendar's edge, and a button shortens its own label before anything is cut
off. The month and the year are never clipped and never split.

The threshold is the **calendar's** width, not the window's — asked with a CSS container query, because
this component is often placed in a column far narrower than the viewport. That is why the calendar
declares itself an inline-size container: it takes its width from its container exactly as it always
has, so if you place it somewhere that sizes to its contents rather than giving it a width, give it one.

### Date and time formats

Every date and time the calendar writes is an option, and **every default is what the calendar has
always drawn** — nothing changes until you ask it to.

The vocabulary is deliberately `HubDatepicker`'s: the same names, the same types, and the same
resolution order (prop → `HubCalendarProvider` → built-in default), so a consumer of
both never learns two names for one idea. Each format is stated the three ways the datepicker
accepts: `Intl` options, a date pattern such as `'MMMM yyyy'` (written in the calendar's `locale`), or a function.

| Axis                | What it writes                                                           |
| ------------------- | ------------------------------------------------------------------------ |
| `displayFormat`     | the header title; the year view, whose title names a year, is left alone |
| `timeDisplayFormat` | the clock inside the chip and day tooltips                               |
| `eventTimeFormat`   | the hour a month-view chip prints in front of a timed event              |
| `slotLabelFormat`   | the labels down the hour ruler of the week and day views                 |
| `weekdayFormat`     | the weekday column headers                                               |
| `monthFormat`       | the month in the header title and on the year view's cards               |
| `hourFormat`        | 12- or 24-hour, for **every** clock above at once                        |

```tsx
<HubCalendar
	events={events}
	hourFormat="24"
	slotLabelFormat="HH:mm"
	displayFormat={{ year: 'numeric', month: 'long' }}
	weekdayFormat="narrow"
/>
```

`hourFormat` left unset means _whatever the reader's language says_ — the same meaning it carries in
the datepicker, and the answer to whether a tooltip reads `9:00` or `9:00 AM`.

Two of the datepicker's axes are absent on purpose. `parse` and `valueFormat` describe text coming in
and going out, and this component speaks `Date` at every edge: `CalendarEvent.start` and `end` are
`Date`, and `onEventClick`, `onDayClick`, `onEventDrop`, `onDateChange`, `view` and `selectedDate` all carry
`Date` or objects holding one. There is nothing to parse and nothing to serialize. `rangeSeparator`
is absent for the same reason — the calendar never writes a range as text.

A month chip abbreviates a whole hour to `9 AM` by default and the tooltips spell it out. That is not
an inconsistency to be settled: the cell is a hundred-odd pixels wide and the hour shares it with a
dot and a title, while a tooltip line has all the room it needs. `eventTimeFormat` changes the first
without touching the second.

Accessible names stay out of it: the month grid's label and the weekday column names are spelled out
whatever `monthFormat` and `weekdayFormat` say, because an abbreviation saves room on screen and a
name read aloud has none to save.

### Global configuration

State the formats once and every calendar below the provider inherits them.

```tsx
import { HubCalendarProvider } from 'react-hub-ui-calendar';

<HubCalendarProvider formats={{ hourFormat: '24', weekdayFormat: 'narrow' }} headingLevel={3}>
	<App />
</HubCalendarProvider>;
```

A prop on one calendar still wins, and what you do not name keeps its built-in default. The calendar works without the provider: the context, `HUB_CALENDAR_CONFIG`, starts with those defaults.

`headingLevel` sets the heading level of every calendar title. Use one more than the heading the calendars sit under. It changes what a screen reader announces, never how the title looks, and the caption of a `compact` calendar is never a heading.

> `HubCalendarProvider` is application-wide **presentation**; the `config` prop is one calendar's **behaviour**: which views its switcher offers, where its hour ruler starts, whether it draws week numbers.

### Events

| Prop                   | Receives                                     | Description                                                                                      |
| ---------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `onEventClick`         | `CalendarEvent`                              | An event is clicked or activated with the keyboard                                               |
| `onDayClick`           | `CalendarDay`                                | A day is clicked or activated with the keyboard                                                  |
| `onDayActivate`        | `{ day: CalendarDay, element: HTMLElement }` | A day of the `'days'` year layout is activated; carries the cell so a menu can be anchored to it |
| `onEventDrop`          | `{ event, newDate, previousDate }`           | An event is dropped on another day                                                               |
| `onViewChange`         | `CalendarViewType`                           | The view type changes                                                                            |
| `onSelectedDateChange` | `Date`                                       | The selected day changes                                                                         |
| `onDateChange`         | `Date`                                       | Navigation changes the displayed period                                                          |

### Render props

| Prop               | Context           | Replaces                                                                                                                                                                                                          |
| ------------------ | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `renderEvent`      | `{ event }`       | The event chip                                                                                                                                                                                                    |
| `renderDayCell`    | `{ day }`         | The whole month-view day cell                                                                                                                                                                                     |
| `renderEmptyState` | `{ range, view }` | Nothing: it is drawn centred over the view when the visible period holds no events, and the days stay clickable around it. `range` is `{ start, end }`, the first and last date on screen. Not drawn by `compact` |

### Interfaces

```typescript
interface CalendarEvent<T = any> {
	id?: number | string;
	title: string;
	description?: string;
	start: Date;
	end?: Date;
	allDay?: boolean;
	cssClass?: string | ((event: CalendarEvent<T>) => string);
	data?: T;
}

interface CalendarDay<T = any> {
	date: Date;
	events: CalendarEvent<T>[];
	isToday: boolean;
	isCurrentMonth: boolean;
	isWeekend: boolean;
	isSelected?: boolean;
}

// Geometry of one timed event on the week/day hour grid, as returned by
// getTimedEventPlacements(day). offset/span are in hours from the top of the ruler,
// left/right in percent of the day column.
interface CalendarEventPlacement<T = any> {
	event: CalendarEvent<T>;
	offset: number;
	span: number;
	left: number;
	right: number;
}

interface CalendarWeek<T = any> {
	days: CalendarDay<T>[];
	weekNumber?: number; // always filled in; config.showWeekNumbers only decides whether it is drawn
}

// Shape of every entry of `months` in the ref (year view).
interface CalendarMonth {
	date: Date;
	name: string;
	shortName: string; // from the monthsShort dictionary entry
	eventCount: number;
}

enum CalendarViewType {
	MONTH = 'month',
	WEEK = 'week',
	DAY = 'day',
	YEAR = 'year'
}

interface CalendarConfig {
	weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
	showWeekNumbers?: boolean;
	dayStartHour?: number;
	dayEndHour?: number;
	availableViews?: CalendarViewType[];
	dragAndDropEnabled?: boolean;
}
```

## ♿ Accessibility

- **ARIA month grid**: the month view is a labelled `role="grid"` (accessible name = the visible month/year, localized) with `role="row"` / `role="columnheader"` / `role="gridcell"` semantics, `aria-selected` on the selected day, `aria-current="date"` on today and a localized full-date `aria-label` per cell.
- **Compact cells say what the dot shows**: the event marker is `aria-hidden`, so a compact day appends its localized event count to the cell's own accessible name — the only route that survives linearization.
- **Roving tabindex — selection follows focus**: the selected day is the single tabbable cell, so moving focus with the keyboard also moves the selection, matching the header prev/next navigation model.
- **Keyboard navigation**: Arrow keys move by day/week, `Home`/`End` jump to the start/end of the week, `PageUp`/`PageDown` move to the same day in the previous/next month (clamped to the target month, emitting `dateChange`), and `Enter`/`Space` activate the day exactly like a click (`dayClick`).
- **Real controls**: event chips (month/week/day views) and year-view month cards are keyboard-activatable buttons (`role="button"`, `tabindex="0"`, `Enter`/`Space`); the icon-only prev/next header buttons carry localized `aria-label`s and the view switcher exposes `aria-pressed`.
- **Week numbers**: each week-number cell is a `role="rowheader"` announced as "Week 27" (localized), because the bare number alone says nothing about what it counts; the column header carries the full word as its `aria-label`.
- **All-day events**: an all-day chip appends the localized "all day" label to its accessible name. A sighted reader gets the distinction from the strip the chip sits in, or from the absence of an hour in front of it, and neither survives linearization.
- **Pointer-only drag and drop**: rescheduling events by drag-and-drop currently has no keyboard equivalent.

## 🎨 Styling

Full CSS variable catalog:

- [`./docs/css-variables-reference.md`](./docs/css-variables-reference.md)

### Where to write the override

**Anywhere above the calendar.** Every `--hub-calendar-*` token is read where it is painted, as
`var(--token, <default>)`, and none is declared on the `hub-calendar` element the component renders — so a value set on
`:root`, on a wrapper, on `hub-calendar` or on `.hub-calendar` all reach the grid, and the closest one
wins as CSS normally decides. Before 22.7.0 the family was declared on the host, and a declaration on
an element beats anything inherited from an ancestor: the rules below were printed here and did
nothing. See `BREAKING_CHANGES.md`.

The exception is `variant`, which declares `--hub-calendar-accent` on the element on purpose — asking
for a variant is an instruction about that one calendar. It is wrapped in `:where()`, so a rule of
yours that targets the calendar more precisely still wins.

### Semantic Accent

The `variant` prop re-bases a single accent token, `--hub-calendar-accent`, which drives the today / selected day, the active view button and the event chips. The nine built-in values (`primary` / `secondary` / `success` / `danger` / `warning` / `info` / `neutral` / `light` / `dark`) map to the design-system color families through the library stylesheet, so a rule of your own can re-point any of them; any other string is read inline as `--hub-sys-color-<variant>`.

```tsx
<HubCalendar variant="success" events={events} />
```

Two accent tokens back this behaviour:

| Variable                       | Default                                                                                  | Description                              |
| ------------------------------ | ---------------------------------------------------------------------------------------- | ---------------------------------------- |
| `--hub-calendar-accent`        | `var(--hub-sys-color-primary, #0d6efd)`                                                  | Base accent (active button, event chips) |
| `--hub-calendar-accent-subtle` | `color-mix(in oklch, var(--hub-calendar-accent) 12%, var(--hub-sys-surface-page, #fff))` | Subtle accent (selected day background)  |

### `hub-calendar-theme()` Sass Mixin

Theme a calendar in a single include. Every parameter is optional and defaults to `null`, so only the ones you pass are emitted as `--hub-calendar-*` overrides. Token-based, with no Bootstrap dependency.

```scss
@use 'react-hub-ui-calendar/styles/mixins/calendar-theme' as *;

.planner {
	@include hub-calendar-theme($accent: var(--hub-sys-color-info), $day-min-height: 110px, $event-border-radius: 999px);
}
```

Framework-agnostic customization example:

```scss
hub-calendar {
	--hub-calendar-bg: #ffffff;
	--hub-calendar-border-color: #d0d7de;
	--hub-calendar-btn-active-bg: #0d6efd;
	--hub-calendar-event-bg: #2563eb;
}
```

Bootstrap integration example (optional):

```scss
hub-calendar {
	--hub-calendar-bg: var(--bs-body-bg);
	--hub-calendar-color: var(--bs-body-color);
	--hub-calendar-border-color: var(--bs-border-color);
	--hub-calendar-btn-active-bg: var(--bs-primary);
}
```

## 💼 Commercial support

These libraries are maintained by [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), a freelance frontend architect working with teams that build and maintain web applications.

If your team depends on Hub-UI and needs more than an issue thread can solve, that is my day job: architecture audits, design systems, migrations and team mentoring. For projects that also need design and a full team, I run them through [Frog Hub](https://froghub.es), my development studio.

Have a look at [the services](https://www.carlosmorcillo.com/en/services/) or [tell me about your project](https://www.carlosmorcillo.com/en/contact/).

## 📞 Support & License

- **Issues**: [GitHub Issues](https://github.com/hub-env/hub-ui/issues)
- **Author**: [Carlos Morcillo Fernández](https://www.carlosmorcillo.com)
- **License**: MIT

---

Made with ❤️ by the Hub UI team
