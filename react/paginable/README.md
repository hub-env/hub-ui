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
library. Give it the adapter of `react-hub-ui-forms` and they become Hub fields:

```tsx
import { HubPaginableFormControlsProvider } from 'react-hub-ui-paginable';
import { hubFormControlAdapter } from 'react-hub-ui-forms';

<HubPaginableFormControlsProvider adapter={hubFormControlAdapter}>
	<App />
</HubPaginableFormControlsProvider>;
```

Put the provider around one table to limit it to that table. `useHubPaginableControl` draws one control through the
adapter in force.

## Row-actions synergy (optional, agnostic)

The table draws the buttons and menus of a row itself. The adapter of `react-hub-ui-buttons` draws them with its own
components, which place the menu, close it on an outside click or Escape and follow the scroll:

```tsx
import { HubPaginableActionsProvider } from 'react-hub-ui-paginable';
import { hubActionsAdapter } from 'react-hub-ui-buttons';

<HubPaginableActionsProvider adapter={hubActionsAdapter}>
	<App />
</HubPaginableActionsProvider>;
```

The declaration of the actions does not change. The adapter receives them resolved for the row: hidden ones are left
out and the values that arrive later are plain. On a narrow table it is also asked to fold the actions of a row behind
one trigger (`actionsMenu`, off by default, same values as `list`), and the batch actions behind another one. A row
with a single action keeps it in view. `useHubPaginableActions` draws a list of actions through the adapter.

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

| Property               | Type                                                     | Description                                   | Default    |
| ---------------------- | -------------------------------------------------------- | --------------------------------------------- | ---------- |
| `property`             | `string`                                                 | **Required.** Data property of the column.    |            |
| `title`                | `string`, stream or promise                              | Column title.                                 | `property` |
| `icon`                 | `string \| Icon`                                         | Icon of the header.                           |            |
| `align`                | `'start' \| 'end' \| 'center'`                           | Alignment.                                    | `'start'`  |
| `sortable`             | `boolean`                                                | Sorting on this column.                       | `false`    |
| `wrapping`             | `'wrap' \| 'nowrap'`                                     | Text wrapping.                                | `'wrap'`   |
| `sticky`               | `'start' \| 'end'`                                       | Pinned column.                                |            |
| `buttons`              | `Array<PaginableActionButton \| PaginableTableDropdown>` | Row actions.                                  |            |
| `filter`               | input, dropdown or boolean filter                        | Column filter.                                |            |
| `onlyButtons`          | `boolean`                                                | Column with buttons only.                     | `false`    |
| `hidden`               | `boolean \| function`                                    | Column visibility.                            | `false`    |
| `width`                | `number \| string`                                       | Pixels or any CSS length.                     |            |
| `minWidth`, `maxWidth` | `number`                                                 | Bounds of a resize, in pixels.                | `48`, none |
| `resizable`            | `boolean`                                                | Overrides `resizableColumns` for this column. |            |

### Column Visibility Control (`hidden` Property)

#### 1. Static Boolean Visibility

```ts
{ property: 'notes', title: 'Internal Notes', hidden: true }
```

#### 2. Dynamic Function-Based Visibility

