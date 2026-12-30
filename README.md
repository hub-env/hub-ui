<p align="center">
  <a href="https://hubui.dev/en/">
    <img src="assets/logo.svg" alt="Hub UI" width="320">
  </a>
</p>

<h3 align="center">Angular and React components for the parts you don't want to build again.</h3>

<p align="center">
  Data tables, kanban boards, calendars, form fields, steppers and modals for Angular 22 and for React 18 and 19.<br>
  Each one is its own npm package, so you install the component you need and nothing else.
</p>

<p align="center">
  <a href="https://hubui.dev/en/"><strong>Documentation</strong></a> ·
  <a href="https://hubui.dev/en/paginable/examples/"><strong>Live examples</strong></a> ·
  <a href="#packages"><strong>Packages</strong></a> ·
  <a href="ROADMAP.md"><strong>Roadmap</strong></a> ·
  <a href="https://github.com/hub-env/hub-ui"><strong>Star on GitHub</strong></a>
</p>

<p align="center">
  <a href="https://github.com/hub-env/hub-ui"><img src="https://img.shields.io/github/stars/hub-env/hub-ui?style=flat&logo=github&label=stars" alt="GitHub stars"></a>
  <a href="https://angular.dev"><img src="https://img.shields.io/badge/Angular-22-dd0031?logo=angular" alt="Angular 22"></a>
  <a href="https://react.dev"><img src="https://img.shields.io/badge/React-18%20%7C%2019-087ea4?logo=react" alt="React 18 and 19"></a>
  <a href="#packages"><img src="https://img.shields.io/badge/npm%20packages-53-cb3837?logo=npm" alt="53 npm packages"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green" alt="MIT license"></a>
</p>

[Español](README.es.md) | **English**

