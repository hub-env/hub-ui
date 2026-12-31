# react-hub-ui-paginable

**English** | [Español](./README.es.md)

## Documentation and Live Examples

This package is part of [Hub UI](https://hubui.dev/en/?framework=react), a collection of component libraries.

- Documentation: https://hubui.dev/en/paginable/overview/?framework=react
- Live examples: https://hubui.dev/en/paginable/examples/?framework=react
- Hub UI: https://hubui.dev/en/?framework=react
- Hub UI on GitHub (issues, roadmap and contributing): https://github.com/hub-env/hub-ui

## 🧩 Library Family `react-hub-ui`

This library is part of the **Hub UI** ecosystem:

- [react-hub-ui-action-sheet](https://www.npmjs.com/package/react-hub-ui-action-sheet)
- [react-hub-ui-avatar](https://www.npmjs.com/package/react-hub-ui-avatar)
- [react-hub-ui-badges](https://www.npmjs.com/package/react-hub-ui-badges)
- [react-hub-ui-board](https://www.npmjs.com/package/react-hub-ui-board)
- [react-hub-ui-breadcrumbs](https://www.npmjs.com/package/react-hub-ui-breadcrumbs)
- [react-hub-ui-buttons](https://www.npmjs.com/package/react-hub-ui-buttons)
- [react-hub-ui-calendar](https://www.npmjs.com/package/react-hub-ui-calendar)
- [ng-hub-ui-ds](https://www.npmjs.com/package/ng-hub-ui-ds)
- [react-hub-ui-forms](https://www.npmjs.com/package/react-hub-ui-forms)
- [react-hub-ui-history](https://www.npmjs.com/package/react-hub-ui-history)
- [react-hub-ui-milestones](https://www.npmjs.com/package/react-hub-ui-milestones)
- [react-hub-ui-modal](https://www.npmjs.com/package/react-hub-ui-modal)
- [react-hub-ui-nav](https://www.npmjs.com/package/react-hub-ui-nav)
- [react-hub-ui-paginable](https://www.npmjs.com/package/react-hub-ui-paginable) ← You are here
- [react-hub-ui-panels](https://www.npmjs.com/package/react-hub-ui-panels)
- [react-hub-ui-portal](https://www.npmjs.com/package/react-hub-ui-portal)
- [react-hub-ui-skeleton](https://www.npmjs.com/package/react-hub-ui-skeleton)
- [react-hub-ui-sortable](https://www.npmjs.com/package/react-hub-ui-sortable)
- [react-hub-ui-spreadsheet](https://www.npmjs.com/package/react-hub-ui-spreadsheet)
- [react-hub-ui-stepper](https://www.npmjs.com/package/react-hub-ui-stepper)
- [react-hub-ui-utils](https://www.npmjs.com/package/react-hub-ui-utils)

---

## 📋 Table of Contents

- [🚀 Quick Start](#-quick-start)
- [✨ Inspiration](#-inspiration)
- [📦 Description](#-description)
- [🎯 Features](#-features)
- [🏗️ Component Architecture](#️-component-architecture)
- [🚀 Installation](#-installation)
- [⚙️ Usage](#️-usage)
- [🏗️ Table Headers Configuration](#️-table-headers-configuration-paginabletableheader)
- [🔧 Resizable Columns](#-resizable-columns)
- [📱 Layouts](#-layouts)
- [🎪 Additional Components](#-additional-components)
- [🪄 API Reference](#-api-reference)
- [🎠 Templates](#-templates)
- [🧩 Styling](#-styling)
- [⚡ Performance Tips](#-performance-tips)
- [🔧 Troubleshooting](#-troubleshooting)
- [♿ Accessibility](#-accessibility)
- [🧪 Testing Guide](#-testing-guide)
- [📚 Migration Guide](#-migration-guide)
- [❓ FAQ](#-faq)
- [🔍 Custom filters](#-custom-filters-renderfilter)
- [🧠 Pagination and Data Handling](#-pagination-and-data-handling)
- [🧬 Interface PaginationState](#-interface-paginationstatet)
- [🌍 Internationalization](#-internationalization-and-translation-management)
- [📊 Changelog](#-changelog)
- [🤝 Contribution](#-contribution)
- [☕ Support](#-support)
- [🏆 Contributors](#-contributors)
- [📄 License](#-license)

---

## 🚀 Quick Start

### 1. Install

```bash
npm install react-hub-ui-paginable react-hub-ui-utils
```

### 2. Import

```tsx
import { HubPaginableProvider, HubTable } from 'react-hub-ui-paginable';
import 'react-hub-ui-paginable/styles.css';
```

### 3. Use

`HubPaginableProvider` brings the built-in texts and the application defaults.

```tsx
<HubPaginableProvider>
	<HubTable
		headers={[
			{ property: 'name', title: 'Name' },
			{ property: 'email', title: 'Email' }
		]}
		data={[{ name: 'John', email: 'john@example.com' }]}
	/>
</HubPaginableProvider>
```

### 4. Advanced Features

```tsx
const [searchTerm, setSearchTerm] = useState('');
const [page, setPage] = useState<number | null>(1);

<HubTable
	headers={headers}
	data={data}
	selectable
	multiple
	searchTerm={searchTerm}
	onSearchTermChange={setSearchTerm}
	page={page}
	onPageChange={setPage}
/>;
```

---

## Form-controls synergy (optional, agnostic)

The table draws its search box and its rows-per-page selector as native controls. There is no dependency on a forms
library. Give it the adapter of `react-hub-ui-forms` and they become `HubInput` and `HubSelect`, with no other change:

```tsx
import { HubPaginableFormControlsProvider } from 'react-hub-ui-paginable';
import { hubFormControlAdapter } from 'react-hub-ui-forms';

<HubPaginableFormControlsProvider adapter={hubFormControlAdapter}>
	<App />
</HubPaginableFormControlsProvider>;
```

Put the provider around one table to limit it to that table, and take it away to go back to the native controls. The
adapter travels in the `HUB_PAGINABLE_FORM_CONTROLS` context. `useHubPaginableControl` draws one control of your own
through the adapter in force.

## Row-actions synergy (optional, agnostic)

The table draws the buttons and menus of a row itself. That built-in menu places its panel by hand, so it does not turn
round when it does not fit. The adapter of `react-hub-ui-buttons` draws them with its own components, which place the
menu, close it on an outside click or Escape and follow the scroll:

```tsx
import { HubPaginableActionsProvider } from 'react-hub-ui-paginable';
import { hubActionsAdapter } from 'react-hub-ui-buttons';

<HubPaginableActionsProvider adapter={hubActionsAdapter}>
	<App />
</HubPaginableActionsProvider>;
```

The declaration of the actions does not change: `variant`, `color`, `icon`, `hidden`, `disabled` and `tooltip` stay the
API. The adapter receives them resolved for the row: hidden ones are left out, the conditions are booleans and the texts
that arrive later are plain. Put the provider around one table to limit it to that table; the adapter travels in the
`HUB_PAGINABLE_ACTIONS` context.

On a narrow table the adapter is also asked to fold the actions of a row behind one trigger (`collapsed` in the
description, named by `moreLabel`), and the batch actions behind another one. Switch it on with `actionsMenu`, off by
default and with the same values as `list`, measured on the table's own box. A row with a single action keeps it in
view.

`useHubPaginableActions` draws a list of actions through the adapter. Without an adapter the table keeps its built-in
markup.

---

## ✨ Inspiration

The library covers lists, tables and pagination that can be configured and drawn your way, with accessibility built in.

## 📦 Description

`react-hub-ui-paginable` has three main components:

- **`HubTable`**: data table with pagination, filtering, sorting and selection.
- **`HubPaginableList`**: hierarchical list with foldable items, selection, drag and drop and custom content.
- **`HubPaginator`**: pagination controls on their own.
- **Others**: `HubPaginableIcon`, `HubDropdown`, `HubPaginableTableDropdown`, `HubPaginableTableRangeInput` and the
  menu filters of the table.

---

## 🎯 Features

### Core Features

- **📊 Flexible data input**: a plain array, a `PaginationState` or a `resource`.
- **🔍 Filtering**: column filters of type text, dropdown, boolean, date range and number range.
- **📋 Sorting**: ascending and descending, with indicators.
- **☑️ Selection**: one or several rows, batch actions, controlled or uncontrolled.
- **📈 Expandable rows** with your own content.
- **📄 Pagination**: in the browser for a plain array, or on the server with `totalItems` or a `PaginationState`.
- **🎨 Render props** for headers, cells, filters and the empty, loading and error states.
- **📱 Responsive** list and grid layouts.
- **♿ Accessibility**: ARIA labels and keyboard support.
- **🌍 Internationalization** with translations included.

### Advanced Features

- **📌 Sticky columns** at the start or the end.
- **🎭 Column visibility** by value, function, promise or stream.
- **🔘 Row actions** with menus and conditions.
- **🔍 Menu filters** with several rules joined by AND or OR, null checks and match modes.
- **📋 Hierarchical lists** with foldable nodes.
- **↔️ Bottom bar tokens** to order the paginator, the settings and the info.

## 🏗️ Component Architecture

### Library Structure

```
react-hub-ui-paginable
├── HubTable, HubPaginableList, HubPaginator
├── HubPaginableIcon, HubDropdown, HubPaginableTableDropdown, HubPaginableTableRangeInput
├── HubPaginableProvider, HubPaginableActionsProvider, HubPaginableFormControlsProvider, HubTableTooltipProvider
└── useHubPaginableActions, useHubPaginableControl, useHubResizable, useHubTableTooltip
```

### Component Relationships

`HubTable` draws the header row (sorting, menu filters, resize handles), the filter row, the records (with `renderRow`,
`renderCell` and `renderExpandingRow`), the state content and the `HubPaginator`.

### Data Flow Architecture

Search, filters, order and page are props. Each one can be controlled (`page` with `onPageChange`) or left to the
component (`defaultPage`). With a plain array the table searches, filters, sorts and slices in memory.

## 🚀 Installation

```bash
npm install react-hub-ui-paginable react-hub-ui-utils
```

`ng-hub-ui-ds` is an optional peer with the design tokens.

## ⚙️ Usage

### Basic Table Setup

```tsx
import { useState } from 'react';
import { HubTable, type PaginableTableHeader, type PaginableTableOrdination } from 'react-hub-ui-paginable';

const headers: PaginableTableHeader[] = [
	{ property: 'name', title: 'User Name', sortable: true, filter: { type: 'text', placeholder: 'Search by name...' } },
	{ property: 'email', title: 'Email', align: 'center' },
	{ property: 'status', title: 'Status', filter: { type: 'dropdown', options: ['Active', 'Inactive'] } }
];

export function Users({ users, total }: { users: User[]; total: number }) {
	const [page, setPage] = useState<number | null>(1);
	const [filters, setFilters] = useState<Record<string, {}> | null>({});
	const [ordination, setOrdination] = useState<PaginableTableOrdination>();

	return (
		<HubTable<User>
			headers={headers}
			data={users}
			page={page}
			onPageChange={setPage}
			totalItems={total}
			selectable
			multiple
			filters={filters}
			onFiltersChange={setFilters}
			ordination={ordination}
			onOrdinationChange={setOrdination}
			debounce={300}
		/>
	);
}
```

### List Component Usage

```tsx
<HubPaginableList
	items={items}
	selectable
	bindLabel="name"
	bindChildren="children"
	options={{ collapsed: false, searchable: true }}
	clickFn={onItemClick}
	renderItem={({ data, depth }) => <span style={{ marginLeft: depth * 20 }}>{data.name}</span>}
/>
```

### List Component as Cards

```tsx
<HubPaginableList
	items={products}
	bindLabel="name"
	bindChildren="children"
	options={{ display: 'cards', searchable: true, collapsed: true }}
/>
```

### Standalone Paginator

```tsx
<HubPaginator page={page} onPageChange={setPage} numberOfPages={totalPages} />
```

## 🏗️ Table Headers Configuration (`PaginableTableHeader`)

`headers` takes property names or `PaginableTableHeader` objects.

### Basic Header Configuration

```ts
const headers: PaginableTableHeader[] = [
	{ property: 'name', title: 'User Name', sortable: true },
	{ property: 'email', title: 'Email Address', align: 'center', wrapping: 'nowrap' },
	{ property: 'status', title: 'Status', align: 'end' }
];
```

### Header Properties Reference

| Property               | Type                                                     | Description                                      | Default    | Example                                                             |
| ---------------------- | -------------------------------------------------------- | ------------------------------------------------ | ---------- | ------------------------------------------------------------------- |
| `property`             | `string`                                                 | **Required.** Data property shown in the column. |            | `'name'`, `'user.email'`                                            |
| `title`                | `string`, promise or stream                              | Column title.                                    | `property` | `'User Name'`                                                       |
| `icon`                 | `string \| Icon`                                         | Icon of the header.                              |            | `{ type: 'material', value: 'person' }`                             |
| `align`                | `'start' \| 'end' \| 'center'`                           | Text alignment.                                  | `'start'`  | `'center'`                                                          |
| `sortable`             | `boolean`                                                | Sorting by this column.                          | `false`    | `true`                                                              |
| `wrapping`             | `'wrap' \| 'nowrap'`                                     | Text wrapping.                                   | `'wrap'`   | `'nowrap'` for identifiers                                          |
| `sticky`               | `'start' \| 'end'`                                       | Column pinned while the table scrolls sideways.  |            | `'end'` for actions                                                 |
| `buttons`              | `Array<PaginableActionButton \| PaginableTableDropdown>` | Row actions.                                     |            | See [Action Buttons](#action-buttons)                               |
| `filter`               | `InputFilter \| DropdownFilter \| BooleanFilter`         | Column filter.                                   |            | See [Column Filters](#column-filters)                               |
| `onlyButtons`          | `boolean`                                                | Layout for a column with buttons only.           | `false`    | `true` for actions                                                  |
| `hidden`               | `boolean \| function`                                    | Column visibility.                               | `false`    | See [Column Visibility](#column-visibility-control-hidden-property) |
| `width`                | `number \| string`                                       | Pixels or any CSS length.                        |            | `220`, `'30%'`                                                      |
| `minWidth`, `maxWidth` | `number`                                                 | Bounds of a resize, in pixels.                   | `48`, none | `120`                                                               |
| `resizable`            | `boolean`                                                | Overrides `resizableColumns` for this column.    |            | `false`                                                             |

### Column Visibility Control (`hidden` Property)

#### 1. Static Boolean Visibility

```ts
{ property: 'notes', title: 'Internal Notes', hidden: true }
```

#### 2. Dynamic Function-Based Visibility

A function that answers with a boolean covers roles, screen sizes and any other condition:

```ts
const headers: PaginableTableHeader[] = [
	{ property: 'name', title: 'Name' },
	{ property: 'salary', title: 'Salary', hidden: () => role !== 'admin' },
	{ property: 'phone', title: 'Phone', hidden: () => window.innerWidth < 768 }
];
```

#### 3. Asynchronous Promise-Based Visibility

```ts
{ property: 'secret', hidden: () => permissions.check('view.secret').then((ok) => !ok) }
```

A column that answers with a promise or a stream stays on screen until it says otherwise. The function is asked once
for each definition, so build the definition again to ask again.

#### 4. Reactive Stream-Based Visibility

```ts
{ property: 'live', hidden: () => showLive$ }
```

Anything with `subscribe` works.

#### 5. Complex Visibility Logic

```ts
{ property: 'description', hidden: () => isMobile || isLoading || !preferences.optionalColumns }
```

#### Usage Example

```tsx
const headers = useMemo<PaginableTableHeader[]>(
	() => [
		{ property: 'name', title: 'Name' },
		{ property: 'email', title: 'Email', hidden: !showAdvanced }
	],
	[showAdvanced]
);

<button type="button" onClick={() => setShowAdvanced(!showAdvanced)}>Toggle columns</button>
<HubTable headers={headers} data={users} />;
```

### Dynamic Column Management

```tsx
const headers = useMemo(
	() =>
		available
			.filter((column) => column.required || selected.has(column.key))
			.map((column) => ({ property: column.key, title: column.label })),
	[selected]
);
```

### Best Practices for Column Visibility

1. Memoize `headers`.
2. Give people a control to choose columns.
3. Save the preference if it should survive a reload.
4. Hide the columns that are not essential on small screens.
5. Use `hidden` for permission-based visibility, and keep the real check on the server.

## 🔧 Resizable Columns

`resizableColumns` (or `defaults.resizableColumns` in the provider) gives every data column a handle at its end.
Button-only columns and the selection column have none; `resizable` on a header opts out or in.

```tsx
const [headers, setHeaders] = useState<Array<PaginableTableHeader | string>>(initial);

<HubTable headers={headers} onHeadersChange={setHeaders} data={rows} resizableColumns onColumnResize={save} />;
```

```ts
const initial: PaginableTableHeader[] = [
	{ property: 'name', title: 'Name', width: 220, minWidth: 120, maxWidth: 400 },
	{ property: 'email', title: 'Email', width: '30%' },
	{ property: 'role', title: 'Role' } // takes what is left
];
```

- **Widths live on the column definition.** A finished resize writes the pixel width into the headers. With `headers`
  controlled it only stays when `onHeadersChange` writes it back; use `defaultHeaders` to leave it to the table.
  `onColumnResize` fires once per finished gesture and once per keyboard step, never while dragging.
- **Changing a width** is giving the header a new `width` in a new array.
- **Keyboard:** the handle is a focusable `role="separator"`. Left and Right move it 10 px (Shift: 50 px), Home and End
  go to `minWidth` and `maxWidth`. In RTL the arrows are mirrored.
- Any width on any column switches the table to `table-layout: fixed`.

`useHubResizable` adds a drag handle to a header cell of your own.

## 📱 Layouts

A table draws its records as a **table**, a **list** of cards or a **grid** of cards. `list`, `grid` and `actionsMenu`
decide when, measured against **the table's own box**.

| Value                               | Meaning                                                                                |
| ----------------------------------- | -------------------------------------------------------------------------------------- |
| `false` (default)                   | Never.                                                                                 |
| `true`                              | Always, also on the server.                                                            |
| `'sm'` `'md'` `'lg'` `'xl'` `'xxl'` | While the table is narrower than 576, 768, 992, 1200 or 1400 px.                       |
| A CSS length (`'36rem'`)            | While the table is narrower. An invalid value stays off and warns once in development. |

```tsx
<HubTable headers={headers} data={rows} grid="lg" list="sm" />
```

- **Which layout wins.** The narrowest active trigger wins and a tie goes to the list.
- **Automatic cards.** Each column is stacked as `title: value`. Row actions and the selection box stay.
- **One row of controls above the cards**: search, your `toolbar`, a button that unfolds the column filters, and a sort
  select. Select-all and the batch actions go under it.
- <a id="layouts-toolbar"></a>**Your own buttons.** `toolbar` is a node drawn only in cards.

    ```tsx
    <HubTable
    	list="sm"
    	toolbar={
    		<button type="button" onClick={openFilters}>
    			Filters
    		</button>
    	}
    />
    ```

- **Your own card.** `renderCard` replaces the per-column lines. Selection, actions and row click stay the table's.

    ```tsx
    <HubTable grid="lg" list="sm" renderCard={({ data }) => <strong>{data.name}</strong>} />
    ```

- A `ResizeObserver` measures the width and the table sets `hub-table--cards`, `hub-table--list` and `hub-table--grid`.
- **Accessibility:** the markup stays a table, with explicit ARIA roles while cards are on.
- An empty value is drawn as a dash. A `0`, a `false` or an icon count as values.
- **Not converted:** rows drawn with `renderRow` are your markup.
- **Styling:** the cards read the `--hub-table-list-*` tokens and the grid adds `--hub-table-grid-min-width` and
  `--hub-table-grid-gap`.

## 🎪 Additional Components

### Icon Component (`HubPaginableIcon`)

Draws the `Icon` descriptor of the table configuration: a class string, or `{ type, value, variant }` for FontAwesome,
Material and Bootstrap icons.

```tsx
<HubPaginableIcon config={{ type: 'font-awesome', value: 'user' }} />
<HubPaginableIcon config={{ type: 'material', value: 'person', variant: 'outlined' }} />
<HubPaginableIcon config={{ type: 'bootstrap', value: 'person-fill' }} />
```

### Row Menus (`PaginableTableDropdown`)

A row menu is configuration: it is declared in `header.buttons` or in `batchActions` and the table draws it.

```ts
{
	property: 'actions',
	buttons: [{ title: 'More', buttons: [{ title: 'Archive', handler: archive }] }]
}
```

The shape it takes is this one:

```ts
interface PaginableTableDropdown {
	title?: string | Promise<string> | HubSubscribable<string>;
	tooltip?: string | Promise<string> | HubSubscribable<string>;
	icon?: string;
	color?: string;
	buttons: ReadonlyArray<PaginableActionButton>;
	position?: 'left' | 'right' | 'start' | 'end' | null;
	fill?: 'clear' | 'outline' | null;
	hidden?: boolean | ((row: TableRow) => boolean); // the menu does not exist for this row
	disabled?: boolean | ((row: TableRow) => boolean); // it exists and cannot be opened now
}
```

`HubPaginableTableDropdown` draws one on its own. With an actions adapter the table draws its menus with the dropdown of
that library instead.

`HubDropdown` is a button that opens a menu on top of the page. When the button shows only an icon, name it with
`toggleLabel`:

```tsx
<HubDropdown
	toggleLabel="Filter by city"
	button={<HubPaginableIcon config="fa-solid fa-filter" />}
	content={cities.map((city) => (
		<li key={city}>
			<button type="button" onClick={() => choose(city)}>
				{city}
			</button>
		</li>
	))}
/>
```

#### Appearance (`variant` / `color`)

`variant` is `'default'`, `'solid'`, `'soft'`, `'outline'` or `'ghost'`. `color` is a semantic role (`primary`,
`secondary`, `success`, `warning`, `danger`, `info`, `neutral`) or any other string. The tints ship with the table and
match those of `HubButton`, so both read the same side by side:

```ts
buttons: [
	{ icon: 'icon--ph--eye', tooltip: 'View', handler: view },
	{ icon: 'icon--ph--pencil', variant: 'soft', color: 'primary', handler: edit },
	{ icon: 'icon--ph--trash', variant: 'soft', color: 'danger', handler: remove },
	{ icon: 'icon--ph--dots-three-vertical', variant: 'ghost', handler: more }
];
```

`default` takes no colour: it is the plain bordered button. A variant that names no colour is `neutral`.

### Range Input Component (`HubPaginableTableRangeInput`)

Two fields for a number or date range. `label` goes before «From» and «To» in the accessible name of each field; the
table passes the title of the column.

```tsx
<HubPaginableTableRangeInput type="number" label="Price" value={range} onValueChange={setRange} />
```

### Menu Filters (automatic in `mode: 'menu'`)

A column with `filter.mode: 'menu'` gets a button in its header that opens a panel with rules. There is no component to
draw: the table builds the panel from the column and from `filters`.

```tsx
import { HubTable, MenuFilterOperators, StringMatchModes, type PaginableTableHeader } from 'react-hub-ui-paginable';

const headers: PaginableTableHeader[] = [{ property: 'name', title: 'Name', filter: { type: 'text', mode: 'menu' } }];

<HubTable
	headers={headers}
	data={users}
	defaultFilters={{
		name: {
			operator: MenuFilterOperators.And,
			rules: [{ value: 'john', matchMode: StringMatchModes.Contains }]
		}
	}}
/>;
```

`NullMatchModes.IsNull` and `NullMatchModes.IsNotNull` need no value.

### Action Buttons

```tsx
const headers: PaginableTableHeader[] = [
	{
		property: 'actions',
		title: 'Actions',
		onlyButtons: true,
		sticky: 'end',
		buttons: [
			{
				icon: 'fa-edit',
				title: 'Edit',
				color: 'primary',
				handler: (row: TableRowEvent<User>) => editUser(row.data),
				hidden: (row) => !row.data.canEdit,
				disabled: (row) => row.data.status === 'cancelled',
				tooltip: 'A cancelled record cannot be edited'
			},
			{
				title: 'More actions',
				buttons: [
					{ label: 'Archive', handler: (row: TableRowEvent<User>) => archiveUser(row.data) },
					{ label: 'Delete', handler: (row: TableRowEvent<User>) => deleteUser(row.data) }
				]
			}
		]
	}
];
```

| Field              | Type                                         | What it does                                                                                            |
| ------------------ | -------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `title`, `label`   | text, promise or stream                      | Text of the button. `label` wins over `title`.                                                          |
| `tooltip`          | text, promise or stream                      | Text on hover, and the accessible name of a button with an icon only.                                   |
| `icon`             | `string \| Icon`                             | Icon of the button.                                                                                     |
| `handler`          | `(event: TableRowEvent<T>) => void`          | Runs on click. A batch action receives the list of selected records.                                    |
| `hidden`           | `boolean \| (row) => boolean`                | The action does not exist for this row.                                                                 |
| `disabled`         | `boolean \| (row) => boolean`                | It exists and cannot be used now. Row actions only: a batch action is refused when nothing is selected. |
| `variant`, `color` | see [Appearance](#appearance-variant--color) | Looks.                                                                                                  |
| `classlist`        | `string \| string[]`                         | Classes of your own.                                                                                    |
| `holdToConfirm`    | `boolean`                                    | Press and hold before the handler runs. It needs an actions adapter that supports it.                   |
| `holdLabel`        | text, promise or stream                      | Instruction announced with a button of that kind.                                                       |

#### Action Buttons with Reactive Translations

Build the columns with the texts of your translation library and they follow the language:

```tsx
const { translate } = useHubTranslation();

const headers = useMemo<PaginableTableHeader[]>(
	() => [
		{
			property: 'actions',
			title: translate('TABLE.ACTIONS'),
			onlyButtons: true,
			buttons: [
				{
					icon: 'fa-edit',
					label: translate('BUTTONS.EDIT'),
					tooltip: translate('TOOLTIPS.EDIT'),
					handler: (row: TableRowEvent<User>) => edit(row.data)
				}
			]
		}
	],
	[translate]
);
```

`title`, `label`, `tooltip` and `holdLabel` also accept a promise or anything with `subscribe`, for the texts that
arrive later.

`HubTableTooltipProvider` sets who draws the labels of the row controls, and `useHubTableTooltip` gives one of them to a
control of your own. Without a provider they are native `title` attributes.

```tsx
import { HubTableTooltipProvider } from 'react-hub-ui-paginable';
import { hubTooltipAdapter } from 'react-hub-ui-utils';

<HubTableTooltipProvider adapter={hubTooltipAdapter}>
	<App />
</HubTableTooltipProvider>;
```

### Column Filters

#### Text Filter

```ts
{
	property: 'name',
	title: 'Name',
	filter: {
		type: 'text',
		mode: 'row',
		placeholder: 'Search by name...'
	}
}
```

#### Dropdown Filter

```ts
{
	property: 'category',
	title: 'Category',
	filter: {
		type: 'dropdown',
		mode: 'menu',
		options: categories,
		bindLabel: 'name',
		bindValue: 'id',
		placeholder: 'Select a category...'
	}
}
```

`options` is an array, a promise or a stream, of plain values or of records. With records, `bindLabel` and `bindValue`
say which properties are the text and the value.

#### Boolean Filter

```ts
{
	property: 'verified',
	title: 'Verified',
	filter: {
		type: 'boolean',
		mode: 'row',
		trueLabel: 'Verified',
		falseLabel: 'Not verified'
	}
}
```

#### Date Range Filter

```ts
{
	property: 'createdAt',
	title: 'Created',
	filter: {
		type: 'date-range',
		mode: 'menu'
	}
}
```

#### Number Range Filter

```ts
{
	property: 'price',
	title: 'Price',
	filter: {
		type: 'number-range',
		mode: 'row'
	}
}
```

### Filter Modes

- **`row`** (default): the field is drawn under the header, in a row of its own.
- **`menu`**: the field is drawn in a panel that a button of the header opens.

`key` renames the entry of the column in `filters`.

### Menu Filter Value Shape

With `mode: 'menu'`, `filters` holds a `MenuFilterValue`: an operator and its rules. With `mode: 'row'` it holds the
plain value of the field (text, number, boolean or date).

```ts
interface MenuFilterValue {
	operator: MenuFilterOperators; // 'and' | 'or'
	rules: Array<{ value: string | null; matchMode: MatchModes }>;
}

const filters = {
	name: {
		operator: MenuFilterOperators.And,
		rules: [{ value: 'john', matchMode: StringMatchModes.Contains }]
	}
};
```

The operators and match modes are exported as `MenuFilterOperators`, `StringMatchModes`, `NumberMatchModes`,
`DateMatchModes`, `BooleanMatchModes` and `NullMatchModes`.

### Available Filter Types

| Type           | Description              | Controls                              |
| -------------- | ------------------------ | ------------------------------------- |
| `text`         | Text search              | One text field                        |
| `number`       | Number                   | One number field                      |
| `number-range` | Range of numbers         | Two number fields, lowest and highest |
| `date`         | One date                 | Date field                            |
| `date-range`   | Range of dates           | Two date fields, from and to          |
| `boolean`      | True or false            | Selector with your own labels         |
| `dropdown`     | One of a list of options | Selector                              |

`MenuFilterInputType` lists them.

## 🪄 API Reference

### Table Component (`HubTable`)

#### Props

Controlled values have a `default…` twin for the uncontrolled use.

| Prop                                                       | Type                                                         | Default             | Description                                                                                                                                                                                    |
| ---------------------------------------------------------- | ------------------------------------------------------------ | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `headers` / `defaultHeaders`                               | `Array<PaginableTableHeader \| string>`                      | `[]`                | Columns, as names or definitions.                                                                                                                                                              |
| `data`                                                     | `T[] \| PaginationState`                                     |                     | The records. A plain array is paged in the browser; a `PaginationState` is one page from the server.                                                                                           |
| `resource`                                                 | `HubPaginableResource<T>`                                    | `null`              | A request whole, as `{ value(), isLoading(), error() }`: it feeds the rows, the loading state and the error state. It wins over `data`, and turning the page never asks for it again.          |
| `id`                                                       | `string`                                                     | generated           | Identifier of the table, which its rows-per-page controls are named after.                                                                                                                     |
| `page` / `defaultPage`                                     | `number \| null`                                             | `null`              | Page shown, from 1. In the browser it starts at `1` by itself.                                                                                                                                 |
| `perPage` / `defaultPerPage`                               | `number \| null`                                             | `10`                | Rows per page.                                                                                                                                                                                 |
| `perPageOptions`                                           | `number[]`                                                   | `[10, 20, 50, 100]` | Sizes the person can choose.                                                                                                                                                                   |
| `totalItems` / `defaultTotalItems`                         | `number \| null`                                             | `null`              | Total of records in every page. Setting it means `data` is one page and is drawn as it is.                                                                                                     |
| `paginate`                                                 | `boolean`                                                    | `true`              | Draws the pagination bar. With a plain array and no `totalItems`, the table also searches, filters, sorts and pages it. `false` draws the whole array.                                         |
| `paginationPosition`                                       | `'top' \| 'bottom' \| 'both'`                                | `'bottom'`          | Where the bar goes.                                                                                                                                                                            |
| `paginationInfo`                                           | `boolean`                                                    | `true`              | Shows how many records are on screen out of the total.                                                                                                                                         |
| `searchable`                                               | `boolean`                                                    | `true`              | Shows the search box.                                                                                                                                                                          |
| `searchTerm` / `defaultSearchTerm`                         | `string`                                                     | `''`                | Term the table is searched by.                                                                                                                                                                 |
| `searchFn`                                                 | `(item, term) => boolean`                                    |                     | Decides whether a record matches, instead of looking in every column. Only in the browser; the term arrives trimmed and in lower case.                                                         |
| `debounce`                                                 | `number`                                                     | `0`                 | Milliseconds without typing before the search and the filters are published.                                                                                                                   |
| `filters` / `defaultFilters`                               | `Record<string, {}> \| null`                                 | `{}`                | Values of the column filters.                                                                                                                                                                  |
| `ordination` / `defaultOrdination`                         | `{ property, direction }`                                    |                     | Column and direction the rows are sorted by.                                                                                                                                                   |
| `selectable`                                               | `SelectionTypes \| boolean \| null`                          | `null`              | `'single'` or `true` picks one row with a radio, `'multiple'` picks several with checkboxes, `false` or `null` turns it off.                                                                   |
| `multiple`                                                 | `boolean`                                                    | `false`             | Lets several rows be selected when `selectable` is on.                                                                                                                                         |
| `selectWhileSelecting`                                     | `boolean`                                                    | `false`             | While something is selected, a click on a row marks it instead of running `clickFn`. It is a pointer shortcut: with the keyboard a row is marked with its own checkbox.                        |
| `value` / `defaultValue`                                   | `any`                                                        |                     | The selection: one value, or a list when several rows can be picked.                                                                                                                           |
| `bindValue`                                                | `string`                                                     |                     | Property that is the value of a record in the selection. Without it, the record itself.                                                                                                        |
| `compareFn`                                                | `(a, b) => boolean`                                          |                     | Whether two values of the selection are the same record.                                                                                                                                       |
| `name`, `disabled`                                         | `string`, `boolean`                                          |                     | Name the selection is sent with in a form, and whether the control that selects every row is off.                                                                                              |
| `batchActions`                                             | `Array<PaginableTableDropdown \| PaginableActionButton>`     | `[]`                | Actions on the selected records.                                                                                                                                                               |
| `clickFn`                                                  | `(event: TableRowEvent<T>) => void`                          |                     | Runs when a row is clicked, or activated with Enter or Space.                                                                                                                                  |
| `rowClass`                                                 | `string \| ((item: T) => string)`                            |                     | Class of the rows. See [Dynamic Row Styling](#dynamic-row-styling-rowclass).                                                                                                                   |
| `loading` / `defaultLoading`                               | `boolean`                                                    | `false`             | Shows the loading state.                                                                                                                                                                       |
| `error` / `defaultError`                                   | `unknown`                                                    | `null`              | Any truthy value shows the error state.                                                                                                                                                        |
| `loadingComponent`, `errorComponent`, `noResultsComponent` | `PaginableStateDefault`                                      | `null`              | Components of the three states of this table. They win over those of the application.                                                                                                          |
| `resizableColumns`                                         | `boolean`                                                    | `false`             | Gives every data column a resize handle. See [Resizable Columns](#-resizable-columns).                                                                                                         |
| `stickyActions`                                            | `boolean`                                                    | `false`             | Keeps the column that unfolds the rows pinned while the table scrolls.                                                                                                                         |
| `stickyHeader`                                             | `boolean`                                                    | `false`             | Pins the header while the body scrolls, inside any scrolling container. Its offset is `--hub-table-head-sticky-top`.                                                                           |
| `flush`                                                    | `boolean`                                                    | `false`             | Drops the outer border, the radius, the rule of the header and the cell padding, and keeps the line between rows. For a table inside a dialog that already has a frame.                        |
| `flushFields`                                              | `boolean`                                                    | `false`             | Drops the frame of the fields inside the cells. A field that fails validation is ringed in red and shows its message in a tooltip, so the row keeps its height. It needs `react-hub-ui-forms`. |
| `responsive`                                               | `TableBreakpoint \| null`                                    | `null`              | Breakpoint under which the table scrolls sideways.                                                                                                                                             |
| `list`                                                     | `boolean \| 'sm' \| 'md' \| 'lg' \| 'xl' \| 'xxl' \| string` | `false`             | When the records are drawn as a list of cards. See [Layouts](#-layouts).                                                                                                                       |
| `grid`                                                     | `boolean \| 'sm' \| 'md' \| 'lg' \| 'xl' \| 'xxl' \| string` | `false`             | The same for a grid of cards. With both active the narrower one wins, and a tie goes to the list.                                                                                              |
| `actionsMenu`                                              | `boolean \| 'sm' \| 'md' \| 'lg' \| 'xl' \| 'xxl' \| string` | `false`             | The same for folding the actions of a row behind one menu, and the batch actions behind another. It needs an actions adapter.                                                                  |
| `toolbar`                                                  | `ReactNode`                                                  |                     | Content for the row of the search box while the records are drawn as cards.                                                                                                                    |
| `options`                                                  | `PaginableTableOptions`                                      | `{}`                | Looks and behaviour: `striped`, `hoverableRows`, `cursor`, `variant`, `rtl` and `scrollable`. A list also reads `display`, `searchable` and `collapsed`.                                       |
| `render…`                                                  | functions                                                    |                     | Your own content. See [Templates](#-templates).                                                                                                                                                |

#### Events

| Prop                 | Type                                          | When it is called with                          |
| -------------------- | --------------------------------------------- | ----------------------------------------------- |
| `onHeadersChange`    | `(headers) => void`                           | The columns after a resize, with the new width. |
| `onColumnResize`     | `(event: PaginableColumnResizeEvent) => void` | Once per finished resize.                       |
| `onPageChange`       | `(page) => void`                              | Each new page.                                  |
| `onPerPageChange`    | `(perPage) => void`                           | Each new page size.                             |
| `onTotalItemsChange` | `(totalItems) => void`                        | The total that a page of records declares.      |
| `onSearchTermChange` | `(term) => void`                              | The term, once the person stops typing.         |
| `onFiltersChange`    | `(filters) => void`                           | The values of the filters.                      |
| `onOrdinationChange` | `(ordination) => void`                        | The new order.                                  |
| `onValueChange`      | `(value) => void`                             | The selection.                                  |
| `onLoadingChange`    | `(loading) => void`                           | The loading state of `resource`.                |
| `onErrorChange`      | `(error) => void`                             | The failure of `resource`.                      |

The selection is a value like that of any other field: controlled, uncontrolled, or sent in a form with `name`.

```tsx
<HubTable data={users} headers={headers} selectable multiple value={selected} onValueChange={setSelected} />

<form onSubmit={save}>
	<HubTable data={users} headers={headers} selectable multiple bindValue="id" name="users" />
</form>
```

`onColumnResize` receives a `PaginableColumnResizeEvent`, and `clickFn` a `TableRowEvent`:

```ts
interface PaginableColumnResizeEvent {
	property: string; // resized column
	width: number; // new width in pixels
	previousWidth: number; // width before the gesture
	header: PaginableTableHeader; // the column with its new width
}

type TableRowEvent<T> = TableRow<T> & { event: MouseEvent };

interface TableRow<T> {
	data: T; // the record
	selected: boolean;
	collapsed: boolean;
}
```

#### Ref

`ref` gives `element`, `clearSearch`, `clearFilters`, `sort`, `toggle`, `toggleAll`, `toggleExpandedRow`,
`markSelected`, `emitValue`, `transformIntoRow`, `ariaSortFor`, `columnName`, `batchActionLabel`, `actionAccent`,
`initializeFilterFG` and `_getRowClass`.

```tsx
const table = useRef<HubTableHandle<User>>(null);
<HubTable ref={table} data={users} />;
table.current?.clearFilters();
```

### List Component (`HubPaginableList`)

#### Props

| Prop                                                                                                  | Type                                                     | Default        | Description                                                                                                                                                                                      |
| ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `items`                                                                                               | `T[] \| null`                                            | `[]`           | The records, nested or not.                                                                                                                                                                      |
| `resource`                                                                                            | `HubPaginableResource<T>`                                | `null`         | A request whole, with an array or a `PaginationState`. It wins over `items`.                                                                                                                     |
| `bindValue`                                                                                           | `string`                                                 |                | Property that is the value of an item in the selection.                                                                                                                                          |
| `bindLabel`                                                                                           | `string`                                                 | `'label'`      | Property shown as the text of an item.                                                                                                                                                           |
| `bindChildren`                                                                                        | `string`                                                 | `'children'`   | Property with the items inside one.                                                                                                                                                              |
| `selectable`                                                                                          | `SelectionTypes \| boolean \| null`                      | `null`         | The same as in the table.                                                                                                                                                                        |
| `value` / `defaultValue`, `name`, `disabled`                                                          |                                                          |                | The selection, the name it is sent with in a form and whether it is off.                                                                                                                         |
| `searchTerm` / `defaultSearchTerm`                                                                    | `string`                                                 | `''`           | Term the list is filtered by while `options.searchable` is on.                                                                                                                                   |
| `searchFn`                                                                                            | `(item, term) => boolean`                                |                | How an item matches. By default it looks in `bindLabel`. A group stays while anything inside it matches.                                                                                         |
| `paginate`                                                                                            | `boolean`                                                | `false`        | Draws the paginator under the list.                                                                                                                                                              |
| `page` / `defaultPage`                                                                                | `number`                                                 | `1`            | Page shown.                                                                                                                                                                                      |
| `perPage` / `defaultPerPage`                                                                          | `number`                                                 | `10`           | Items per page.                                                                                                                                                                                  |
| `perPageOptions`                                                                                      | `number[]`                                               | `[10, 20, 50]` | Sizes the person can choose.                                                                                                                                                                     |
| `totalItems` / `defaultTotalItems`                                                                    | `number`                                                 | `0`            | Total in every page. At `0` the list counts what it holds.                                                                                                                                       |
| `loading`, `error` and their `default…`                                                               | `boolean`, `unknown`                                     |                | The loading and error states.                                                                                                                                                                    |
| `loadingComponent`, `errorComponent`, `noResultsComponent`                                            | `PaginableStateDefault`                                  | `null`         | Components of the three states of this list.                                                                                                                                                     |
| `sortable`                                                                                            | `boolean`                                                | `false`        | Reordering by dragging, with the mouse or with touch.                                                                                                                                            |
| `dragGroup`                                                                                           | `string \| null`                                         | `null`         | Lists with the same group can exchange items. `null` only reorders inside the list.                                                                                                              |
| `sortDisabled`                                                                                        | `(item) => boolean`                                      | `() => false`  | Whether an item cannot be dragged.                                                                                                                                                               |
| `canDropInto`                                                                                         | `(item, parentItem, depth) => boolean`                   | `() => true`   | Whether an item may land in a collection, given the item that owns it (`null` at the root) and its depth. A collection that refuses shows no placeholder.                                        |
| `keyboardSortable`                                                                                    | `boolean`                                                | `false`        | Reordering with the keyboard: Space or Enter picks up and drops, the arrows move and Escape cancels.                                                                                             |
| `batchActions`                                                                                        | `Array<PaginableTableDropdown \| PaginableActionButton>` | `[]`           | Actions on the selected items.                                                                                                                                                                   |
| `clickFn`                                                                                             | `(event: ListClickEvent<T>) => void`                     |                | Runs when an item is clicked.                                                                                                                                                                    |
| `rowClass`                                                                                            | `string \| ((item: T) => string)`                        |                | Class of the items.                                                                                                                                                                              |
| `connected`                                                                                           | `boolean`                                                | `false`        | Draws a line between consecutive items. See [Connected list](#-connected-list-connected).                                                                                                        |
| `flush`                                                                                               | `boolean`                                                | `false`        | Drops the border, the radius and the background of each item and draws a line between them, themed with `--hub-list-divider-width` and `--hub-list-divider-color`. It also applies to the cards. |
| `options`                                                                                             | `PaginableTableOptions`                                  | `{}`           | Looks and behaviour. `display` is `'list'` or `'cards'`, and only affects the first level.                                                                                                       |
| `renderItem`, `renderNoResults`, `renderLoading`, `renderError`, `renderPlaceholder`, `renderPreview` | functions                                                |                | Content of the item, of the three states, of the gap where a dragged item will land and of the image that follows the pointer.                                                                   |

`useHubListDragHandle` gives the class of a drag handle.

To draw every list of a part of the page without frames from a stylesheet, include the `hub-list-flush` mixin. The
component uses that same mixin, so both ways look the same.

```scss
@use 'react-hub-ui-paginable/styles/mixins/list-theme' as *;

.booking-dialog hub-list {
	@include hub-list-flush($divider-color: var(--hub-sys-color-border-subtle));
}
```

#### Events

| Prop                 | Type                                | When it is called with                                                                     |
| -------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------ |
| `onSorted`           | `(event: ListSortEvent<T>) => void` | A finished reorder or a move between lists. Only the list that receives the item calls it. |
| `onValueChange`      | `(value) => void`                   | The selection.                                                                             |
| `onSearchTermChange` | `(term) => void`                    | The search term.                                                                           |
| `onPageChange`       | `(page) => void`                    | Each new page.                                                                             |
| `onPerPageChange`    | `(perPage) => void`                 | Each new page size.                                                                        |
| `onTotalItemsChange` | `(totalItems) => void`              | The new total.                                                                             |
| `onLoadingChange`    | `(loading) => void`                 | The loading state of `resource`.                                                           |
| `onErrorChange`      | `(error) => void`                   | The failure of `resource`.                                                                 |

`clickFn` receives a `ListClickEvent`:

```ts
interface ListClickEvent<T> {
	item: T; // the item, as you passed it
	value: any; // its text, the property of `bindLabel`
	children: T[]; // the items inside it
	depth?: number;
	index?: number;
	selected: boolean;
	collapsed: boolean;
	mouseEvent: MouseEvent;
}
```

`onSorted` receives a `ListSortEvent` with `item`, `previousIndex`, `currentIndex`, `items` (the order that results),
`isTransfer`, `group`, `previousGroup`, `previousItems` (only when it comes from another list), `depth` and
`parentItem`.

### Paginator Component (`HubPaginator`)

#### Props

| Prop                   | Type                        | Default | Description                                                                                                                                        |
| ---------------------- | --------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `page` / `defaultPage` | `number`                    | `1`     | Page shown. `onPageChange` receives each new one.                                                                                                  |
| `numberOfPages`        | `number \| null`            | `null`  | How many pages there are. Without it the control for the last page goes away and it is always possible to go on.                                   |
| `rtl`                  | `boolean`                   | `false` | Mirrors the actions for a right-to-left reading order. The icons keep their direction.                                                             |
| `placement`            | `'top' \| 'bottom' \| null` | `null`  | Where it sits when there are two for the same records. It goes into the accessible name of the navigation, so a screen reader can tell them apart. |

## 🎠 Templates

React takes functions as props, by the property of the column where the column matters.

### 🔠 renderHeader

Replaces the content of a header. The context is `{ header, property }`.

```tsx
renderHeader={{
	name: () => <strong>Full name</strong>,
	birthday: ({ header }) => (
		<>
			<HubPaginableIcon config="fa-solid fa-cake-candles" /> {header.title as string}
		</>
	)
}}
```

### 📄 renderCell

Replaces the content of a cell. The context carries `item` (the record), `row` (the `TableRow`, with its selection and
folding state), `header` (the column) and `property` (the value of the column in the record).

```tsx
renderCell={{
	name: ({ item, property }) => <a href={`/users/${item.id}`}>{property}</a>,
	age: ({ property }) => <span className={property >= 18 ? 'is-adult' : undefined}>{property} years</span>,
	adult: ({ property }) => <HubPaginableIcon config={{ type: 'material', value: property ? 'check' : 'close' }} />
}}
```

### 🃏 renderCard

Draws each record while the table is a list or a grid (see [Layouts](#-layouts)). Without it the cards show the
automatic `title: value` lines.

```tsx
renderCard={({ data, index }) => <span>{index + 1}. {data.name}</span>}
```

### 🚫 renderNoResults

What is shown when there are no records. The context is `{ filters, colspan }`.

```tsx
renderNoResults={({ filters }) => (
	<p>{Object.keys(filters ?? {}).length ? 'Nothing matches these filters.' : 'There is nothing here yet.'}</p>
)}
```

### ⏳ renderLoading

What is shown while `loading` is on.

```tsx
renderLoading={() => (
	<div role="status">
		<Spinner /> Loading data...
	</div>
)}
```

### ❌ renderError

What is shown while `error` holds something. The context is `{ error, colspan }`.

```tsx
renderError={({ error }) => <p role="alert">The data could not be loaded: {String(error)}</p>}
```

### 📂 renderRow

Draws a whole row, as `tr` elements. The context is `{ row, index }`, where `row` is the `TableRow`: `selected`,
`collapsed` and the record under `data`.

```tsx
renderRow={({ row, index }) => (
	<tr>
		<td>{index + 1}</td>
		<td>{row.data.name}</td>
	</tr>
)}
```

It replaces the built-in row, which is the one that draws the unfolded content.

`renderExpandingRow={({ row, colspan }) => ...}` draws `tr` elements under an unfolded record and adds the column that
unfolds them:

```tsx
renderExpandingRow={({ row, colspan }) => (
	<tr>
		<td colSpan={colspan}>{row.data.notes}</td>
	</tr>
)}
```

The content of the states can also be a component, for one table (`loadingComponent`) or for the whole application, with
`states` in the provider. A `PaginableStateDefault` is a component, a function that imports it, or either of them with
the props it receives:

```tsx
<HubPaginableProvider
	config={{
		states: {
			loading: MySpinner,
			error: () => import('./my-error').then((module) => module.MyError),
			noResults: { component: MyEmptyState, inputs: ({ filters }) => ({ filtered: !!filters }) }
		}
	}}
>
	<App />
</HubPaginableProvider>
```

A function that imports a component is told apart from a component by its name, which must not start with a capital
letter. A minified build renames functions, so write the loader where it is used, as above; a component it has
renamed is still painted as one. `HubPaginableStateOutlet` picks between the render prop and those components.

## 🧩 Styling

For the token catalog, see the
[CSS Variables Reference](https://github.com/hub-env/hub-ui/blob/main/projects/paginable/docs/css-variables-reference.md).
The paginator inside a table or list reads the `--hub-paginator-*` tokens.

### 🔗 Import styles

```ts
import 'react-hub-ui-paginable/styles.css';
```

The SCSS theming mixins come from `react-hub-ui-paginable/styles`.

### 🎛 Quick customization example

```scss
.hub-table {
	--hub-table-border-radius: 0.5rem;
	--hub-table-cell-vertical-align: middle;
	--hub-table-hover-bg: rgba(13, 110, 253, 0.08);
}

.hub-list {
	--hub-list-item-border-radius: 0.5rem;
	--hub-list-item-hover-bg: rgba(13, 110, 253, 0.08);
}

.hub-paginator {
	--hub-paginator-link-active-bg: #0d6efd;
	--hub-paginator-link-active-color: #fff;
}
```

### 🖼 The glyphs are variables too

Sort arrows, expanders, chevrons, the magnifier and the paginator arrows are inline SVG in CSS variables, painted as
masks, so their ink is a colour you set. Replace one by giving its variable another value. The component that draws a
glyph owns its variable: changing the chevron of the list leaves that of the table as it was.

```scss
hub-list {
	--hub-list-icon-chevron-down: url('data:image/svg+xml,…');
	--hub-list-icon-color: #6c757d;
}
```

The families are `--hub-table-icon-*`, `--hub-list-icon-*`, `--hub-paginator-icon-*`, `--hub-filter-icon-*` and
`--hub-table-dropdown-icon-*`.

### 🔗 Connected list (`connected`)

`connected` draws a vertical line between consecutive items, like a timeline. It only applies to the list display; the
cards have none. Theme it with `--hub-list-connector-color`, `-width`, `-style` and `-offset`.

```tsx
<HubPaginableList items={steps} bindLabel="title" connected />
```

### Where a token goes

Anywhere that reaches the component: the element, a container or `:root` for the whole application. The library declares
no defaults of its own. Each one travels as the fallback of the `var()` that reads it, so what you declare wins without
`!important`.

```scss
:root {
	--hub-table-border-radius: 0.5rem;
	--hub-table-bottom-bar-padding-inline: 1rem;
}
```

### 🧩 SCSS mixins

```scss
@use 'react-hub-ui-paginable/styles/mixins/table-theme' as *;
@use 'react-hub-ui-paginable/styles/mixins/list-theme' as *;
```

#### `hub-table-theme(…)`

- **Colour:** `$accent`, `$bg`, `$color`, `$border-color`, `$hover-bg`, `$hover-color`, `$selected-bg`,
  `$selected-color`, `$striped-bg`, `$striped-color`.
- **Border:** `$border-width`, `$border-radius`.
- **Density:** `$cell-padding-x`, `$cell-padding-y`.
- **Bottom bar:** `$footer-gap`, `$footer-justify`, `$footer-align`, `$footer-wrap`, `$footer-padding-block`,
  `$footer-padding-inline`, `$footer-spacing`.

```scss
.invoices-table {
	@include hub-table-theme(
		$accent: var(--hub-sys-color-success),
		$border-radius: 0.5rem,
		$cell-padding-y: 0.375rem,
		$footer-justify: end
	);
}
```

#### `hub-list-theme(…)`

- **Colour:** `$accent`, `$bg`, `$item-bg`, `$item-color`, `$item-border-color`, `$hover-bg`, `$selected-bg`,
  `$selected-color`.
- **Border:** `$border-radius`, `$item-border-radius`.
- **Density:** `$item-padding-x`, `$item-padding-y`, `$gap`.
- **Cards:** `$cards-bg`, `$cards-border-color`, `$cards-border-radius`, `$cards-padding-x`, `$cards-padding-y`,
  `$cards-min-column-width`, `$cards-gap`.
- **Bottom bar:** `$footer-gap`, `$footer-justify`, `$footer-align`, `$footer-wrap`.

```scss
.team-list {
	@include hub-list-theme(
		$accent: var(--hub-sys-color-success),
		$item-border-radius: 0.75rem,
		$gap: 0.5rem,
		$cards-min-column-width: 16rem
	);
}
```

### Dynamic Row Styling (`rowClass`)

A string applies to every row; a function receives the record.

#### Table Example: Highlighting Inactive Users

```tsx
<HubTable data={users} rowClass={(user) => (user.status === 'inactive' ? 'row-inactive' : '')} />
```

```scss
.hub-table__body-row.row-inactive {
	opacity: 0.7;
}
```

#### Using the `RowClass` Enum

Its values are styled by the library, so there is no CSS to write:

```tsx
import { HubTable, RowClass } from 'react-hub-ui-paginable';

const classes: Record<User['status'], RowClass> = {
	active: RowClass.SUCCESS,
	inactive: RowClass.DANGER,
	pending: RowClass.WARNING
};

<HubTable headers={headers} data={users} rowClass={(user) => classes[user.status]} />;
```

#### List Example: Styling Folders and Files

```tsx
<HubPaginableList items={files} bindLabel="name" rowClass={(file) => `list-item-${file.type}`} />
```

```scss
.hub-list__item.list-item-folder .hub-list__label {
	font-weight: bold;
}
```

## ⚡ Performance Tips

### Debounce Search and Filters

```tsx
<HubTable debounce={300} />
```

### Keep Data Stable

Memoize `headers` and `data`. A new set of records folds the rows again.

### Optimize Large Datasets

Page, filter and search on the server, and use `debounce` so that not every key is a request:

```tsx
const [page, setPage] = useState<number | null>(1);
const [filters, setFilters] = useState<Record<string, {}> | null>({});
const [search, setSearch] = useState('');
const [state, setState] = useState({ rows: [] as User[], total: 0, loading: true });

useEffect(() => {
	const request = new AbortController();
	setState((current) => ({ ...current, loading: true }));
	getUsers({ page, filters, search }, request.signal).then(({ data, total }) =>
		setState({ rows: data, total, loading: false })
	);
	return () => request.abort();
}, [page, filters, search]);
```

### Memory Management

The components stop their own subscriptions on unmount. Stop the ones your code starts.

## 🔧 Troubleshooting

### Common Issues

- **No data:** check `data` and that the headers name existing properties.
- **Sorting does nothing:** set `sortable: true` and check `property`.
- **Built-in texts are empty:** wrap the application in `HubPaginableProvider`.
- **A resize goes back:** write `onHeadersChange` back, or use `defaultHeaders`.
- **No styles:** import `react-hub-ui-paginable/styles.css`.

### Module Import Issues

The package is ES modules only.

### TypeScript Configuration

Use `"moduleResolution": "bundler"` or `"node16"`.

## Glass

The glass layer of `ng-hub-ui-ds` (`[data-hub-glass]` or `data-theme="glass"` on an ancestor) makes the two dropdown
panels translucent. The table and list surfaces are not touched.

## ♿ Accessibility

- **Keyboard:** Tab, arrows, Enter and Space reach and use every control.
- **Screen readers:** the search box, the clear button, the sorting and the pagination carry translated ARIA labels.
- **Focus:** visible, and in the order of the page.
- **The name of the table:** there is no prop for it. Wrap the table in a labelled region, or put before it a heading
  that the region points at.

Controls built by a form-controls adapter are named too. The table asks for a real `<label>` out of sight, with `label`
and `labelType: 'visually-hidden'` in the `HubPaginableControlConfig`. A label element survives a translation of the
page and answers to voice control. An adapter that ignores it does not leave the control without a name: the table looks
at what it got back and sets `ariaLabel` itself.

`create` also receives an `outlet`. An adapter that draws with React paints with `outlet.open(content, container)`, and
its controls read the contexts of the table.

```ts
const myAdapter: HubPaginableFormControlsAdapter = {
	create(container, config: HubPaginableControlConfig) {
		const field = createMyField(container, {
			label: config.label,
			labelHidden: config.labelType === 'visually-hidden',
			value: config.value,
			onChange: config.onValueChange
		});
		return { setValue: (value) => field.update(value), destroy: () => field.remove() };
	}
};
```

## 🧪 Testing Guide

### Unit Testing Components

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HubPaginableProvider, HubTable } from 'react-hub-ui-paginable';

const show = (table: React.ReactElement) => render(<HubPaginableProvider>{table}</HubPaginableProvider>);

it('shows the records', () => {
	show(<HubTable headers={['name']} data={[{ name: 'Ada' }]} />);
	expect(screen.getByText('Ada')).toBeInTheDocument();
});

it('selects a row', async () => {
	const onValueChange = vi.fn();
	show(<HubTable headers={['name']} data={[{ name: 'Ada' }]} selectable multiple onValueChange={onValueChange} />);
	await userEvent.click(screen.getByRole('checkbox', { name: 'Select row' }));
	expect(onValueChange).toHaveBeenCalledWith([{ name: 'Ada' }]);
});
```

#### Testing Search Functionality

The search and the filters are published after `debounce`, with a timer. Wait for the result, or move fake timers
forward.

```tsx
it('searches', async () => {
	show(<HubTable headers={['name']} data={[{ name: 'Ada' }, { name: 'Alan' }]} />);
	await userEvent.type(screen.getByRole('textbox', { name: 'Search' }), 'ada');
	await waitFor(() => expect(screen.queryByText('Alan')).not.toBeInTheDocument());
});
```

#### Testing Pagination

The accessible names come from the dictionary in use. In English the button is «Next».

```tsx
it('goes to the next page', async () => {
	const onPageChange = vi.fn();
	show(<HubTable headers={['name']} data={rows} totalItems={100} defaultPage={1} onPageChange={onPageChange} />);
	await userEvent.click(screen.getByRole('button', { name: 'Next' }));
	expect(onPageChange).toHaveBeenCalledWith(2);
});
```

#### Testing Custom Templates

```tsx
it('draws its own cell', () => {
	show(
		<HubTable
			headers={['name']}
			data={[{ name: 'Ada' }]}
			renderCell={{ name: ({ property }) => <strong>{property}</strong> }}
		/>
	);
	expect(screen.getByText('Ada').tagName).toBe('STRONG');
});
```

## 📚 Migration Guide

Version `19` is the first one for React. Breaking changes ship in minor versions and are listed in
[BREAKING_CHANGES.md](./BREAKING_CHANGES.md).

## ❓ FAQ

### General Usage

**Can I use the table without a provider?** Yes, but the built-in texts need `HubPaginableProvider`.

**How do I turn the search off?** With `searchable={false}`. It is on by default.

**Can I use both local and remote pagination?** Yes, and there is no switch for it. A plain array is paged in the
browser. With `totalItems`, or with a `PaginationState` in `data`, the table draws the page it receives.

**How do I add buttons to the rows?** With `buttons` in a column. See [Action Buttons](#action-buttons).

### Filtering

**How do I write my own filter?** With `renderFilter`. See [Custom filters](#-custom-filters-renderfilter).

**Can I filter by a range of dates?** Yes:

```ts
{ property: 'createdAt', title: 'Created', filter: { type: 'date-range', mode: 'menu' } }
```

**Do filters work on the server?** Yes: listen to `onFiltersChange`.

### Styling and Customization

**How do I change the colours?** With CSS variables or with the mixins:

```scss
.hub-table {
	--hub-table-bg: #f8f9fa;
	--hub-table-color: #212529;
	--hub-table-border-color: #dee2e6;
}
```

**Can the columns be resized?** Yes, with `resizableColumns`. See [Resizable Columns](#-resizable-columns).

### Performance

**How do I handle a lot of records?** Page on the server and set a `debounce`. There is no virtual scrolling.

**The table is slow with many columns. What can I do?** Show only the ones the person chooses:

```tsx
const visible = useMemo(() => headers.filter(({ property }) => chosen.includes(property)), [headers, chosen]);
```

### Integration

**Does it work with a store?** Yes. Read the values from it and write them back in the callbacks:

```tsx
const users = useSelector(selectUsers);
const loading = useSelector(selectUsersLoading);

<HubTable headers={headers} data={users} loading={loading} onPageChange={(page) => dispatch(loadUsers({ page }))} />;
```

**Can I use the selection in a form?** Yes: `name` sends it with a native form, and `value` with `onValueChange` joins it
to any forms library.

**Does it work with server rendering?** Yes. `window` and `document` are not read while painting.

### Troubleshooting

**Why is my cell not drawn?** The key in `renderCell` has to be the `property` of the column, and the column has to be
visible.

**Why does the search find nothing?** It looks in the columns of `headers`. For anything else, give it a `searchFn`.
With `totalItems` the search belongs to the server: listen to `onSearchTermChange`.

There is more in [Troubleshooting](#-troubleshooting).

## 🔍 Custom filters (`renderFilter`)

Each function draws the filter of a column, by its `property`. It receives `{ header, value, onValueChange }`, and the
table publishes the value after `debounce`. It is used by the filters with `mode: 'row'`; those with `mode: 'menu'` use
the built-in panel.

```tsx
<HubTable
	headers={[
		{ property: 'birthday', filter: { type: 'date' } },
		{ property: 'age', filter: { type: 'number-range' } },
		{ property: 'adult', filter: { type: 'boolean' } }
	]}
	data={people}
	renderFilter={{
		birthday: ({ value, onValueChange }) => (
			<input
				type="date"
				className="hub-table__filter-control"
				value={value ?? ''}
				onChange={(event) => onValueChange(event.target.value || null)}
			/>
		),
		age: ({ value, onValueChange }) => {
			const [from, to] = (value as [string, string] | null) ?? ['', ''];
			return (
				<>
					<input
						type="number"
						className="hub-table__filter-control"
						placeholder="Min."
						value={from ?? ''}
						onChange={(event) => onValueChange([event.target.value, to])}
					/>
					<input
						type="number"
						className="hub-table__filter-control"
						placeholder="Max."
						value={to ?? ''}
						onChange={(event) => onValueChange([from, event.target.value])}
					/>
				</>
			);
		},
		adult: ({ value, onValueChange }) => (
			<select
				className="hub-table__filter-control hub-table__filter-control--select"
				value={String(value ?? '')}
				onChange={(event) => onValueChange(event.target.value === '' ? null : event.target.value === 'true')}
			>
				<option value="">All</option>
				<option value="true">Yes</option>
				<option value="false">No</option>
			</select>
		)
	}}
/>
```

## 🧠 Pagination and Data Handling

#### 1. Client-side (automatic): pass a plain array

With `paginate` on and no `totalItems`, the table searches, filters, sorts and pages in memory, and counts the total by
itself.

```tsx
<HubTable data={allRows} headers={headers} defaultPage={1} defaultPerPage={20} />
```

The search box, the sortable headers and every column filter, those of `row` and those of `menu`, work this way. When the
result changes, the page goes back to one that exists. `paginate={false}` draws the whole array.

#### 2. Grouped form (`PaginationState<T>`): server-side

```tsx
<HubTable data={{ page, perPage, totalItems, data: rows }} onPageChange={setPage} />
```

#### 3. Split form (individual props): server-side

```tsx
<HubTable data={pageRows} page={page} perPage={perPage} totalItems={totalItems} />
```

`totalItems` turns server mode on.

### Advanced Pagination Example

```tsx
const [page, setPage] = useState<number | null>(1);
const [state, setState] = useState({ rows: [] as User[], total: 0, loading: false });

useEffect(() => {
	setState((current) => ({ ...current, loading: true }));
	api.users({ page }).then(({ data, total }) => setState({ rows: data, total, loading: false }));
}, [page]);

<HubTable data={state.rows} totalItems={state.total} page={page} onPageChange={setPage} loading={state.loading} />;
```

## 🧬 Interface `PaginationState<T>`

```ts
export interface PaginationState<T = any> {
	page: number | null;
	perPage: number | null;
	totalItems: number | null;
	data: ReadonlyArray<T> | null;
}
```

## 🌍 Internationalization and Translation Management

`HubPaginableProvider` includes English, Spanish, Catalan, Basque, Galician, Asturian, Aragonese, German, Chinese,
Arabic and Russian. Set the language with `config={{ language: 'es' }}`. The dictionaries are exported too (`enLocale`,
`esLocale`...).

### Application-wide translation provider

The texts are read through the translation tools of `react-hub-ui-utils`, so every Hub library follows the same source
(`HubTranslationProvider` or `HubTranslationAdapterProvider`).

### Using with a translation library

Give `HubTranslationProvider` the dictionaries of your library, or create a store with `createHubTranslation` and call
`setTranslations` when the language changes:

```tsx
const store = createHubTranslation({ dictionaries: { en } });
i18n.on('languageChanged', () => store.setTranslations(i18n.getResourceBundle(i18n.language, 'translation')));

<HubTranslationProvider store={store}>
	<App />
</HubTranslationProvider>;
```

### Custom Translation Keys

The keys live under `HUBUI.PAGINABLE`, and the same key without that prefix is tried next:

```json
{
	"HUBUI": {
		"PAGINABLE": {
			"SEARCH": "search",
			"SEARCH_PLACEHOLDER": "Search...",
			"LOADING": "loading",
			"ROWS_PER_PAGE": "rows per page",
			"SHOWING_X_OF_Y_ROWS": "Showing {{ amount }} of {{ total }} rows",
			"NO_RESULTS_FOUND": "No results found",
			"FIRST": "first",
			"PREVIOUS": "previous",
			"NEXT": "next",
			"LAST": "last"
		}
	}
}
```

Those are some of them. The exported `enLocale` has them all.

### Manual Translation Updates

```ts
store.setTranslations({ HUBUI: { PAGINABLE: { SEARCH: 'Buscar...' } } });
```

## 📊 Changelog

See [CHANGELOG.md](./CHANGELOG.md) and [BREAKING_CHANGES.md](./BREAKING_CHANGES.md).

## 🤝 Contribution

```bash
git clone https://github.com/hub-env/hub-ui.git
cd hub-ui
```

Open an issue or a pull request at https://github.com/hub-env/hub-ui.

## ☕ Support

If the library helps you, you can [buy me a coffee](https://buymeacoffee.com/carlosmorcillo).

## 🏆 Contributors

- **[Carlos Morcillo Fernández](https://www.carlosmorcillo.com)**, creator and maintainer ([@carlos-morcillo](https://github.com/carlos-morcillo)).

## 💼 Commercial support

I maintain these libraries: [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), a freelance frontend architect. If your team depends on Hub UI and needs more than an issue thread can solve, I do architecture audits, design systems, migrations and team mentoring. Projects that also need design and a full team go through [Frog Hub](https://froghub.es). Have a look at [the services](https://www.carlosmorcillo.com/en/services/) or [tell me about your project](https://www.carlosmorcillo.com/en/contact/).

## 📄 License

MIT. See [LICENSE](./LICENSE).