```ts
{ property: 'salary', title: 'Salary', hidden: () => role !== 'admin' }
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

A row menu is configuration in `header.buttons` or `batchActions`.

```ts
{
	property: 'actions',
	buttons: [{ title: 'More', buttons: [{ title: 'Archive', handler: archive }] }]
}
```

`HubPaginableTableDropdown` draws one on its own, and `HubDropdown` is a button that opens a menu over the page. With
an actions adapter the table draws its menus with it instead.

#### Appearance (`variant` / `color`)

`variant`: `'default' | 'solid' | 'soft' | 'outline' | 'ghost'`. `color`: a semantic role (`primary`, `success`,
`danger`...) or any string. `default` takes no colour.

### Range Input Component (`HubPaginableTableRangeInput`)

Two fields for a number or date range.

```tsx
<HubPaginableTableRangeInput type="date" label="Created" value={range} onValueChange={setRange} />
```

### Menu Filters (automatic in `mode: 'menu'`)

A column with `filter.mode: 'menu'` gets a button in its header that opens a panel with rules.

### Action Buttons

```ts
{
	icon: 'fa-edit',
	title: 'Edit',
	handler: (row) => edit(row.data),
	hidden: (row) => !row.data.canEdit,
	disabled: (row) => row.data.locked
}
```

Fields: `title`, `label`, `icon`, `handler`, `hidden`, `disabled`, `variant`, `color`, `classlist`, `tooltip`,
`holdToConfirm` and `holdLabel`. The last two need an actions adapter. `disabled` applies to row actions only; a batch
action is refused when nothing is selected.

#### Action Buttons with Reactive Translations

`title`, `label`, `tooltip` and `holdLabel` accept a promise or a stream.

```ts
{ title: translate('edit'), handler: edit }
```

`useHubTableTooltip` and `HubTableTooltipProvider` set who draws the labels of the row controls. Without a provider
they are native `title` attributes.

### Column Filters

#### Text Filter

```ts
filter: { type: 'text', placeholder: 'Name...' }
```

#### Dropdown Filter

```ts
filter: { type: 'dropdown', options: categories$, bindLabel: 'name', bindValue: 'id' }
```

`options` is an array, a promise or a stream.

#### Boolean Filter

```ts
filter: { type: 'boolean', trueLabel: 'Verified', falseLabel: 'Not verified' }
```

#### Date Range Filter

```ts
filter: {
	type: 'date-range';
}
```

#### Number Range Filter

```ts
filter: {
	type: 'number-range';
}
```

### Filter Modes

`mode: 'row'` (default) draws the field under the header. `mode: 'menu'` draws it in a panel. `key` renames the entry in
`filters`.

### Menu Filter Value Shape

```ts
{ operator: 'and', rules: [{ matchMode: 'contains', value: 'ada' }] }
```

The operators and match modes are exported as `MenuFilterOperators`, `StringMatchModes`, `NumberMatchModes`,
`DateMatchModes`, `BooleanMatchModes` and `NullMatchModes`.

### Available Filter Types

`MenuFilterInputType` lists them: `text`, `number`, `date`, `boolean`, `dropdown`, `date-range` and `number-range`.

## 🪄 API Reference

### Table Component (`HubTable`)

#### Props

Controlled values have a `default…` twin for the uncontrolled use.

| Prop                                                       | Type                                                   | Default             |
| ---------------------------------------------------------- | ------------------------------------------------------ | ------------------- |
| `headers` / `defaultHeaders`                               | `Array<PaginableTableHeader \| string>`                | `[]`                |
| `data`                                                     | `T[] \| PaginationState`                               |                     |
| `resource`                                                 | `{ value(), isLoading(), error() }`, wins over `data`  |                     |
| `page` / `defaultPage`                                     | `number \| null`                                       | `null`              |
| `perPage` / `defaultPerPage`                               | `number \| null`                                       | `10`                |
| `totalItems` / `defaultTotalItems`                         | `number \| null`                                       | `null`              |
| `perPageOptions`                                           | `number[]`                                             | `[10, 20, 50, 100]` |
| `paginate`                                                 | `boolean`                                              | `true`              |
| `paginationPosition`                                       | `'top' \| 'bottom' \| 'both'`                          | `'bottom'`          |
| `paginationInfo`                                           | `boolean`                                              | `true`              |
| `searchable`                                               | `boolean`                                              | `true`              |
| `searchTerm` / `defaultSearchTerm`                         | `string`                                               | `''`                |
| `searchFn`                                                 | `(item, term) => boolean`                              |                     |
| `debounce`                                                 | `number` (ms)                                          | `0`                 |
| `filters` / `defaultFilters`                               | `Record<string, unknown> \| null`                      | `{}`                |
| `ordination` / `defaultOrdination`                         | `{ property, direction }`                              |                     |
| `selectable`                                               | `SelectionTypes \| boolean \| null`                    | `null`              |
| `multiple`, `selectWhileSelecting`                         | `boolean`                                              | `false`             |
| `value` / `defaultValue`                                   | one value or a list                                    |                     |
| `bindValue`                                                | `string`                                               |                     |
| `compareFn`                                                | `(a, b) => boolean`                                    |                     |
| `name`, `disabled`                                         | form name; disables select-all                         |                     |
| `batchActions`                                             | actions on the selection                               | `[]`                |
| `clickFn`                                                  | `(event) => void`                                      |                     |
| `rowClass`                                                 | `string \| (item) => string`                           |                     |
| `loading` / `defaultLoading`, `error` / `defaultError`     | state                                                  |                     |
| `loadingComponent`, `errorComponent`, `noResultsComponent` | components of the states                               |                     |
| `resizableColumns`                                         | `boolean`                                              | `false`             |
| `stickyActions`, `stickyHeader`, `flush`, `flushFields`    | `boolean`                                              | `false`             |
| `responsive`                                               | breakpoint                                             |                     |
| `list`, `grid`, `actionsMenu`                              | `boolean \| breakpoint \| CSS length`                  | `false`             |
| `toolbar`                                                  | `ReactNode`                                            |                     |
| `options`                                                  | `{ striped, hoverableRows, variant, rtl, scrollable }` | `{}`                |

#### Events

`onHeadersChange`, `onColumnResize`, `onPageChange`, `onPerPageChange`, `onTotalItemsChange`, `onSearchTermChange`,
`onFiltersChange`, `onOrdinationChange`, `onValueChange`, `onLoadingChange` and `onErrorChange`.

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

| Prop                                                                                                  | Type                     |
| ----------------------------------------------------------------------------------------------------- | ------------------------ |
| `items`, `resource`                                                                                   | records, or a request    |
| `bindValue`, `bindLabel`, `bindChildren`                                                              | property names           |
| `selectable`, `value` / `defaultValue`, `name`, `disabled`                                            | selection                |
| `searchTerm` / `defaultSearchTerm`, `searchFn`                                                        | search                   |
| `paginate`, `page`, `perPage`, `perPageOptions`, `totalItems` (and `default…`)                        | pagination               |
| `sortable`, `dragGroup`, `sortDisabled`, `canDropInto`, `keyboardSortable`, `connected`               | drag and drop, connector |
| `options`, `batchActions`, `clickFn`, `rowClass`, `flush`                                             | looks and actions        |
| `loading`, `error` and their `default…`, `loadingComponent`, `errorComponent`, `noResultsComponent`   | states                   |
| `renderItem`, `renderNoResults`, `renderLoading`, `renderError`, `renderPlaceholder`, `renderPreview` | content                  |

`useHubListDragHandle` gives the class of a drag handle.

#### Events

`onValueChange`, `onSearchTermChange`, `onPageChange`, `onPerPageChange`, `onTotalItemsChange`, `onLoadingChange`,
`onErrorChange` and `onSorted`.

### Paginator Component (`HubPaginator`)

#### Props

| Prop                                   | Type                                                                 |
| -------------------------------------- | -------------------------------------------------------------------- |
| `page` / `defaultPage`, `onPageChange` | current page                                                         |
| `numberOfPages`                        | `number \| null`; without it only previous and next are offered      |
| `rtl`                                  | `boolean`                                                            |
| `placement`                            | `'top' \| 'bottom' \| null`, names the navigation when there are two |

## 🎠 Templates

React takes functions as props, by the property of the column where the column matters.

### 🔠 renderHeader

```tsx
renderHeader={{ name: ({ header }) => <strong>{header.title as string}</strong> }}
```

### 📄 renderCell

```tsx
renderCell={{ name: ({ item, property }) => <a href={`/users/${item.id}`}>{property}</a> }}
```

The context is `{ header, item, row, property }`.

### 🃏 renderCard

```tsx
renderCard={({ data, index }) => <span>{index}: {data.name}</span>}
```

### 🚫 renderNoResults

```tsx
renderNoResults={({ filters }) => <p>Nothing found</p>}
```

### ⏳ renderLoading

```tsx
renderLoading={() => <Spinner />}
```

### ❌ renderError

```tsx
renderError={({ error }) => <p>{String(error)}</p>}
```

### 📂 renderRow

```tsx
renderRow={({ row, index }) => <tr><td>{index}: {row.data.name}</td></tr>}
```

`renderExpandingRow={({ row, colspan }) => ...}` draws `tr` elements under an unfolded record and adds the column that
unfolds them.

State content can also be a component, per table (`loadingComponent`) or for the application (`states` in the
provider configuration). `HubPaginableStateOutlet` picks between the render prop and those components.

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
	--hub-table-hover-bg: rgba(13, 110, 253, 0.08);
}

.hub-paginator {
	--hub-paginator-link-active-bg: #0d6efd;
}
```

