# react-hub-ui-nav

[Español](./README.es.md) | **English**

[![NPM Version](https://img.shields.io/npm/v/react-hub-ui-nav.svg)](https://www.npmjs.com/package/react-hub-ui-nav)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Navigation for React 18 and 19: horizontal menus, vertical sidebars, side panels that drill down, a mobile menu and an icon rail. The links work with any router.

## Documentation and Live Examples

This package is part of [Hub UI](https://hubui.dev/en/?framework=react), a collection of component libraries for Angular and React.

- Docs: https://hubui.dev/en/nav/overview/?framework=react
- Live examples: https://hubui.dev/en/nav/examples/?framework=react
- Hub UI: https://hubui.dev/en/?framework=react
- Hub UI on GitHub (issues, roadmap and contributing): https://github.com/hub-env/hub-ui

## Library family `react-hub-ui`

- [react-hub-ui-action-sheet](https://www.npmjs.com/package/react-hub-ui-action-sheet)
- [react-hub-ui-avatar](https://www.npmjs.com/package/react-hub-ui-avatar)
- [react-hub-ui-badges](https://www.npmjs.com/package/react-hub-ui-badges)
- [react-hub-ui-board](https://www.npmjs.com/package/react-hub-ui-board)
- [react-hub-ui-breadcrumbs](https://www.npmjs.com/package/react-hub-ui-breadcrumbs)
- [react-hub-ui-buttons](https://www.npmjs.com/package/react-hub-ui-buttons)
- [react-hub-ui-calendar](https://www.npmjs.com/package/react-hub-ui-calendar)
- [react-hub-ui-forms](https://www.npmjs.com/package/react-hub-ui-forms)
- [react-hub-ui-history](https://www.npmjs.com/package/react-hub-ui-history)
- [react-hub-ui-icons](https://www.npmjs.com/package/react-hub-ui-icons)
- [react-hub-ui-loading](https://www.npmjs.com/package/react-hub-ui-loading)
- [react-hub-ui-metrics](https://www.npmjs.com/package/react-hub-ui-metrics)
- [react-hub-ui-milestones](https://www.npmjs.com/package/react-hub-ui-milestones)
- [react-hub-ui-modal](https://www.npmjs.com/package/react-hub-ui-modal)
- [react-hub-ui-nav](https://www.npmjs.com/package/react-hub-ui-nav) ← you are here
- [react-hub-ui-paginable](https://www.npmjs.com/package/react-hub-ui-paginable)
- [react-hub-ui-panels](https://www.npmjs.com/package/react-hub-ui-panels)
- [react-hub-ui-portal](https://www.npmjs.com/package/react-hub-ui-portal)
- [react-hub-ui-signature](https://www.npmjs.com/package/react-hub-ui-signature)
- [react-hub-ui-skeleton](https://www.npmjs.com/package/react-hub-ui-skeleton)
- [react-hub-ui-sortable](https://www.npmjs.com/package/react-hub-ui-sortable)
- [react-hub-ui-spreadsheet](https://www.npmjs.com/package/react-hub-ui-spreadsheet)
- [react-hub-ui-stepper](https://www.npmjs.com/package/react-hub-ui-stepper)
- [react-hub-ui-toast](https://www.npmjs.com/package/react-hub-ui-toast)
- [react-hub-ui-utils](https://www.npmjs.com/package/react-hub-ui-utils)

## Features

- Horizontal and vertical layouts, with `offcanvas`, `dropdown` and `fullscreen` menus on small screens
- Children that open as an accordion, a flyout or stacked side panels
- Your own blocks at the start and end of the bar, your own entries, icons and panel headers
- Active entries that follow the URL, with fragments and query parameters
- A scroll spy for documentation pages and one-page layouts
- An icon rail for vertical navs, with tooltips and a built-in toggle
- Long labels cut with an ellipsis, with the full text in a tooltip only when they are cut. `HubTooltipProvider`, of `react-hub-ui-utils`, changes the tooltip
- A pill that points back to the active entry when it is scrolled out of view
- Keyboard support and ARIA roles
- Themed with `--hub-nav-*` CSS variables

## Installation

```bash
npm install react-hub-ui-nav react-hub-ui-utils
```

```ts
import 'react-hub-ui-utils/styles.css';
import 'react-hub-ui-nav/styles.css';
```

## Usage

```tsx
import { HubNav, type HubNavItem } from 'react-hub-ui-nav';

const items: HubNavItem[] = [
	{ id: 'home', label: 'Home', type: 'link', route: '/' },
	{
		id: 'components',
		label: 'Components',
		type: 'dropdown',
		children: [
			{ id: 'accordion', label: 'Accordion', type: 'link', route: '/accordion' },
			{ id: 'calendar', label: 'Calendar', type: 'link', route: '/calendar' }
		]
	}
];

export function Header() {
	return <HubNav items={items} config={{ orientation: 'horizontal', dropdownTrigger: 'click' }} />;
}
```

### With your router

Entries with a `route` are plain `<a>` elements until you give the library your link. The nav also needs to know where the reader is: pass the path, with its query and fragment, in `url`. With React Router:

```tsx
import { forwardRef } from 'react';
import { Link, useLocation, useNavigationType } from 'react-router';
import { HubLinkProvider, HubNav, type HubLinkProps } from 'react-hub-ui-nav';

const RouterLink = forwardRef<HTMLAnchorElement, HubLinkProps>(({ href, ...props }, ref) => (
	<Link {...props} ref={ref} to={href} />
));

export function Sidebar() {
	const location = useLocation();
	const action = useNavigationType();

	return (
		<HubLinkProvider component={RouterLink}>
			<HubNav
				items={items}
				url={location.pathname + location.search + location.hash}
				urlReplaced={action === 'REPLACE'}
				autoOpenFromRoute
				config={{ orientation: 'vertical' }}
			/>
		</HubLinkProvider>
	);
}
```

Without `url` the nav reads the address of the page, and hears of the back and forward buttons and of changes of fragment. It does not hear of a `history.pushState` made by a router, so pass `url` when you use one. With `url` and `autoOpenFromRoute`, a page painted on the server already has its section open.

### Side panels

```tsx
<HubNav
	items={items}
	config={{
		orientation: 'vertical',
		verticalExpandMode: 'panel',
		panelMaxVisible: 2,
		panelWidth: '18rem',
		position: 'sticky',
		stickyTop: '1rem'
	}}
	renderPanelHeader={({ $implicit, level }) => (level === 1 ? <strong>{$implicit.label}</strong> : null)}
/>
```

### Start and end blocks

```tsx
<HubNav
	items={items}
	renderStart={({ rail }) => <strong>{rail ? 'A' : 'Acme ERP'}</strong>}
	renderEnd={() => <button type="button">Profile</button>}
/>
```

### Icon rail

```tsx
const [rail, setRail] = useState(false);

<HubNav items={items} rail={rail} onRailChange={setRail} config={{ orientation: 'vertical' }} />;
```

While the rail is on, the nav is `--hub-nav-rail-width` wide (`4rem`), the labels keep their accessible name and show as tooltips, and the groups open as flyouts on click.

The built-in button sits on the outer edge of the sidebar; `config.railToggle: false` hides it. Its size, padding, border, colours, shadow and position are the `--hub-nav-rail-toggle-*` variables, and the arrow is the SVG mask of `--hub-nav-rail-toggle-icon`. Below `collapseBreakpoint` the rail is ignored and the mobile menu takes over. The library stores nothing, so save the preference in `onRailChange` if you want it back on the next visit.

### Scroll spy

`useHubNavScrollSpy` gives a `ref` for the element that holds the sections. Given the nav, the section under the reader marks the entry with that `id` or `fragment`, and pressing an entry scrolls to its section. No URL is written. The spy follows the nearest scrolling ancestor of the sections; give it `scrollContainer` when that is another element. `clickSettleMs` keeps the section a press asked for while the page is still on its way, so a stray turn of the wheel does not leave the mark halfway.

```tsx
import { useRef } from 'react';
import { HubNav, useHubNavScrollSpy, useHubNavScrollSpySection, type HubNavHandle } from 'react-hub-ui-nav';

const sections = [
	{ id: 'overview', label: 'Overview', type: 'link' as const },
	{ id: 'api', label: 'API', type: 'link' as const }
];

function Section({ id }: { id: string }) {
	return <section {...useHubNavScrollSpySection(id)}>...</section>;
}

export function Page() {
	const nav = useRef<HubNavHandle>(null);
	const spy = useHubNavScrollSpy<HTMLDivElement>(true, { nav, clickSettleMs: 1000, offset: 96 });

	return (
		<>
			<HubNav ref={nav} items={sections} config={{ orientation: 'vertical' }} />
			<div ref={spy.ref}>
				<Section id="overview" />
				<Section id="api" />
			</div>
		</>
	);
}
```

## API

### `HubNav`

| Prop                                   | Type                                                                  | Default             | Description                                                                                    |
| -------------------------------------- | --------------------------------------------------------------------- | ------------------- | ---------------------------------------------------------------------------------------------- |
| `items`                                | `HubNavItem[]`                                                        | required            | Entries of the menu.                                                                           |
| `config`                               | `Partial<HubNavConfig>`                                               | `{}`                | Configuration of this nav, over the shared one.                                                |
| `navClass`                             | `string`                                                              | `''`                | Class of the inner `<nav>`.                                                                    |
| `rail` / `defaultRail`                 | `boolean`                                                             | `false`             | Icon rail of a vertical nav on desktop, controlled or not.                                     |
| `onRailChange`                         | `(rail: boolean) => void`                                             |                     | The built-in button turned the rail on or off.                                                 |
| `activeItemId` / `defaultActiveItemId` | `string \| null`                                                      | `null`              | Entry to mark, by `id` or `fragment`. While it is set the URL does not decide.                 |
| `onActiveItemIdChange`                 | `(id: string \| null) => void`                                        |                     | The mark changed from inside, as a scroll spy does.                                            |
| `url`                                  | `string`                                                              | address of the page | Path of the current page, with query and fragment.                                             |
| `urlReplaced`                          | `boolean`                                                             | `false`             | The last change of `url` replaced the history entry.                                           |
| `autoOpenFromRoute`                    | `boolean`                                                             | `false`             | Opens the dropdowns and panels of the current URL.                                             |
| `color`                                | `'primary' \| 'success' \| 'danger' \| 'warning' \| 'info' \| string` |                     | Accent of the hover and active states: a semantic name or any CSS colour.                      |
| `itemTemplate`                         | `(context) => ReactNode`                                              |                     | Paints the content of each entry.                                                              |
| `iconTemplate`                         | `(context) => ReactNode`                                              |                     | Paints the glyph of every entry with an `icon`. Context: the entry as `$implicit`, and `rail`. |
| `renderStart` / `renderEnd`            | `(context) => ReactNode`                                              |                     | Blocks at the start and end. Context: `collapsed`, `rail` and, in the mobile menu, `inDrawer`. |
| `renderPanelHeader`                    | `(context) => ReactNode`                                              |                     | Header of every side panel. Context: the owner as `$implicit`, `level` and `ancestors`.        |
| `onItemClick`                          | `(item: HubNavItem) => void`                                          |                     | An entry was pressed. Headers, separators and disabled entries never call it.                  |
| `onDropdownOpen` / `onDropdownClose`   | `(item: HubNavItem) => void`                                          |                     | A dropdown opened or closed.                                                                   |
| `onMobileToggle`                       | `(open: boolean) => void`                                             |                     | The mobile menu opened or closed.                                                              |
| `onPanelChange`                        | `(event: HubNavPanelEvent) => void`                                   |                     | A panel opened, drilled down, went back or closed.                                             |

Other props go to the root element. The `ref` holds `element`, `state`, `setActiveItemId(id)` and `subscribeItemClick(listener)`.

### `HubNavConfig`

```typescript
interface HubNavConfig {
	orientation: 'horizontal' | 'vertical';
	verticalExpandMode: 'accordion' | 'flyout' | 'panel';
	dropdownTrigger: 'hover' | 'click' | 'both';
	position: 'static' | 'sticky' | 'fixed';
	stickyTop: string;
	collapseMode: 'offcanvas' | 'dropdown' | 'fullscreen';
	collapseBreakpoint: number;
	offcanvasPosition: 'start' | 'end' | 'top' | 'bottom';
	ariaLabel: string;
	panelMaxVisible: number;
	sidebarSide: 'left' | 'right';
	panelWidth: string;
	panelCloseOnReclick?: boolean;
	dropdownRenderMode: 'inline' | 'overlay';
	railToggle?: boolean;
	activeIndicator?: boolean;
	followReplacedUrls?: boolean | number;
	outOfViewHint?: HubNavOutOfViewHint; // 'off' | 'hover' | 'always'
	labels?: Partial<HubNavLabels>;
}
```

`railToggle` (default `true`) draws the built-in rail button of a vertical desktop nav.

`activeIndicator` (default `false`) paints the active mark as one element that travels between siblings. A rule of yours on `.hub-nav-item__link--active` stops applying while it is on. It honours `prefers-reduced-motion`.

`followReplacedUrls` (default `true`) says how soon the nav follows a URL that was replaced, as a scroll spy does. With a number it waits that many milliseconds of quiet; with `false` it only marks where the reader chose to go.

`outOfViewHint` (default `'off'`) docks a pill on the edge of the list while the active entry is out of view; pressing it scrolls back to the entry and moves the focus there. `'hover'` shows it only while the pointer or the focus is in the nav. It works in the vertical and horizontal desktop nav, in the rail, where it shows the icon alone, and in each side panel. Submenus and the mobile menu do not have it. Its variables are `--hub-nav-active-hint-*`.

`panelCloseOnReclick` (default `true`) closes a panel when its entry is pressed again. Set it to `false` when the panel is part of the page; Escape inside the panel still closes it.

The built-in labels are read from `labels`, then from the `HUBUI.NAV.*` keys of a `HubTranslationProvider` of `react-hub-ui-utils`, and finally in English. They are `toggleNavigation`, `closeNavigation`, `collapseNavigation`, `expandNavigation`, `goBack`, `closePanel`, `toggleSection`, `scrollToActive`, `navigation` and `panelNavigation`. `toggleSection`, `scrollToActive` and `panelNavigation` can hold `{label}`, the name of the entry. `navigation` names the `<nav>` landmark unless `ariaLabel` says something else, and `panelNavigation` names each side panel.

To give every nav the same defaults, wrap the application in `<HUB_NAV_CONFIG.Provider value={{ orientation: 'vertical' }}>`. `useHubNavConfig().updateConfig({ ... })` changes them later, and `resetToDefaults()` goes back to the ones of the provider. For each option, the `config` prop of a nav wins over both.

### `HubNavItem`

```typescript
interface HubNavItem {
	id: string;
	label: string;
	type: 'link' | 'dropdown' | 'header' | 'separator' | 'custom';
	icon?: string;
	route?: string | string[];
	queryParams?: Record<string, string>;
	fragment?: string;
	routerLinkActiveOptions?: { exact: boolean };
	children?: HubNavItem[];
	badge?: string;
	badgeClass?: string;
	disabled?: boolean;
	active?: boolean;
	cssClass?: string;
	data?: unknown;
	expandMode?: 'accordion' | 'flyout' | 'panel';
}
```

#### Active entries

An entry is active on its own route and on anything below it, so `/customers` stays marked at `/customers/42/edit`. Matching is by whole segments and ignores the query. A root entry (`/`) matches only itself, and when one route sits under another only the most specific one is marked. `routerLinkActiveOptions: { exact: true }` marks an entry only on its exact route.

Two things come before the URL, in this order: `active` on an entry, `false` included, so an entry can refuse the mark on its own route, and `activeItemId` on the nav. While `activeItemId` is set no route is compared, and with `null` the URL decides again. An entry marked in either way announces `aria-current="location"` instead of `page`.

### Parts and hooks

| Export                                                      | What it is                                     |
| ----------------------------------------------------------- | ---------------------------------------------- |
| `HubNavItemList`                                            | The entries of one level, with their keyboard. |
| `HubNavItemComponent`                                       | One entry.                                     |
| `HubNavPanel`, `HubNavPanelContainer`                       | A side panel and the stack of them.            |
| `HubNavSeparator`                                           | The divider of a `separator` entry.            |
| `useHubNavState`, `createHubNavState`, `HubNavStateContext` | State of a nav, to use its parts on their own. |
| `useHubNavConfig`                                           | Configuration shared by every nav.             |
| `useHubNavScrollSpy`, `useHubNavScrollSpySection`           | Scroll spy.                                    |
| `HubLinkProvider`, `useHubLink`                             | Link of your router.                           |

`useHubNavScrollSpy(enabled, options)` takes `offset`, `sectionSelector`, `nav`, `scrollContainer`, `clickSettleMs` and `onActiveSectionChange`. It gives the `ref` of the container and `scrollTo(sectionId, behavior?)`.

## Styling

The variables are all `--hub-nav-*`.

### Recolour the whole nav from a single accent

The hover/active affordances and the nav surface all derive from one accent hook. Set it (or use the `color` prop) to re-theme the entire nav:

```css
.my-sidebar {
	--hub-nav-panel-width: 18rem;
	/* Single recolour hook — the tinted active background, accent text, hover
	   tint, indicator bar, and surface wash all follow this one accent. */
	--hub-nav-accent: var(--hub-sys-color-success);
	--hub-nav-dropdown-shadow: 0 0.75rem 1.5rem rgba(0, 0, 0, 0.16);
}
```

### Paint the bar with a gradient

The fill is a colour and an image on two separate properties, so a gradient goes on
`--hub-nav-bg-image` and never on `--hub-nav-bg`. That is not a style preference: a gradient is an
`<image>`, so a `var()` holding one substituted into `background-color` computes to an invalid
value and the whole declaration is dropped — the bar would come out with no fill at all rather than
falling back to the colour. Kept apart, `--hub-nav-bg` stays underneath as the fallback.

```css
.my-sidebar {
	--hub-nav-bg: #4c1d95;
	--hub-nav-bg-image: linear-gradient(180deg, #6d28d9, #4c1d95);
}
```

### A solid active entry

The active entry has a soft tint of the accent. For a solid fill with white text:

```css
.my-sidebar {
	--hub-nav-item-active-bg: #0d6efd;
	--hub-nav-item-active-color: #ffffff;
	--hub-nav-item-hover-bg: rgba(0, 0, 0, 0.04);
	--hub-nav-bg: #ffffff;
}
```

### SCSS mixin

`hub-nav-theme` writes several variables of one nav at once. It only writes the ones you give it.

```scss
@use 'react-hub-ui-nav/styles/index' as hub;

.my-sidebar {
	@include hub.hub-nav-theme($accent: #6d28d9, $bg: #ffffff);
}
```

### Glass

Under the glass layer of `ng-hub-ui-ds` (`[data-hub-glass]` on an ancestor, or `data-theme="glass"`),
the bar turns translucent, with the sheen and the light rim, and a panel opened inside it lets the
bar's tint show through. Neither blurs, because the bar sits in the page flow. Without the layer the
nav paints exactly as before.

## Changelog

See [CHANGELOG.md](./CHANGELOG.md), and [BREAKING_CHANGES.md](./BREAKING_CHANGES.md) before you update.

## Contributing

Issues and pull requests are welcome at https://github.com/hub-env/hub-ui.

## Support

- [Buy Me a Coffee](https://buymeacoffee.com/carlosmorcillo)

## License

MIT © [Carlos Morcillo Fernández](https://www.carlosmorcillo.com). See [LICENSE](./LICENSE).