> **Where the code is.** All of it is here. The Angular packages are in [`projects/`](projects) and
> the React ones in [`react/`](react), each in its own folder with its README and its changelog. Every
> package is published to npm on its own. The [package table](#packages) links each one to its source,
> its npm page and its documentation.

---

## Why Hub UI

A full UI framework brings its own theme, layout system and way of building forms. Hub UI is split into packages instead: if your app already has a look and you only need a server-side data table, you install `ng-hub-ui-paginable`, or `react-hub-ui-paginable` in a React app, and stop there.

The packages cover the components that take weeks to get right and that teams keep rebuilding from one project to the next:

- **Data table** with server-side pagination, search, column filters, sorting, selection and row reordering.
- **Kanban board** with native drag and drop. It does not depend on Angular CDK.
- **Calendar** with month, week, day and year views, and events you can drag to reschedule.
- **Form fields** (input, OTP, select, datepicker, timepicker, slider, file upload) that show validation errors on their own.
- **Stepper**, **modal**, **toast**, **navigation** and a dozen smaller pieces.

The Angular components are standalone and use signals and `OnPush`. The React ones have the same features, markup and styles, and import from the Angular packages all the logic that needs no framework. All of them are built to WCAG 2.1 AA, with keyboard support and screen-reader announcements. Styling goes through CSS custom properties: the design system documents more than 2,000 `--hub-*` variables and ships eight themes, light and dark included.

## Quick start

### Angular

Install the package you need:

```bash
npm install ng-hub-ui-board ng-hub-ui-utils
```

Import the component and use it:

```ts
import { Component, signal } from '@angular/core';
import { Board, HubBoardComponent, HubCardTemplateDirective } from 'ng-hub-ui-board';

@Component({
	selector: 'app-sprint-board',
	imports: [HubBoardComponent, HubCardTemplateDirective],
	template: `
		<hub-board [board]="board()">
			<ng-template cardTpt let-card="item">
				<strong>{{ card.title }}</strong>
			</ng-template>
		</hub-board>
	`
})
export class SprintBoardComponent {
	board = signal<Board>({
		title: 'Sprint 14',
		columns: [
			{ title: 'To do', cards: [{ title: 'Login page' }] },
			{ title: 'Done', cards: [{ title: 'Project scaffold' }] }
		]
	});
}
```

The installer schematic, still in pre-release, can also ask which libraries you want and wire them into your app:

```bash
ng add ng-hub-ui
```

### React

Install the package with the `react-hub-ui-` prefix:

```bash
npm install react-hub-ui-board react-hub-ui-utils
```

Import its stylesheet once and use the component:

```tsx
import { useState } from 'react';
import { HubBoard, type Board } from 'react-hub-ui-board';
import 'react-hub-ui-board/styles.css';

const sprint: Board = {
	title: 'Sprint 14',
	columns: [
		{ title: 'To do', cards: [{ title: 'Login page' }] },
		{ title: 'Done', cards: [{ title: 'Project scaffold' }] }
	]
};

export function SprintBoard() {
	const [board] = useState(sprint);

	return <HubBoard board={board} renderCard={({ item }) => <strong>{item.title}</strong>} />;
}
```

Each package's page on [hubui.dev](https://hubui.dev/en/) has the full API, live examples and the list of CSS variables it reads. A switch at the top of the page changes it from Angular to React.

## See it running

**[demo.hubui.dev](https://demo.hubui.dev/)** is a project management app built
in Angular, only with these packages — no other UI framework in its dependency tree. Its
source is at
[hub-env/hub-ui-admin-demo](https://github.com/hub-env/hub-ui-admin-demo).

### A kanban board that also moves by keyboard

Space grabs a card, the arrows move it, Space drops it.

![Moving a card across the board with the keyboard](./assets/demo/board.gif)

### A data table paged by the server

The page, the search, the filters and the order all travel to the service.

![Sorting and searching the projects table](./assets/demo/table.gif)

### A calendar in month, week and day

![Switching the calendar between month, week and day](./assets/demo/calendar.gif)

### A stepper, a modal and the form fields, together

Each step stays shut until the one before it is valid.

![Filling in the three steps of the new project wizard](./assets/demo/wizard.gif)

### A drawer for the detail

![Opening a card's detail as a drawer](./assets/demo/drawer.gif)

### Live examples, package by package

Every package has a page of live examples you can try and copy from:

- [Kanban board](https://hubui.dev/en/board/examples/): drag cards and columns, custom templates, keyboard moves.
- [Data table](https://hubui.dev/en/paginable/examples/): server-side pagination, filters, selection, row reordering.
- [Calendar](https://hubui.dev/en/calendar/examples/): month, week, day and year views with drag-to-reschedule.
- [Form fields](https://hubui.dev/en/forms/examples/): datepicker, select, OTP, file upload and validation messages.
- [Stepper](https://hubui.dev/en/stepper/examples/) and [modal](https://hubui.dev/en/modal/examples/).

## Packages

The Angular packages are published on npm under the `ng-hub-ui-*` prefix and the React ones under `react-hub-ui-*`. The major version is the one of the framework: `ng-hub-ui-board` `22.x` is for Angular 22, and `react-hub-ui-board` `19.x` follows React 19 and also runs on React 18.

The tables list the Angular names. Every component has its React package with the same ending. `ng-hub-ui-ds` holds only styles and serves both frameworks; the installer is for Angular, and the MCP server documents the Angular packages.

### Data and layout

| Package | What it does | Links |
| --- | --- | --- |
| `ng-hub-ui-paginable` | Data table and hierarchical list: pagination, search, column filters, sorting, selection, drag-and-drop reordering, plus a standalone paginator | [docs](https://hubui.dev/en/paginable/overview/) · [npm](https://www.npmjs.com/package/ng-hub-ui-paginable) · [source](projects/paginable) · React: [npm](https://www.npmjs.com/package/react-hub-ui-paginable) · [source](react/paginable) |
| `ng-hub-ui-spreadsheet` | Editable grid of cells with Excel keyboard shortcuts, range selection, copy and paste that round-trips with Excel, frozen panes, merged cells, formulas and export to `.xlsx` or CSV | [docs](https://hubui.dev/en/spreadsheet/overview/) · [npm](https://www.npmjs.com/package/ng-hub-ui-spreadsheet) · [source](projects/spreadsheet) · React: [npm](https://www.npmjs.com/package/react-hub-ui-spreadsheet) · [source](react/spreadsheet) |
| `ng-hub-ui-board` | Kanban board with native drag and drop, no CDK required | [docs](https://hubui.dev/en/board/overview/) · [npm](https://www.npmjs.com/package/ng-hub-ui-board) · [source](projects/board) · React: [npm](https://www.npmjs.com/package/react-hub-ui-board) · [source](react/board) |
| `ng-hub-ui-calendar` | Month, week, day and year views with drag-and-drop rescheduling | [docs](https://hubui.dev/en/calendar/overview/) · [npm](https://www.npmjs.com/package/ng-hub-ui-calendar) · [source](projects/calendar) · React: [npm](https://www.npmjs.com/package/react-hub-ui-calendar) · [source](react/calendar) |
| `ng-hub-ui-sortable` | Drag-and-drop reordering for arrays, signals and `FormArray`, with a keyboard path | [docs](https://hubui.dev/en/sortable/overview/) · [npm](https://www.npmjs.com/package/ng-hub-ui-sortable) · [source](projects/sortable) · React: [npm](https://www.npmjs.com/package/react-hub-ui-sortable) · [source](react/sortable) |
| `ng-hub-ui-panels` | Tabs, pills, accordion or plain cards from one API, plus a non-modal side panel | [docs](https://hubui.dev/en/panels/overview/) · [npm](https://www.npmjs.com/package/ng-hub-ui-panels) · [source](projects/panels) · React: [npm](https://www.npmjs.com/package/react-hub-ui-panels) · [source](react/panels) |
| `ng-hub-ui-nav` | Horizontal menus, vertical sidebars, offcanvas, flyout and drill-down navigation | [docs](https://hubui.dev/en/nav/overview/) · [npm](https://www.npmjs.com/package/ng-hub-ui-nav) · [source](projects/nav) · React: [npm](https://www.npmjs.com/package/react-hub-ui-nav) · [source](react/nav) |
| `ng-hub-ui-breadcrumbs` | Breadcrumbs built from your router configuration | [docs](https://hubui.dev/en/breadcrumbs/overview/) · [npm](https://www.npmjs.com/package/ng-hub-ui-breadcrumbs) · [source](projects/breadcrumbs) · React: [npm](https://www.npmjs.com/package/react-hub-ui-breadcrumbs) · [source](react/breadcrumbs) |
| `ng-hub-ui-stepper` | Multi-step form wizard with vertical, sidebar and RTL layouts | [docs](https://hubui.dev/en/stepper/overview/) · [npm](https://www.npmjs.com/package/ng-hub-ui-stepper) · [source](projects/stepper) · React: [npm](https://www.npmjs.com/package/react-hub-ui-stepper) · [source](react/stepper) |

### Forms

| Package | What it does | Links |
| --- | --- | --- |
| `ng-hub-ui-forms` | Input, OTP, textarea, slider, segmented, select, datepicker, timepicker and file input, with automatic validation messages | [docs](https://hubui.dev/en/forms/overview/) · [npm](https://www.npmjs.com/package/ng-hub-ui-forms) · [source](projects/forms) · React: [npm](https://www.npmjs.com/package/react-hub-ui-forms) · [source](react/forms) |
| `ng-hub-ui-signature` | SVG signature field with pointer and keyboard signing, undo/redo and PNG export | [docs](https://hubui.dev/en/signature/overview/) · [npm](https://www.npmjs.com/package/ng-hub-ui-signature) · [source](projects/signature) · React: [npm](https://www.npmjs.com/package/react-hub-ui-signature) · [source](react/signature) |
| `ng-hub-ui-history` | Signal-based undo/redo store with patch diffs, transactions and form tracking | [docs](https://hubui.dev/en/history/overview/) · [npm](https://www.npmjs.com/package/ng-hub-ui-history) · [source](projects/history) · React: [npm](https://www.npmjs.com/package/react-hub-ui-history) · [source](react/history) |

### Overlays and feedback

| Package | What it does | Links |
| --- | --- | --- |
| `ng-hub-ui-modal` | Modals from a `TemplateRef`, a component or a string; edge placements, offcanvas drawers, stacking and focus trap | [docs](https://hubui.dev/en/modal/overview/) · [npm](https://www.npmjs.com/package/ng-hub-ui-modal) · [source](projects/modal) · React: [npm](https://www.npmjs.com/package/react-hub-ui-modal) · [source](react/modal) |
| `ng-hub-ui-toast` | Toast notifications with lifecycle observables, progress bar and six positions | [docs](https://hubui.dev/en/toast/overview/) · [npm](https://www.npmjs.com/package/ng-hub-ui-toast) · [source](projects/toast) · React: [npm](https://www.npmjs.com/package/react-hub-ui-toast) · [source](react/toast) |
| `ng-hub-ui-action-sheet` | Mobile-first action sheets with grouped actions and swipe to close | [docs](https://hubui.dev/en/action-sheet/overview/) · [npm](https://www.npmjs.com/package/ng-hub-ui-action-sheet) · [source](projects/action-sheet) · React: [npm](https://www.npmjs.com/package/react-hub-ui-action-sheet) · [source](react/action-sheet) |
| `ng-hub-ui-loading` | Inline, overlay and fullscreen loading indicators, plus a page progress bar wired to the router and `HttpClient` | [docs](https://hubui.dev/en/loading/overview/) · [npm](https://www.npmjs.com/package/ng-hub-ui-loading) · [source](projects/loading) · React: [npm](https://www.npmjs.com/package/react-hub-ui-loading) · [source](react/loading) |
| `ng-hub-ui-skeleton` | Skeleton placeholders described with an Emmet-like syntax | [docs](https://hubui.dev/en/skeleton/overview/) · [npm](https://www.npmjs.com/package/ng-hub-ui-skeleton) · [source](projects/skeleton) · React: [npm](https://www.npmjs.com/package/react-hub-ui-skeleton) · [source](react/skeleton) |
| `ng-hub-ui-portal` | Service that renders components and templates anywhere in the DOM | [docs](https://hubui.dev/en/portal/overview/) · [npm](https://www.npmjs.com/package/ng-hub-ui-portal) · [source](projects/portal) · React: [npm](https://www.npmjs.com/package/react-hub-ui-portal) · [source](react/portal) |

### Display

| Package | What it does | Links |
| --- | --- | --- |
| `ng-hub-ui-buttons` | Buttons (five variants, nine accents), floating action button, speed dial and a dropdown directive | [docs](https://hubui.dev/en/buttons/overview/) · [npm](https://www.npmjs.com/package/ng-hub-ui-buttons) · [source](projects/buttons) · React: [npm](https://www.npmjs.com/package/react-hub-ui-buttons) · [source](react/buttons) |
| `ng-hub-ui-avatar` | Avatars from Gravatar, GitHub, initials, images or projected icons | [docs](https://hubui.dev/en/avatar/overview/) · [npm](https://www.npmjs.com/package/ng-hub-ui-avatar) · [source](projects/avatar) · React: [npm](https://www.npmjs.com/package/react-hub-ui-avatar) · [source](react/avatar) |
| `ng-hub-ui-badges` | Badges, status pills and removable filter tags | [docs](https://hubui.dev/en/badges/overview/) · [npm](https://www.npmjs.com/package/ng-hub-ui-badges) · [source](projects/badges) · React: [npm](https://www.npmjs.com/package/react-hub-ui-badges) · [source](react/badges) |
| `ng-hub-ui-icons` | One icon API for Font Awesome, Bootstrap Icons, Material Symbols, Solar or your own SVGs | [docs](https://hubui.dev/en/icons/overview/) · [npm](https://www.npmjs.com/package/ng-hub-ui-icons) · [source](projects/icons) · React: [npm](https://www.npmjs.com/package/react-hub-ui-icons) · [source](react/icons) |
| `ng-hub-ui-metrics` | Progress bars, meters and gauges driven by signals | [docs](https://hubui.dev/en/metrics/overview/) · [npm](https://www.npmjs.com/package/ng-hub-ui-metrics) · [source](projects/metrics) · React: [npm](https://www.npmjs.com/package/react-hub-ui-metrics) · [source](react/metrics) |
| `ng-hub-ui-milestones` | Vertical or horizontal timelines with projected content | [docs](https://hubui.dev/en/milestones/overview/) · [npm](https://www.npmjs.com/package/ng-hub-ui-milestones) · [source](projects/milestones) · React: [npm](https://www.npmjs.com/package/react-hub-ui-milestones) · [source](react/milestones) |

### Foundations

| Package | What it does | Links |
| --- | --- | --- |
| `ng-hub-ui-ds` | Design tokens (`--hub-ref-*`, `--hub-sys-*`), eight themes, utility classes and Sass mixins | [docs](https://hubui.dev/en/design-system/) · [npm](https://www.npmjs.com/package/ng-hub-ui-ds) · [source](projects/ds) |
| `ng-hub-ui-utils` | Shared focus management, overlays, focus trap, i18n, pipes and colour contrast helpers | [docs](https://hubui.dev/en/utils/overview/) · [npm](https://www.npmjs.com/package/ng-hub-ui-utils) · [source](projects/utils) · React: [npm](https://www.npmjs.com/package/react-hub-ui-utils) · [source](react/utils) |
| `ng-hub-ui` | `ng add` installer that picks the libraries and wires them in (pre-release, ships no components) | [docs](https://hubui.dev/en/installer/overview/) · [npm](https://www.npmjs.com/package/ng-hub-ui) · [source](projects/installer) |
| `ng-hub-ui-mcp` | MCP server that gives coding assistants the real API, examples and CSS variables of every package: `npx -y ng-hub-ui-mcp` | [docs](https://hubui.dev/en/ai-agents/) · [npm](https://www.npmjs.com/package/ng-hub-ui-mcp) · [source](projects/mcp) |

## How it is put together

- **One package per component family.** Most packages build on the `utils` of their framework and can optionally use `ng-hub-ui-ds` for tokens and themes.
- **No UI framework underneath.** Drag and drop, overlays and focus management live in `utils`, so you don't need Angular CDK or Bootstrap JS. The only third-party runtime dependencies are SortableJS (in the `sortable` packages) and ts-md5 (in the `avatar` ones).
- **Theming through CSS variables.** Components read `--hub-*` custom properties with built-in fallbacks. Without `ng-hub-ui-ds` they render with their defaults; add it and they pick up the shared palette, dark mode and the other themes.
- **Versioning follows the framework.** When Angular 23 ships, the Angular packages move to `23.0.0` together, and the React ones do the same with React 20. A breaking change inside a major line is announced in the package's `BREAKING_CHANGES.md`.
- **One repository, one version per package.** The packages share this repository, its roadmap and its issue tracker. Each one has its own version, its own changelog and its own page on npm.

## Packages that work better together

Each package works on its own and never requires a sibling. Where two packages can cooperate, the library exposes an injection token and a `provide…()` helper; register a sibling's adapter once and the feature upgrades everywhere, or leave it out and the component falls back to native behaviour.

| Capability | In package | Wire with | Adapter from | Without it |
| --- | --- | --- | --- | --- |
| Tooltip on a truncated badge | `ng-hub-ui-badges` | `provideHubBadgeTooltip(hubTooltipAdapter)` | `ng-hub-ui-utils` | native `title` |
| Tooltip on a truncated breadcrumb | `ng-hub-ui-breadcrumbs` | `provideHubBreadcrumbTooltip(hubTooltipAdapter)` | `ng-hub-ui-utils` | native `title` |
| Table search and page-size controls | `ng-hub-ui-paginable` | `provideHubPaginableFormControls(hubFormControlAdapter)` | `ng-hub-ui-forms` | native `<input>` and `<select>` |
| Table row buttons and menus | `ng-hub-ui-paginable` | `provideHubPaginableActions(hubActionsAdapter)` | `ng-hub-ui-buttons` | built-in markup |

In React each helper is a provider component with an `adapter` prop, and the adapters have the same names: `HubBadgeTooltipProvider`, `HubBreadcrumbTooltipProvider`, `HubPaginableFormControlsProvider` and `HubPaginableActionsProvider`.

Each package's README describes its integration points in detail.

## Issues and questions

Bugs, questions and ideas for any package go to [this repository's issues](https://github.com/hub-env/hub-ui/issues/new/choose). The form asks which package it is about. Security problems are reported privately, as [SECURITY.md](.github/SECURITY.md) explains.

## Contributing

Contributions are welcome, from typo fixes to new examples. [CONTRIBUTING.md](CONTRIBUTING.md) explains how to build and test a package and how to send a change, and everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## Roadmap

See [ROADMAP.md](ROADMAP.md) for what is done and what is planned next.

## Support

If Hub UI saves you time, the most useful thing you can do is [give this repository a star](https://github.com/hub-env/hub-ui). It is how other developers find the project. You can also [buy me a coffee](https://buymeacoffee.com/carlosmorcillo).

## License

MIT © [Carlos Morcillo](https://www.carlosmorcillo.com)