### 🖼 The glyphs are variables too

Sort arrows, expanders, chevrons, the magnifier and the paginator arrows are inline SVG in CSS variables, painted as
masks. The families are `--hub-table-icon-*`, `--hub-list-icon-*`, `--hub-paginator-icon-*`, `--hub-filter-icon-*` and
`--hub-table-dropdown-icon-*`.

```scss
hub-list {
	--hub-list-icon-color: #6c757d;
}
```

### 🔗 Connected list (`connected`)

`connected` draws a line between consecutive items. Theme it with `--hub-list-connector-color`, `-width`, `-style` and
`-offset`.

### Where a token goes

On the element, a container or `:root`. The library declares no defaults of its own.

```scss
:root {
	--hub-table-border-radius: 0.5rem;
}
```

### 🧩 SCSS mixins

```scss
@use 'react-hub-ui-paginable/styles/mixins/table-theme' as *;
@use 'react-hub-ui-paginable/styles/mixins/list-theme' as *;
```

#### `hub-table-theme(…)`

Parameters: `$accent`, `$bg`, `$color`, `$border-color`, `$hover-bg`, `$hover-color`, `$selected-bg`,
`$selected-color`, `$striped-bg`, `$striped-color`, `$border-width`, `$border-radius`, `$cell-padding-x`,
`$cell-padding-y` and the footer parameters (`$footer-gap`, `$footer-justify`, `$footer-align`, `$footer-wrap`,
`$footer-padding-block`, `$footer-padding-inline`, `$footer-spacing`). Every one is optional.

