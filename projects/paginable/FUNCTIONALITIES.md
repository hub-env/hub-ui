# Functionalities of Paginable Library

This table lists the functionalities of the `ng-hub-ui-paginable` library:

- **Implemented** — supported by the library code.
- **Example** — a working interactive example exists in the main repo (`src/app/pages/examples`, shown at `/paginable`).

## Paginable Table (`hub-ui-table`)

| Category                    | Functionality                                                                                                      | Implemented | Example |
| :-------------------------- | :----------------------------------------------------------------------------------------------------------------- | :---------: | :-----: |
| **Basic Usage**             | Simple table (auto columns)                                                                                        |     ✅      |   ✅    |
|                             | Striped & hoverable rows                                                                                           |     ✅      |   ✅    |
|                             | Flush (`flush`) — no chrome per row, a rule between them; for a collection inside a surface that already framed it |     ✅      |   ✅    |
|                             | Automatic client-side pagination (full array + `paginate`, in-memory search/filter/sort/slice)                     |     ✅      |   ✅    |
|                             | Pagination positioning (top / bottom / both)                                                                       |     ✅      |   ✅    |
|                             | Server-side pagination (`page`, `perPage`, `totalItems`, `PaginationState`)                                        |     ✅      |   ✅    |
|                             | Signal resource as the source (`resource`, from `resource()` / `httpResource()`, incl. loading and error)          |     ✅      |   ✅    |
| **Sorting & Filtering**     | Column sorting (ASC/DESC)                                                                                          |     ✅      |   ✅    |
|                             | Default ordination                                                                                                 |     ✅      |   ✅    |
|                             | Global search (`searchable`)                                                                                       |     ✅      |   ✅    |
|                             | Custom global-search predicate (`searchFn`, `(item, term) => boolean`, client mode)                                |     ✅      |   ✅    |
|                             | Clear affordance inside the search box, shown while it holds a term                                                |     ✅      |   ✅    |
|                             | Inline column text filters                                                                                         |     ✅      |   ✅    |
|                             | Active-filter state on the filter cell (`hub-table__filter-cell--active`)                                          |     ✅      |   ✅    |
|                             | Clear-filters button (`hub-table__delete-filters-btn`)                                                             |     ✅      |   ✅    |
|                             | Column filter panel (`filter.mode: 'menu'`, operators, match all / match any)                                      |     ✅      |   ✅    |
|                             | Date-range filtering                                                                                               |     ✅      |   ✅    |
|                             | Number-range filtering                                                                                             |     ✅      |   ✅    |
|                             | Custom filter templates (`filterTpt` / `paginableTableFilter`)                                                     |     ✅      |   ✅    |
| **Selection & Interaction** | Single selection                                                                                                   |     ✅      |   ✅    |
|                             | Multiple selection                                                                                                 |     ✅      |   ✅    |
|                             | Select-all                                                                                                         |     ✅      |   ✅    |
|                             | Custom selection comparator (`compareFn`, decides when two values are the same record)                             |     ✅      |   ✅    |
|                             | Row click handling (`clickFn`)                                                                                     |     ✅      |   ✅    |
|                             | A clickable row is a tab stop and answers to Enter and Space                                                       |     ✅      |   ✅    |
|                             | Click marks the row while a selection is under way (`selectWhileSelecting`)                                        |     ✅      |   ✅    |
|                             | The keyboard reaches the selection through each row's own checkbox, not a stop on the row                          |     ✅      |   ✅    |
|                             | Sort state announced on the column (`aria-sort`), and no sort control where nothing sorts                          |     ✅      |   ✅    |
|                             | Every control named: sort, select, select-all, expand, column filters, page size                                   |     ✅      |   ✅    |
|                             | Column headers carry `scope="col"`; the table reports `aria-busy` while it loads                                   |     ✅      |   ✅    |
|                             | The row count is a live region, and the paginator marks the current page (`aria-current`)                          |     ✅      |   ✅    |
|                             | Dynamic row styling (`rowClass`)                                                                                   |     ✅      |   ✅    |
|                             | Row action buttons (per-row `buttons`)                                                                             |     ✅      |   ✅    |
|                             | Conditional row actions (`hidden` / `disabled`, boolean or predicate)                                              |     ✅      |   ✅    |
|                             | Row dropdown menus (nested `buttons`)                                                                              |     ✅      |   ✅    |
|                             | Conditional row menus (`hidden` / `disabled` on `PaginableTableDropdown`)                                          |     ✅      |   ✅    |
|                             | Built-in row menu markup, drawn when no actions adapter is registered — **deprecated since 22.16.0**               |     ✅      |   ❌    |
|                             | Batch actions (on selected items)                                                                                  |     ✅      |   ✅    |
| **Advanced Features**       | Expandable rows (master-detail)                                                                                    |     ✅      |   ✅    |
|                             | Sticky columns (start/end, multiple per side)                                                                      |     ✅      |   ✅    |
|                             | Sticky header on scroll (`stickyHeader`, or `options.scrollable` + `--hub-table-container-max-block-size`)         |     ✅      |   ✅    |
|                             | Sticky actions (`stickyActions`)                                                                                   |     ✅      |   ❌    |
|                             | Column visibility (`hidden`)                                                                                       |     ✅      |   ✅    |
|                             | Responsive layouts & breakpoints                                                                                   |     ✅      |   ✅    |
|                             | Resizable columns (`resizableColumns`, per-column `resizable`, `columnResize`, written back to `headers`)          |     ✅      |   ❌    |
|                             | Column widths (`width` / `minWidth` / `maxWidth` on the header, changeable at runtime)                             |     ✅      |   ❌    |
|                             | Loading / empty / no-data states                                                                                   |     ✅      |   ✅    |
|                             | Error state (`error`)                                                                                              |     ✅      |   ✅    |
| **Templates & Directives**  | Custom cell templates (`cellTpt` / `paginableTableCell`)                                                           |     ✅      |   ✅    |
|                             | Custom header templates (`headerTpt` / `paginableTableHeader`)                                                     |     ✅      |   ✅    |
|                             | Custom filter templates (`filterTpt` / `paginableTableFilter`)                                                     |     ✅      |   ✅    |
|                             | Custom row template (`rowTpt` / `paginableTableRow`)                                                               |     ✅      |   ❌    |
|                             | Custom expanding-row template                                                                                      |     ✅      |   ✅    |
|                             | Custom loading / error / no-results templates (projected)                                                          |     ✅      |   ❌    |
|                             | App-wide default state components (provider `states`)                                                              |     ✅      |   ✅    |
| **Configuration**           | App-wide input defaults (`providePaginable({ defaults })`)                                                         |     ✅      |   ❌    |
|                             | Agnostic form-controls adapter (`provideHubPaginableFormControls`)                                                 |     ✅      |   ✅    |
|                             | Hidden label for an adapter-built control (`label` + `labelType: 'visually-hidden'`)                               |     ✅      |   ❌    |
|                             | Accessible name guaranteed on an adapter-built control, whatever the adapter honours                               |     ✅      |   ❌    |
|                             | Agnostic row-actions adapter (`provideHubPaginableActions`)                                                        |     ✅      |   ✅    |
|                             | RTL layout                                                                                                         |     ✅      |   ✅    |
|                             | Internationalization (i18n)                                                                                        |     ✅      |   ✅    |
|                             | CSS variables theming                                                                                              |     ✅      |   ✅    |
|                             | Tokens settable from `:root`, a container or a route (no default declared on the component)                        |     ✅      |   ❌    |
|                             | Glass: translucent dropdown panels with blur under the `ng-hub-ui-ds` glass layer                                  |     ✅      |   ❌    |

