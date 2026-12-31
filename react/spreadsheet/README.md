# react-hub-ui-spreadsheet

[Español](./README.es.md) | **English**

[![npm version](https://img.shields.io/npm/v/react-hub-ui-spreadsheet.svg)](https://www.npmjs.com/package/react-hub-ui-spreadsheet)
[![license](https://img.shields.io/npm/l/react-hub-ui-spreadsheet.svg)](LICENSE)

An editable sheet of cells for React 18 and 19: typed into, moved through with the keyboard, and pasted into from Excel. Rectangular selection, a clipboard that works both ways, frozen panes and a save state per cell, from a single `<HubSpreadsheet>` component. The grid primitives are in `react-hub-ui-utils`.

## Documentation and Live Examples

This package is part of [Hub UI](https://hubui.dev/en/?framework=react), a collection of component libraries for Angular and React.

- Docs: https://hubui.dev/en/spreadsheet/overview/?framework=react
- Live examples: https://hubui.dev/en/spreadsheet/examples/?framework=react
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
- [**react-hub-ui-calendar**](https://www.npmjs.com/package/react-hub-ui-calendar)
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
- [**react-hub-ui-spreadsheet**](https://www.npmjs.com/package/react-hub-ui-spreadsheet) ← You are here
- [**react-hub-ui-stepper**](https://www.npmjs.com/package/react-hub-ui-stepper)
- [**react-hub-ui-toast**](https://www.npmjs.com/package/react-hub-ui-toast)
- [**react-hub-ui-utils**](https://www.npmjs.com/package/react-hub-ui-utils)

## 📑 Table of Contents

- [📦 Description](#-description)
- [✨ Features](#-features)
- [⚙️ Installation](#️-installation)
- [🚀 Quick Start](#-quick-start)
- [📊 Columns](#-columns)
- [⌨️ Keyboard](#️-keyboard)
- [📋 The Clipboard](#-the-clipboard)
- [❄️ Frozen Panes](#️-frozen-panes)
- [💾 Save State](#-save-state)
- [➕ Adding and Removing Rows and Columns](#-adding-and-removing-rows-and-columns)
- [📖 API Reference](#-api-reference)
- [Files](#files)
- [Text a cell cannot store](#text-a-cell-cannot-store)
- [In a form](#in-a-form)
- [🎨 Styling](#-styling)
- [♿ Accessibility](#-accessibility)
- [🤝 Contributing](#-contributing)
- [📄 Support & License](#-support--license)

## 📦 Description

`<HubSpreadsheet>` renders rows and columns you already hold, and reports what the reader did to them. It never writes to your data. You describe each column — what it shows, whether it can be typed into — and handle `onCommit`, `onPasted` and `onCleared` as you see fit: write to a store, post to a server, or ignore them.

That split is deliberate. It is what lets the same component serve an invoice, a price list and a timesheet without knowing anything about invoices, prices or time.

## ✨ Features

- **Two identities per column.** A stable alias that everything stored points at, and a visible header you can rewrite whenever you like without breaking a single reference.
- **Excel's editing keyboard**, down to the details: typing replaces, `F2` keeps, `Enter` commits and drops, `Tab` commits and advances, `Escape` reverts.
- **Rectangular selection** by shift-arrow, shift-click or dragging, and **more than one block at a time** with `Ctrl` held. `Delete` empties every block; a copy happens when the blocks line up and is refused when they do not, exactly as a spreadsheet refuses it.
- **A clipboard that actually round-trips with Excel.** Both flavours written, both read, with the raw number recovered from the HTML so a figure copied in a locale that writes `1.234,56` arrives as `1234.56`.
- **Frozen panes**, counted from the edge the way Excel freezes them.
- **Five save states per cell**, drawn as a bar rather than a badge.
- **Cells that open onto something**, said by the column that draws them and reported through `onOpened` — with the pointer and with `Enter`. A row's own detail opens **in place**, from the `expansion` prop.
- **Foldable columns and rows**, by outline level — Excel's grouping: a run at a level folds away with one toggle, and which groups are folded is yours.
- **Structured output by alias**: `{ price: 12, units: 3 }`, not a grid of coordinates.
- **Real grid semantics** — `role="grid"`, row and column indices, `aria-selected`, a roving tab stop — so a screen reader can navigate it.
- **Input-method safe.** The `Enter` that confirms a Chinese, Japanese or Korean character does not commit the cell.
- **74 CSS variables** that inherit from `--hub-table-*` before falling back to the design system.
- **Out to a real `.xlsx` and back**, with figures as figures and dates as dates — and to CSV, with the separator the reader's locale expects. The zip and the XML are written here, so exporting brings no dependency.
- **One dependency of the family.** The grid primitives are in `react-hub-ui-utils`.

## ⚙️ Installation

```bash
npm install react-hub-ui-spreadsheet react-hub-ui-utils
```

`ng-hub-ui-ds` is optional. Without it every token falls back to a literal and the sheet still renders.

## 🚀 Quick Start

```tsx
import { useState } from 'react';
import { HubSpreadsheet, type HubSpreadsheetColumn, type HubSpreadsheetCommit } from 'react-hub-ui-spreadsheet';
import 'react-hub-ui-spreadsheet/styles.css';

interface Line {
	id: string;
	product: string;
	units: number | null;
	price: number | null;
}

const rowKey = (row: Line) => row.id;

const columns: HubSpreadsheetColumn<Line>[] = [
	{ key: 'product', header: 'Product', cell: (row) => ({ value: row.product, editable: true }) },
	{ key: 'units', header: 'Units', kind: 'number', align: 'end', cell: (row) => ({ value: row.units, editable: true }) },
	{
		key: 'price',
		header: 'Unit price',
		kind: 'currency',
		align: 'end',
		cell: (row) => ({ value: row.price, editable: true })
	},
	{
		key: 'total',
		header: 'Total',
		kind: 'currency',
		align: 'end',
		cell: (row) => ({ value: (row.units ?? 0) * (row.price ?? 0), muted: true })
	}
];

export function Order() {
	const [lines, setLines] = useState<Line[]>([
		{ id: 'a', product: 'M6 bolt', units: 1200, price: 0.12 },
		{ id: 'b', product: 'M6 washer', units: 3400, price: 0.04 }
	]);

	const onCommit = (change: HubSpreadsheetCommit<Line>) =>
		setLines((held) =>
			held.map((line) => (line.id === change.row.id ? { ...line, [change.column.key]: change.value } : line))
		);

	return <HubSpreadsheet rows={lines} columns={columns} rowKey={rowKey} frozenColumns={1} onCommit={onCommit} />;
}
```

The `total` column has no `editable`, so it cannot be typed into. Paste a block over it and those values are counted as `skipped` rather than written.

## 📊 Columns

A column says what it is called and how to get a cell out of a row:

```typescript
{
	key: 'price',              // stable; what stored state and formulas point at
	header: 'Unit price',      // visible; rename freely
	kind: 'currency',          // 'text' | 'number' | 'currency'
	align: 'end',
	minWidth: '8rem',
	cell: (row) => ({ value: row.price, editable: true })
}
```

**Why two names.** Make the visible name the key and renaming a column means rewriting every reference to it — the mistake Excel made, and the reason a renamed column there breaks formulas across the workbook. Keep them apart and a rename is a rename.

**A header in the reader's language.** With `translate: true` the `header` is a translation key, and the sheet writes the text your `HubTranslationProvider` has for it, in the title, in the filter panel and in the names a screen reader hears. It follows a change of language on its own. A key with no text is shown as it is. The CSV and XLSX helpers know nothing about languages: they write `header` as you gave it, so hand them columns whose `header` is already the text.

A column can carry an **append**: a second, quieter value drawn after the main one and chosen from a short list, so a quantity and its unit ("2 h") or a discount and its kind ("10 %" / "10 €") read and travel as one column:

```typescript
{
	key: 'quantity',
	header: 'Qty',
	kind: 'number',
	cell: (row) => ({ value: row.quantity, editable: true }),
	append: {
		key: 'unit',                     // what the owner receives in commit / pasted / filled
		label: 'Unit',                   // accessible name of the appended value and its list
		options: [{ value: 'h', label: 'h' }, { value: 'u', label: 'units' }],
		cell: (row) => ({ value: row.unit, editable: true })
	}
}
```

- **Show.** The label follows the value (the stored value when no option matches). Empty and editable, only the `label` shows as a hint while the cell is hovered or active. Read-only, the label shows with no control.
- **Change.** Pressing the appended value opens the list; on a number, currency or text column `Alt` + `Down` opens it from the keyboard (the append adds no tab stop). Choosing calls `onCommit` with a change whose `column.key` is `append.key`, so an owner that switches on `commit.column.key` needs no new path. `Escape` closes it unchanged.
- **Clipboard and fill.** Copy writes `2 h` (the value alone when the append is empty). Paste reads a trailing token matching an option label or value, case-insensitive, with or without the space (`10%`, `10 %`, `2 h`), and reports two commits, the second keyed by `append.key`. The figure is read as the text shows it, so a `10%` copied from Excel is 10, not the 0.1 Excel sends underneath. A bare value keeps the append; a number followed by a token on no list counts in `rejected`. A fill repeats the appended value. Each part respects its own `editable`.
- **Clear and export.** `Delete` and cut empty the main value only: the append is never among the cells of `onCleared`. CSV and XLSX export the main value alone.

A column can also **hint at an empty cell**: `placeholder` is shown while the pointer rests on a cell that holds nothing, never in place of a value. A **cell can carry one of its own**, for the row where the column's hint would not tell the truth:

```typescript
cell: (row) => ({ value: row.due, editable: true, placeholder: row.id === 'c' ? 'after the cabling' : null });
```

Left out or `null`, the column's placeholder is used.

A cell's `title` is said in the sheet's tooltip, when the pointer rests on the cell and when the keyboard lands on it — a native `title` attribute would never show for a keyboard reader. A message in `errors` takes its place while there is one.

A yes/no column can put **a box in its header** that ticks every row at once: `checkAll: true`. It sits after the column's name and shows mixed while the rows disagree. A press ticks them all when any is clear and clears them when all are ticked, and arrives as one `onFilled`, so it undoes in one step.

Read the sheet back as plain data keyed by alias:

```ts
import { spreadsheetRecords } from 'react-hub-ui-spreadsheet';

spreadsheetRecords(lines, columns);
// [{ product: 'M6 bolt', units: 1200, price: 0.12, total: 144 }, …]
```

A cell can also **open onto something** — a detail elsewhere, a panel, another page. The cell is
drawn by `renderCell`, so the way in is drawn there too; the one thing to say out loud is that the cell opens, with `cellAction`, which is
what keeps `Enter` for the cell:

```tsx
<HubSpreadsheet
	rows={products}
	columns={columns}
	rowKey={rowKey}
	renderCell={{
		name: ({ value, open }) => <a onClick={open}>{String(value)}</a>
	}}
	cellAction={{ name: 'Open the product' }}
	onOpened={onOpened}
/>
```

`open()` is handed to your drawing and reports the intent through `onOpened`; the sheet opens nothing
itself. An editable cell keeps `Enter` for editing and opens with `Alt+Enter` (`Option+Enter` on a
Mac), and the clipboard still carries the value rather than the drawing.

`cellAction` may also be **a function of the row**, for a column where only some cells
open — a product whose folded row opens its variants while its own row is only read:

```tsx
<HubSpreadsheet
	rows={products}
	columns={columns}
	rowKey={rowKey}
	renderCell={{
		name: ({ row, open }) => (opensItsVariants(row) ? <a onClick={open}>{row.name}</a> : row.name)
	}}
	cellAction={{ name: opensItsVariants }}
/>
```

Then `Enter` opens the rows the function answers for, and leaves every other cell the sheet's.

For a cell that opens the row's own detail, draw the detail with `expansion` and let `expandedRow` name the open row:

```tsx
const [openRow, setOpenRow] = useState<string | null>(null);

<HubSpreadsheet
	rows={rows}
	columns={columns}
	rowKey={rowKey}
	expandedRow={openRow}
	onExpandedRowChange={setOpenRow}
	expansion={({ row, close }) => (
		// what the row holds behind its figures, drawn under the row itself
		<button type="button" onClick={close}>
			Close
		</button>
	)}
	onOpened={onOpened}
/>;
```

`expandedRow` is two-way and names the row by its key; `expansion` receives the row, its index, its key and a way to close it. One row is open at a time.

## ⌨️ Keyboard

| Key                           | What it does                                                                                |
| ----------------------------- | ------------------------------------------------------------------------------------------- |
| Arrows                        | Move one cell                                                                               |
| Shift + arrows                | Extend the selection                                                                        |
| `Tab` / `Shift+Tab`           | Move sideways, falling onto the next row at the edge                                        |
| `Home` / `End`                | First and last cell of the row                                                              |
| `Ctrl+Home` / `Ctrl+End`      | First and last cell of the sheet                                                            |
| `Page Up` / `Page Down`       | Move by `pageSize` rows                                                                     |
| Any printable character       | Replace the cell and start editing                                                          |
| `F2`, `Enter`                 | Edit, keeping the value                                                                     |
| `Alt` + `Down`                | Open a cell that holds a list or a date, or the append of a number, currency or text column |
| `Alt` + `Enter`               | Open what a cell points at when the cell is also typed into (`cellAction`)                  |
| `Alt+Shift` + `Up` / `Down`   | Move the row one place, with `reorderableRows`, and say where it went                       |
| `Enter` / `Tab` while editing | Commit and move down / right                                                                |
| `Escape` / `Tab` in an editor | Close it as it was / commit what it holds and move right                                    |
| `Escape`                      | Revert the edit, then clear the selection                                                   |
| `Delete` / `Backspace`        | Empty one cell into its editor, or every editable cell of a selection                       |
| `Ctrl+C` / `X` / `V`          | Copy, cut, paste                                                                            |
| `Ctrl+D` (`Cmd+D` on a Mac)   | Fill down, with `fillHandle`: the top row of the selection into the rows below it           |
| `Ctrl+A`                      | Select the sheet                                                                            |
| `Ctrl+Space` / `Shift+Space`  | Select the column / the row                                                                 |

## 📋 The Clipboard

Copying writes two flavours: tab-separated text, and HTML carrying each number raw. Pasting reads both and prefers the raw number, which is what makes a figure survive a journey between locales — `1.234,56` copied in Spain arrives as `1234.56` rather than as text.

`decimalMark` says which character this reader types decimals with; it is `','` by default and only matters when the source gave no raw value.

```tsx
<HubSpreadsheet decimalMark="." … />
```

Every paste reports what happened:

```ts
const onPasted = (paste: HubSpreadsheetPaste<Line>) => {
	for (const change of paste.cells) {
		/* write it */
	}

	// paste.skipped  — fell outside the sheet or on a read-only cell
	// paste.rejected — did not read as a number in a figure column
	// paste.range    — the rectangle it covered
};
```

A block longer than the sheet asks for the rows it runs past, where `structure` lets rows be added: the sheet calls `onInsertRequested` with `at` at the end and `count` the rows missing, and the whole block arrives in `onPasted` once they are drawn. Handle `count`, not just one row. An owner that adds none gets what fits, with the rest in `skipped`.

## ❄️ Frozen Panes

```tsx
<HubSpreadsheet
	frozenColumns={1}
	frozenRows={2}
	style={{ '--hub-spreadsheet-max-block-size': '60vh' } as CSSProperties}
	…
/>
```

Counted from the leading edge, as Excel freezes panes. Set a height, or the sheet never scrolls and a frozen header has nothing to stay still against.

## 💾 Save State

Hand over a map keyed by the row key and the column alias, joined by a tab:

```ts
const [states, setStates] = useState<Record<string, HubSpreadsheetCellState>>({
	'a\tprice': 'saving',
	'b\tunits': 'error'
});
```

`pending`, `saving`, `saved`, `error` and `conflict` each paint a bar down the cell's leading edge. `saving` also sets `aria-busy`. `conflict` is striped rather than merely red, so it is told apart from `error` without relying on colour.

## ➕ Adding and Removing Rows and Columns

The sheet asks; you decide. Nothing is offered until you allow it:

```tsx
<HubSpreadsheet
	structure={{ insertRows: true, deleteRows: (row, index) => index > 0 }}
	retiredColumnKeys={retired}
	onInsertRequested={onInsert}
	onDeleteRequested={onDelete}
	…
/>
```

An insert request for a column carries a `key` that has never belonged to another column in this sheet — pass every alias you have ever used, including deleted ones, through `retiredColumnKeys`. Reusing a dead alias makes everything that referenced the old column resolve silently to the new one, and the mistake shows up much later as wrong numbers.

Before agreeing to a deletion, check what it would orphan:

```ts
import { danglingColumnKeys } from 'react-hub-ui-spreadsheet';

danglingColumnKeys(Object.keys(savedState), columns); // ['discount']
```

A row added from a button of your own can take the reader with it. `focusCell` puts the cursor on a cell by row key and alias, and waits for the row when it has not reached the sheet yet; with no alias it lands on the row's first cell the reader can type into, and the next key opens it:

```tsx
const sheet = useRef<HubSpreadsheetHandle>(null);

const addLine = () => {
	const id = crypto.randomUUID();

	setLines((held) => [...held, { id, product: '', units: null }]);
	sheet.current?.focusCell(id);
};

<HubSpreadsheet ref={sheet} … />;
```

`editCell` does the same and opens the cell's editor too, keeping its value, for a line meant to be written in straight away, such as a note:

```ts
sheet.current?.editCell(id, 'description');
```

## 📖 API Reference

### Props

| Prop                 | Type                                                           | Default          | Description                                                                                                                                                    |
| -------------------- | -------------------------------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rows`               | `readonly TRow[]`                                              | —                | **Required.** The rows. Never written to.                                                                                                                      |
| `columns`            | `readonly HubSpreadsheetColumn<TRow>[]`                        | —                | **Required.** What each column shows and allows.                                                                                                               |
| `rowKey`             | `(row: TRow) => string`                                        | —                | **Required.** A stable name per row.                                                                                                                           |
| `states`             | `Record<string, HubSpreadsheetCellState>`                      | `{}`             | Save state per cell, keyed `` `${rowKey}\t${columnKey}` ``.                                                                                                    |
| `errors`             | `Record<string, string>`                                       | `{}`             | A validation message per cell, keyed the same way. Rings the cell and opens in a tooltip on hover or focus.                                                    |
| `invalidDrafts`      | `Record<string, string>`                                       | `{}`             | Text left in a cell that the column cannot store, keyed the same way. Controlled with `onInvalidDraftsChange`, or started with `defaultInvalidDrafts`.         |
| `decimalMark`        | `',' \| '.'`                                                   | `','`            | How this reader types decimals.                                                                                                                                |
| `emptyText`          | `string`                                                       | `''`             | What an empty sheet says.                                                                                                                                      |
| `pageSize`           | `number`                                                       | `10`             | Rows travelled by `Page Up` and `Page Down`.                                                                                                                   |
| `readonly`           | `boolean`                                                      | `false`          | Turns off every editor, whatever the cells say.                                                                                                                |
| `formulas`           | `boolean`                                                      | `false`          | Reads a cell that starts with `=` as a formula. See below.                                                                                                     |
| `editOn`             | `'click' \| 'double-click'`                                    | `'double-click'` | What opens the editor with the pointer. Typing opens it either way.                                                                                            |
| `expansion`          | `(context: HubSpreadsheetExpansionContext<TRow>) => ReactNode` | `null`           | Draws what a row holds, under the row, while it is open. See above.                                                                                            |
| `expandedRow`        | `string \| null`                                               | `null`           | Which row is open, by its key. Controlled with `onExpandedRowChange`, or started with `defaultExpandedRow`.                                                    |
| `direction`          | `'auto' \| 'ltr' \| 'rtl'`                                     | `'auto'`         | Which way the sheet runs. `auto` follows the page; the other two force it.                                                                                     |
| `frozenColumns`      | `number`                                                       | `0`              | How many columns stay pinned to the leading edge.                                                                                                              |
| `frozenRows`         | `number`                                                       | `0`              | How many rows stay pinned below the header.                                                                                                                    |
| `virtual`            | `boolean`                                                      | `false`          | Draws only the rows in view. Gives the sheet a height; see below.                                                                                              |
| `rowHeight`          | `number`                                                       | `0`              | How tall a row is while virtualising. Nought measures the first one drawn.                                                                                     |
| `spans`              | `readonly HubGridSpan[]`                                       | `[]`             | Merged blocks, declared by their anchor.                                                                                                                       |
| `structure`          | `HubSpreadsheetStructureOptions<TRow>`                         | `{}`             | Which structural changes are offered. Everything refused by default.                                                                                           |
| `retiredColumnKeys`  | `readonly string[]`                                            | `[]`             | Aliases of deleted columns, so a new one never reuses them.                                                                                                    |
| `contextMenu`        | `boolean`                                                      | `false`          | Offers the structural changes on right-click.                                                                                                                  |
| `mergeable`          | `boolean`                                                      | `false`          | Offers putting cells together, and taking them apart, in that menu.                                                                                            |
| `disjointSelection`  | `boolean`                                                      | `true`           | Whether `Ctrl`-clicking adds a second block instead of starting a new selection.                                                                               |
| `fillHandle`         | `boolean`                                                      | `false`          | Draws the grip at the corner of the selection, and takes `Ctrl+D` (`Cmd+D`) to fill down.                                                                      |
| `canUndo`            | `boolean`                                                      | `false`          | Whether `Ctrl+Z` has anything to ask for. The history belongs to the host.                                                                                     |
| `canRedo`            | `boolean`                                                      | `false`          | The same for `Ctrl+Shift+Z` and `Ctrl+Y`.                                                                                                                      |
| `resizableColumns`   | `boolean`                                                      | `false`          | Lets the reader drag a header's trailing edge.                                                                                                                 |
| `reorderableColumns` | `boolean`                                                      | `false`          | Lets the reader drag a header to move its column. Hovering a column also shows a grip over its header.                                                         |
| `reorderableRows`    | `boolean`                                                      | `false`          | Lets the reader drag a row to move it, from a grip that shows over the row's leading edge on hover.                                                            |
| `rowHandleLabel`     | `string`                                                       | `''`             | The accessible name of the row grip. Your string: the sheet keeps no dictionary.                                                                               |
| `columnWidths`       | `Record<string, number>`                                       | `{}`             | Widths keyed by alias, so one survives its column being moved. Controlled with `onColumnWidthsChange`, or started with `defaultColumnWidths`.                  |
| `minColumnWidth`     | `number`                                                       | `48`             | The floor a drag cannot go below, in pixels.                                                                                                                   |
| `filters`            | `HubSpreadsheetFilters`                                        | `{}`             | The filters in force, keyed by column key; only `filterable` columns are read. See below. Controlled with `onFiltersChange`, or started with `defaultFilters`. |
| `groupBy`            | `string \| null`                                               | `null`           | Key of a column to group the rows by. See below.                                                                                                               |
| `renderCell`         | `Record<string, (context) => ReactNode>`                       | —                | Draws the cells of a column, keyed by alias. The clipboard still carries the value.                                                                            |
| `cellAction`         | `Record<string, string \| ((row) => boolean)>`                 | —                | The columns in `renderCell` whose cells open onto something: the accessible name of the way in, or a function per row.                                         |
| `renderHeader`       | `Record<string, (context) => ReactNode>`                       | —                | Draws the title of a column's header.                                                                                                                          |
| `renderEditor`       | `Record<string, (context) => ReactNode>`                       | —                | Draws the editor of a column in place of the built-in one.                                                                                                     |

Any other prop or attribute (`className`, `id`, `style`, `aria-*`) goes to the root element.

### Events

| Event                     | Payload                         | Fires when                                                                                                             |
| ------------------------- | ------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `onCommit`                | `HubSpreadsheetCommit<TRow>`    | A cell took a new value, and it differs from the old one.                                                              |
| `onPasted`                | `HubSpreadsheetPaste<TRow>`     | A block was pasted.                                                                                                    |
| `onFilled`                | `HubSpreadsheetPaste<TRow>`     | The fill handle was dragged and released.                                                                              |
| `onCleared`               | `HubSpreadsheetCellRef<TRow>[]` | `Delete` or `Backspace` was pressed over several cells. One cell opens its editor instead.                             |
| `onOpened`                | `HubSpreadsheetCellRef<TRow>`   | A cell's drawing said the reader asked to open it — with the pointer, or with `Enter` where there is no field to edit. |
| `onSelectionChange`       | `HubGridRange \| null`          | The selected rectangle changed.                                                                                        |
| `onSelectionRangesChange` | `readonly HubGridRange[]`       | Every rectangle of the selection, whenever it changes. One entry unless blocks were held with `Ctrl`.                  |
| `onInsertRequested`       | `HubSpreadsheetInsertRequest`   | The reader asked to add rows or columns.                                                                               |
| `onDeleteRequested`       | `HubSpreadsheetDeleteRequest`   | The reader asked to remove rows or columns.                                                                            |
| `onUndoRequested`         | `void`                          | `Ctrl+Z`. The sheet undoes nothing itself.                                                                             |
| `onRedoRequested`         | `void`                          | `Ctrl+Shift+Z` or `Ctrl+Y`.                                                                                            |
| `onColumnMoved`           | `{ from, to, key, keys }`       | A header was dropped. `keys` arrives already reordered.                                                                |
| `onRowMoved`              | `{ from, to, key, keys }`       | A row was dropped. `keys` arrives already reordered.                                                                   |
| `onInvalidDraftsChange`   | `Record<string, string>`        | The reader left a cell with text it cannot store, or corrected, gave up or wrote over one.                             |
| `onMergeRequested`        | `HubSpreadsheetMergeRequest`    | The reader asked to put a selection together. Carries what it swallows.                                                |
| `onUnmergeRequested`      | `readonly HubGridCoords[]`      | The reader asked to take apart the blocks their selection touches.                                                     |

### Methods

On the sheet's `ref` (`HubSpreadsheetHandle`), next to `element`, the root element.

| Method                       | What it does                                                                                                   |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `focusCell(rowKey, column?)` | Puts the cursor and the keyboard on a cell, waiting for a row that is still on its way; see the section above. |
| `editCell(rowKey, column?)`  | Opens a cell's editor from code, keeping its value, as `F2` does; waits for the row as `focusCell` does.       |

### Helpers

| Function                             | What it gives you                                                                       |
| ------------------------------------ | --------------------------------------------------------------------------------------- |
| `spreadsheetRecords(rows, columns)`  | Every row as plain data keyed by alias.                                                 |
| `spreadsheetRecord(row, columns)`    | One row, likewise.                                                                      |
| `duplicateColumnKeys(columns)`       | Aliases declared more than once, which would silently overwrite.                        |
| `nextColumnKey(taken, prefix?)`      | An alias that has never been used.                                                      |
| `danglingColumnKeys(refs, columns)`  | References that no longer resolve to a column.                                          |
| `parseDecimal(text, mark)`           | A number, `null` for empty, `undefined` for unreadable.                                 |
| `parseClipboardTable(payload)`       | A pasted block, with raw numbers where the source declared them.                        |
| `serialiseClipboardTable(rows)`      | Both clipboard flavours of a block.                                                     |
| `isStructureAllowed(perm, subj, i)`  | Whether a permission lets one subject through; a throwing predicate reads as a refusal. |
| `resolveInsertIndex(ref, side, len)` | Where an insertion lands, clamped to the collection.                                    |
| `HubSpreadsheetControlsProvider`     | Registers a control adapter, so every list column opens with it. See below.             |
| `mergeRequestFor(spans, range)`      | The block a selection would become, and what it swallows; null for one cell.            |
| `applySpanMerge(spans, request)`     | The list of blocks after that merge, with the swallowed ones dropped.                   |
| `applySpanUnmerge(spans, anchors)`   | The list after those blocks are taken apart.                                            |
| `spansWithin(spans, range)`          | The blocks a rectangle touches.                                                         |
| `sheetToXlsx(rows, cols, o?)`        | The sheet as a real `.xlsx`, as bytes.                                                  |
| `downloadXlsx(name, bytes)`          | Hands the reader that workbook to save.                                                 |
| `xlsxToTable(bytes, o?)`             | A workbook's first sheet as text, shared strings and date formats undone.               |
| `xlsxToRecords(bytes, cols, o?)`     | The same, keyed by column alias.                                                        |
| `sheetToCsv(rows, cols, o?)`         | The sheet as CSV, separator chosen from the decimal mark.                               |
| `downloadText(name, text)`           | Hands the reader that file, with the mark that makes it UTF-8.                          |
| `csvToTable(text, o?)`               | A CSV as text, its separator sniffed rather than assumed.                               |
| `csvToRecords(text, cols, o?)`       | The same, keyed by column alias.                                                        |
| `sheetValues(rows, cols, o?)`        | What every cell holds, with the formulas worked out.                                    |

## Filtering rows

Mark a column `filterable` and its header gets a filter button. What it offers follows the column's
kind: a list of values for a `select` or yes/no column (plus the empty cell), a from/to range for a
`number` or `currency` column, and "contains" for anything else. The filters in force are the two-way
`filters` prop, plain data keyed by column key, so a host can store, restore or set them.

```tsx
<HubSpreadsheet rows={rows} columns={columns} rowKey={key} filters={filters} onFiltersChange={setFilters} />
```

```ts
const columns: HubSpreadsheetColumn<Line>[] = [
	{ key: 'name', header: 'Name', filterable: true, cell: (row) => ({ value: row.name, editable: true }) },
	{ key: 'amount', header: 'Amount', kind: 'number', filterable: true, cell: (row) => ({ value: row.amount }) }
];
const [filters, setFilters] = useState<HubSpreadsheetFilters>({ name: { contains: 'box' }, amount: { min: 10, max: 50 } });
```

A filter is a view. `rows` stays whole and in its order, and every event, coordinate, insert, delete
and formula reference still speaks of a row by its place in `rows`, never by its place on screen. The
keyboard, the selection, copy, paste, fill, `Ctrl+D`, clearing and the header's check-all box work on
the rows on screen: a paste goes onto the shown rows one after another and never writes into a hidden
one. While a filter hides rows inside the selection, the menu does not offer to delete or merge them,
and rows cannot be moved. A filter on a column that is not `filterable` is ignored.

Rows do not vanish under the reader's hands. A row the sheet has just written to, a row that arrives
after the sheet asked for it (menu insert, a paste longer than the sheet) and a row named in
`focusCell` or `editCell` stay on screen until the filters change, as in Excel; a row the host adds
on its own is filtered like any other. The button and its panel are labelled through the sheet's own
dictionary (`FILTER_*` keys, in its eight bundled locales). `filteredOutRows`, `cellMatchesFilter`,
`withFilter` and `toggleFilterValue` are exported for a host that filters elsewhere by the same rule.

### Grouping rows

`groupBy` takes the key of a column and puts a band over every run of neighbouring rows that hold the
same value in it: the value, how many rows the run has and, under each `number` or `currency` column,
their sum. Off by default.

```tsx
<HubSpreadsheet rows={rows} columns={columns} rowKey={key} groupBy="project" />
```

Grouping is a view like a filter, so it never moves a row: a group is a run of neighbours, and sorting
`rows` by the column is the host's to do. The band is a heading with nothing in it for the cursor, so
every coordinate, selection, copy and event keeps naming a row by its place in `rows`. A filter and a
fold leave their rows out of the count and the sums, a group that starts in a frozen row gets no band,
and the whole sheet is drawn while grouping, so `virtual` does not apply. An empty value is headed
with the filter's "(Empty)" word. The band is themed with `--hub-spreadsheet-band-bg`,
`--hub-spreadsheet-band-color` and `--hub-spreadsheet-band-font-weight`.

A row added from the menu, or by a paste that runs past the end, while a filter keeps one value of a
column or the cursor is on a grouped row, reports the values that keep it where it is added: the
request carries `seed`, plain data keyed by column key (`{ status: 'open', project: 'Atlas' }`), for
the host to write into the row it creates. It is left out when there is nothing to carry over.

## Formulas

`formulas` reads a cell whose value starts with `=` as one. A column can be named by the alias it
was declared with, which is what the aliases were for:

```ts
{ id: 'a', units: 400, price: 0.12, total: '=[units] * [price]' }
```

Reorder the columns, rewrite a header, and every formula still means what it said. Excel made the
other choice, and renaming a column there rewrites every formula in the workbook.

Coordinates work too, beside the aliases — `=ROUND(SUM(E1:E4), 2)`. A coordinate says _where_ a
column was rather than which one it is, so when the sheet changes shape the formulas have to change
with it: `rewriteRowFormulas()` moves every coordinate in the rows after a column is moved or rows
and columns are inserted or deleted, and a reference to something deleted becomes `#REF!` rather
than quietly reading its neighbour. The host calls it in its own handler, because the rows are the
host's.

| Written                     | Means                                                        |
| --------------------------- | ------------------------------------------------------------ |
| `[units]`                   | This row's value in the `units` column.                      |
| `B3`, `SUM(A1:B4)`          | A coordinate and a range, as a spreadsheet writes them.      |
| `[total:]`                  | Every **other** row's value in `total` — see the note below. |
| `+ - * / ^`                 | Arithmetic; `&` joins text.                                  |
| `= <> < <= > >=`            | Comparison, numbers as numbers and words as words.           |
| `IF(test, then, else)`      | Only the branch it takes is worked out.                      |
| `SUM AVERAGE MIN MAX COUNT` | Over values and whole columns, gaps left out.                |
| `SUMPRODUCT(a, b)`          | Multiplies same-size ranges cell by cell and adds them up.   |
| `Price`, `Costs`            | A named value from the `names` prop — see below.             |
| `ROUND ABS LEN CONCAT`      | The usual.                                                   |
| `AND OR NOT TRUE FALSE`     | Yes and no.                                                  |

**Named values.** The `names` prop maps a word to a literal or to a place or range, so a formula
reads as what it means:

```tsx
<HubSpreadsheet formulas names={{ Vat: 0.21, Costs: 'B2:B9' }} … />
```

`=ROUND(SUM(Costs) * Vat, 2)` is the sum of `B2:B9` times 0.21. A string that spells a place or a
range is a reference; anything else is a literal. Names are matched without regard to case, start
with a letter or an underscore, hold only letters, digits and underscores, and cannot be a function
or a cell address. An invalid one is ignored and reported in the development console; one a formula
uses but nobody defined shows `#NAME?`. A name that points at a place is the host's to update when
rows or columns move: `rewriteRowFormulas()` only rewrites the formulas it is given.

**A whole column leaves out the cell asking for it.** `=SUM([total:])` written in the total row is
what everybody writes, and taken literally it is a sum that needs its own answer. Reading a
_different_ column is untouched: a total row that sums the prices sums every price.

Everything else that goes round in a circle is caught and shown, not chased. A cell that cannot be
worked out shows what a spreadsheet shows — `#DIV/0!`, `#NAME?`, `#VALUE!`, `#CYCLE!`, `#SYNTAX!` —
and is marked. The cell shows the answer; the editor shows the formula, so a mistake is corrected
rather than retyped; the clipboard carries the formula, which is what the cell holds.

**The sheet says what can go in one.** Typing `=` brings up the functions and the columns, narrowed
as you type, chosen with the arrows and `Enter`; inside brackets only columns are offered. At the
same time every header shows the alias a formula calls that column by, and clicking one writes it.
Without that, writing a formula means knowing a name the sheet never showed.

**A formula can also be fixed on the column**, declared in code rather than held by the data:

```ts
{ key: 'vat', header: 'VAT 21%', kind: 'currency', formula: '=ROUND([total] * 0.21, 2)', cell: () => ({ value: null }) }
```

The same formula in every row, and the cells cannot be typed into at all — replacing one would lose
the formula for that row alone, which nobody notices until the totals stop adding up.

The engine is the library's own: `parseFormula`, `evaluateFormula` and `evaluateSheet` are exported
for a host that wants to work a sheet out without drawing it.

## A sheet that is long

`virtual` draws what the viewport covers on both axes and reserves the size of the rest, so ten
thousand rows by fifty columns cost a couple of hundred cells rather than half a million.

```tsx
<HubSpreadsheet rows={rows} columns={columns} rowKey={rowKey} virtual />
```

Three things are worth knowing before turning it on.

- **The rows out of view are not in the document.** The browser's own find and printing reach only
  what is drawn. For a sheet meant to be printed, leave it off.
- **The rows have to be of one height.** It is measured off the first row drawn, which is right
  whenever they are alike. Declare `rowHeight` for a sheet built while hidden — a row that has
  never been laid out measures nought, and a window worked out from nought is the whole sheet.
- **The columns are windowed from their measured widths.** The first render draws them all, since
  there is nothing to measure otherwise; one width that cannot be measured falls back to drawing
  them all for good.
- **The sheet becomes the thing that scrolls.** Left to grow it is as tall as its content, the page
  scrolls instead, and there is nothing to virtualise; so turning it on sets a height of `24rem`.
  Set `--hub-spreadsheet-max-block-size` to choose your own.

Frozen rows stay in the document wherever the reader has scrolled, and a merged block reaching into
the window brings its anchor with it — a block is drawn by its anchor, and one left outside the
window would not be drawn at all.

## A richer editor in a cell

A list column opens with a native `<select>`: nothing to install, and the behaviour a phone
already knows. Two ways to put something else there.

**Cells of your own, at rest.** `renderCell` draws what a column shows while it is not
being edited — a badge, an avatar, a row of actions. The clipboard still carries the value rather
than the drawing, and the cell keeps its own controls: a yes/no column its box, with your drawing
beside it, and a list or date column the arrow that opens it.

```tsx
<HubSpreadsheet
	renderCell={{
		state: ({ value }) => <span className="badge">{labelOf(value)}</span>
	}}
	…
/>
```

**A header of your own.** `renderHeader` replaces what a column's header draws as its title
and subheader; the `<th>` itself, its width, freezing, sticky position and the check-all box stay the
sheet's. It receives the `column`, its `index`, its `key` and the `header` text.
A button, link or field inside it works as anywhere else: pressing it never starts dragging the
column. `headerHidden` only silences the sheet's own title, so yours is always shown.

```tsx
<HubSpreadsheet
	renderHeader={{
		price: ({ column }) => (
			<>
				{column.header}{' '}
				<button type="button" onClick={editPrice}>Edit</button>
			</>
		)
	}}
	…
/>
```

**One column, one editor.** `renderEditor` names the column by its alias and receives
the value, a `commit` / `cancel` pair and `seed` — the character the reader opened the
cell with, which belongs in a picker's search box.

```tsx
<HubSpreadsheet
	rows={rows}
	columns={columns}
	rowKey={rowKey}
	renderEditor={{
		assignee: ({ value, seed, commit }) => <PeoplePicker value={value} initialSearch={seed ?? ''} onPick={commit} />
	}}
/>
```

The sheet closes your editor the way it closes its own. `Escape` closes it as it was, after a list
open inside it (`aria-expanded="true"`) has had that Escape for itself. `Tab` commits and moves
right, and focus leaving it commits without moving — except into the popup one of its controls names
through `aria-controls` or `aria-owns`, which is how a list hanging on `<body>` keeps it
open. Every other key is the editor's: the grid neither moves nor types on it, `Enter` included, so
the Enter that picks an answer never also opens the cell below. A picker commits when the reader
chooses; an editor with something to confirm hands each value to `draft` instead, and `Tab` or
leaving commits the last one:

```tsx
renderEditor={{
	note: ({ value, draft }) => (
		<input defaultValue={String(value ?? '')} onChange={(event) => draft(event.target.value)} />
	)
}}
```

The same goes for anything the host draws in a row opened through `expansion`: its keys are its own.

**Every list column, one provider.** Register an adapter and they all upgrade, with no `renderEditor`
written anywhere:

```tsx
import { hubFormControlAdapter } from 'react-hub-ui-forms';
import { HubSpreadsheetControlsProvider } from 'react-hub-ui-spreadsheet';

<HubSpreadsheetControlsProvider adapter={hubFormControlAdapter}>
	<App />
</HubSpreadsheetControlsProvider>;
```

The adapter is declared by this library and satisfied structurally, so nothing here imports the
package that provides it — the same bargain `react-hub-ui-paginable` strikes for its table controls.
Any object with a `create(container, config, outlet)` that returns `{ setValue, destroy }` will do.
Paint with `outlet.open(content, container)` and your control reads the contexts of the sheet.
Register none and the native list stays. A column in `renderEditor` still wins: a
rule for every column loses to one written for this one.

## Files

Out to a workbook, or to CSV, and back in again.

```ts
import { sheetToXlsx, downloadXlsx, sheetToCsv, downloadText, xlsxToRecords, csvToRecords } from 'react-hub-ui-spreadsheet';

downloadXlsx('order-lines.xlsx', sheetToXlsx(rows, columns, { sheetName: 'Order lines' }));
downloadText('order-lines.csv', sheetToCsv(rows, columns, { decimalMark: ',' }));
```

The `.xlsx` keeps what a CSV loses: a figure is a figure and a date is a date, whatever the machine
that opens it thinks the decimal mark is. The CSV is for whoever wants to read it in something
older, and it chooses its separator from that mark — where the comma is the decimal mark a file
written with commas opens as a single column of text, so it writes semicolons instead.

Both write **what the cell shows**: a list column exports the label somebody chose, and a formula
exports the number it came to, because a column of `=[units] * [price]` is of no use to whoever
opens the file. `values: 'stored'` is the other way round, for the file that is meant to come back.

Coming in, both readers return the file's rows keyed by column alias:

```ts
const bytes = new Uint8Array(await file.arrayBuffer());

// A workbook is a zip, and a zip starts with PK. Read rather than taken from the file's name.
const records =
	bytes[0] === 0x50 && bytes[1] === 0x4b
		? await xlsxToRecords(bytes, columns)
		: csvToRecords(new TextDecoder().decode(bytes), columns);
```

The headings are matched to the columns by header first and alias second, both ignoring case and
surrounding space, so a file whose columns were reordered still lands in the right place and a
heading nothing recognises is left alone rather than written into whatever column came next. What
comes back is text; `parseForColumn(text, column, decimalMark)` turns it into a value, or returns
`undefined` for something the column cannot hold.

**Neither direction brings a dependency.** The zip is written here, with its entries stored rather
than deflated — which the format has always allowed and every reader accepts, at the cost of a file
a few times larger than Excel's. Reading uses the decompressor the platform already has
(`DecompressionStream`, in every browser since 2023), since a real workbook is deflated. What is not
there: several sheets, column widths, and editing a workbook that already exists.

## Text a cell cannot store

`Enter` or `Tab` over `7x` in a figure column keeps the editor open and marked. Leaving the cell
instead — clicking elsewhere, or a Save button outside the sheet — closes the editor but keeps the
text: the cell shows it ringed as invalid, with a tooltip saying it was not saved, and
`invalidDrafts` holds it keyed by row and column.

```tsx
<HubSpreadsheet invalidDrafts={unsaved} onInvalidDraftsChange={setUnsaved} … />
<button type="button" disabled={hasUnsaved} onClick={save}>
	Save
</button>
```

```ts
const [unsaved, setUnsaved] = useState<Record<string, string>>({});
const hasUnsaved = Object.keys(unsaved).length > 0;
```

Opening the cell brings the text back to be corrected. `Escape` there gives it up, and a paste, a
fill or a clear over the cell drops it. So does the cell leaving the sheet, when its row or its
column is deleted, filtered out or paged away. Your data never changes on its own: the old value stays
where it was until the reader commits a new one.

## In a form

The sheet never writes to the rows, so inside a form the rows live in your state, or in the form library you use, and are updated from `onCommit`, `onPasted`, `onFilled` and `onCleared`. `readonly` turns the sheet read-only.

## 🎨 Styling

Import the stylesheet once: `import 'react-hub-ui-spreadsheet/styles.css'`.

Theme it by setting tokens on any ancestor:

```scss
:root {
	--hub-spreadsheet-cursor-color: #6f42c1;
	--hub-spreadsheet-max-block-size: 60vh;
}
```

Each value falls through `--hub-table-*` before `--hub-sys-*`, so a project that has themed its tables with `react-hub-ui-paginable` gets its sheets dressed to match without setting anything.

Or in one include, which is the same thing said in Sass:

```scss
@use 'react-hub-ui-spreadsheet/styles/index' as sheet;

.invoice-lines {
	@include sheet.hub-spreadsheet-theme(
		$cursor-color: #6f42c1,
		$cell-padding-y: 0.125rem,
		$cell-line-height: 1.2,
		$max-block-size: 60vh
	);
}
```

Every parameter is optional and only what you pass is emitted, so the rest keep falling through the
chain. Reach for it for what a table theme does not already cover, rather than to restate it.

Full catalogue: [`docs/css-variables-reference.md`](https://github.com/hub-env/hub-ui/blob/main/projects/spreadsheet/docs/css-variables-reference.md).

## Glass

Glass is switched on by the glass layer of `ng-hub-ui-ds`: put `[data-hub-glass]`, or `data-theme="glass"`, on an ancestor. The row-actions context menu and the formula suggestions list turn translucent, with the sheen and the light rim, and blur what is behind them. Nothing else in the sheet changes. Without the layer nothing changes: every value falls back to the opaque one it had before. The pointer light needs `HubGlassLightProvider` from `react-hub-ui-utils`.

## ♿ Accessibility

The sheet is a real `role="grid"`: cells carry `aria-colindex` and their rows `aria-rowindex`, `aria-selected` follows the range, `aria-readonly` marks what cannot be typed into, `aria-invalid` marks an editor or a cell holding something unreadable, and `aria-busy` marks a cell being saved. Focus roves: one cell is in the tab order, the arrows do the rest. A polite live region reads out what otherwise only shows, such as the place a row was moved to from the keyboard.

One thing worth knowing about the implementation. Browsers dispatch `paste` only to editable elements, so the paste shortcut hands focus to an off-screen field for the length of the event and the cell takes it straight back. That is what keeps the clipboard working in Firefox and Safari, not only in Chrome.

## 🤝 Contributing

```bash
git clone https://github.com/hub-env/hub-ui.git
cd hub-ui/libraries
npm install
node react/build.mjs spreadsheet
npx vitest run -c react/vitest.config.mjs react/spreadsheet
```

Commits follow [Conventional Commits](https://www.conventionalcommits.org/). Issues, roadmap and discussion live in [hub-env/hub-ui](https://github.com/hub-env/hub-ui).

## 📄 Support & License

- Issues: https://github.com/hub-env/hub-ui/issues
- Docs: https://hubui.dev/en/spreadsheet/overview/?framework=react

MIT © Carlos Morcillo Fernández. See [LICENSE](./LICENSE).