```scss
.invoices-table {
	@include hub-table-theme($accent: var(--hub-sys-color-success), $border-radius: 0.5rem);
}
```

#### `hub-list-theme(…)`

Colour, border, density, cards layout and footer parameters, all optional.

```scss
.team-list {
	@include hub-list-theme($accent: var(--hub-sys-color-success), $gap: 0.5rem);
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

The values are styled by the library.

```ts
import { RowClass } from 'react-hub-ui-paginable';

const rowClass = (user: User) => (user.active ? RowClass.SUCCESS : RowClass.DANGER);
```

#### List Example: Styling Folders and Files

```tsx
<HubPaginableList items={files} bindLabel="name" rowClass={(file) => `item-${file.type}`} />
```

## ⚡ Performance Tips

### Debounce Search and Filters

```tsx
<HubTable debounce={300} />
```

### Keep Data Stable

Memoize `headers` and `data`. A new set of records folds the rows again.

### Optimize Large Datasets

Page, filter and search on the server: pass `totalItems` or a `PaginationState` and load on `onPageChange`,
`onFiltersChange` and `onSearchTermChange`.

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

- Keyboard support with Tab, arrows, Enter and Space.
- ARIA labels, translated, on the built-in controls.
- To name the table, wrap it in a labelled region.
- Controls built by a form-controls adapter get an accessible name even if the adapter ignores the label it receives.

## 🧪 Testing Guide

### Unit Testing Components

```tsx
import { render, screen } from '@testing-library/react';

it('shows the records', () => {
	render(<HubTable headers={['name']} data={[{ name: 'Ada' }]} />);
	expect(screen.getByText('Ada')).toBeInTheDocument();
});
```

Search and filters are published after `debounce`, with a timer; use fake timers to advance it.

## 📚 Migration Guide

Version `19` is the first one for React. Breaking changes ship in minor versions and are listed in
[BREAKING_CHANGES.md](./BREAKING_CHANGES.md).

## ❓ FAQ

### General Usage

**Can I use the table without a provider?** Yes, but the built-in texts need `HubPaginableProvider`.

### Filtering

**Do filters work on the server?** Yes: listen to `onFiltersChange`.

### Styling and Customization

**How do I change colours?** With CSS variables or the mixins.

### Performance

**Is there virtual scrolling?** No. Use pagination.

### Integration

**Does it work with server rendering?** Yes. `window` and `document` are not read while painting.

### Troubleshooting

See [Troubleshooting](#-troubleshooting).

## 🔍 Custom filters (`renderFilter`)

The function receives `{ header, value, onValueChange }`. The table publishes the value after `debounce`. It is used by
`mode: 'row'` filters; menu filters use the built-in panel.

```tsx
<HubTable
	headers={[{ property: 'adult', filter: { type: 'boolean' } }]}
	renderFilter={{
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

With `paginate` on and no `totalItems`, the table searches, filters, sorts and pages in memory.

```tsx
<HubTable data={allRows} headers={headers} defaultPage={1} defaultPerPage={20} />
```

`paginate={false}` draws the whole array.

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

The keys live under `HUBUI.PAGINABLE`, falling back to the same key without prefix. Use the exported `enLocale` as the
list of keys (`SEARCH`, `FILTERS`, `ROWS_PER_PAGE`, `SHOWING_X_OF_Y_ROWS`, `NO_RESULTS_FOUND`...).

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