## Paginable List (`hub-ui-list`)

| Feature                                              | Implemented | Example |
| :--------------------------------------------------- | :---------: | :-----: |
| Client-side pagination (`paginate`)                  |     ✅      |   ✅    |
| Selectable list (single / multiple, checkboxes)      |     ✅      |   ✅    |
| Custom item templates                                |     ✅      |   ✅    |
| Cards layout                                         |     ✅      |   ✅    |
| Nested / tree lists                                  |     ✅      |   ✅    |
| Drag & drop reordering (incl. cross-list & keyboard) |     ✅      |   ✅    |
| Drop rules per tree level (`canDropInto`)            |     ✅      |   ✅    |
| Batch actions                                        |     ✅      |   ✅    |
| Loading / error / empty states                       |     ✅      |   ✅    |
| Signal resource as the source (`resource`)           |     ✅      |   ✅    |
| CSS variables theming                                |     ✅      |   ✅    |

## Standalone Components & Directives

| Item                                                        | Implemented |                Example                 |
| :---------------------------------------------------------- | :---------: | :------------------------------------: |
| Standalone paginator (`hub-paginator` / `hub-ui-paginator`) |     ✅      |                   ✅                   |
| Distinct landmark names for two paginators (`placement`)    |     ✅      | ✅ _(shown by pagination positioning)_ |
| Range input (`hub-table-range-input`)                       |     ✅      | ❌ _(used inside advanced filtering)_  |

---

_Legend: **Implemented** = available in the library API. **Example** = a working interactive example exists in this repo and is shown in the documentation site._
