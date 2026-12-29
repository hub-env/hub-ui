# ng-hub-ui-paginable

[Español](./README.es.md) | **English**

## Documentation and Live Examples

This package is part of [Hub UI](https://hubui.dev/en/), a collection of Angular component libraries for standalone apps.

- Docs: https://hubui.dev/en/paginable/overview/
- Live examples: https://hubui.dev/en/paginable/examples/
- Hub UI: https://hubui.dev/en/
- Hub UI on GitHub (issues, roadmap and contributing): https://github.com/hub-env/hub-ui

## 🧩 Library Family `ng-hub-ui`

This library is part of the **ng-hub-ui** ecosystem:

- [**ng-hub-ui-accordion**](https://www.npmjs.com/package/ng-hub-ui-accordion) _(deprecated — use ng-hub-ui-panels)_
- [**ng-hub-ui-action-sheet**](https://www.npmjs.com/package/ng-hub-ui-action-sheet)
- [**ng-hub-ui-avatar**](https://www.npmjs.com/package/ng-hub-ui-avatar)
- [**ng-hub-ui-board**](https://www.npmjs.com/package/ng-hub-ui-board)
- [**ng-hub-ui-breadcrumbs**](https://www.npmjs.com/package/ng-hub-ui-breadcrumbs)
- [**ng-hub-ui-calendar**](https://www.npmjs.com/package/ng-hub-ui-calendar)
- [**ng-hub-ui-dropdown**](https://www.npmjs.com/package/ng-hub-ui-dropdown)
- [**ng-hub-ui-ds**](https://www.npmjs.com/package/ng-hub-ui-ds)
- [**ng-hub-ui-forms**](https://www.npmjs.com/package/ng-hub-ui-forms)
- [**ng-hub-ui-history**](https://www.npmjs.com/package/ng-hub-ui-history)
- [**ng-hub-ui-milestones**](https://www.npmjs.com/package/ng-hub-ui-milestones)
- [**ng-hub-ui-modal**](https://www.npmjs.com/package/ng-hub-ui-modal)
- [**ng-hub-ui-nav**](https://www.npmjs.com/package/ng-hub-ui-nav)
- [**ng-hub-ui-paginable**](https://www.npmjs.com/package/ng-hub-ui-paginable) ← You are here
- [**ng-hub-ui-panels**](https://www.npmjs.com/package/ng-hub-ui-panels)
- [**ng-hub-ui-portal**](https://www.npmjs.com/package/ng-hub-ui-portal)
- [**ng-hub-ui-skeleton**](https://www.npmjs.com/package/ng-hub-ui-skeleton)
- [**ng-hub-ui-sortable**](https://www.npmjs.com/package/ng-hub-ui-sortable)
- [**ng-hub-ui-spreadsheet**](https://www.npmjs.com/package/ng-hub-ui-spreadsheet)
- [**ng-hub-ui-stepper**](https://www.npmjs.com/package/ng-hub-ui-stepper)
- [**ng-hub-ui-utils**](https://www.npmjs.com/package/ng-hub-ui-utils)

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
- [🔍 Custom filters](#-custom-filters-filtertpt)
- [🧠 Pagination and Data Handling](#-pagination-and-data-handling)
- [🧬 PaginationState Interface](#-interface-paginationstatet)
- [🌍 Internationalization](#-internationalization-and-translation-management)
- [📊 Changelog](#-changelog)
- [🤝 Contribution](#-contribution)
- [☕ Support](#-support)
- [🏆 Contributors](#-contributors)
- [📄 License](#-license)

---

## 🚀 Quick Start

Get up and running with ng-hub-ui-paginable in less than 5 minutes:

### 1. Install

```bash
npm install ng-hub-ui-paginable
```

### 2. Import

```typescript
import { TableComponent } from 'ng-hub-ui-paginable';

@Component({
  imports: [TableComponent],
  // ...
})
```

### 3. Use

```html
<hub-ui-table
	[headers]="[{property: 'name', title: 'Name'}, {property: 'email', title: 'Email'}]"
	[data]="[{name: 'John', email: 'john@example.com'}]"
>
</hub-ui-table>
```

### 4. Advanced Features

```html
<hub-ui-table
	[headers]="headers"
	[data]="data"
	[searchable]="true"
	[selectable]="true"
	[(searchTerm)]="searchTerm"
	[(page)]="currentPage"
>
</hub-ui-table>
```

**💡 That's it!** You now have a fully functional data table with search, pagination, and selection.

---

## Form-controls synergy (optional, agnostic)

The table renders its primitive controls (global **search** input and the
**rows-per-page** selector) as native `<input>` / `<select>` by default — `ng-hub-ui-paginable`
has **no hard dependency** on a forms library. Provide the adapter shipped by
`ng-hub-ui-forms` once and those controls upgrade to `hub-input` / `hub-select`
automatically (dynamic component creation under the hood), with no template
changes:

```ts
import { provideHubPaginableFormControls } from 'ng-hub-ui-paginable';
import { hubFormControlAdapter } from 'ng-hub-ui-forms';

export const appConfig: ApplicationConfig = {
	providers: [provideHubPaginableFormControls(hubFormControlAdapter)]
};
```

To limit it to one table, provide the `HUB_PAGINABLE_FORM_CONTROLS` token in that
component's `providers` instead. Remove it and the table falls back to native
controls. See the ecosystem-wide
[Synergies & agnosticism](../../README.md#synergies--agnosticism) section.

---

## Row-actions synergy (optional, agnostic)

The table renders a row's buttons and menus itself by default. That markup is a second,
poorer implementation of a menu the button library already ships: it places its panel by hand
on the document body, so it neither flips when it does not fit nor follows a scrolling
container, and it is drawn in the table's own chrome rather than in the application's.

Provide the adapter shipped by `ng-hub-ui-buttons` and the table stops drawing them. It
_describes_ what a row offers and the adapter draws it with the real components — placement,
outside-click, Escape, scroll and focus already solved. **No hard dependency**, in either
direction:

```ts
import { provideHubPaginableActions } from 'ng-hub-ui-paginable';
import { hubActionsAdapter } from 'ng-hub-ui-buttons';

export const appConfig: ApplicationConfig = {
	providers: [provideHubPaginableActions(hubActionsAdapter)]
};
```

Nothing changes in how actions are declared: `variant`, `color`, `icon`, `hidden`, `disabled`
and `tooltip` stay the API, and a table already in use needs no edit to a single header. What
the adapter receives is fully resolved for the row — hidden actions are absent, predicates are
booleans, Observable labels are strings — so an adapter never has to know any of that is
possible.

To limit it to one table, provide the `HUB_PAGINABLE_ACTIONS` token in that component's
`providers` instead.

On a narrow table the adapter is also asked to fold a row's actions behind a single ⋮ trigger
(`collapsed` in the description, named by `moreLabel`), and the batch actions behind one more.
It is switched on with `actionsMenu` (off by default, same values as `list`), measured on the table's own box. A
row with a single action keeps it in view. Without an adapter the table keeps its built-in markup, which is deprecated as of
22.16.0 and warns once per application in production builds.

---

## ✨ Inspiration

This library arises from the need to offer highly configurable, accessible, and modern data visualization components for Angular applications, enabling integrated lists, tables, and pagination with full support for signals, reactive forms, and complete render customization.

## 📦 Description

`ng-hub-ui-paginable` provides three main components that work together seamlessly:

- **Table Component** (`<hub-ui-table>` or `<hub-table>`): Advanced data table with pagination, filtering, sorting, and selection
- **List Component** (`<hub-ui-list>` or `<hub-list>`): Hierarchical list with expandable items, selection, and custom templates
- **Paginator Component** (`<hub-paginator>`, `<hub-ui-paginator>` or `<paginable-table-paginator>`): Standalone pagination controls
- **Additional Components**: Icons, dropdowns, range inputs, and filter menus

All components are built as standalone Angular components with full Angular Signals support.

> ⚠️ **Breaking changes in v22.0.0**
> This major release restructures the List CSS API (the `.hub-list` block moves to the host, the `<ul>` becomes `.hub-list__items`), renames the `--hub-list-container-*` variables, and removes the non-functional `--hub-table-breakpoint-*` variables. `peerDependencies` stays at `>=18.0.0`, so Angular 18–22 remain supported.
> Review migration steps in [BREAKING_CHANGES.md](./BREAKING_CHANGES.md) before upgrading.

---

## 🎯 Features

### Core Features

- **🔄 Full Angular Signals Support**: Built with modern Angular Signals architecture using `model()`, `input()`, `computed()`, and `effect()`
- **📊 Flexible Data Input**: Compatible with separate or grouped inputs via `PaginationState` for seamless integration
- **🔍 Advanced Filtering**: Column-specific filters with multiple types (text, dropdown, boolean, date-range, number-range)
- **📋 Smart Sorting**: Ascending/descending column sorting with visual indicators
- **☑️ Row Selection**: Single or multiple row selection with batch operations and ControlValueAccessor support
- **📈 Expandable Content**: Collapsible row content for detailed views with custom templates
- **📄 Dual Pagination**: Automatic **client-side** pagination for plain arrays (in-memory search, filter, sort & slice) or **server-side** via `PaginationState` / `totalItems`
- **🎨 Template Customization**: Extensive custom templates for headers, cells, filters, states (empty, loading, error)
- **📱 Responsive Design**: Configurable responsive breakpoints for optimal mobile experience
- **♿ Accessibility Ready**: Built-in ARIA support and keyboard navigation
- **⚡ Performance Optimized**: Debounced search/filtering and efficient change detection
- **🌍 Internationalization**: Full i18n support with customizable translations (English/Spanish included)

### Advanced Features

- **📌 Sticky Columns**: Pin columns to start or end during horizontal scrolling
- **🎭 Dynamic Column Visibility**: Show/hide columns based on conditions, permissions, or user preferences
- **🔘 Action Buttons**: Row-level actions with dropdowns and conditional visibility
- **🎪 Custom Icons**: Support for FontAwesome, Material Icons, and Bootstrap Icons
- **🎨 Visual Variants**: Multiple styling options including striped, hoverable rows, and custom themes
- **🔍 Menu Filters**: Advanced filtering with dedicated filter panels
- **🧩 Multi-rule Menu Filters**: AND/OR operators, null checks, and match modes per rule
- **📋 Hierarchical Lists**: Tree-like data structures with expandable/collapsible nodes
- **🎛 Context-aware Pagination Theming**: Paginator styles can inherit Table/List theme tokens without duplicating paginator variables
- **↔️ Bottom Bar Layout Tokens**: Reorder and align paginator/settings/info blocks in both Table and List using CSS variables

## 🏗️ Component Architecture

### Library Structure

```
ng-hub-ui-paginable/
├── 📦 Core Components
│   ├── TableComponent        - Main data table with all features
│   ├── PaginatorComponent    - Standalone pagination controls
│   └── ListComponent - Hierarchical list with tree structure
├── 🎨 UI Components
│   ├── HubPaginableIconComponent - Multi-library icon support
│   ├── DropdownComponent     - Action dropdowns and menus
│   ├── MenuFilterComponent   - Advanced filtering interfaces
│   └── PaginableTableRangeInputComponent - Date/number range inputs
├── 🔧 Utility Components
│   └── ResizableComponent    - Column width adjustment
├── 📋 Template Directives
│   ├── PaginableTableHeaderDirective    - Custom headers
│   ├── PaginableTableCellDirective      - Custom cells
│   ├── PaginableTableFilterDirective    - Custom filters
│   ├── PaginableTableRowDirective       - Custom rows
│   ├── PaginableTableExpandingRowDirective - Expandable content
│   ├── PaginableTableLoadingDirective   - Loading states
│   ├── PaginableTableErrorDirective     - Error states
│   └── PaginableNoResultsDirective     - Empty states
├── ⚙️ Services
│   ├── PaginableService             - Core configuration
│   ├── HubTranslationService  - i18n management
│   └── PaginationService           - Pagination logic
└── 🎯 Utilities
    ├── Pipes (get, translate, ucfirst, etc.)
    ├── Interfaces (type definitions)
    ├── Constants (defaults, breakpoints)
    └── Utils (helper functions)
```

### Component Relationships

```
┌─────────────────────────────────────────────────────────────┐
│                    TableComponent                           │
│  ┌─────────────────────────────────────────────────────────┤
│  │ Header Row (with sorting, filtering, actions)           │
│  │ ├── PaginableTableHeaderDirective (custom headers)     │
│  │ ├── MenuFilterComponent (advanced filters)             │
│  │ └── ResizableDirective (column resizing)              │
│  ├─────────────────────────────────────────────────────────┤
│  │ Data Rows                                               │
│  │ ├── PaginableTableRowDirective (custom row templates)  │
│  │ ├── PaginableTableCellDirective (custom cell content)  │
│  │ ├── PaginableTableExpandingRowDirective (details)     │
│  │ └── DropdownComponent (row actions)                   │
│  ├─────────────────────────────────────────────────────────┤
│  │ State Templates                                         │
│  │ ├── PaginableTableLoadingDirective                    │
│  │ ├── PaginableTableErrorDirective                      │
│  │ └── PaginableNoResultsDirective                      │
│  └─────────────────────────────────────────────────────────┤
│                    PaginatorComponent                      │
└─────────────────────────────────────────────────────────────┘
```

### Data Flow Architecture

```
┌──────────────────┐    ┌─────────────────┐    ┌──────────────────┐
│   User Input     │    │  Angular Signals│    │  Component State │
│  ┌─────────────┐ │    │ ┌──────────────┐│    │ ┌──────────────┐ │
│  │ Search      │ │───▶│ │ searchTerm() ││───▶│ │ Filtered Data│ │
│  │ Filter      │ │    │ │ filters()    ││    │ │ Sorted Data  │ │
│  │ Sort        │ │    │ │ ordination() ││    │ │ Paginated    │ │
│  │ Select      │ │    │ │ page()       ││    │ │ Selected     │ │
│  └─────────────┘ │    │ └──────────────┘│    │ └──────────────┘ │
└──────────────────┘    └─────────────────┘    └──────────────────┘
           │                       │                        │
           │                       ▼                        │
           │            ┌─────────────────┐                 │
           │            │     Effects     │                 │
           │            │ ┌──────────────┐│                 │
           │            │ │ Debounced    ││                 │
           │            │ │ Updates      ││                 │
           │            │ │ Change       ││                 │
           │            │ │ Detection    ││                 │
           │            │ └──────────────┘│                 │
           │            └─────────────────┘                 │
           │                       │                        │
           └───────────────────────┼────────────────────────┘
                                   ▼
                        ┌─────────────────┐
                        │   Template      │
                        │     Render      │
                        │ ┌──────────────┐│
                        │ │ Table HTML   ││
                        │ │ Custom Tpls  ││
                        │ │ Pagination   ││
                        │ └──────────────┘│
                        └─────────────────┘
```

### Signal-Based Reactivity

The library leverages Angular Signals for optimal performance and reactivity:

```typescript
// Reactive data pipeline
data = signal<User[]>([]);
searchTerm = signal('');
filters = signal({});
ordination = signal<PaginableTableOrdination>();

// Computed derived state
filteredData = computed(() => {
	let result = this.data();

	// Apply search
	if (this.searchTerm()) {
		result = result.filter((item) => item.name.toLowerCase().includes(this.searchTerm().toLowerCase()));
	}

	// Apply filters
	const filters = this.filters();
	Object.keys(filters).forEach((key) => {
		if (filters[key]) {
			result = result.filter((item) => item[key] === filters[key]);
		}
	});

	// Apply sorting
	const sort = this.ordination();
	if (sort) {
		result.sort((a, b) => {
			const aVal = a[sort.property];
			const bVal = b[sort.property];
			return sort.direction === 'ASC' ? (aVal > bVal ? 1 : -1) : aVal < bVal ? 1 : -1;
		});
	}

	return result;
});

// Pagination computed
paginatedData = computed(() => {
	const filtered = this.filteredData();
	const page = this.page() || 1;
	const perPage = this.perPage() || 20;
	const start = (page - 1) * perPage;
	return filtered.slice(start, start + perPage);
});
```

---

## 🚀 Installation

```bash
npm install ng-hub-ui-paginable
```

## ⚙️ Usage

### Basic Table Setup

```typescript
import { Component, signal } from '@angular/core';
import { TableComponent } from 'ng-hub-ui-paginable';

@Component({
	selector: 'app-example',
	standalone: true,
	imports: [TableComponent],
	template: `
		<hub-ui-table
			[headers]="headers()"
			[data]="data()"
			[(page)]="page"
			[totalItems]="totalItems"
			[loading]="loading"
			[searchable]="true"
			[selectable]="true"
			[multiple]="true"
			[(searchTerm)]="searchTerm"
			[(ordination)]="ordination"
			[(filters)]="filters"
			[debounce]="300"
		>
		</hub-ui-table>
	`
})
export class ExampleComponent {
	// Data and pagination
	data = signal<User[]>([]);
	page = signal(1);
	totalItems = signal(0);
	loading = signal(false);

	// Search and filtering
	searchTerm = signal('');
	filters = signal({});

	// Sorting
	ordination = signal<PaginableTableOrdination>();

	// Column configuration
	headers = signal<PaginableTableHeader[]>([
		{
			property: 'name',
			title: 'User Name',
			sortable: true,
			filter: { type: 'text', placeholder: 'Search by name...' }
		},
		{
			property: 'email',
			title: 'Email',
			align: 'center'
		},
		{
			property: 'status',
			title: 'Status',
			filter: {
				type: 'dropdown',
				options: ['Active', 'Inactive'],
				placeholder: 'Select status...'
			}
		}
	]);
}
```

### List Component Usage

```html
<hub-ui-list
	[items]="items()"
	[selectable]="true"
	[bindLabel]="'name'"
	[bindChildren]="'children'"
	[options]="{ collapsed: false, searchable: true }"
	[clickFn]="onItemClick"
>
	<!-- Custom item template -->
	<ng-template listItemTpt let-data="data" let-depth="depth">
		<div class="d-flex align-items-center">
			<span [style.margin-left.px]="depth * 20"> {{ data.name }} </span>
			<span class="badge bg-secondary ms-auto"> {{ data.type }} </span>
		</div>
	</ng-template>
</hub-ui-list>
```

### List Component as Cards

Use the same component with `options.display = 'cards'` when you want a card-based root layout while keeping nested children rendered as a regular hierarchical list.

```html
<hub-ui-list
	[items]="products()"
	[bindLabel]="'name'"
	[bindChildren]="'children'"
	[options]="{
		display: 'cards',
		searchable: true,
		collapsed: true
	}"
>
</hub-ui-list>
```

### Standalone Paginator

```html
<hub-paginator [(page)]="currentPage" [numberOfPages]="totalPages()"> </hub-paginator>
```

## 🏗️ Table Headers Configuration (`PaginableTableHeader`)

The `PaginableTableHeader` interface is the core configuration for defining table columns. It provides extensive customization options for headers, sorting, filtering, actions, and visibility control.

### Basic Header Configuration

```typescript
const headers: PaginableTableHeader[] = [
	{
		property: 'name',
		title: 'User Name',
		sortable: true,
		align: 'start'
	},
	{
		property: 'email',
		title: 'Email Address',
		align: 'center',
		wrapping: 'nowrap'
	},
	{
		property: 'status',
		title: 'Status',
		align: 'end'
	}
];
```

### Header Properties Reference

| Property      | Type                                                     | Description                                           | Default          | Example                                              |
| ------------- | -------------------------------------------------------- | ----------------------------------------------------- | ---------------- | ---------------------------------------------------- |
| `property`    | `string`                                                 | **Required.** Data property to display in this column | -                | `'name'`, `'user.email'`                             |
| `title`       | `string \| Observable<string>`                           | Column header title. Can be static or reactive        | `property` value | `'User Name'`, `this.translate.get('user.name')`     |
| `icon`        | `string \| Icon`                                         | Icon to display in header                             | -                | `'fa-user'`, `{ type: 'material', value: 'person' }` |
| `align`       | `'start' \| 'end' \| 'center'`                           | Text alignment for column                             | `'start'`        | `'center'` for numbers                               |
| `sortable`    | `boolean`                                                | Enable sorting for this column                        | `false`          | `true`                                               |
| `wrapping`    | `'wrap' \| 'nowrap'`                                     | Text wrapping behavior                                | `'wrap'`         | `'nowrap'` for IDs                                   |
| `sticky`      | `'start' \| 'end'`                                       | Make column sticky during scroll                      | -                | `'end'` for actions                                  |
| `buttons`     | `Array<PaginableActionButton \| PaginableTableDropdown>` | Action buttons in this column                         | -                | See [Action Buttons](#action-buttons)                |
| `filter`      | `InputFilter \| DropdownFilter \| BooleanFilter`         | Filter configuration                                  | -                | See [Column Filters](#column-filters)                |
| `onlyButtons` | `boolean`                                                | Optimize layout for button-only columns               | `false`          | `true` for action columns                            |
| `hidden`      | `boolean \| Function`                                    | Control column visibility                             | `false`          | See [Column Visibility](#column-visibility)          |

### Column Visibility Control (`hidden` Property) 🆕

The `hidden` property provides powerful and flexible ways to control column visibility dynamically. It supports multiple types for different use cases:

#### 1. Static Boolean Visibility

Simple show/hide based on a fixed value:

```typescript
const headers: PaginableTableHeader[] = [
	{
		property: 'id',
		title: 'ID',
		hidden: false // Always visible
	},
	{
		property: 'internal_notes',
		title: 'Internal Notes',
		hidden: true // Always hidden
	}
];
```

#### 2. Dynamic Function-Based Visibility

Control visibility based on current application state:

```typescript
export class UsersComponent {
	showAdvancedColumns = signal(false);
	userRole = signal<'admin' | 'user'>('user');

	headers: PaginableTableHeader[] = [
		{
			property: 'name',
			title: 'Name'
			// Always visible
		},
		{
			property: 'email',
			title: 'Email',
			hidden: () => !this.showAdvancedColumns() // Reactive to signal changes
		},
		{
			property: 'salary',
			title: 'Salary',
			hidden: () => this.userRole() !== 'admin' // Permission-based visibility
		},
		{
			property: 'last_login',
			title: 'Last Login',
			hidden: () => this.userRole() !== 'admin' && !this.showAdvancedColumns()
		}
	];

	toggleAdvancedColumns() {
		this.showAdvancedColumns.update((show) => !show);
	}
}
```

#### 3. Asynchronous Promise-Based Visibility

For visibility that depends on API calls or async operations:

```typescript
export class UsersComponent {
	constructor(
		private permissionService: PermissionService,
		private configService: ConfigService
	) {}

	headers: PaginableTableHeader[] = [
		{
			property: 'sensitive_data',
			title: 'Sensitive Information',
			// Check permissions asynchronously
			hidden: () => this.permissionService.checkPermission('view.sensitive.data').then((hasPermission) => !hasPermission)
		},
		{
			property: 'feature_column',
			title: 'Feature Data',
			// Check feature flags
			hidden: () => this.configService.getFeatureFlag('show_feature_column').then((enabled) => !enabled)
		}
	];
}
```

#### 4. Reactive Observable-Based Visibility

For real-time visibility updates from streams or state management:

```typescript
export class UsersComponent {
	constructor(
		private store: Store,
		private websocketService: WebSocketService
	) {}

	headers: PaginableTableHeader[] = [
		{
			property: 'real_time_data',
			title: 'Live Data',
			// Visibility controlled by store state
			hidden: () => this.store.select(selectShowLiveData).pipe(map((showLive) => !showLive))
		},
		{
			property: 'admin_tools',
			title: 'Admin Tools',
			// Visibility from WebSocket updates
			hidden: () => this.websocketService.userRole$.pipe(map((role) => role !== 'admin'))
		}
	];
}
```

#### 5. Complex Visibility Logic

Combine multiple conditions for sophisticated visibility control:

```typescript
export class UsersComponent {
	screenSize = signal<'mobile' | 'tablet' | 'desktop'>('desktop');
	userPreferences = signal({ showOptionalColumns: true });
	isLoading = signal(false);

	headers: PaginableTableHeader[] = [
		{
			property: 'description',
			title: 'Description',
			hidden: () => {
				// Hide on mobile or when loading
				if (this.screenSize() === 'mobile' || this.isLoading()) {
					return true;
				}
				// Hide if user disabled optional columns
				return !this.userPreferences().showOptionalColumns;
			}
		}
	];

	@HostListener('window:resize')
	onResize() {
		const width = window.innerWidth;
		if (width < 768) {
			this.screenSize.set('mobile');
		} else if (width < 1024) {
			this.screenSize.set('tablet');
		} else {
			this.screenSize.set('desktop');
		}
	}
}
```

#### Template Usage Example

```html
<div class="table-controls mb-3">
	<button type="button" class="btn btn-outline-primary" (click)="toggleAdvancedColumns()">
		{{ showAdvancedColumns() ? 'Hide' : 'Show' }} Advanced Columns
	</button>

	<div class="form-check">
		<input class="form-check-input" type="checkbox" [(ngModel)]="userPreferences().showOptionalColumns" />
		<label class="form-check-label"> Show Optional Columns </label>
	</div>
</div>

<hub-ui-table [headers]="headers" [data]="users()" [loading]="isLoading()"> </hub-ui-table>
```

### Dynamic Column Management

You can also programmatically manage columns:

```typescript
export class DynamicTableComponent {
	availableColumns = [
		{ key: 'name', label: 'Name', required: true },
		{ key: 'email', label: 'Email', required: false },
		{ key: 'phone', label: 'Phone', required: false },
		{ key: 'department', label: 'Department', required: false }
	];

	selectedColumns = signal(new Set(['name', 'email']));

	headers = computed(() => {
		const selected = this.selectedColumns();
		return this.availableColumns
			.filter((col) => col.required || selected.has(col.key))
			.map((col) => ({
				property: col.key,
				title: col.label,
				hidden: !selected.has(col.key) && !col.required
			}));
	});

	toggleColumn(columnKey: string) {
		this.selectedColumns.update((selected) => {
			const newSelected = new Set(selected);
			if (newSelected.has(columnKey)) {
				newSelected.delete(columnKey);
			} else {
				newSelected.add(columnKey);
			}
			return newSelected;
		});
	}
}
```

### Best Practices for Column Visibility

1. **Performance**: Use signals and computed values for reactive visibility
2. **UX**: Provide clear UI controls for users to manage column visibility
3. **Persistence**: Consider saving column preferences to localStorage or user settings
4. **Accessibility**: Ensure hidden columns are properly handled by screen readers
5. **Mobile**: Hide non-essential columns on smaller screens automatically
6. **Permissions**: Use the hidden property for role-based column access control

## 🔧 Resizable Columns

Set `resizableColumns` (or `resizableColumns: true` in `providePaginable({ defaults })`) and every data column gets a
handle on its inline-end edge. Columns that hold only buttons, and the selection column, are never resizable; a header can
opt out or in with `resizable`.

```html
<hub-ui-table [(headers)]="headers" [data]="rows" resizableColumns (columnResize)="onResize($event)" />
```

```typescript
headers: PaginableTableHeader[] = [
	{ property: 'name', title: 'Name', width: 220, minWidth: 120, maxWidth: 400 },
	{ property: 'email', title: 'Email', width: '30%' },
	{ property: 'role', title: 'Role' } // takes what is left
];
```

- **Widths live on the column definition.** When a resize finishes, the table writes the new pixel width into `headers`
  (a plain string header is turned into `{ title, property, width }`), so `[(headers)]` always reflects it and you can
  persist it. `columnResize` fires once per finished gesture and once per keyboard step, never while dragging.
- **Changing a width at runtime** is giving the header a new `width` (a new `headers` array); it wins over any earlier resize.
- **Keyboard:** the handle is a focusable `role="separator"`. Left/Right arrows move it by 10 px (Shift: 50 px), Home/End
  jump to `minWidth` / `maxWidth`. In RTL the arrows are mirrored.
- Any width on any column switches the table to `table-layout: fixed`; a table wider than its container scrolls inside it.

## 📱 Layouts

A table can draw its records in three ways: the ordinary **table**, a **list** of stacked cards and a **grid** of cards.
`list`, `grid` and `actionsMenu` decide when each one applies, always against **the table's own box** rather than the
viewport, so the same table is a table in a wide column and a list in a side panel.

| Value                               | Meaning                                                                                          |
| ----------------------------------- | ------------------------------------------------------------------------------------------------ |
| `false` (default)                   | Never.                                                                                           |
| `true`                              | Always, including on the server and before the first measurement.                                |
| `'sm'` `'md'` `'lg'` `'xl'` `'xxl'` | While the table is narrower than 576, 768, 992, 1200 or 1400 px.                                 |
| Any CSS length (`'36rem'`)          | While the table is narrower than that. An invalid value stays off and warns once in development. |

```html
<!-- table above 992 px, grid down to 576 px, list below -->
<hub-ui-table [headers]="headers" [data]="rows" grid="lg" list="sm" />
```

- **Which layout wins.** Among the active triggers the narrowest one wins, and a tie goes to the list. `grid="lg" list="sm"`
  is a table from 992 px, a grid from 576 to 991 px and a list below; `[grid]="true" list="sm"` is a grid that becomes a list
  below 576 px.
- **Automatic cards.** Every visible column is stacked as `title: value`, the row actions and the selection box stay in the
  card.
- **One row of controls above the cards.** It holds the search box, your own [`toolbar`](#layouts-toolbar), a «Filters» button
  that unfolds the column filters and says how many are set, and a select that sorts by any sortable column in either
  direction. The select-all box and the batch actions share the line under it.
- <a id="layouts-toolbar"></a>**Your own buttons in that row.** `toolbar` takes a template and draws it only in cards, for
  instance to open the filters a wide page shows above the table.

    ```html
    <ng-template #tools><button type="button" (click)="openFilters()">Filters</button></ng-template>
    <hub-ui-table [headers]="headers" [data]="rows" list="sm" [toolbar]="tools" />
    ```

- **Your own card.** Project an `<ng-template hubTableCard let-row let-index="index">` and each card draws it instead of the
  per-column lines. The selection box, the row actions and the row click stay the table's.

    ```html
    <hub-ui-table [headers]="headers" [data]="rows" grid="lg" list="sm">
    	<ng-template hubTableCard let-row let-index="index">
    		<strong>{{ row.name }}</strong>
    		<span>{{ row.city }}</span>
    	</ng-template>
    </hub-ui-table>
    ```

- **It follows the table's width, not the viewport.** A CSS container query cannot read a width handed in as an input, so a
  `ResizeObserver` makes the comparison and the stylesheet reacts to the `hub-table--cards`, `hub-table--list` and
  `hub-table--grid` classes it sets on the host. The table's width has to come from its container, not from its rows. The
  observer only exists while some trigger is a width; `true` and `false` need none.
- **Accessibility:** the markup stays a table. Explicit `table`, `rowgroup`, `row`, `columnheader` and `cell` roles are
  added while the cards are on, because browsers drop table semantics from elements that stop being `display: table-*`.
  Each automatic line carries its column title as real text, so a screen reader announces `Name: Ada`.
- **Custom cell templates** (`cellTpt`) are used as they are, below their title. Columns without a `title`, and the
  actions column whatever it is called, get no label.
- **An empty value** is drawn as a dash after its title (`Phone: —`). A `0`, a "No", an icon or a component counts as a value.
- **Column filters** show their column title above the field once unfolded.
- **Expanding rows** take the full width right under their card. What is inside them is your markup and is left as it is.
- **Not converted:** a `hubPaginableTableRow` template is your markup and is left as it is.
- **Styling:** the cards read `--hub-table-list-*` tokens that fall back to their `--hub-list-*` twins, and the grid adds
  `--hub-table-grid-min-width` and `--hub-table-grid-gap`. See the
  [CSS variables reference](docs/css-variables-reference.md#layouts-table).

## 🎪 Additional Components

### Icon Component (`<hub-paginable-icon>`)

Draws the `Icon` descriptor the table's own configuration carries — a class string, or
`{ type, value, variant }` for FontAwesome, Material Symbols and Bootstrap Icons. It is not a
general-purpose icon component: `ng-hub-ui-icons` is, with its registry, packs and
`--hub-icon-*` tokens.

> **`<hub-icon>` no longer matches this component, from 22.22.0.** That element name belongs to
> `ng-hub-ui-icons`; while both packages claimed it, a component importing the two could not
> write `<hub-icon>` at all — Angular rejected the template with NG8023. Write
> `<hub-paginable-icon>`, or `<ng-hub-ui-icon>`, which has always matched too. The exported class
> is `HubPaginableIconComponent`; the old `HubIconComponent` name still resolves as a deprecated
> alias and goes in 23.0.0. See `BREAKING_CHANGES.md`.

```html
<!-- FontAwesome icon -->
<hub-paginable-icon [config]="{ type: 'font-awesome', value: 'user' }"></hub-paginable-icon>

<!-- Material icon -->
<hub-paginable-icon [config]="{ type: 'material', value: 'person', variant: 'outlined' }"></hub-paginable-icon>

<!-- Bootstrap icon -->
<hub-paginable-icon [config]="{ type: 'bootstrap', value: 'person-fill' }"></hub-paginable-icon>
```

### Row Menus (`PaginableTableDropdown`)

A row menu is configuration, not markup: it is declared in `header.buttons` or in
`batchActions` and the table draws it. The shape it takes is this one.

> The panel itself is `DropdownComponent` (`<hub-dropdown>` or `<hub-ui-dropdown>`), which the
> table uses internally; the older `PaginableTableDropdownComponent` (`<hub-table-dropdown>`)
> is **deprecated since 22.16.0**. Register an actions adapter with
> `provideHubPaginableActions(hubActionsAdapter)` from `ng-hub-ui-buttons` and the table draws
> its menus with the design system's dropdown instead. The deprecated component is still
> exported so that upgrading breaks nobody, but it positions its panel by hand on
> `document.body`, so it neither flips when it does not fit nor closes on `Escape`.
>
> When the button you project into `hub-dropdown` shows only an icon, name it with `toggleLabel`:
> `<hub-dropdown toggleLabel="Filter by city">`.

```typescript
interface PaginableTableDropdown {
	title?: string | Observable<string>; // Supports reactive translations
	tooltip?: string | Observable<string>; // Supports reactive translations
	icon?: string;
	color?: string;
	buttons: PaginableActionButton[];
	position?: 'left' | 'right' | 'start' | 'end';
	fill?: 'clear' | 'outline';
	hidden?: boolean | ((row: TableRow) => boolean); // The menu does not exist for this row
	disabled?: boolean | ((row: TableRow) => boolean); // It exists and cannot be opened right now
}

interface PaginableActionButton<T = any> {
	title?: string | Observable<string>; // Button text (supports Observable)
	label?: string | Observable<string>; // Display label (priority over title)
	tooltip?: string | Observable<string>; // Hover tooltip (supports Observable)
	icon?: string | Icon;
	handler?: (event: TableRowEvent<T>) => void;
	hidden?: boolean | ((row: TableRow<T>) => boolean); // The action does not exist for this row
	disabled?: boolean | ((row: TableRow<T>) => boolean); // It exists and cannot be taken right now
	variant?: 'default' | 'solid' | 'soft' | 'outline' | 'ghost'; // default: 'default'
	color?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral' | (string & {});
	classlist?: string[] | string;
	holdToConfirm?: boolean; // Press and hold before the handler runs (needs an actions adapter that supports it)
	holdLabel?: string | Observable<string>; // Instruction announced with a hold-to-confirm button
}
```

> **Tip**: Use `Observable<string>` for reactive translations with `HubTranslationService` or any i18n library.

#### Appearance (`variant` / `color`)

The table draws these buttons itself, so `hubButton` cannot skin them — its appearance
rules are `:host(...)`-scoped and match nothing on an element the primitive did not
create. `variant` and `color` take the same vocabulary, and the tints ship with the table,
built with the primitive's own arithmetic, so the two read the same side by side:

```typescript
buttons: [
	{ icon: 'icon--ph--eye', tooltip: 'View', handler: view }, // plain bordered
	{ icon: 'icon--ph--pencil', variant: 'soft', color: 'primary', handler: edit },
	{ icon: 'icon--ph--trash', variant: 'soft', color: 'danger', handler: remove },
	{ icon: 'icon--ph--dots-three-vertical', variant: 'ghost', handler: more } // neutral
];
```

`default` is the default and takes **no** colour — it is the plain bordered button this
table has always drawn, and colouring it would be giving it a variant by the back door. A
variant that names no colour is `neutral`, not colourless.

### Range Input Component (`<hub-table-range-input>`)

Specialized component for number and date range filters:

```html
<hub-table-range-input [type]="'number'" [formControl]="rangeControl" />
```

`label` goes before "From" and "To" in the accessible name of each field. The table passes the column title:

```html
<hub-table-range-input type="number" label="Price" [formControl]="rangeControl" />
```

### Menu Filters (automatic in `mode: 'menu'`)

Menu filters are rendered automatically when a column filter uses `mode: 'menu'`.
You do not need to use a dedicated component directly; the table wires the menu filter
based on the header configuration and the `filters` model.

```typescript
import { MenuFilterOperators, StringMatchModes } from 'ng-hub-ui-paginable';

const headers: PaginableTableHeader[] = [
	{
		property: 'name',
		title: 'Name',
		filter: { type: 'text', mode: 'menu' }
	}
];

filters = signal({
	name: {
		operator: MenuFilterOperators.And,
		rules: [{ value: 'john', matchMode: StringMatchModes.Contains }]
	}
});
```

Note: Null checks use `NullMatchModes.IsNull` / `NullMatchModes.IsNotNull` and do not
require a value.

### Action Buttons

Configure action buttons in table columns for row-level operations:

```typescript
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
				handler: (row) => this.editUser(row.data),
				hidden: (row) => !row.data.canEdit,
				disabled: (row) => row.data.status === 'cancelled',
				tooltip: 'A cancelled record cannot be edited'
			},
			{
				title: 'More Actions',
				tooltip: 'Show more options',
				buttons: [
					{ label: 'Archive', tooltip: 'Archive item', handler: (row) => this.archiveUser(row.data) },
					{ label: 'Delete', tooltip: 'Delete item', handler: (row) => this.deleteUser(row.data) }
				]
			}
		]
	}
];
```

#### Action Buttons with Reactive Translations

All button properties (`title`, `label`, `tooltip`) support `Observable<string>` for reactive internationalization:

```typescript
import { HubTranslationService } from 'ng-hub-ui-utils';

@Component({...})
export class MyComponent {
  constructor(private translate: HubTranslationService) {}

  headers: PaginableTableHeader[] = [
    {
      property: 'actions',
      title: this.translate.get('TABLE.ACTIONS'),  // Observable<string>
      onlyButtons: true,
      buttons: [
        {
          icon: 'fa-edit',
          label: this.translate.get('BUTTONS.EDIT'),      // Changes when language changes
          tooltip: this.translate.get('TOOLTIPS.EDIT'),   // Changes when language changes
          handler: (row) => this.edit(row.data)
        },
        {
          title: this.translate.get('BUTTONS.MORE'),
          tooltip: this.translate.get('TOOLTIPS.MORE_OPTIONS'),
          buttons: [
            { label: this.translate.get('BUTTONS.DELETE'), handler: (row) => this.delete(row.data) }
          ]
        }
      ]
    }
  ];
}
```

### Column Filters

Add filtering capabilities to columns with various filter types:

#### Text Filter

```typescript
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

```typescript
{
  property: 'status',
  title: 'Status',
  filter: {
    type: 'dropdown',
    mode: 'menu',
    options: ['Active', 'Inactive', 'Pending'],
    placeholder: 'Select status...'
  }
}
```

#### Boolean Filter

```typescript
{
  property: 'verified',
  title: 'Verified',
  filter: {
    type: 'boolean',
    mode: 'row',
    trueLabel: 'Verified',
    falseLabel: 'Not Verified'
  }
}
```

#### Date Range Filter

```typescript
{
  property: 'created_at',
  title: 'Created Date',
  filter: {
    type: 'date-range',
    mode: 'menu',
    placeholder: 'Select date range...'
  }
}
```

#### Number Range Filter

```typescript
{
  property: 'price',
  title: 'Price',
  filter: {
    type: 'number-range',
    mode: 'row',
    placeholder: 'Min - Max price'
  }
}
```

### Filter Modes

Filters can be displayed in two modes:

- **`row`**: Filter appears directly under the column header in a dedicated filter row
- **`menu`**: Filter appears in a dropdown menu accessible via a filter button in the header

### Menu Filter Value Shape

When a filter uses `mode: 'menu'`, the value stored in `filters` is a structured
`MenuFilterValue` (operator + rules). For `row` filters, the value is the raw input
value (string/number/boolean/date).

```typescript
import { MenuFilterOperators, StringMatchModes } from 'ng-hub-ui-paginable';

filters = signal({
	name: {
		operator: MenuFilterOperators.And,
		rules: [{ value: 'john', matchMode: StringMatchModes.Contains }]
	}
});
```

### Available Filter Types

| Type           | Description                       | Input Controls              |
| -------------- | --------------------------------- | --------------------------- |
| `text`         | Text search filter                | Single text input           |
| `number`       | Numeric value filter              | Single number input         |
| `number-range` | Range of numeric values           | Two number inputs (min/max) |
| `date`         | Single date filter                | Date picker                 |
| `date-range`   | Date range filter                 | Two date pickers (from/to)  |
| `boolean`      | True/false filter                 | Dropdown with custom labels |
| `dropdown`     | Selection from predefined options | Dropdown/select control     |

## 🪄 API Reference

### Table Component (`<hub-ui-table>`)

#### Inputs

| Name                   | Type                                                         | Default             | Description                                                                                                                                                                                                                                                                                                                                                                                             |
| ---------------------- | ------------------------------------------------------------ | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `headers`              | `PaginableTableHeader[]`                                     | `[]`                | Column definitions with titles, sorting, filtering, and actions.                                                                                                                                                                                                                                                                                                                                        |
| `data`                 | `T[]` or `PaginationState<T>`                                | `[]`                | Table data. A plain array → client-side mode (in-memory pagination); a `PaginationState` → server mode.                                                                                                                                                                                                                                                                                                 |
| `resource`             | `HubPaginableResource<T>`                                    | `null`              | A `resource()` / `httpResource()` bound whole: its value feeds the rows exactly as `data` does, `isLoading()` the loading state and `error()` the error state. Wins over `data`; paging never calls `reload()`.                                                                                                                                                                                         |
| `id`                   | `string`                                                     | generated           | Identifier of this table instance. Defaults to a generated unique id, so two tables on a page never share one.                                                                                                                                                                                                                                                                                          |
| `page`                 | `number`                                                     | `null`              | Current page number (1-based, model signal). Defaulted to `1` automatically in client-side mode.                                                                                                                                                                                                                                                                                                        |
| `perPage`              | `number`                                                     | `10`                | Number of items per page (model signal).                                                                                                                                                                                                                                                                                                                                                                |
| `perPageOptions`       | `number[]`                                                   | `[10, 20, 50, 100]` | Available options for items per page.                                                                                                                                                                                                                                                                                                                                                                   |
| `totalItems`           | `number`                                                     | `null`              | Total items across all pages. Setting it selects **server mode** (the table renders `data` as-is).                                                                                                                                                                                                                                                                                                      |
| `searchable`           | `boolean`                                                    | `true`              | Whether to show the global search input.                                                                                                                                                                                                                                                                                                                                                                |
| `searchTerm`           | `string`                                                     | `''`                | Current search term (model signal).                                                                                                                                                                                                                                                                                                                                                                     |
| `searchFn`             | `(item: T, term: string) => boolean`                         | `null`              | Decides whether a row survives the global search, replacing the scan of the searchable columns. Client mode only; the term arrives trimmed and lowercased. Same contract as `hub-list`.                                                                                                                                                                                                                 |
| `compareFn`            | `(a: T, b: T) => boolean`                                    | `null`              | Decides when two selection values are the same record, in `markSelected` and in both toggles. Receives what the selection stores: the row data, or the `bindValue` property when one is set.                                                                                                                                                                                                            |
| `selectable`           | `SelectionTypes \| boolean \| null`                          | `null`              | Selection mode. `'single'` / `true` picks one row and draws a radio, `'multiple'` picks many and draws a checkbox, `false` / `null` disables selection.                                                                                                                                                                                                                                                 |
| `multiple`             | `boolean`                                                    | `false`             | Whether multiple row selection is allowed.                                                                                                                                                                                                                                                                                                                                                              |
| `selectWhileSelecting` | `boolean`                                                    | `false`             | While at least one row is selected, a row click marks it instead of running `clickFn`. Off by default; the touch pattern for picking several rows without losing them to a navigation. It is a pointer shortcut only: the keyboard marks a row through the row's own checkbox, which is a tab stop already, so the row is given one of its own only when `clickFn` makes it a control in its own right. |
| `resizableColumns`     | `boolean`                                                    | `false`             | Shows a resize handle on every data column. Default from `providePaginable({ defaults: { resizableColumns } })`. See [Resizable Columns](#-resizable-columns).                                                                                                                                                                                                                                          |
| `flush`                | `boolean`                                                    | `false`             | Drops the outer border, the radius, the head rule and the cell padding, keeping the row divider. For a table of choices inside a dialog, where the surface already drew the frame.                                                                                                                                                                                                                      |
| `bindValue`            | `string`                                                     | `null`              | Property used to uniquely identify selected items.                                                                                                                                                                                                                                                                                                                                                      |
| `ordination`           | `PaginableTableOrdination`                                   | `null`              | Current sorting configuration (model signal).                                                                                                                                                                                                                                                                                                                                                           |
| `filters`              | `Record<string, any>`                                        | `{}`                | Active column filters (model signal).                                                                                                                                                                                                                                                                                                                                                                   |
| `debounce`             | `number`                                                     | `0`                 | Debounce time in ms for search and filter inputs.                                                                                                                                                                                                                                                                                                                                                       |
| `loading`              | `boolean`                                                    | `false`             | Loading state indicator (model signal).                                                                                                                                                                                                                                                                                                                                                                 |
| `error`                | `unknown`                                                    | `null`              | Error state holder (model signal). Any truthy value renders the error state.                                                                                                                                                                                                                                                                                                                            |
| `loadingComponent`     | `PaginableStateDefault`                                      | `null`              | Component drawn for the loading state on this table, ahead of the application-wide default.                                                                                                                                                                                                                                                                                                             |
| `errorComponent`       | `PaginableStateDefault`                                      | `null`              | Component drawn for the error state on this table, ahead of the application-wide default.                                                                                                                                                                                                                                                                                                               |
| `noResultsComponent`   | `PaginableStateDefault`                                      | `null`              | Component drawn for the empty state on this table, ahead of the application-wide default.                                                                                                                                                                                                                                                                                                               |
| `paginate`             | `boolean`                                                    | `true`              | Enables pagination. With a plain array and no `totalItems`, this turns on automatic client-side mode. `false` renders the whole array unpaginated.                                                                                                                                                                                                                                                      |
| `paginationPosition`   | `'top' \| 'bottom' \| 'both'`                                | `'bottom'`          | Where to display pagination controls.                                                                                                                                                                                                                                                                                                                                                                   |
| `paginationInfo`       | `boolean`                                                    | `true`              | Whether to show pagination info (e.g., "Showing 1 to 10 of 100").                                                                                                                                                                                                                                                                                                                                       |
| `stickyActions`        | `boolean`                                                    | `false`             | Whether action buttons should stick during scrolling.                                                                                                                                                                                                                                                                                                                                                   |
| `stickyHeader`         | `boolean`                                                    | `false`             | Pins the `<thead>` to the top while the body scrolls, inside any scroll container. Offset via `--hub-table-head-sticky-top`.                                                                                                                                                                                                                                                                            |
| `flushFields`          | `boolean`                                                    | `false`             | Drops the frame from the form controls rendered inside cells, so an editable table reads as a table and not as a grid of inputs. A field that fails validation is ringed in red and shows its message in a tooltip on hover instead of under the control, so the row keeps its height (needs `ng-hub-ui-forms` 22.44.0).                                                                                |
| `batchActions`         | `Array<PaginableTableDropdown \| PaginableActionButton>`     | `[]`                | Actions available for selected rows.                                                                                                                                                                                                                                                                                                                                                                    |
| `responsive`           | `TableBreakpoint`                                            | `null`              | Responsive breakpoint for table layout.                                                                                                                                                                                                                                                                                                                                                                 |
| `list`                 | `boolean \| 'sm' \| 'md' \| 'lg' \| 'xl' \| 'xxl' \| string` | `false`             | When records are drawn as a list of cards: `true` always, a breakpoint name or a CSS length while the table's own box is narrower than it. See [Layouts](#-layouts).                                                                                                                                                                                                                                    |
| `grid`                 | `boolean \| 'sm' \| 'md' \| 'lg' \| 'xl' \| 'xxl' \| string` | `false`             | The same trigger for a responsive grid of cards. With both active the narrower trigger wins; a tie goes to the list.                                                                                                                                                                                                                                                                                    |
| `actionsMenu`          | `boolean \| 'sm' \| 'md' \| 'lg' \| 'xl' \| 'xxl' \| string` | `false`             | The same trigger for folding a row's actions behind one «More actions» ⋮ menu, and the batch actions behind «Batch actions». Needs the actions adapter (`provideHubPaginableActions`). A row with one action keeps it in view.                                                                                                                                                                          |
| `toolbar`              | `TemplateRef<unknown> \| null`                               | `null`              | Content for the row of the search box while the records are drawn as cards. See [Layouts](#layouts-toolbar).                                                                                                                                                                                                                                                                                            |
| `options`              | `PaginableTableOptions`                                      | `{}`                | Visual configuration (cursor, hover, striped, variant).                                                                                                                                                                                                                                                                                                                                                 |
| `clickFn`              | `(event: TableRowEvent<T>) => void`                          | `null`              | Handler for row click events.                                                                                                                                                                                                                                                                                                                                                                           |
| `rowClass`             | `string \| ((item: T) => string)`                            | `null`              | Custom CSS class for a row. Can be a fixed string or a function that returns a class based on item data.                                                                                                                                                                                                                                                                                                |

#### Outputs & Events

The table component implements `ControlValueAccessor`, enabling two-way binding with `[(ngModel)]` or reactive forms:

```html
<!-- With ngModel -->
<hub-ui-table [(ngModel)]="selectedItems" [multiple]="true"> </hub-ui-table>

<!-- With reactive forms -->
<hub-ui-table [formControl]="selectedItemsControl"> </hub-ui-table>

<!-- Row click events -->
<hub-ui-table [clickFn]="handleRowClick"> </hub-ui-table>
```

**Column Resize Event (`columnResize`, `PaginableColumnResizeEvent`):**

```typescript
interface PaginableColumnResizeEvent {
	property: string; // Resized column
	width: number; // New width in px
	previousWidth: number; // Width before the gesture in px
	header: PaginableTableHeader; // Definition as written back into `headers`
}
```

**Row Click Event (`TableRowEvent<T>`):**

```typescript
interface TableRowEvent<T> {
	data: T; // Row data
	selected: boolean; // Selection state
	collapsed: boolean; // Expansion state
	event: MouseEvent; // Original mouse event
}
```

### List Component (`<hub-ui-list>`)

#### Inputs

| Name                 | Type                                                         | Default        | Description                                                                                                                                                                                                                                                                                                                                              |
| -------------------- | ------------------------------------------------------------ | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `items`              | `T[]`                                                        | `[]`           | Hierarchical list data.                                                                                                                                                                                                                                                                                                                                  |
| `resource`           | `HubPaginableResource<T>`                                    | `null`         | A `resource()` / `httpResource()` bound whole: its value feeds the items (an array, or a `PaginationState` that also sets page, size and total), `isLoading()` the loading state and `error()` the error state. Wins over `items`; paging never calls `reload()`.                                                                                        |
| `bindValue`          | `string`                                                     | `null`         | Property for unique item identification.                                                                                                                                                                                                                                                                                                                 |
| `bindLabel`          | `string`                                                     | `'label'`      | Property to display as item label.                                                                                                                                                                                                                                                                                                                       |
| `bindChildren`       | `string`                                                     | `'children'`   | Property containing child items.                                                                                                                                                                                                                                                                                                                         |
| `selectable`         | `SelectionTypes \| boolean \| null`                          | `null`         | Selection mode. `'single'` / `true` picks one item (radio), `'multiple'` picks many (checkbox), `false` / `null` disables selection.                                                                                                                                                                                                                     |
| `options`            | `PaginableTableOptions`                                      | `{}`           | Visual and behavioral options.                                                                                                                                                                                                                                                                                                                           |
| `paginate`           | `boolean`                                                    | `false`        | Enables the built-in paginator under the list.                                                                                                                                                                                                                                                                                                           |
| `page`               | `number`                                                     | `1`            | Current page (model signal).                                                                                                                                                                                                                                                                                                                             |
| `perPage`            | `number`                                                     | `10`           | Items per page (model signal).                                                                                                                                                                                                                                                                                                                           |
| `perPageOptions`     | `number[]`                                                   | `[10, 20, 50]` | Options offered in the per-page selector.                                                                                                                                                                                                                                                                                                                |
| `totalItems`         | `number`                                                     | `0`            | Total items across all pages (model signal). Leave it at `0` to let the list count what it holds.                                                                                                                                                                                                                                                        |
| `loading`            | `boolean`                                                    | `false`        | Loading state indicator (model signal).                                                                                                                                                                                                                                                                                                                  |
| `error`              | `unknown`                                                    | `null`         | Error state holder (model signal). Any truthy value renders the error state.                                                                                                                                                                                                                                                                             |
| `loadingComponent`   | `PaginableStateDefault`                                      | `null`         | Component drawn for the loading state on this list, ahead of the application-wide default.                                                                                                                                                                                                                                                               |
| `errorComponent`     | `PaginableStateDefault`                                      | `null`         | Component drawn for the error state on this list, ahead of the application-wide default.                                                                                                                                                                                                                                                                 |
| `noResultsComponent` | `PaginableStateDefault`                                      | `null`         | Component drawn for the empty state on this list, ahead of the application-wide default.                                                                                                                                                                                                                                                                 |
| `sortable`           | `boolean`                                                    | `false`        | Enables drag-and-drop reordering (native HTML5 drag, with a Pointer Events fallback for touch).                                                                                                                                                                                                                                                          |
| `dragGroup`          | `string`                                                     | `null`         | Shared drag group. Lists with the same non-null group can exchange items; `null` allows in-list reordering only.                                                                                                                                                                                                                                         |
| `sortDisabled`       | `(item: T) => boolean`                                       | `() => false`  | Predicate marking an item as non-draggable.                                                                                                                                                                                                                                                                                                              |
| `canDropInto`        | `(item: T, parentItem: T \| null, depth: number) => boolean` | `() => true`   | Whether a dragged item may land in a collection, given its owning item (`null` for the root) and its depth. Keeps the levels of a tree apart; a refused collection shows no placeholder and takes no drop.                                                                                                                                               |
| `keyboardSortable`   | `boolean`                                                    | `false`        | Opt-in keyboard reordering on the focusable row: `Space`/`Enter` to pick up and drop, arrows to move, `Escape` to cancel.                                                                                                                                                                                                                                |
| `batchActions`       | `Array<PaginableTableDropdown \| PaginableActionButton>`     | `[]`           | Actions for selected items.                                                                                                                                                                                                                                                                                                                              |
| `clickFn`            | `(event: ListClickEvent<T>) => void`                         | `null`         | Handler for item click events. The event carries the **item** in `item`, its label in `value` (per `bindLabel`), a group's children as items in `children`, plus `selected`, `collapsed`, `depth`, `index` and the native `mouseEvent`.                                                                                                                  |
| `searchTerm`         | `string`                                                     | `''`           | The term the list is filtered by while `options.searchable` is on. A model, so it can be driven and read from outside.                                                                                                                                                                                                                                   |
| `searchFn`           | `(item: T, term: string) => boolean`                         | `null`         | How an item is matched. The default reads `bindLabel`; a group survives while any descendant matches. `hub-table` takes the same contract.                                                                                                                                                                                                               |
| `rowClass`           | `string \| ((item: T) => string)`                            | `null`         | Custom CSS class for a list item. Can be a fixed string or a function that returns a class based on item data.                                                                                                                                                                                                                                           |
| `connected`          | `boolean`                                                    | `false`        | Draws a vertical connector between consecutive items for a timeline / pipeline look (list display only, skipped in cards). Themed via `--hub-list-connector-color` / `-width` / `-style` / `-offset`.                                                                                                                                                    |
| `flush`              | `boolean`                                                    | `false`        | Draws the list as a list rather than a stack of cards: no border, radius or surface per row, a rule between them instead. Themed via `--hub-list-divider-width` / `-color`. Applies to the cards display too. An input rather than CSS because the token defaults sit on the host, where a consumer class ties on specificity and loses on source order. |

Theming it from a stylesheet instead of a template — every list in a region, without touching
the markup — is the `hub-list-flush` mixin:

```scss
@use 'ng-hub-ui-paginable/styles/mixins/list-theme' as *;

.booking-dialog hub-list {
	@include hub-list-flush($divider-color: var(--hub-sys-color-border-subtle));
}
```

The component includes that same mixin under `:host(.hub-list--flush)`, so the input and the
mixin cannot drift apart.

#### Outputs

| Name     | Payload            | Description                                                                                                                    |
| -------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `sorted` | `ListSortEvent<T>` | Emitted by the **destination** list after a drag-and-drop reorder or a cross-list transfer, so the new order can be persisted. |

Like the table, the list is a `ControlValueAccessor`, so the selection travels through
`[(ngModel)]` or a reactive form control rather than through an output.

**List Click Event (`ListClickEvent<T>`):**

```typescript
interface ListClickEvent<T> {
	depth: number; // Nesting level
	index: number; // Item position
	selected: boolean; // Selection state
	collapsed: boolean; // Expansion state
	value: any; // Item value (based on bindLabel)
	item: T; // Full item data
	children: T[]; // A group's children, as items
	mouseEvent: MouseEvent; // Original mouse event
}
```

`options.display` accepts `'list' | 'cards'`. The `cards` mode only affects the root level of the list component.

### Paginator Component (`<hub-paginator>`)

#### Inputs

| Name            | Type                        | Default | Description                                                                                                                                                                                                            |
| --------------- | --------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `page`          | `number`                    | `1`     | Current page (model signal).                                                                                                                                                                                           |
| `numberOfPages` | `number`                    | `null`  | Total number of pages. Left unset, the paginator drops the "last page" control and keeps going forwards.                                                                                                               |
| `rtl`           | `boolean`                   | `false` | Mirrors the actions for a right-to-left reading order; the icons keep their visual direction.                                                                                                                          |
| `placement`     | `'top' \| 'bottom' \| null` | `null`  | Where this paginator sits, when a host draws two of them for the same collection. It goes into the navigation landmark's accessible name, so a screen reader can tell the two apart; a lone paginator leaves it unset. |

---

## 🎠 Templates

The `hub-ui-table` component allows you to override almost any visual section using Angular templates (`<ng-template>`). This allows you to adapt the visualization of each cell, header, or special content to your specific needs.
⏹

### 🔠 headerTpt (column header)

Allows replacing the content of a specific header.

```html
<ng-template headerTpt header="name">
	<span class="text-primary fw-bold">Full Name</span>
</ng-template>
```

```html
<ng-template headerTpt header="birthday"> <i class="fa-solid fa-cake-candles me-2"></i> Date of Birth </ng-template>
```

### 📄 cellTpt (column cell)

Overrides the visualization of a specific cell. The context carries `item` (the record), `row`
(the whole `TableRow`), `header` (the column definition) and `property` (the value already
resolved from `header.property`).

```html
<ng-template cellTpt header="name" let-item="item"> {{ item.name.toUpperCase() }} </ng-template>
```

```html
<ng-template cellTpt header="age" let-item="item">
	<span [class.text-success]="item.age >= 18"> {{ item.age }} years </span>
</ng-template>
```

```html
<ng-template cellTpt header="adult" let-item="item">
	<hub-paginable-icon [config]="{ type: 'material', value: item.adult ? 'check' : 'close' }"></hub-paginable-icon>
</ng-template>
```

### 🃏 hubTableCard (card in list and grid layouts)

Composes each record while the table is drawn as a list or a grid (see [Layouts](#-layouts)). The context carries the
record as `$implicit` and its `index` among the rows on screen; the selection box, the row actions and the row click
stay the table's. Without it the cards show the automatic `title: value` lines.

```html
<ng-template hubTableCard let-row let-index="index"> {{ index + 1 }}. {{ row.name }} </ng-template>
```

### 🚫 noResultsTpt (empty state)

Displays custom content when there is no data to show.

```html
<ng-template noResultsTpt>
	<div class="alert alert-info text-center">
		<i class="fa-solid fa-circle-info me-2"></i>
		No results found for your search.
	</div>
</ng-template>
```

### ⏳ loadingTpt (loading state)

Renders content while `loading` is `true`.

```html
<ng-template loadingTpt>
	<div class="text-center p-4">
		<div class="spinner-border text-primary" role="status"></div>
		<p>Loading data, please wait...</p>
	</div>
</ng-template>
```

### ❌ errorTpt (error state)

Displayed if there is an error template configured and it is manually triggered from the component.

```html
<ng-template errorTpt>
	<div class="alert alert-danger text-center">
		<i class="fa-solid fa-triangle-exclamation me-2"></i>
		An unexpected error has occurred. Try reloading the table.
	</div>
</ng-template>
```

### 📂 rowTpt (custom row)

Allows you to completely redefine the structure of a row. Useful when the table is not used as a `<table>` but as a `<div>`, or if you need a "card"-type display.

The implicit context variable is the whole `TableRow<T>` — `selected`, `collapsed` and the
record itself under `data` — not the record on its own.

```html
<ng-template rowTpt let-row>
	<tr>
		<td>{{ row.data.name }}</td>
		<td>{{ row.data.lastname }}</td>
		<td>{{ row.data.age }} years</td>
	</tr>
</ng-template>
```

`paginableTableRow` is the long-form spelling of the same directive.

A custom row template **replaces** the built-in one, and the built-in one is what draws the
expanding rows: a table that needs both has to render `expandingRowTpt` itself.

---

## 🧩 Styling

The `ng-hub-ui-paginable` library is fully style-configurable through **CSS custom properties (CSS variables)** for **Table**, **List**, and **Paginator**.

For a complete and up-to-date token catalog, see [CSS Variables Reference](./docs/css-variables-reference.md).
The paginator embedded in Table and List is themed through the shared `--hub-paginator-*` tokens — override them on the host component to re-theme it in context.

### 🔗 Import styles

Component structure ships compiled with each component, so nothing has to be imported for the
table, the list or the paginator to render. What the package's `styles` entry point offers is
the opt-in theming mixins described below:

```scss
@use 'ng-hub-ui-paginable/styles' as *;
```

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

Every icon the library draws itself — the sort arrows, the row expander, the list's chevrons and
its magnifier, the filter panel's add and remove, the row-actions dots, the paginator's arrows — is
an inline SVG held in a CSS variable and painted as a mask, so the ink is a colour you set. Replace
one by redefining its variable. The component that draws a glyph owns the variable's name, so
changing the list's chevron leaves the table's where it was.

```scss
hub-list {
	--hub-list-icon-chevron-down: url('data:image/svg+xml,…');
	--hub-list-icon-color: #6c757d;
}
```

The families are `--hub-table-icon-*`, `--hub-list-icon-*`, `--hub-paginator-icon-*`,
`--hub-filter-icon-*` and `--hub-table-dropdown-icon-*`; the
[CSS Variables Reference](./docs/css-variables-reference.md) lists every one of them.

### 🔗 Connected list (`connected`)

The `connected` input on `<hub-list>` draws a vertical connector between consecutive items — a
timeline / pipeline look, in the list display only; it is skipped in cards. Theme it with
`--hub-list-connector-color` / `-width` / `-style` / `-offset`. Off by default.

```html
<hub-list [items]="steps" [connected]="true" [bindLabel]="'title'"> … </hub-list>
```

### Where a token goes

Anywhere that reaches the component: on the element, on a container, on a route, or on `:root`
for the whole application. The library declares no defaults of its own — each one travels as the
fallback of the `var()` that reads it — so whatever you declare is the only declaration there is
and wins without `!important` and without a more specific selector.

```scss
:root {
	--hub-table-border-radius: 0.5rem;
	--hub-table-bottom-bar-padding-inline: 1rem;
}
```

> Before 22.28.0 this did nothing: the defaults were declared on the `<hub-table>` element
> itself, and a property declared on an element beats one inherited from an ancestor. If you
> carry a `:root hub-table { … }` workaround from that era it still works, and you can now
> unwind it.

### 🧩 SCSS mixins — one-call theming

Instead of setting the `--hub-*` tokens by hand, you can theme the table or the list in a single `@include`. Every parameter is optional and defaults to `null`, so only the ones you pass are emitted (the rest keep the component defaults). Import the mixin you need from the distributed styles:

```scss
@use 'ng-hub-ui-paginable/styles/mixins/table-theme' as *;
@use 'ng-hub-ui-paginable/styles/mixins/list-theme' as *;
```

#### `hub-table-theme(…)` — theme `<hub-table>`

Colour (`$accent`, `$bg`, `$color`, `$border-color`, `$hover-bg`, `$hover-color`, `$selected-bg`, `$selected-color`, `$striped-bg`, `$striped-color`), border (`$border-width`, `$border-radius`), density (`$cell-padding-x`, `$cell-padding-y`) and footer / bottom-bar (`$footer-gap`, `$footer-justify`, `$footer-align`, `$footer-wrap`, `$footer-padding-block`, `$footer-padding-inline`, `$footer-spacing`).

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

#### `hub-list-theme(…)` — theme `<hub-list>` (list & cards)

Colour (`$accent`, `$bg`, `$item-bg`, `$item-color`, `$item-border-color`, `$hover-bg`, `$selected-bg`, `$selected-color`), border/radius (`$border-radius`, `$item-border-radius`), density (`$item-padding-x`, `$item-padding-y`, `$gap`), the cards layout (`$cards-bg`, `$cards-border-color`, `$cards-border-radius`, `$cards-padding-x`, `$cards-padding-y`, `$cards-min-column-width`, `$cards-gap`) and footer (`$footer-gap`, `$footer-justify`, `$footer-align`, `$footer-wrap`).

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

The `rowClass` input allows you to dynamically assign custom CSS classes to each row in both the table and list components. This is useful for visually highlighting rows based on their data. It accepts either a static `string` (to apply the same class to all rows) or a `function` that receives the item data and returns a class string.

#### Table Example: Highlighting Inactive Users

Imagine you want to highlight rows of users who are inactive.

**1. Define the `rowClass` function in your component:**

```typescript
import { Component, signal } from '@angular/core';

@Component({
	selector: 'app-user-table'
	// ...
})
export class UserTableComponent {
	users = signal([
		{ name: 'John Doe', status: 'active' },
		{ name: 'Jane Smith', status: 'inactive' },
		{ name: 'Peter Jones', status: 'active' }
	]);

	// Function to determine the class for each row
	getUserRowClass = (user: { status: string }): string => {
		if (user.status === 'inactive') {
			return 'row-inactive';
		}
		return '';
	};
}
```

**2. Add your custom styles:**

In your global `styles.scss` or component's stylesheet, define what `row-inactive` does:

```scss
.hub-table__body-row.row-inactive {
	background-color: #f8d7da; // A light red background
	opacity: 0.7;

	&:hover {
		background-color: #f1c4c8;
	}
}
```

**3. Bind the function to the table:**

```html
<hub-ui-table [headers]="headers" [data]="users()" [rowClass]="getUserRowClass"> </hub-ui-table>
```

The table will now automatically apply the `row-inactive` class to rows where the user's status is `'inactive'`.

#### Using the `RowClass` Enum

For a more robust and type-safe approach, the library exports a `RowClass` enum.

**1. Import `RowClass` and use it in your function:**

```typescript
import { Component, signal } from '@angular/core';
import { RowClass } from 'ng-hub-ui-paginable';

@Component({
	selector: 'app-user-table'
	// ...
})
export class UserTableComponent {
	users = signal([
		{ name: 'John Doe', status: 'active' },
		{ name: 'Jane Smith', status: 'inactive' },
		{ name: 'Alex Ray', status: 'pending' }
	]);

	getUserRowClass = (user: { status: string }): string => {
		switch (user.status) {
			case 'active':
				return RowClass.SUCCESS;
			case 'inactive':
				return RowClass.DANGER;
			case 'pending':
				return RowClass.WARNING;
			default:
				return '';
		}
	};
}
```

**2. Bind the function to the table:**

The component's template remains the same. The styles for the enum values are already included in the library, so you don't need to define them manually.

```html
<hub-ui-table [headers]="headers" [data]="users()" [rowClass]="getUserRowClass"> </hub-ui-table>
```

This method is recommended as it prevents typos and keeps styling consistent with the library's design.

#### List Example: Styling Folders and Files

Similarly, for a `hub-ui-list`, you can differentiate item types.

**1. Define the `rowClass` function:**

```typescript
export class FileListComponent {
  items = signal([
    { name: 'Documents', type: 'folder', children: [...] },
    { name: 'report.pdf', type: 'file' },
    { name: 'archive.zip', type: 'file' },
  ]);

  getItemClass = (item: { type: string }): string => {
    if (item.type === 'folder') {
      return 'list-item-folder';
    }
    return 'list-item-file';
  };
}
```

**2. Add custom styles:**

```scss
.hub-list__item.list-item-folder .hub-list__label {
	font-weight: bold;
}

.hub-list__item.list-item-file .hub-list__label {
	color: #555;
}
```

**3. Bind the function to the list:**

```html
<hub-ui-list [items]="items()" [bindLabel]="'name'" [rowClass]="getItemClass"> </hub-ui-list>
```

This will make it easy to visually distinguish between folders and files in your list.

## ⚡ Performance Tips

### Debounce Search and Filters

```html
<hub-ui-table [debounce]="300" [searchable]="true"> </hub-ui-table>
```

### Use Angular Signals for Reactive Data

```typescript
export class MyComponent {
	// Reactive data with signals
	data = signal<User[]>([]);
	filteredData = computed(() => this.data().filter((user) => user.active));

	// Server-side pagination
	paginationState = computed(() => ({
		page: this.currentPage(),
		perPage: this.pageSize(),
		totalItems: this.totalCount(),
		data: this.filteredData()
	}));
}
```

### Optimize Large Datasets

For large datasets, consider:

- **Server-side pagination**: Only load data for current page
- **Server-side filtering**: Apply filters on the backend
- **Debounced search**: Use the built-in debounce functionality
- **Lazy loading**: Load data as needed

```typescript
// Server-side data management
async loadData(page: number, filters: any, search: string) {
  this.loading.set(true);
  try {
    const result = await this.dataService.getUsers({
      page,
      filters,
      search,
      perPage: this.perPage()
    });
    this.data.set(result.data);
    this.totalItems.set(result.total);
  } finally {
    this.loading.set(false);
  }
}
```

### Memory Management

```typescript
// Clean up subscriptions and effects
export class MyComponent implements OnDestroy {
	private destroy$ = new Subject<void>();

	ngOnDestroy() {
		this.destroy$.next();
		this.destroy$.complete();
	}
}
```

## 🔧 Troubleshooting

### Common Issues

**Table not displaying data:**

- Ensure your data array is properly bound: `[data]="myData"`
- Check that headers match your data properties
- Verify Angular Signals are properly initialized

**Sorting not working:**

- Make sure `sortable: true` is set in header configuration
- Verify the `property` field matches your data structure

**Filters not applying:**

- Check that filter templates have proper `[formControl]` binding
- Ensure debounce settings allow enough time for input

**Performance issues:**

- Implement `trackByFn` for large datasets
- Consider virtual scrolling for 1000+ rows
- Use server-side pagination for very large datasets

**Responsive layout problems:**

- Set appropriate `[responsive]` breakpoint
- Test on various screen sizes
- Consider using custom CSS for specific layouts

### Module Import Issues

Import the components themselves. `HubUITableModule` declares and exports nothing — it only
carries the providers — so a component that imports the module and writes `<hub-ui-table>` in
its template gets an unknown element. It is deprecated and goes in `23.0.0`; use
`providePaginable()` for the providers.

```typescript
import { TableComponent, PaginatorComponent, ListComponent } from 'ng-hub-ui-paginable';

@Component({
	standalone: true,
	imports: [TableComponent, PaginatorComponent]
})
export class MyComponent {}
```

### TypeScript Configuration

Ensure your `tsconfig.json` includes proper path mapping:

```json
{
	"compilerOptions": {
		"paths": {
			"ng-hub-ui-paginable": ["./node_modules/ng-hub-ui-paginable"]
		}
	}
}
```

## Glass

Glass is switched on by the glass layer of `ng-hub-ui-ds`: put `[data-hub-glass]`, or `data-theme="glass"`, on an ancestor. The two dropdown panels, `hub-dropdown__menu` and `hub-table-dropdown__menu`, turn translucent, with the sheen and the light rim, and blur what is behind them. The table and list surfaces are not touched. Without the layer nothing changes: every value falls back to the opaque one it had before. The pointer light needs `provideHubGlassLight()` from `ng-hub-ui-utils`.

## ♿ Accessibility

The table component follows WCAG 2.1 AA guidelines:

- **Keyboard Navigation**: Full keyboard support with tab, arrow keys, and Enter
- **Screen Reader Support**: Proper ARIA labels and descriptions
- **Focus Management**: Clear focus indicators and logical tab order
- **High Contrast**: Compatible with high contrast themes

The component exposes no `ariaLabel` / `ariaDescription` inputs. Its own controls (search,
clear, sort, pagination) carry translated ARIA labels; to name the table itself, wrap it in a
labelled region or precede it with a heading the region points at.

Controls built through a form-controls adapter are named too. The table asks the adapter for a
real `<label>` it can hide — `label` plus `labelType: 'visually-hidden'` on
`HubPaginableControlConfig` — which is the better outcome, since a label element survives
translation and answers to voice control where an `aria-label` string does neither. An adapter
that ignores the request does not leave the control anonymous: the table checks what it got back
and applies `ariaLabel` itself if nothing else named it.

```ts
const myAdapter: HubPaginableFormControlsAdapter = {
	create(container, config) {
		const ref = container.createComponent(HubInputComponent);
		ref.setInput('label', config.label ?? '');
		ref.setInput('labelType', config.labelType ?? 'stacked');
		// …
	}
};
```

## 🧪 Testing Guide

### Unit Testing Components

When testing components that use ng-hub-ui-paginable, follow these patterns:

#### Basic Table Testing

```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TableComponent } from 'ng-hub-ui-paginable';
import { signal } from '@angular/core';

describe('MyTableComponent', () => {
	let component: MyTableComponent;
	let fixture: ComponentFixture<MyTableComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [TableComponent, MyTableComponent]
		}).compileComponents();

		fixture = TestBed.createComponent(MyTableComponent);
		component = fixture.componentInstance;
	});

	it('should render table with data', () => {
		component.data.set([
			{ id: 1, name: 'John', email: 'john@example.com' },
			{ id: 2, name: 'Jane', email: 'jane@example.com' }
		]);
		fixture.detectChanges();

		const rows = fixture.debugElement.queryAll(By.css('tbody tr'));
		expect(rows.length).toBe(2);
	});

	it('should handle row selection', () => {
		component.selectable.set(true);
		component.data.set([{ id: 1, name: 'John' }]);
		fixture.detectChanges();

		const checkbox = fixture.debugElement.query(By.css('input[type="checkbox"]'));
		checkbox.nativeElement.click();
		fixture.detectChanges();

		expect(component.selectedItems().length).toBe(1);
	});
});
```

#### Testing Search Functionality

```typescript
it('should filter data when search term changes', fakeAsync(() => {
	component.searchable.set(true);
	component.data.set([{ name: 'John Doe' }, { name: 'Jane Smith' }]);
	fixture.detectChanges();

	const searchInput = fixture.debugElement.query(By.css('.hub-table__search-input'));
	searchInput.nativeElement.value = 'John';
	searchInput.nativeElement.dispatchEvent(new Event('input'));

	tick(300); // Account for debounce
	fixture.detectChanges();

	const rows = fixture.debugElement.queryAll(By.css('tbody tr'));
	expect(rows.length).toBe(1);
}));
```

#### Testing Pagination

```typescript
it('should navigate between pages', () => {
	component.page.set(1);
	component.totalItems.set(100);
	component.perPage.set(10);
	fixture.detectChanges();

	// The paginator controls are `<button>` elements inside `.hub-paginator__item`; their accessible
	// name comes from the active dictionary, so it reads "Next" under the default English one.
	const nextButton = fixture.debugElement.query(By.css('.hub-paginator__link[aria-label="Next"]'));
	nextButton.nativeElement.click();
	fixture.detectChanges();

	expect(component.page()).toBe(2);
});
```

#### Testing Custom Templates

```typescript
@Component({
	template: `
		<hub-ui-table [headers]="headers" [data]="data">
			<ng-template cellTpt header="name" let-item="item">
				<strong>{{ item.name }}</strong>
			</ng-template>
		</hub-ui-table>
	`
})
class TestHostComponent {
	headers = [{ property: 'name', title: 'Name' }];
	data = [{ name: 'John' }];
}

it('should render custom cell template', () => {
	const fixture = TestBed.createComponent(TestHostComponent);
	fixture.detectChanges();

	const strongElement = fixture.debugElement.query(By.css('strong'));
	expect(strongElement.nativeElement.textContent).toBe('John');
});
```

### Testing with Reactive Forms

```typescript
it('should work with reactive forms', () => {
	const form = new FormControl([]);
	component.selectedItemsControl = form;
	component.selectable.set(true);
	component.multiple.set(true);
	fixture.detectChanges();

	// Simulate selection
	component.onRowSelect({ id: 1, name: 'John' });
	fixture.detectChanges();

	expect(form.value).toEqual([{ id: 1, name: 'John' }]);
});
```

### Mock Services

```typescript
class MockHubTranslationService {
	getTranslation(key: string) {
		const translations = {
			SEARCH: 'Search',
			NO_RESULTS_FOUND: 'No results found',
			LOADING: 'Loading...'
		};
		return translations[key] || key;
	}
}

// In TestBed configuration
providers: [{ provide: HubTranslationService, useClass: MockHubTranslationService }];
```

### Testing Performance

```typescript
it('should handle large datasets efficiently', () => {
	const largeDataset = Array.from({ length: 10000 }, (_, i) => ({
		id: i,
		name: `User ${i}`,
		email: `user${i}@example.com`
	}));

	const startTime = performance.now();
	component.data.set(largeDataset);
	fixture.detectChanges();
	const endTime = performance.now();

	expect(endTime - startTime).toBeLessThan(100); // Should render in less than 100ms
});
```

### Accessibility Testing

```typescript
import { axe, toHaveNoViolations } from 'jasmine-axe';

expect.extend(toHaveNoViolations);

it('should be accessible', async () => {
	component.data.set([{ name: 'John', email: 'john@example.com' }]);
	fixture.detectChanges();

	const results = await axe(fixture.nativeElement);
	expect(results).toHaveNoViolations();
});
```

---

## 📚 Migration Guide

### From v1.x to v1.52.x

#### Breaking Changes

- **ngx-translate dependency removed**: Use built-in translation service instead
- **Component selectors updated**: `hub-ui-table` is now preferred over legacy selectors
- **Angular Signals required**: Minimum Angular 16+ for Signals support

#### Migration Steps

**1. Update Translation System**

```typescript
// Before (v1.x)
import { TranslateService } from '@ngx-translate/core';

constructor(private translate: TranslateService) {
  // Translation setup
}

// After (v1.52.x)
import { HubTranslationService } from 'ng-hub-ui-paginable';

constructor(private hubTranslation: HubTranslationService) {
  this.hubTranslation.setTranslations({
    search: 'Search...',
    noResults: 'No results found'
  });
}
```

**2. Update Component Usage**

```html
<!-- Before -->
<paginable-table [headers]="headers" [data]="data"> </paginable-table>

<!-- After -->
<hub-ui-table [headers]="headers" [data]="data"> </hub-ui-table>
```

**3. Migrate to Angular Signals**

```typescript
// Before (v1.x)
export class MyComponent {
	headers = [{ property: 'name', title: 'Name' }];
	data = [];
	page = 1;
}

// After (v1.52.x)
export class MyComponent {
	headers = signal([{ property: 'name', title: 'Name' }]);
	data = signal([]);
	page = signal(1);
}
```

**4. Update Event Handlers**

```typescript
// Before
onPageChange(page: number) {
  this.page = page;
}

// After
onPageChange(page: number) {
  this.page.set(page);
}
```

### From Legacy Bootstrap 4 to Bootstrap 5

**Update CSS Classes:**

```html
<!-- Before (Bootstrap 4) -->
<div class="form-row">
	<div class="col">
		<hub-ui-table class="table-sm"> </hub-ui-table>
	</div>
</div>

<!-- After (Bootstrap 5) -->
<div class="row g-3">
	<div class="col">
		<hub-ui-table class="table table-sm"> </hub-ui-table>
	</div>
</div>
```

### Configuration Updates

**Before (v1.x)**

```typescript
@NgModule({
  imports: [
    HubUITableModule.forRoot({
      theme: 'bootstrap',
      language: 'en'
    })
  ]
})
```

**After**

```typescript
// In main.ts or app.config.ts
import { providePaginable } from 'ng-hub-ui-paginable';

export const appConfig = {
	providers: [
		providePaginable({
			theme: 'bootstrap',
			language: 'en'
		})
	]
};
```

### Common Migration Issues

**Issue: Filters not working**

```typescript
// Solution: Ensure proper filter configuration
headers = signal([
	{
		property: 'name',
		title: 'Name',
		filter: {
			type: 'text',
			mode: 'row', // Add mode if missing
			placeholder: 'Search names...'
		}
	}
]);
```

**Issue: Selection not updating**

```typescript
// Solution: Use signals for reactive updates
selectedItems = signal([]);

onSelectionChange(items: any[]) {
  this.selectedItems.set(items); // Use .set() instead of direct assignment
}
```

**Issue: Custom templates not rendering**

```html
<!-- Ensure template directive names are correct -->
<ng-template cellTpt header="name" let-item="item"> {{ item.name }} </ng-template>
```

---

## ❓ FAQ

### General Usage

**Q: How do I enable search functionality?**

```html
<hub-ui-table [searchable]="true" [(searchTerm)]="searchTerm"> </hub-ui-table>
```

**Q: Can I use both local and remote pagination?**
A: Yes, set `options.serverSidePagination` to true for remote, false for local:

```typescript
options = { serverSidePagination: true };
```

**Q: How do I add action buttons to rows?**

```typescript
headers = [
	{
		property: 'actions',
		title: 'Actions',
		buttons: [
			{
				icon: 'fa-edit',
				handler: (row) => this.edit(row.data),
				title: 'Edit'
			}
		]
	}
];
```

### Filtering

**Q: How do I create custom filters?**

```html
<ng-template filterTpt header="status" let-formControl="formControl">
	<select [formControl]="formControl" class="hub-table__filter-control hub-table__filter-control--select">
		<option value="">All</option>
		<option value="active">Active</option>
		<option value="inactive">Inactive</option>
	</select>
</ng-template>
```

**Q: Can I filter by date ranges?**

```typescript
{
  property: 'createdAt',
  title: 'Created',
  filter: {
    type: 'date-range',
    mode: 'menu'
  }
}
```

### Styling and Customization

**Q: How do I customize table colors?**

```scss
.hub-table {
	--hub-table-bg: #f8f9fa;
	--hub-table-color: #212529;
	--hub-table-border-color: #dee2e6;
}
```

**Q: Can I make columns resizable?**

```html
<ng-template headerTpt header="name">
	<th resizable>Name</th>
</ng-template>
```

### Performance

**Q: How do I optimize for large datasets?**

```typescript
// Use server-side pagination
options = { serverSidePagination: true };

// Add debounce to search
<hub-ui-table [debounce]="300">
```

**Q: The table is slow with many columns, what can I do?**

```typescript
// Use dynamic column visibility
headers = computed(() => {
	return this.allHeaders().filter((h) => this.visibleColumns().includes(h.property));
});
```

### Integration

**Q: How do I integrate with NgRx?**

```typescript
// Component
data = this.store.selectSignal(selectUsers);
loading = this.store.selectSignal(selectUsersLoading);

// Actions
onPageChange(page: number) {
  this.store.dispatch(loadUsers({ page }));
}
```

**Q: Can I use it with reactive forms?**

```html
<hub-ui-table [formControl]="selectedItemsControl" [selectable]="true"> </hub-ui-table>
```

### Troubleshooting

**Q: Why aren't my templates showing?**
A: Check template directive names and ensure imports:

```typescript
import { PaginableTableCellDirective, PaginableTableHeaderDirective } from 'ng-hub-ui-paginable';
```

**Q: Search is not working, why?**
A: Ensure searchable is enabled and check data binding:

```typescript
// Make sure data is properly bound
data = signal([...yourData]);
searchTerm = signal('');
```

**Q: How do I debug table issues?**
A: Enable console logging and check signals:

```typescript
// Check if signals are updating
effect(() => {
	console.log('Data changed:', this.data());
	console.log('Search term:', this.searchTerm());
});
```

## 🔍 Custom filters (filterTpt)

You can customize the column filter interface using individual templates per `header`.
These templates are rendered for `mode: 'row'` filters. Menu filters (`mode: 'menu'`)
use the built-in menu filter UI.

```html
<ng-template filterTpt header="birthday" let-formControl="formControl">
	<input type="date" class="hub-table__filter-control" [formControl]="formControl" placeholder="Filter by date" />
</ng-template>
```

```html
<ng-template filterTpt header="age" let-formControl="formControl">
	<div class="d-flex gap-2">
		<input type="number" class="hub-table__filter-control" [formControl]="formControl.controls.start" placeholder="Min." />
		<input type="number" class="hub-table__filter-control" [formControl]="formControl.controls.end" placeholder="Max." />
	</div>
</ng-template>
```

```html
<ng-template filterTpt header="adult" let-formControl="formControl">
	<select class="hub-table__filter-control hub-table__filter-control--select" [formControl]="formControl">
		<option [ngValue]="null">All</option>
		<option [ngValue]="true">Yes</option>
		<option [ngValue]="false">No</option>
	</select>
</ng-template>
```

This allows you to adapt any type of visual filter (date-range, boolean, dropdown, etc.) without losing reactivity.

## 🧠 Pagination and Data Handling

The `hub-ui-table` component supports **three** data / pagination modes:

#### 1. Client-side (automatic) — pass a plain array

Hand the table the **full array** and let it paginate, search, sort and filter **entirely in memory** — no parent wiring required. This is the default whenever `[data]` is a plain array, `paginate` is `true` (its default) and you do **not** provide `totalItems`; the table computes the total itself. It mirrors the client-side behaviour of `<hub-ui-list>`.

```html
<hub-ui-table [data]="allRows()" [headers]="headers" [(page)]="page" [perPage]="20" [searchable]="true"></hub-ui-table>
```

> The global search box, sortable headers and every per-column filter (inline "row" filters and the advanced "menu" rule engine) all resolve client-side, and the current page resets/clamps automatically as the result set changes. Set `[paginate]="false"` to render the whole array without any pagination.

#### 2. Grouped form (`PaginationState<T>`) — server-side

Ideal if you manage pagination outside the component (a service, store or `computed()`). Passing a `PaginationState` keeps the table in **server mode**: it renders `data` as-is and reads `page` / `perPage` / `totalItems` from the object. The `data` input accepts it directly:

```html
<hub-ui-table
	[data]="{
    page: page(),
    perPage: perPage(),
    totalItems: totalItems(),
    data: data()
  }"
></hub-ui-table>
```

> This form is useful when you manage `PaginationState` in a single place (for example, from a service, `computed()`, or store).

#### 3. Split form (individual inputs) — server-side

You can also pass each value separately, holding only the current page's rows in `data`:

```html
<hub-ui-table [data]="pageRows()" [page]="page()" [perPage]="perPage()" [totalItems]="totalItems()"></hub-ui-table>
```

> Set **`totalItems`** to opt into server mode — it tells the table you are managing the total yourself, so it renders `data` as-is instead of paginating it in memory. (If you pass a plain array **without** `totalItems`, the table assumes client-side mode #1 and paginates it for you.)

All three modes are compatible with Signals and integrate cleanly with `model()` and `computed()`.

### Advanced Pagination Example

```typescript
export class AdvancedTableComponent {
	// Server-side pagination with loading state
	paginationState = computed(() => {
		return {
			page: this.currentPage(),
			perPage: this.itemsPerPage(),
			totalItems: this.totalItems(),
			data: this.loading() ? [] : this.currentData()
		};
	});

	currentPage = signal(1);
	itemsPerPage = signal(20);
	totalItems = signal(0);
	loading = signal(false);
	currentData = signal<User[]>([]);

	async loadData() {
		this.loading.set(true);
		try {
			const result = await this.userService.getUsers({
				page: this.currentPage(),
				perPage: this.itemsPerPage()
			});
			this.currentData.set(result.data);
			this.totalItems.set(result.total);
		} finally {
			this.loading.set(false);
		}
	}
}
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

The `ng-hub-ui-paginable` library includes built-in support for internationalization (i18n) with customizable translations. You can easily integrate it with your preferred translation library.

### Application-wide translation provider

Configure `provideHubTranslationAdapter()` once in `app.config.ts`. Paginable reads the active dictionary through `HubTranslationService`, so it follows the same language source as Calendar and Stepper without component-level subscriptions.

### Using with Transloco

If you're using Transloco as your translation library, here's how to set up dynamic translation updates:

```typescript
export class AppComponent {
	#translocoSvc = inject(TranslocoService);
	#hubTranslationSvc = inject(HubTranslationService);

	translationLoadSuccess = toSignal(
		this.#translocoSvc.events$.pipe(filter((event) => event.type === 'translationLoadSuccess'))
	);

	currentLanguageEffect = effect(() => {
		const currentLanguage = Translations.currentLanguage();
		const translationsLoaded = this.translationLoadSuccess();
		if (!translationsLoaded) {
			return;
		}

		this.#translocoSvc.setActiveLang(currentLanguage);

		// Paginable translations
		const translations = this.#translocoSvc.translateObject('PAGINABLE');
		this.#hubTranslationSvc.setTranslations(typeof translations === 'object' ? translations : {});

		// ngx-timeago settings (if needed)
		this.setTimeagoLang(currentLanguage);
	});
}
```

### Using with ngx-translate

If you're using ngx-translate, you can set up translations similarly:

```typescript
export class AppComponent {
	#translateSvc = inject(TranslateService);
	#hubTranslationSvc = inject(HubTranslationService);

	constructor() {
		// Listen for language changes
		this.#translateSvc.onLangChange.subscribe((event) => {
			const translations = this.#translateSvc.instant('PAGINABLE');
			this.#hubTranslationSvc.setTranslations(typeof translations === 'object' ? translations : {});
		});
	}
}
```

### Custom Translation Keys

The library expects translations under a `PAGINABLE` namespace. Here's an example structure for your translation files:

```json
{
	"PAGINABLE": {
		"search": "Search...",
		"noResults": "No results found",
		"loading": "Loading...",
		"itemsPerPage": "Items per page",
		"page": "Page",
		"of": "of",
		"first": "First",
		"previous": "Previous",
		"next": "Next",
		"last": "Last",
		"showing": "Showing",
		"to": "to",
		"entries": "entries"
	}
}
```

### Manual Translation Updates

You can also manually update translations without using a translation library:

```typescript
export class AppComponent {
	#hubTranslationSvc = inject(HubTranslationService);

	constructor() {
		// Set custom translations
		this.#hubTranslationSvc.setTranslations({
			search: 'Buscar...',
			noResults: 'No se encontraron resultados',
			loading: 'Cargando...'
			// ... other translations
		});
	}
}
```

## 📊 Changelog

See [CHANGELOG.md](./CHANGELOG.md) for the full version history, and
[BREAKING_CHANGES.md](./BREAKING_CHANGES.md) for migration notes.

## 🤝 Contribution

We welcome all contributions! Here's how you can help:

### Getting Started

```bash
# Clone the repository
git clone https://github.com/hub-env/ng-hub-ui-paginable.git
cd ng-hub-ui-paginable

# Install dependencies
npm install

# Start development server
npm run start

# Run tests
npm run test

# Build the library
npm run build:paginable
```

### Contributing Guidelines

1. **Fork** the repository
2. **Create** a feature branch: `git checkout -b feature/amazing-feature`
3. **Add tests** for your changes
4. **Ensure** all tests pass: `npm run test`
5. **Commit** your changes: `git commit -m 'Add amazing feature'`
6. **Push** to your branch: `git push origin feature/amazing-feature`
7. **Submit** a pull request

### Development Workflow

- Follow the existing code style and conventions
- Write comprehensive tests for new features
- Update documentation when necessary
- Ensure TypeScript compilation is successful
- Test across different Angular versions when possible

### Reporting Issues

When reporting bugs, please include:

- Angular version
- Browser and version
- Steps to reproduce
- Expected vs actual behavior
- Minimal reproduction example (StackBlitz preferred)

## ☕ Support

Do you like this library? You can support us by buying us a coffee ☕:
[!["Buy Me A Coffee"](https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png)](https://buymeacoffee.com/carlosmorcillo)

## 🏆 Contributors

Thanks to all contributors who have helped make this library better!

- **[Carlos Morcillo Fernández](https://www.carlosmorcillo.com)** - _Creator & Maintainer_ - [@carlos-morcillo](https://github.com/carlos-morcillo)

## 💼 Commercial support

These libraries are maintained by [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), a freelance frontend architect working with teams that build and maintain Angular applications.

If your team depends on Hub-UI and needs more than an issue thread can solve, that is my day job: architecture audits, design systems, Angular migrations and team mentoring. For projects that also need design and a full team, I run them through [Frog Hub](https://froghub.es), my development studio.

Have a look at [the services](https://www.carlosmorcillo.com/en/services/) or [tell me about your project](https://www.carlosmorcillo.com/en/contact/).

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

MIT © ng-hub-ui contributors
