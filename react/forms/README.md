# react-hub-ui-forms

[Español](./README.es.md) | **English**

[![NPM Version](https://img.shields.io/npm/v/react-hub-ui-forms.svg)](https://www.npmjs.com/package/react-hub-ui-forms)
[![React](https://img.shields.io/badge/React-18%2B-61dafb.svg)](https://react.dev)
[![License](https://img.shields.io/npm/l/react-hub-ui-forms.svg)](LICENSE)

Accessible **form fields for React** (input, textarea, slider, select, datepicker and more) with **automatic validation-error display** for fields, groups and whole forms. Themed entirely through `--hub-*` CSS variables, no Bootstrap required.

## Documentation and Live Examples

This package is part of [Hub UI](https://hubui.dev/en/).

- Docs: https://hubui.dev/en/forms/overview/?framework=react
- Live examples: https://hubui.dev/en/forms/examples/?framework=react
- Hub UI: https://hubui.dev/en/
- Hub UI on GitHub (issues, roadmap and contributing): https://github.com/hub-env/hub-ui

## 🧩 Library Family `react-hub-ui`

This library is part of the **react-hub-ui** family:

- [**react-hub-ui-action-sheet**](https://www.npmjs.com/package/react-hub-ui-action-sheet)
- [**react-hub-ui-avatar**](https://www.npmjs.com/package/react-hub-ui-avatar)
- [**react-hub-ui-badges**](https://www.npmjs.com/package/react-hub-ui-badges)
- [**react-hub-ui-board**](https://www.npmjs.com/package/react-hub-ui-board)
- [**react-hub-ui-breadcrumbs**](https://www.npmjs.com/package/react-hub-ui-breadcrumbs)
- [**react-hub-ui-buttons**](https://www.npmjs.com/package/react-hub-ui-buttons)
- [**react-hub-ui-calendar**](https://www.npmjs.com/package/react-hub-ui-calendar)
- [**react-hub-ui-forms**](https://www.npmjs.com/package/react-hub-ui-forms) ← You are here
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

---

## 🚀 Quick Start

### 1. Install

```bash
npm install react-hub-ui-forms react-hub-ui-utils
```

`react-hub-ui-utils` is a peer dependency: the select list and the datepicker open their panels through its overlay, and the helper text tooltip is its tooltip. `ng-hub-ui-ds` carries the design tokens the fields read. It is optional, because every token is read with a fallback, but without it the fields use their own defaults instead of your palette:

```bash
npm install ng-hub-ui-ds
```

### 2. Import

Import the stylesheet once, and then only the fields you use:

```tsx
import 'react-hub-ui-forms/styles.css';
import { HubForm, HubInput, HubSelect } from 'react-hub-ui-forms';
```

### 3. Use

```tsx
const countries = [
	{ code: 'es', name: 'Spain' },
	{ code: 'pt', name: 'Portugal' }
];

export function SignUp() {
	return (
		<HubForm
			onSubmit={(event) => {
				const form = event.currentTarget;
				if (form.checkValidity()) console.log(Object.fromEntries(new FormData(form)));
			}}
		>
			<HubInput name="email" type="email" label="Email" required />
			<HubSelect name="country" label="Country" items={countries} bindLabel="name" bindValue="code" />
			<button type="submit">Save</button>
		</HubForm>
	);
}
```

The required `email` field shows its error on submit. `HubForm` marks every field as touched and then calls your `onSubmit`, **also when something is wrong**, so check before you send.

---

## 📦 Description

`react-hub-ui-forms` gives a set of accessible form fields one contract: `value` / `defaultValue` / `onValueChange`, a `name` for the native `<form>`, and errors that show **on their own** at field, group and form level. The select is a maintained fork of [ng-select](https://github.com/ng-select/ng-select) (see [Credits](#-credits)). The datepicker is built on native `Date` and the overlay of `react-hub-ui-utils`. Everything is themed through `--hub-*` CSS variables with runtime dark mode, with no Bootstrap dependency.

## 🎯 Features

- **Fields**:
    - `HubInput`: text, number, email, password, colour (a hex field or, given a palette, a grid of swatches), switch, checkbox and counter, with addons, masks, in-field affixes, a `clearable` button, the mixed `indeterminate` state and debounced `onSearch`
    - `HubOtpInput`, `HubTextarea` (with `autoresize`, or `useHubAutoresize` for your own), `HubSlider` (one or two thumbs)
    - `HubSegmented`: single and multiple selection, horizontal and vertical
    - `HubSelect`: grouping, client search (`searchable`) and server search (`typeahead`), tags (`addTag`), render props, group addons and attached content
    - `HubDatepicker`: single and range at any granularity from a year to a second, min and max, keyboard navigation
    - `HubTimepicker`: a time of day as `HH:MM`
    - `HubFileInput`: drag and drop, paste, type and size limits, previews, upload progress and a one-row `appearance="compact"`
- **Automatic error display**: a field renders its errors below it; `HubFieldset`, `HubForm` and `HubLegend` show group and form errors the same way.
- **Drop zone**: `useHubFileDrop` turns a container, or the whole page, into a target for dropped files.
- **Configurable**: `HubFormsProvider` sets messages, datepicker locale and labels, file labels and more.
- **Validators and helpers**: `hubAreEqual` and the file validators (`hubAcceptedFiles`, `hubMaxFileSize`, `hubMinFileSize`, `hubMaxTotalSize`, `hubMaxFiles`, `hubMinFiles`).
- **Theming**: every colour, border, radius and spacing is a `--hub-*` custom property, with SCSS mixins.
- **Right-to-left**: every field mirrors under `dir="rtl"`, including the slider fill, the switch and the segmented indicator.
- **Cross-library adapter**: `hubFormControlAdapter` lets other libraries render these fields on demand.

---

## 🔌 Cross-library adapter (`hubFormControlAdapter`)

Other Hub UI libraries can use these controls **without depending** on `react-hub-ui-forms`. They offer a provider; you give it `hubFormControlAdapter` once. For the `react-hub-ui-paginable` table:

```tsx
import { HubPaginableFormControlsProvider } from 'react-hub-ui-paginable';
import { hubFormControlAdapter } from 'react-hub-ui-forms';

<HubPaginableFormControlsProvider adapter={hubFormControlAdapter}>
	<App />
</HubPaginableFormControlsProvider>;
```

`hubFormControlAdapter.create(container, config, outlet)` returns `{ setValue, destroy }`. The `outlet` is optional: it is the one of `HubOutletScope`, from `react-hub-ui-utils`, and with it the control reads the contexts of the component that asks for it.

---

## 📦 Installation

```bash
npm install react-hub-ui-forms react-hub-ui-utils ng-hub-ui-ds
```

### Peer Dependencies

```json
{
	"ng-hub-ui-ds": ">=22.14.1",
	"react": ">=18",
	"react-dom": ">=18",
	"react-hub-ui-utils": ">=19.0.0"
}
```

`ng-hub-ui-ds` is optional.

---

## ⚙️ Usage

### Values, errors and forms

A field is controlled with `value` and `onValueChange`, or keeps its own value from `defaultValue`. With a `name` it takes part in the native `<form>`, and a form `reset` brings back the `defaultValue` and clears the touched state.

Errors come from one of two places:

- Without `errors` or `invalid`, the field asks the browser for the validity of its native control (`required`, `type="email"`, `min`…). `HubSelect`, `HubSegmented`, `HubOtpInput` and `HubTimepicker` have no control the browser checks `required` on, so they report `required` themselves while they are empty.
- With `errors` (`{ required: true }`, or `null`) or `invalid`, you decide. Messages wait until the field is touched; `touched`, `defaultTouched` and `onTouchedChange` control that.

```tsx
const [country, setCountry] = useState<string | null>(null);

<HubSelect
	label="Country"
	items={countries}
	bindLabel="name"
	bindValue="code"
	value={country}
	onValueChange={setCountry}
	required
	errors={country ? null : { required: true }}
/>;
```

### Helper text

Every field takes `formText`, and `formTextType` says where it goes.

```tsx
{
	/* one sentence: below the field */
}
<HubInput label="Name" formText="As it appears on the card." />;

{
	/* more than one: behind a question mark at the end of the label row */
}
<HubInput
	label="IBAN"
	formTextType="tooltip"
	formText="The account the refund is paid into. It must belong to the cardholder: a transfer to a third party is rejected by the bank."
/>;
```

The rule of thumb is **one sentence below, more than one in the tooltip**. A paragraph under every field turns a form into a document and pushes the next field off the screen.

The question mark sits at the end of the label row, so a column of fields lines them up. It is a `<button>` beside the label and never inside it, because activating a label focuses its control. Its accessible name is the helper text.

`formTextType="tooltip"` needs the tooltip stylesheet, which this package does not include:

```scss
@use 'react-hub-ui-utils/styles/tooltip';
```

The tooltip takes only text. When `formText` is any other content, it stays below the field.

### Input

```tsx
<HubInput name="email" type="email" label="Email" required />
<HubInput name="amount" type="number" label="Amount" />
<HubInput name="darkMode" type="switch" label="Dark mode" />
```

The value type follows `type`: `boolean` for `checkbox` and `switch`, `number | null` for `number` and `counter`, `string` for the rest.

#### Colour fields

`type="color"` is a text field for the hex code, with the colour in a square at its start. The square opens the picker of the browser. The text takes a colour with or without `#`, in three or six digits, and the value is lowercase `#rrggbb`. Invalid text leaves the value alone and goes back to the last valid colour on blur.

Give the field a list of colours and it becomes a grid of swatches:

```tsx
import { HUB_COLOR_PALETTES, HubInput } from 'react-hub-ui-forms';

<HubInput name="status" type="color" label="Status colour" swatches={HUB_COLOR_PALETTES.status} />
<HubInput
	name="tag"
	type="color"
	label="Tag"
	swatches={['#ef4444', { value: '#22c55e', label: 'Done' }]}
	allowCustomColor={false}
/>
```

- A swatch is any CSS colour that `parseColor` from `react-hub-ui-utils` reads, bare or as `{ value, label }`. The label is what a screen reader says. The value is the string exactly as written. An entry that is not a colour is dropped.
- The last cell opens the native picker for a colour outside the list. `allowCustomColor={false}` leaves it out; `customColorLabel` names it.
- The cells share the row down to `--hub-input-swatch-min-width`, then wrap. Once they wrap the field drops its box; `--hub-input-swatch-wrapped-border-color` and `-wrapped-bg` bring it back.
- The grid is a radio group named by the field label, with one Tab stop; the arrows, Home and End move the selection.
- `HUB_COLOR_PALETTES` has five lists of hex colours, each swatch named in English: `tailwind`, `material`, `pastel`, `neutral` and `status`.

Which field is drawn:

| `swatches` | Application palette (`HubFormsProvider`) | Result                            |
| ---------- | ---------------------------------------- | --------------------------------- |
| not given  | none (default)                           | hex field                         |
| not given  | a list                                   | grid with the application palette |
| `[]`       | any                                      | hex field                         |
| a list     | any                                      | grid with the field's list        |

A list in which no entry is a colour also leaves the hex field.

#### Icon affix and typeahead (search boxes)

Put a leading or trailing icon **inside** the field, receive a debounced term, and let the field render its own clear button:

```tsx
<HubInput
	label="Search frameworks"
	clearable
	debounceTime={300}
	onSearch={(term) => search(term)}
	prefixContent={<span aria-hidden="true">🔍</span>}
/>

<HubInput label="Amount" prefixContent={<span>€</span>} />
```

- `prefixContent` and `suffixContent` take any node; the field themes icons with its `--hub-input-icon-*` tokens. Screen readers read what you pass, so give a decorative glyph `aria-hidden`.
- `indeterminate` (with `onIndeterminateChange`) puts a `checkbox` in the mixed state, for a "select all" over a partly selected list. Clicking a mixed checkbox clears the state and tells you. The `switch` type ignores it.
- `clearable` renders a ✕ button once the field has a value. It empties the field and calls `onSearch('')`. The glyph is the `--hub-input-clear-icon` token.
- The control reserves inline padding, so its text never sits under the affix.
- Affixes use logical CSS properties and flip under `dir="rtl"`.
- `onSearch` is called `debounceTime` ms after typing stops (`0` = every keystroke); identical consecutive terms are skipped, and `onValueChange` stays immediate.

#### Password fields

`type="password"` renders a masked field with a reveal toggle inside the input group:

```tsx
<HubInput name="password" type="password" label="Password" autocomplete="new-password" passwordStrength />
```

- `passwordRevealed`, `defaultPasswordRevealed` and `onPasswordRevealedChange` drive or read the reveal state.
- `passwordToggle` (default `true`): `false` hides the toggle button.
- `hideOnBlur` (default `true`): a revealed password is masked again when focus leaves the field.
- `capsLockWarning` (default `true`): a hint while Caps Lock is on.
- `passwordStrength` (default `false`): a 4-segment strength meter, scored by the exported `scorePasswordStrength` unless you replace it.
- `autocomplete`: the native attribute for password managers.
- A readonly password stays masked; pressing the toggle can still reveal it.

Labels and the scorer are set for the whole application:

```tsx
<HubFormsProvider
	password={{
		showPasswordLabel: 'Show password',
		hidePasswordLabel: 'Hide password',
		capsLockWarning: 'Caps Lock is on',
		strengthLabels: ['Weak', 'Fair', 'Good', 'Strong'],
		strengthFn: (value) => myScorer(value) // optional, 0-4
	}}
>
	<App />
</HubFormsProvider>
```

#### Plain-text fields

`readonly` is a _state_ of a field somebody is still filling in, and a theme can give it a box with `--hub-input-readonly-bg`, `--hub-input-readonly-border-color`, `-color` and `-cursor`. `plaintext` is for a value that is only being _shown_: a record open for consultation or a figure the server settled. It has no box.

> With the default tokens `readonly` draws no box either: both defaults are `transparent`. The two still differ in horizontal padding (12px against 0), inline border width, cursor and affordances. Set the two tokens to give `readonly` a boxed look:
>
> ```css
> .hub-field--readonly {
> 	--hub-input-readonly-bg: var(--hub-sys-surface-sunken);
> 	--hub-input-readonly-border-color: var(--hub-sys-border-subtle);
> }
> ```

The plain-text value steps back a shade, so it does not compete with its label: see `--hub-input-plaintext-color` and `--hub-input-plaintext-font-weight`. `--hub-input-plaintext-padding-block` leaves no padding above and the whole vertical padding below, so the control keeps the height of an editable field and a grid mixing both lines up.

```tsx
{/* being filled in, so it keeps the box */}
<HubInput name="reference" label="Reference" readonly />

{/* only being read */}
<HubInput name="customer" label="Customer" plaintext />
<HubTextarea name="notes" label="Notes" rows={3} plaintext />
```

The control stays a real `<input>` or `<textarea>`, so the label still points at it and the text can be selected. The border turns transparent without losing its width, so plain and editable values share a baseline. `plaintext` implies `readonly`. The clear button, carets, the datepicker icon and the textarea counter are removed with the box.

### Select

```tsx
{
	/* object items */
}
<HubSelect name="country" label="Country" items={countries} bindLabel="name" bindValue="code" />;

{
	/* multiple, with client-side search */
}
<HubSelect name="tags" label="Tags" items={tags} multiple />;

{
	/* grouped */
}
<HubSelect name="city" label="City" items={cities} bindLabel="name" bindValue="id" groupBy="country" />;

{
	/* options written as children */
}
<HubSelect name="size" label="Size">
	<HubOption value="s">Small</HubOption>
	<HubOption value="m" disabled>
		Medium
	</HubOption>
</HubSelect>;
```

For a server search pass `typeahead`, a function (or an object with `next`) that receives the term and `null` when the box is emptied, and feed `items` and `loading` yourself.

#### Customization

Every part of the panel can be drawn with a render prop:

```tsx
<HubSelect
	name="assignee"
	label="Assignee"
	items={people}
	bindLabel="name"
	renderLabel={({ item }) => (
		<>
			{item.emoji} {item.name}
		</>
	)}
	renderOption={({ item }) => (
		<>
			<strong>{item.name}</strong>
			<small>{item.role}</small>
		</>
	)}
/>
```

| Prop                   | Draws                                      | Context                                |
| ---------------------- | ------------------------------------------ | -------------------------------------- |
| `renderOption`         | one option in the list                     | `item`, `item$`, `index`, `searchTerm` |
| `renderOptgroup`       | a group header, with `groupBy`             | `item`, `item$`, `index`, `searchTerm` |
| `renderLabel`          | the selected value, single mode            | `item`, `label`, `clear`               |
| `renderMultiLabel`     | all selected values at once, multiple mode | `items`, `clear`                       |
| `renderHeader`         | a fixed block above the list               | `searchTerm`                           |
| `renderFooter`         | a fixed block below the list               | `searchTerm`                           |
| `renderNotFound`       | the "no items found" message               | `searchTerm`                           |
| `renderTypeToSearch`   | the "type to search" hint                  |                                        |
| `renderLoadingText`    | the "loading…" message                     | `searchTerm`                           |
| `renderLoadingSpinner` | the spinner in the control                 |                                        |
| `renderTag`            | the "add term" row, with `addTag`          | `searchTerm`                           |
| `renderClearButton`    | the clear (×) control                      |                                        |

#### Floating label

```tsx
<HubSelect name="country" label="Country" labelType="floating" items={countries} bindLabel="name" bindValue="code" />
```

The label sits inside the control and lifts on focus or when there is a value, like the one of `HubInput` and `HubDatepicker`. A `placeholder` set as well is shown only once the label has lifted. Only the `dropdown` format floats.

The geometry is shared through `--hub-field-floating-inset` (how far the value drops), `--hub-field-floating-travel` (how far the label rises) and `--hub-field-floating-scale`.

#### Addons and attached content

`prepend` / `append` are group addons with **text** (a currency, a unit, a protocol). They are on `HubInput`, `HubSelect`, `HubTextarea`, `HubDatepicker` and `HubTimepicker`.

```tsx
<HubInput name="amount" label="Amount" prepend="€" append=".00" />
<HubTextarea name="notes" label="Notes" append="Markdown" />
```

For an **icon or a button** use `prependContent` / `appendContent`. Both can be combined: the strings come first, so the content is the outermost on its side.

```tsx
<HubInput
	name="query"
	label="Search"
	appendContent={
		<button type="button" aria-label="Run the search" onClick={search}>
			🔍
		</button>
	}
/>
```

The content can also be a **field**. A price and its period are one statement:

```tsx
<HubInput
	name="rate"
	label="Rate"
	prepend="€"
	appendContent={
		<HubSelect name="period" items={periods} bindLabel="name" bindValue="id" clearable={false} placeholder="per" />
	}
/>
```

`HubInput`, `HubSelect`, `HubTextarea`, `HubDatepicker` and `HubTimepicker` close flush, and only when passed directly: wrapped in a `<div>` they are treated like a button. Whatever you pass takes the border, radius and height of the field.

### Datepicker

```tsx
<HubDatepicker name="date" label="Date" />
<HubDatepicker name="range" mode="range" label="Stay" />
```

`mode` says how many points are picked and `granularity` how precise each one is.

```tsx
{
	/* a validity window: each end has its own time */
}
<HubDatepicker name="window" mode="range" granularity="minute" minuteStep={15} />;

{
	/* coarse units get a 12-cell grid instead of the calendar */
}
<HubDatepicker name="billingPeriod" granularity="month" />;
```

| `granularity`                | Panel                 | Value (default `valueFormat`) |
| ---------------------------- | --------------------- | ----------------------------- |
| `year`                       | Decade grid           | `"2026"`                      |
| `month`                      | 12-month grid         | `"2026-09"`                   |
| `day` _(default)_            | Calendar              | `"2026-09-01"`                |
| `hour` / `minute` / `second` | Calendar + time strip | `"2026-09-01T09:30:00+02:00"` |

With `mode="range"` or `"day-time-range"` the value is `{ start, end }`, and a native form sends both under the same name.

#### Jumping to a month or a year

The month and year of the header are a button. It opens a month grid, and the year on that grid opens a year grid paged by decade. Picking a year and then a month brings back the day grid, keeping the focused day when the month has it. Browsing does not change the value, months and years outside `min` and `max` are disabled, and every grid takes the arrow keys, `PageUp` / `PageDown`, `Enter` and `Escape`. The button is named from the labels `chooseMonth` and `chooseYear`:

```tsx
<HubDatepicker name="birthDate" labels={{ chooseMonth: 'Elegir mes', chooseYear: 'Elegir año' }} />
```

A `granularity="month"` picker offers the year grid from its own header; a `year` one is already the top level.

#### Panel width and the month name

The panel is as wide as the day grid: seven cells, six gaps and its padding. Its header has about **102px** left, so the month is **abbreviated by default**.

```tsx
<HubDatepicker name="date" monthFormat="long" />
```

At the default width `long` does not fit for long month names. Widen the panel first. Declare both tokens **globally**, because the calendar renders in an overlay on `document.body`, outside the field:

```css
:root {
	--hub-daterangepicker-cell-size: 2.5rem; /* seven of these */
	--hub-datepicker-grid-gap: 0.25rem; /* six of these */
}
```

**Timezone of the value.** At `day` and coarser it is a calendar date with no zone. From `hour` on it is a full ISO 8601 timestamp with the local wall clock of the reader and the offset of that date: `+02:00` in Madrid in September, `+01:00` in January. Use `new Date(value).toISOString()` if you need UTC.

`min` and `max` honour the time too: a day is disabled only when none of its instants is allowed, so `min="2026-09-01T14:00"` leaves 1 September clickable and the time controls refuse the earlier hours.

Three props control the formats:

```tsx
{
	/* what the value is made of: 'iso' (default) | 'date' | 'timestamp' | (date) => unknown */
}
<HubDatepicker name="due" valueFormat="date" />;

{
	/* what the user reads: Intl options | a pattern | (date) => string */
}
<HubDatepicker name="due" displayFormat="dd/MM/yyyy HH:mm" />;

{
	/* how an incoming value is read; also applies to min and max */
}
<HubDatepicker name="due" parse={parseLegacyDate} />;
```

ISO strings of any width, `Date` instances and epoch milliseconds are detected, so `parse` is only needed for other dialects.

#### Typing and validation

The input is editable by default. `typeable={false}`, or `datepicker={{ typeable: false }}` in `HubFormsProvider`, makes it read-only (`readonly` and `disabled` still win). The text is committed on blur and on Enter:

- It is read the way the field writes it, for every `granularity` and `displayFormat`. Any non-digit separator works, 2-digit years mean 20yy, and impossible dates such as 31/02 are rejected.
- Empty text gives `null`. Text that is not a date gives `null`, stays visible so it can be fixed, and adds the `hubDatepickerParse` error.
- `single`, `range` and `day-time-range` support typing. A range is split on `rangeSeparator` (a hyphen or dash also works) and needs both ends, the end not before the start.
- A `displayFormat` function cannot be inverted, so typed text is read in the order of the locale.

```tsx
<HubDatepicker name="due" label="Due date" min={today} max={deadline} />
```

| Error key               | Payload                    | When                                          |
| :---------------------- | :------------------------- | :-------------------------------------------- |
| `hubDatepickerParse`    | `{ text, format }`         | The typed text is not a date (`format`: hint) |
| `hubDatepickerMin`      | `{ min, actual, minText }` | A date is before `min`                        |
| `hubDatepickerMax`      | `{ max, actual, maxText }` | A date is after `max`                         |
| `hubDatepickerDisabled` | `{ actual }`               | `disabledDates` rejects a date                |

`minText` and `maxText` are the limit written the way the field shows dates. `onErrorsChange` gives you these errors, so your own submit logic can see them. Their messages come from `invalidFeedbackTemplateFn` like the other keys.

### Timepicker

A time of day, as `HH:MM`, on the `<input type="time">` of the browser. It brings the numeric keyboard on a phone and the 12 or 24 hour presentation of the reader, while the value stays `HH:MM`.

```tsx
<HubTimepicker name="opensAt" label="Opens at" />
<HubTimepicker name="closesAt" step={900} min="08:00" max="22:00" />
```

| Prop       | Type               | Default | What it does                                                                  |
| ---------- | ------------------ | ------- | ----------------------------------------------------------------------------- |
| `min`      | `string` (`HH:MM`) |         | Earliest time the field accepts                                               |
| `max`      | `string` (`HH:MM`) |         | Latest time the field accepts                                                 |
| `step`     | `number` (seconds) | `0`     | Granularity. `900` offers quarter hours; under `60` the control shows seconds |
| `readonly` | `boolean`          | `false` | Shows the value without letting it change                                     |

An empty field is `null`, not `''`. `label`, `labelType`, `prepend` / `append` and `prependContent` / `appendContent` behave as on the other fields.

### File input

Drag and drop, paste, limits and previews. The value stays native (a `File`, a `File[]` or `null`), so it goes straight into a `FormData`. With a `name`, the files are part of the native form.

```tsx
<HubFileInput
	name="attachments"
	label="Attachments"
	multiple
	accept="image/*,.pdf"
	maxSize={5 * 1024 * 1024}
	maxFiles={3}
	preview="grid"
	onRejected={notify}
/>
```

`accept`, `maxSize`, `maxFiles` and the rest **filter**: a file that fails never reaches the value and arrives in `onRejected` with its reason. They are checked in code, because the native `accept` only filters the dialog of the system. To mark the _field_ invalid as well, for values set from code, use the validators:

```tsx
<HubFileInput multiple value={files} onValueChange={setFiles} errors={hubMaxFiles(3)({ value: files })} />
```

Uploading is opt-in. Implement the uploader in your application (the library ships no endpoint) and the field shows progress, cancel and retry:

```tsx
import { HubFileUploaderProvider, type HubFileUploader } from 'react-hub-ui-forms';

const uploader: HubFileUploader = {
	async upload(file, { signal }) {
		const body = new FormData();
		body.append('file', file);
		const response = await fetch('/api/files', { method: 'POST', body, signal });
		if (!response.ok) throw new Error(response.statusText);
		return response.json();
	}
};

<HubFileUploaderProvider uploader={uploader}>
	<App />
</HubFileUploaderProvider>;
```

A promise ends the upload with its value as the response. For a progress bar, return an object with `subscribe` that emits `{ status: 'progress', loaded, total }` (`total: null` when unknown), `{ status: 'done', response }` or `{ status: 'error', error }`. Start a new request on each subscription and abort it in `unsubscribe`: that is how cancel and retry work.

The field stays valid while files upload. Check `ref.current.uploading` before you send the form. The response of each upload is kept on its item:

```ts
const uploadedIds = fileInput.current!.files.map((item) => (item.response as { id: string }).id);
```

Customize it with the `--hub-file-input-*` tokens (every icon is a CSS mask), the `hub-file-input-theme(...)` mixin and three props: `renderIcon`, `renderPreview` and `dropzoneNotice`. `renderIcon` applies to the list; the tiles of `grid` and `inline` draw the family icons below.

```tsx
<HubFileInput
	name="attachments"
	multiple
	renderIcon={({ $implicit: item }) => <span>{item.file.type === 'application/pdf' ? 'PDF' : 'FILE'}</span>}
/>
```

#### One row instead of a panel

`appearance="compact"` drops the glyph and the drag text and keeps the browse control and the limits, on a row as tall as the fields beside it. It is for a file that is not what the screen is about, such as a logo among text inputs.

```tsx
<HubFileInput name="logo" label="Logo" accept="image/*" appearance="compact" />
```

The row still takes a drop. A field that has to **show** what it holds gets its height from `preview="inline"`, sized with the `--hub-file-input-inline-*` tokens.

#### Inline preview and stored files

`preview="inline"` puts the file inside the field. One tile fills it: the image when the browser can paint it, otherwise the icon of its family and its name. Hover, keyboard focus or a drag over the tile show a "Replace" pill, and a corner button removes the file. With `multiple` the tiles form a grid that ends in a tile to add more, and `maxFiles` adds a "3 of 5 files" counter; at the limit the add tile goes away.

`currentFile` shows what the record already has:

```tsx
<HubFileInput
	name="logo"
	label="Logo"
	accept="image/*"
	preview="inline"
	currentFile={company.logoUrl}
	onCurrentFileRemoved={markForDeletion}
/>

<HubFileInput
	name="contract"
	label="Signed contract"
	preview="inline"
	currentFile={{ url: '/api/contracts/42/file', name: 'contract.pdf', type: 'application/pdf' }}
/>
```

- A bare URL gives the name from its last segment, when it has an extension, and the type from a `data:` URL. Pass a `HubCurrentFile` when the URL tells neither, and a list with `multiple`.
- A stored file is only shown: the value stays a `File`, a `File[]` or `null`. When it is removed or replaced, `onCurrentFileRemoved` receives it. That is the moment to delete it on the server.
- A click on a tile opens the file: a picked image in a native `<dialog>`, any other file in a new tab. Delete or Backspace on a focused tile removes it.
- `readonly` keeps the files visible and openable but blocks every change. `clearable={false}` stops removal. `imagePreview={false}` draws every file as its icon.

`preview="grid"` draws the same tiles under the dropzone. An avatar takes five tokens:

```css
.avatar-field {
	--hub-file-input-inline-width: 8rem;
	--hub-file-input-inline-aspect-ratio: 1;
	--hub-file-input-tile-radius: 50%;
	--hub-file-input-tile-fit: cover;
	--hub-file-input-tile-padding: 0;
}
```

Each family icon (`pdf`, `document`, `spreadsheet`, `presentation`, `archive`, `audio`, `video`, `code`, `image`, `generic`) is a mask token, and the `data-file-kind` attribute of the tile scopes a colour to one family:

```css
.my-form {
	--hub-file-input-kind-pdf-icon: url('/icons/pdf.svg');
}

.my-form .hub-file-input__tile[data-file-kind='pdf'] {
	--hub-file-input-kind-icon-color: #dc2626;
}
```

The built-in drawings are [Bootstrap Icons](https://icons.getbootstrap.com) 1.13.1, under the MIT License.

#### Your own dropzone

The dropzone has a glyph, an invitation and a browse action, each themeable.

- **Icon medallion**: `--hub-file-input-icon-bg`, `-icon-chip-size` and `-icon-chip-radius`.
- **Browse as a button**: `--hub-file-input-browse-bg`, `-hover-bg`, `-padding-x`, `-padding-y`, `-radius` and a leading glyph (`-browse-icon`, `-browse-icon-display`, `-browse-icon-size`).
- **Two invitation lines**: `dropText` and `dropSubtext` (or the `dropHere` / `dropSubtext` labels), stacked with `--hub-file-input-prompt-direction: column`.
- **A leading notice**: `dropzoneNotice` puts content between the glyph and the invitation.

```tsx
<HubFileInput
	dropText="Drop your documents here"
	dropSubtext="or click to browse"
	buttonLabel="Select files"
	dropzoneNotice={<strong className="missing">{missingCount} documents still missing</strong>}
/>
```

### Drop zone for a container or the whole page

A file field only takes a drop inside its own box. On a list of expenses the gesture is to drop the receipt anywhere. `useHubFileDrop` watches a container, or the whole document with `'window'`.

```tsx
import { useHubFileDrop } from 'react-hub-ui-forms';

export function Expenses() {
	const { props } = useHubFileDrop('window', {
		accept: 'image/*,.pdf',
		maxSize: 2 * 1024 * 1024,
		maxFiles: 4,
		onFilesDropped: attach,
		onRejected: warn
	});

	return <section {...props}>{/* the list */}</section>;
}
```

- It applies `accept`, `maxSize`, `minSize` and `maxFiles` and reports refusals as `HubFileRejection[]`, the shape `HubFileInput` uses.
- The window scope also claims the drag, so the browser does not open a file dropped beside the target and lose the page.
- It raises its own card (`HubFileDropOverlay`), themed with the `--hub-file-drop-*` tokens. `overlay: false` keeps the behaviour and leaves the drawing to you; `dragActive` and the class `hub-file-drop--active` tell you when a drag is over it.
- The card is `aria-hidden`. Keep a file field on the screen as the keyboard route.

`dropDisabled` turns the zone off, and `dropText` / `dropSubtext` change the card.

### Automatic errors at every level

```tsx
import { useState } from 'react';
import { HubFieldset, HubForm, HubInput, hubAreEqual } from 'react-hub-ui-forms';

export function Credentials() {
	const [values, setValues] = useState({ email: '', confirm: '' });
	const mismatch = hubAreEqual('email', 'confirm')({ value: values });

	return (
		<HubForm
			onSubmit={(event) => {
				if (!mismatch && event.currentTarget.checkValidity()) save(values);
			}}
		>
			<HubFieldset legend="Credentials" group={{ errors: mismatch }}>
				<HubInput
					type="email"
					name="email"
					label="Email"
					required
					value={values.email}
					onValueChange={(email) => setValues((now) => ({ ...now, email }))}
				/>
				<HubInput
					type="email"
					name="confirm"
					label="Confirm email"
					required
					value={values.confirm}
					onValueChange={(confirm) => setValues((now) => ({ ...now, confirm }))}
				/>
			</HubFieldset>
			<button type="submit">Create account</button>
		</HubForm>
	);
}
```

On submit each invalid field shows its error, and the fieldset shows the `equal` error.

Inside a container that lays fields out as cells, a message under the control would make the row taller. Such a container provides the `HUB_FIELD_FEEDBACK` context of `react-hub-ui-utils` with `'tooltip'`, and the fields ring themselves in the danger colour and keep the message for a tooltip on hover. The message stays in the page, visually hidden, so screen readers announce it.

#### Taking the reader to the errors

`useHubScrollToError` on the submit button scrolls to the first error on screen and focuses its control; each further press goes to the next one, and after the last it starts again. By default it walks the form of the button.

```tsx
import { useHubScrollToError } from 'react-hub-ui-forms';

export function SaveButton() {
	const { props } = useHubScrollToError();

	return (
		<button type="submit" form="customer" {...props}>
			Save
		</button>
	);
}
```

For another block pass its ref, and more selectors that count as errors: `useHubScrollToError(sheet, { selector: '.my-error' })`. To join the returned props with your own `onClick`, use `hubMergeProps`.

#### Fieldsets

`HubFieldset` renders a `hub-fieldset` element with a `<fieldset>` inside. `as="fieldset"` makes the fieldset the root element, one element less.

```tsx
<HubFieldset as="fieldset" legend="Credentials" group={{ errors }}>
	…
</HubFieldset>
```

#### Legends

A text in `legend` builds a `HubLegend` for you. When the legend needs a required marker, an icon or a badge, pass the element:

```tsx
<HubFieldset
	legend={
		<HubLegend required invalid={Boolean(errors)}>
			Shipping address
		</HubLegend>
	}
>
	…
</HubFieldset>
```

`groupName` joins a fieldset to a group of the form (`group.groups`), and `errorTrigger` (`'touched'` by default, `'submit'` or `'always'`) says when its errors show.

### Validation states (invalid is automatic, valid is opt-in)

The **invalid** state is automatic: a touched, invalid field shows its styling and message. The **valid** state is **opt-in**. Turn it on per field with `showValid`, and optionally add `validFeedback`:

```tsx
<HubInput name="username" label="Username" required showValid validFeedback="Looks good!" />
```

To turn it on for every field, see [Configuration](#-configuration).

### Component reference

#### Props shared by the fields

| Prop                         | Type                                                           | Default     | Description                             |
| ---------------------------- | -------------------------------------------------------------- | ----------- | --------------------------------------- |
| `value` / `defaultValue`     | depends on the field                                           |             | Controlled value, or the initial one    |
| `onValueChange`              | `(value) => void`                                              |             | New value                               |
| `name`                       | `string`                                                       |             | Name in the form                        |
| `label`                      | `string`                                                       |             | Label text                              |
| `labelType`                  | `'floating' \| 'stacked' \| 'horizontal' \| 'visually-hidden'` | `'stacked'` | Where the label goes                    |
| `disabled` / `required`      | `boolean`                                                      | `false`     |                                         |
| `errors`                     | `Record<string, any> \| null`                                  |             | Errors by key                           |
| `invalid`                    | `boolean`                                                      |             | Forces the wrong state                  |
| `touched` / `defaultTouched` | `boolean`                                                      | `false`     | Errors wait for it                      |
| `onTouchedChange`            | `(touched) => void`                                            |             |                                         |
| `formText`                   | `ReactNode`                                                    |             | Help                                    |
| `formTextType`               | `'bottom' \| 'tooltip'`                                        | `'bottom'`  | Where the help goes                     |
| `showValid`                  | `boolean`                                                      | `false`     | Success state                           |
| `validFeedback`              | `string`                                                       |             | Success message                         |
| `invalidFeedbackTemplateFn`  | `(key, value) => string`                                       |             | Messages; HTML from a safe list of tags |
| `renderErrors`               | `Record<key, ({ $implicit, value }) => ReactNode>`             |             | Draws some errors your way              |
| `classlist` / `className`    | `string`                                                       |             | Classes of the root element             |
| `onBlur`                     | `(event) => void`                                              |             |                                         |

The other HTML attributes go to the root element.

#### HubInput

| Prop                                                             | Default                    | Description                                                                                                                              |
| ---------------------------------------------------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `type`                                                           | `'text'`                   | `text`, `number`, `password`, `email`, `tel`, `url`, `color`, `checkbox`, `switch`, `counter` (`file` is deprecated: use `HubFileInput`) |
| `placeholder`, `autocomplete`, `min`, `max`                      |                            |                                                                                                                                          |
| `step`                                                           | `1`                        |                                                                                                                                          |
| `readonly`, `plaintext`                                          | `false`                    |                                                                                                                                          |
| `clearable`                                                      | `false`                    | Clear button                                                                                                                             |
| `indeterminate`, `defaultIndeterminate`, `onIndeterminateChange` |                            | Mixed checkbox                                                                                                                           |
| `mask`, `unmaskValue`                                            | `false` (`unmaskValue`)    | Input mask                                                                                                                               |
| `debounceTime`, `onSearch`, `onEnter`                            | `0`                        | Search and Enter                                                                                                                         |
| `swatches`, `allowCustomColor`, `customColorLabel`               | `allowCustomColor`: `true` | Colour field                                                                                                                             |
| password props                                                   |                            | See [Password fields](#password-fields)                                                                                                  |
| `prefixContent`, `suffixContent`                                 |                            | Inside the field                                                                                                                         |
| `prepend`, `append`, `prependContent`, `appendContent`           |                            | Group addons                                                                                                                             |

#### HubOtpInput

| Prop             | Default     | Description                          |
| ---------------- | ----------- | ------------------------------------ |
| `length`         | `6`         | Cells                                |
| `mode`           | `'numeric'` | `numeric`, `alphanumeric` or `alpha` |
| `secret`         | `false`     | Hides the characters                 |
| `readonly`       | `false`     |                                      |
| `separatorEvery` | `0`         | A separator every so many cells      |
| `separator`      | `'-'`       |                                      |
| `cellLabel`      |             | `(position) => string`               |
| `onCompleted`    |             | The code is complete                 |

The whole code can be pasted into any cell.

#### HubTextarea

`placeholder`, `rows`, `cols`, `maxlength`, `autoresize` (`false`), `counter` (`false`), `readonly`, `plaintext`, and the group addons.

#### HubSlider

| Prop         | Default    | Description                               |
| ------------ | ---------- | ----------------------------------------- |
| `range`      | `false`    | Two thumbs; the value is `[lower, upper]` |
| `min`, `max` | `0`, `100` |                                           |
| `step`       | `1`        |                                           |
| `showValue`  | `true`     | Value bubble over each thumb              |

#### HubSegmented

| Prop           | Default | Description                                     |
| -------------- | ------- | ----------------------------------------------- |
| `options`      | `[]`    | `{ value, label, disabled }`                    |
| `renderOption` |         | `({ $implicit, selected, index }) => ReactNode` |
| `size`         | `'md'`  | `sm`, `md`, `lg`                                |
| `color`        | `''`    | Accent: a semantic name or any CSS colour       |
| `multiple`     | `false` | The value is a list                             |
| `vertical`     | `false` |                                                 |
| `readonly`     | `false` |                                                 |

```tsx
<HubSegmented
	name="view"
	label="View"
	options={[
		{ value: 'list', label: 'List' },
		{ value: 'grid', label: 'Grid' }
	]}
/>
```

#### HubSelect

| Prop                                                  | Default      | Description                                                       |
| ----------------------------------------------------- | ------------ | ----------------------------------------------------------------- |
| `items`, `bindLabel`, `bindValue`, `groupBy`          |              | Without `bindValue` the value is the whole item                   |
| `searchFn`, `compareWith`                             |              | `(term, item)` and `(item, value)`                                |
| `placeholder`, `notFoundText`, `addTagText`           |              |                                                                   |
| `multiple`                                            | `false`      |                                                                   |
| `searchable`, `clearable`, `closeOnSelect`            | `true`       |                                                                   |
| `clearSearchOnAdd`                                    |              |                                                                   |
| `fixedPlaceholder`, `loading`, `readonly`, `autoOpen` | `false`      |                                                                   |
| `initialSearchTerm`                                   |              |                                                                   |
| `appendTo`                                            | `'body'`     | Where the overlay goes; `null` puts it next to the control        |
| `addTag`                                              | `false`      | `true`, or a function that returns the item or a promise          |
| `minTermLength`                                       | `0`          |                                                                   |
| `typeahead`                                           |              | Server search                                                     |
| `format`                                              | `'dropdown'` | `buttons`, `checkbox`, `radio` are deprecated: use `HubSegmented` |
| `vertical`                                            | `false`      | For the deprecated formats                                        |

Events: `onValueChange`, `onChange(items)`, `onFocus`, `onOpen`, `onClose`, `onClear`, `onSearch({ term, items })`, `onAdd`, `onRemove`, `onScroll({ start, end })`, `onScrollToEnd`.

`HubSelectConfigProvider` sets defaults for the selects inside it, such as `placeholder`, `notFoundText`, `typeToSearchText`, `addTagText`, `loadingText`, `clearAllText`, `appendTo`, `bindLabel`, `bindValue` or `openOnEnter`.

#### HubDatepicker

| Prop                                                            | Default    | Description                         |
| --------------------------------------------------------------- | ---------- | ----------------------------------- |
| `mode`                                                          | `'single'` | `single`, `range`, `day-time-range` |
| `granularity`                                                   | `'day'`    | `year` to `second`                  |
| `valueFormat`                                                   | `'iso'`    |                                     |
| `parse`, `displayFormat`, `timeDisplayFormat`, `rangeSeparator` |            |                                     |
| `locale`                                                        | `'en-US'`  |                                     |
| `firstDayOfWeek`, `weekdayFormat`                               |            |                                     |
| `monthFormat`                                                   | `'short'`  |                                     |
| `minuteStep`, `secondStep`, `hourFormat`                        |            |                                     |
| `min`, `max`, `disabledDates`                                   |            |                                     |
| `placeholder`, `labels`                                         |            |                                     |
| `clearable`, `showToday`, `closeOnSelect`                       | `true`     |                                     |
| `typeable`                                                      | `true`     |                                     |
| `readonly`                                                      | `false`    |                                     |

Events: `onValueChange`, `onOpened`, `onClosed`, `onViewChange(date)`, `onCleared`, `onErrorsChange(errors)`.

#### HubFileInput

| Prop                                                               | Default      | Description                      |
| ------------------------------------------------------------------ | ------------ | -------------------------------- |
| `multiple`                                                         | `false`      |                                  |
| `accept`                                                           | `'*'`        |                                  |
| `maxSize`, `minSize`, `maxTotalSize`, `maxFiles`                   |              | Bytes and count                  |
| `dragDrop`, `paste`, `clearable`, `imagePreview`, `autoUpload`     | `true`       |                                  |
| `preview`                                                          | `'list'`     | `none`, `list`, `grid`, `inline` |
| `appearance`                                                       | `'dropzone'` | `dropzone`, `compact`            |
| `currentFile`                                                      |              | Stored files                     |
| `readonly`, `allowDuplicates`                                      | `false`      |                                  |
| `capture`                                                          |              | `user`, `environment`            |
| `buttonLabel`, `dropText`, `dropSubtext`, `hint`, `dropzoneNotice` |              | Texts                            |
| `renderIcon`, `renderPreview`                                      |              | Your drawing                     |

Events: `onValueChange`, `onRejected`, `onFileRemoved`, `onCurrentFileRemoved`, `onUploadStateChange(items)`.

#### Containers

| Component     | Props                                                                                                         |
| ------------- | ------------------------------------------------------------------------------------------------------------- |
| `HubForm`     | `group`, `groupName`, `errorTrigger`, `invalidFeedbackTemplateFn`, `renderErrors` and the `<form>` attributes |
| `HubFieldset` | `as`, `legend`, `classlist` and the group props                                                               |
| `HubLegend`   | `required`, `invalid`                                                                                         |

#### Methods of the `ref`

| Component                 | Methods                                                                                        |
| ------------------------- | ---------------------------------------------------------------------------------------------- |
| every field               | `element`, `show()`, `hide()`, `toggle()`                                                      |
| `HubInput`, `HubTextarea` | `setValue(value)`                                                                              |
| `HubOtpInput`             | `focus()`                                                                                      |
| `HubSlider`               | `setValue()`, `setLower()`, `setUpper()`                                                       |
| `HubSegmented`            | `select(option)`                                                                               |
| `HubSelect`               | `setValue()`, `open()`, `close()`, `focus()`, `search(term)`                                   |
| `HubFileInput`            | `files`, `uploading`, `open()`, `remove(id)`, `clear()`, `upload()`, `cancel(id)`, `retry(id)` |
| `HubForm`                 | the `<form>` element                                                                           |

#### Your own fields

`useHubFieldControl`, `useHubFormControl` and `useHubGroupControl` give a field or a container of yours the same errors and states.

---

## 🛠️ Configuration

Defaults for the whole application:

```tsx
import { HubFormsProvider } from 'react-hub-ui-forms';

<HubFormsProvider
	showValid
	datepicker={{ firstDayOfWeek: 1, displayFormat: { day: '2-digit', month: '2-digit', year: 'numeric' } }}
>
	<App />
</HubFormsProvider>;
```

`showValid` (default `false`) turns on the success state of every field; the invalid state is always automatic, and `showValid` on a field wins.

`feedbackAnimation` sets how messages appear and go. `collapse` (default) opens the room the message needs while it fades in; `fade` and `slide` only soften the text; `none` shows and hides it at once. Your own motion is a pair of classes, added while the message enters and leaves. Every preset stops under `prefers-reduced-motion`, and a tooltip message is never animated. Timing comes from `--hub-form-feedback-motion-duration`, `--hub-form-feedback-motion-easing` and `--hub-form-feedback-slide-distance`.

```tsx
<HubFormsProvider feedbackAnimation="slide">…</HubFormsProvider>
<HubFormsProvider feedbackAnimation={{ enter: 'error-in', leave: 'error-out' }}>…</HubFormsProvider>
```

`color` sets a palette for colour fields without `swatches` of their own, and the names `customColorLabel` (`'Custom color'`) and `pickerLabel` (`'Choose color'`). `fileInput` carries the file labels, among them `removeFile(name)`, `open(name)`, `replace`, `replaceFile(name)`, `close`, `count(count, max)` and `currentFile`.

```tsx
<HubFormsProvider color={{ swatches: HUB_COLOR_PALETTES.tailwind, customColorLabel: 'Other colour' }}>…</HubFormsProvider>
```

---

## 🎨 Styling

Everything is themed through `--hub-*` custom properties. `react-hub-ui-forms/styles.css` is the stylesheet of the fields; the SCSS entry also gives the mixins:

```scss
@use 'react-hub-ui-forms/styles/index' as hub-forms;
```

```css
hub-input,
hub-select {
	--hub-input-border-color: #cbd5e1;
	--hub-select-option-selected-bg: #e0e7ff;
}
```

The fields keep their tag names (`hub-input`, `hub-select`…), so these selectors work.

The success state has four tokens, chained to `--hub-sys-color-success`:

```css
hub-input {
	--hub-form-valid-color: #198754;
	--hub-form-valid-border-color: #198754;
	--hub-form-valid-focus-ring-color: rgba(25, 135, 84, 0.25);
	--hub-form-valid-feedback-color: #198754;
}
```

**Colour field.** `--hub-input-color-size` is the width of the square of the hex field. The grid reads the `--hub-input-swatch-*` tokens, and `--hub-input-swatch-mark-color` forces one colour for every check mark.

**`HubSlider`.** `--hub-slider-track-fill` takes a full `<image>` for the filled part of the track, and `--hub-slider-value-space` is the headroom of the bubble, `0` with `showValue={false}`:

```css
.gradient-slider {
	--hub-slider-track-fill: linear-gradient(to right, #22c55e, #eab308, #ef4444);
}
```

**`HubSelect` inside a modal.** The list renders in the overlay, which uses the top layer of the browser, so a select inside a modal is drawn above the dialog with no z-index to tune. `appendTo` only chooses where the overlay container goes; the position is computed against the viewport.

**Glass.** When `ng-hub-ui-ds` turns its glass layer on (`[data-hub-glass]` or `data-theme="glass"` on an ancestor), the select list and the calendar become translucent, blurred and rimmed. The fields stay opaque for readability.

**Width of the list.** The panel is never narrower than the control and grows to its longest option, up to `--hub-select-dropdown-max-width` (default `24rem`) and never past the screen.

**Filter chips.** A select that filters a list can look like a filter pill. `hub-select-chip-<accent>` takes any of the nine button accents, `primary` by default:

```tsx
<HubSelect
	className="hub-select-chip hub-select-chip-success"
	label="Company"
	labelType="visually-hidden"
	prepend={['Company']}
	items={companies}
	searchable={false}
	placeholder="All"
/>
```

For your own class or colour, use the mixin:

```scss
@use 'react-hub-ui-forms/styles/index' as *;

.filter-chip {
	@include hub-select-chip($accent: var(--hub-sys-color-brand));
}
```

The open list of a chip starts under the name of the filter and is at least as wide as the pill. That comes from `--hub-select-dropdown-anchor`: `control` by default, `group` for the whole field with its addons.

**`HubDatepicker` inside a modal.** `--hub-datepicker-overlay-zindex` (default `calc(var(--hub-sys-zindex-modal, 1055) + 5)`) draws the calendar over the dialog, with its backdrop one layer under, so clicking outside closes it:

```css
:root {
	--hub-datepicker-overlay-zindex: 2000;
}
```

**`HubSegmented`.** `color` tints the selected segment; any `--hub-segmented-*` token can be set, or all at once with the mixin:

```scss
@use 'react-hub-ui-forms/styles/index' as *;

.brand-toggle {
	@include hub-segmented-theme($selected-bg: gold, $selected-color: #111, $radius: 999px);
}
```

With one selection the pill slides between options (`--hub-segmented-indicator-transition`, default `0.2s ease`, off under `prefers-reduced-motion`). Options that do not fit break into rows; `--hub-segmented-wrap: nowrap` keeps one line. `readonly` keeps the value at full strength and the options focusable; `disabled` fades only the options that are not selected (`--hub-segmented-disabled-selected-bg`, `--hub-segmented-disabled-selected-color`).

---

## ♿ Accessibility

- Labels are tied to their control; required fields are marked. The colour grid is a radio group, so it is named with `aria-labelledby`.
- **`labelType="visually-hidden"` names a control with no room for a visible label**, such as a toolbar search or a grid cell. The label is rendered and bound to the control, only clipped out of sight. `HubOtpInput` and `HubSegmented` render a group, so they put the text on the group as `aria-label`.

    ```tsx
    <HubInput name="q" label="Search orders" labelType="visually-hidden" placeholder="Search" />
    ```

- `required` is reflected as `aria-required`, on the search input of the select, the segmented `radiogroup` and each OTP cell too.
- Errors are rendered in a `role="alert"` region tied to the field.
- The select has combobox and listbox semantics; the datepicker is navigable with the keyboard.

---

## 📊 Changelog

See [CHANGELOG.md](./CHANGELOG.md) and [BREAKING_CHANGES.md](./BREAKING_CHANGES.md).

---

## 🙏 Credits

`HubSelect` is a maintained **fork of [ng-select](https://github.com/ng-select/ng-select)** by the ng-select contributors, re-themed with `--hub-*` tokens. It was taken from upstream **`v24.2.1`** and, since 2026-11-24, is maintained as its own code with no automatic sync (fork point in [`UPSTREAM`](https://github.com/hub-env/hub-ui/blob/main/projects/forms/src/lib/select/UPSTREAM), earlier deviations in [`PATCHES.md`](https://github.com/hub-env/hub-ui/blob/main/projects/forms/src/lib/select/PATCHES.md)). ng-select is distributed under the [MIT License](https://github.com/ng-select/ng-select/blob/master/LICENSE.md), and the original copyright notices are kept in the engine files.

The datepicker, inputs and validation layer are original to Hub UI.

---

## 💼 Commercial support

These libraries are maintained by [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), a freelance frontend architect working with teams that build and maintain React and Angular applications.

If your team depends on Hub-UI and needs more than an issue thread can solve, that is my day job: architecture audits, design systems, framework migrations and team mentoring. For projects that also need design and a full team, I run them through [Frog Hub](https://froghub.es), my development studio.

Have a look at [the services](https://www.carlosmorcillo.com/en/services/) or [tell me about your project](https://www.carlosmorcillo.com/en/contact/).

## 📄 License

MIT © [Carlos Morcillo Fernández](https://www.carlosmorcillo.com)
