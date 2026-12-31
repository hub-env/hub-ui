# react-hub-ui-panels

[Español](./README.es.md) | **English**

A **content-panels** container for React that renders as **tabs**, **pills**, an
**accordion** or plain **cards** from a single API, with routed panels, form values,
keyboard navigation and theming through CSS variables.

## Documentation and Live Examples

This package is part of [Hub UI](https://hubui.dev/en/?framework=react), a collection of React component libraries.

- Docs: https://hubui.dev/en/panels/overview/?framework=react
- Live examples: https://hubui.dev/en/panels/examples/?framework=react
- Hub UI: https://hubui.dev/en/?framework=react
- Hub UI on GitHub (issues, roadmap and contributing): https://github.com/hub-env/hub-ui

---

## 🧩 Library Family `react-hub-ui`

This library is part of the **Hub UI** ecosystem:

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
- [react-hub-ui-nav](https://www.npmjs.com/package/react-hub-ui-nav)
- [react-hub-ui-paginable](https://www.npmjs.com/package/react-hub-ui-paginable)
- [react-hub-ui-panels](https://www.npmjs.com/package/react-hub-ui-panels) ← You are here
- [react-hub-ui-portal](https://www.npmjs.com/package/react-hub-ui-portal)
- [react-hub-ui-signature](https://www.npmjs.com/package/react-hub-ui-signature)
- [react-hub-ui-skeleton](https://www.npmjs.com/package/react-hub-ui-skeleton)
- [react-hub-ui-sortable](https://www.npmjs.com/package/react-hub-ui-sortable)
- [react-hub-ui-spreadsheet](https://www.npmjs.com/package/react-hub-ui-spreadsheet)
- [react-hub-ui-stepper](https://www.npmjs.com/package/react-hub-ui-stepper)
- [react-hub-ui-toast](https://www.npmjs.com/package/react-hub-ui-toast)
- [react-hub-ui-utils](https://www.npmjs.com/package/react-hub-ui-utils)

---

## 🚀 Quick start

### 1. Install

```bash
npm install react-hub-ui-panels react-hub-ui-utils
```

> **Theming (recommended):** install the shared tokens once so that panels and the rest
> of Hub UI read the same palette and dark mode:
>
> ```bash
> npm install ng-hub-ui-ds
> ```
>
> ```css
> @import 'ng-hub-ui-ds/styles/tokens/hub-tokens.css';
> ```
>
> It is an **optional** peer dependency: panels ships with fallbacks and works without it.

### 2. Import the styles

```ts
import 'react-hub-ui-panels/styles.css';
```

### 3. Use

```tsx
import { HubPanel, HubPanels } from 'react-hub-ui-panels';
import 'react-hub-ui-panels/styles.css';

export function Settings() {
	return (
		<HubPanels>
			<HubPanel heading="Overview">First panel content</HubPanel>
			<HubPanel heading="Details">Second panel content</HubPanel>
			<HubPanel heading="Settings">Third panel content</HubPanel>
		</HubPanels>
	);
}
```

---

## 📦 Description

`react-hub-ui-panels` puts **tabs**, **pills**, **accordion** and a chromeless **card**
layout behind one component. Write `HubPanel` elements inside `HubPanels` and pick a
`type`; keyboard navigation, ARIA, the animated collapse, routed panels and the form value
work the same in every view. A `HubPanel` can also be used on its own, outside any
container, and renders as a card.

## 🎯 Features

- **Four views**: `tabs`, `pills`, `accordion` and `card`, with a single `type` prop.
- **Value-bound strip**: `HubTabNav` is a controlled strip with no content of its own. It reports the selected `value` of an `items` array and you draw the view.
- **Non-modal side panel**: `HubSidePanel` docks to one edge of a `HubSidePanelContainer` and narrows the content (`side`) or floats over its edge (`over`), with no backdrop, scroll lock or focus trap.
- **Card and standalone layout**: `type="card"` renders every panel as a visible card; a single `HubPanel` works on its own too.
- **Header and footer slots**: the `header` and `footer` props render bands in every view.
- **Forms**: `value`, `defaultValue`, `onValueChange`, `name` and `disabled`, single or `multiple`, with `bindValue` and `compareWith`.
- **Routing**: a panel with `routerLink` shows your outlet and follows the URL.
- **Strip accent**: `variant` recolours the strip from one accent.
- **Keyboard and accessibility**: roving tabindex, Arrow/Home/End/Delete keys, `tablist`/`tab`/`tabpanel` roles and `aria-expanded`/`aria-controls` for the accordion.
- **Strip layout**: `vertical`, `justified` and `scrollable`.
- **Accordion options**: `multiple`, `flush` and `togglePosition`, with a grid-based collapse.
- **Accordion row actions**: `headingActions` places real controls beside the header button.
- **Custom headers**: `heading` accepts any node.
- **Removable panels**: `removable` panels close with a ✕ button or the Delete key.
- **Theming**: every token is a `--hub-panels-*` CSS variable; the accordion view also reads `--hub-accordion-*`.

---

## 📦 Installation

```bash
npm install react-hub-ui-panels react-hub-ui-utils
```

### Peer dependencies

```json
{
	"react": ">=18.0.0",
	"react-dom": ">=18.0.0",
	"react-hub-ui-utils": ">=19.0.0",
	"ng-hub-ui-ds": ">=22.14.1"
}
```

`react-hub-ui-utils` is required. `ng-hub-ui-ds` is optional.

---

## ⚙️ Usage

### Tabs (default)

```tsx
import { HubPanel, HubPanels } from 'react-hub-ui-panels';
import 'react-hub-ui-panels/styles.css';

export function Settings() {
	return (
		<HubPanels>
			<HubPanel heading="Overview">First panel content</HubPanel>
			<HubPanel heading="Details">Second panel content</HubPanel>
			<HubPanel heading="Settings">Third panel content</HubPanel>
		</HubPanels>
	);
}
```

With a single panel, `tabs` and `pills` render no strip and the pane drops its `tabpanel`
role. A `removable` panel keeps the strip, as the close button lives there.

### Pills

```tsx
<HubPanels type="pills">…</HubPanels>
```

### Accordion

```tsx
<HubPanels type="accordion" multiple flush>
	<HubPanel heading="Shipping">…</HubPanel>
	<HubPanel heading="Returns">…</HubPanel>
</HubPanels>
```

#### Row actions: `headingActions`

`heading` is rendered **inside** the header button, so it cannot hold controls. `header`
lives inside the collapse region and disappears when the row closes. `headingActions`
renders **beside** the button, stays usable while the row is collapsed and never toggles
the panel.

```tsx
<HubPanels type="accordion" multiple>
	<HubPanel
		heading="Shipping address"
		headingActions={
			<>
				<button type="button" onClick={edit}>
					Edit
				</button>
				<button type="button" onClick={remove}>
					Delete
				</button>
			</>
		}
	>
		…
	</HubPanel>
</HubPanels>
```

#### Chevron side: `togglePosition`

`'end'` (default) puts the chevron after the heading and `'start'` before it. The DOM does
not change and the offsets are logical, so it mirrors under `dir="rtl"`.

```tsx
<HubPanels type="accordion" togglePosition="start">
	…
</HubPanels>
```

Set the default for part of the app, or all of it:

```tsx
<HubPanelsConfigProvider config={{ togglePosition: 'start' }}>
	<App />
</HubPanelsConfigProvider>
```

#### Heading level: `headingLevel`

Every accordion row is a heading, `h2` unless you say otherwise. Set `headingLevel` to one
more than the heading the accordion sits under. It changes what a screen reader announces,
never how the rows look.

```tsx
<h3>Frequently asked questions</h3>
<HubPanels type="accordion" headingLevel={4}>…</HubPanels>
```

`HubPanelsConfigProvider` sets it for everything inside it.

### Cards

`type="card"` drops the strip: every panel is visible and rendered as a card. Pass the
`header` and `footer` props, giving the element the props of `useHubPanelHeader()` or
`useHubPanelFooter()`.

```tsx
import { HubPanel, HubPanels, useHubPanelFooter, useHubPanelHeader } from 'react-hub-ui-panels';

export function Cards() {
	const header = useHubPanelHeader();
	const footer = useHubPanelFooter();

	return (
		<HubPanels type="card">
			<HubPanel header={<div {...header}>Project summary</div>} footer={<div {...footer}>Updated 2 hours ago</div>}>
				Every panel is always visible and styled as a card.
			</HubPanel>
			<HubPanel header={<div {...header}>Team</div>}>
				The same header and footer slots work in tabs, pills and accordion.
			</HubPanel>
		</HubPanels>
	);
}
```

A single `HubPanel` needs no container:

```tsx
<HubPanel
	header={<div {...header}>Standalone card</div>}
	footer={
		<div {...footer}>
			<button type="button">Action</button>
		</div>
	}
>
	Dropped on its own, a panel renders as a card.
</HubPanel>
```

#### Card slots: `variant`, `flush`, `fill`

- **`variant`** tints the whole card and its header and footer bands from one accent (`primary` … `neutral`, or any colour). `--hub-panels-card-border-style` sets the frame style.
- **`flush`** removes the body padding, for tables, lists or media.
- **`fill`** makes the card fill the height of its parent and scroll its body. `--hub-panels-body-gap` spaces stacked children.

> `<HubPanel flush>` removes the padding of the card body. `<HubPanels flush>` removes the
> outer borders and radius of the accordion. They do not affect each other.

```tsx
<HubPanel variant="success" header={<div {...header}>Success</div>}>
	Tinted card.
</HubPanel>

<HubPanel flush header={<div {...header}>Flush</div>}>
	<div>Runs edge-to-edge to the card sides.</div>
</HubPanel>

<div style={{ height: 240, display: 'flex' }}>
	<HubPanel fill style={{ flex: 1 }}>…long, scrolling content…</HubPanel>
</div>
```

### Alerts

A standalone `HubPanel` becomes an alert with `appearance="alert"` and a `variant`. Each
variant maps to the `--hub-sys-color-<variant>-*` tokens, so themes and dark mode apply.

```tsx
<HubPanel appearance="alert" variant="success">Your changes were saved.</HubPanel>
<HubPanel appearance="alert" variant="danger">Something went wrong.</HubPanel>
<HubPanel appearance="alert" variant="warning">Your trial ends in 3 days.</HubPanel>
<HubPanel appearance="alert" variant="info">A new version is available.</HubPanel>

{/* Omit the variant for a neutral alert */}
<HubPanel appearance="alert">A neutral notice.</HubPanel>

{/* Alerts support the same header and footer slots as cards */}
<HubPanel
	appearance="alert"
	variant="danger"
	header={<div {...header}>Payment failed</div>}
	footer={<div {...footer}><button type="button">Update billing</button></div>}
>
	Update your billing details to keep your subscription active.
</HubPanel>
```

> `variant` accepts `primary | success | danger | warning | info` or any other string: the
> alert reads `--hub-sys-color-<variant>` from your app. The alert appearance is ignored in
> tabs, pills and accordion.

### Strip accent (`variant`)

```tsx
<HubPanels variant="success">…</HubPanels>
<HubPanels type="pills" variant="danger">…</HubPanels>
<HubPanels type="accordion" variant="info">…</HubPanels>
```

`variant` sets the accent of the active and hovered tab, the active pill and the active
accordion header. It takes the same values as the alert and defaults to `primary`.

### Vertical / Justified / Scrollable

```tsx
<HubPanels vertical>…</HubPanels>
<HubPanels justified>…</HubPanels>
<div style={{ maxWidth: 360 }}>
	<HubPanels scrollable>… many panels …</HubPanels>
</div>
```

### Forms

```tsx
const [theme, setTheme] = useState<unknown>('dark');

<HubPanels value={theme} onValueChange={setTheme}>
	<HubPanel heading="Light" value="light">
		…
	</HubPanel>
	<HubPanel heading="Dark" value="dark">
		…
	</HubPanel>
</HubPanels>;
```

With `multiple`, the value is an array. Use `bindValue="meta.key"` to map the `value` object
of each panel to a primitive, and `compareWith` for your own equality. With `name`, the
selection is sent with the `<form>` through hidden inputs.

### Multiple selection

`multiple` lets several panels be open at once. In tabs and pills the open panes sit side by
side (or stacked, when `vertical`), each at least `--hub-panels-pane-min-width` wide. In the
accordion every selected panel expands.

```tsx
<HubPanels multiple defaultValue={['summary', 'stats']}>
	<HubPanel heading="Summary" value="summary">
		…
	</HubPanel>
	<HubPanel heading="Stats" value="stats">
		…
	</HubPanel>
	<HubPanel heading="Activity" value="activity">
		…
	</HubPanel>
</HubPanels>
```

### Routed panels

```tsx
// `Outlet` is the one of React Router
<HubPanels outlet={<Outlet />}>
	<HubPanel heading="Profile" routerLink="/account/profile" />
	<HubPanel heading="Billing" routerLink="/account/billing" />
</HubPanels>
```

The library does not depend on any router. It compares each `routerLink` with the address
(the hash route when the app uses one), and on click it calls `history.pushState` and fires
`popstate`, which is what routers listen to. While the active panel is routed, `outlet` is
shown instead of the panels. Routed panels work in tabs and pills only.

### Custom headers

```tsx
<HubPanel
	heading={
		<>
			<i className="fa-solid fa-gear" /> Settings <span>3</span>
		</>
	}
>
	Panel content
</HubPanel>
```

---

## 🪄 API Reference

### `HubPanels` props

| Prop             | Type                                           | Default     | Description                                                                 |
| ---------------- | ---------------------------------------------- | ----------- | --------------------------------------------------------------------------- |
| `type`           | `'tabs' \| 'pills' \| 'accordion' \| 'card'`   | `'tabs'`    | View of the container.                                                      |
| `vertical`       | `boolean`                                      | `false`     | Stacks the strip beside the content (tabs / pills).                         |
| `justified`      | `boolean`                                      | `false`     | Stretches headers to equal width.                                           |
| `scrollable`     | `boolean`                                      | `false`     | Adds scroll buttons when the strip overflows.                               |
| `isKeysAllowed`  | `boolean`                                      | `true`      | Enables keyboard navigation.                                                |
| `multiple`       | `boolean`                                      | `false`     | Lets several panels be open at once.                                        |
| `flush`          | `boolean`                                      | `false`     | Accordion: no outer borders or radius.                                      |
| `togglePosition` | `HubPanelsTogglePosition` (`'start' \| 'end'`) | `'end'`     | Accordion: side of the chevron.                                             |
| `headingLevel`   | `HubPanelsHeadingLevel` (1 to 6)               | `undefined` | Accordion: heading level announced for every row. Unset, the rows are `h2`. |
| `variant`        | `HubPanelVariant \| string`                    | `undefined` | Accent of the strip and headers.                                            |
| `bindValue`      | `string`                                       | `undefined` | Dot path applied to each panel value.                                       |
| `compareWith`    | `(a, b) => boolean`                            | `===`       | Equality used to match values.                                              |
| `value`          | `unknown`                                      | `undefined` | Value of the active panel, or an array with `multiple`.                     |
| `defaultValue`   | `unknown`                                      | `undefined` | Initial value when `value` is not set.                                      |
| `name`           | `string`                                       | `undefined` | Name of the hidden inputs sent with a form.                                 |
| `disabled`       | `boolean`                                      | `false`     | Disables every header.                                                      |
| `outlet`         | `ReactNode`                                    | `undefined` | Shown while the active panel is routed.                                     |

### `HubPanels` events

| Prop            | Payload            | Description                                              |
| --------------- | ------------------ | -------------------------------------------------------- |
| `onPanelChange` | `PanelChangeEvent` | A different panel has been opened (`{ current, prev }`). |
| `onValueChange` | `unknown`          | The user has changed the selection.                      |

### `HubPanel` props

| Prop             | Type                                       | Default          | Description                                                     |
| ---------------- | ------------------------------------------ | ---------------- | --------------------------------------------------------------- |
| `heading`        | `ReactNode`                                | `undefined`      | Tab label or accordion header.                                  |
| `headingActions` | `ReactNode`                                | `undefined`      | Controls beside the accordion header button.                    |
| `header`         | `ReactNode`                                | `undefined`      | Header band of the panel.                                       |
| `footer`         | `ReactNode`                                | `undefined`      | Footer band of the panel.                                       |
| `as`             | `string`                                   | `'hub-panel'`    | Tag of the root element.                                        |
| `appearance`     | `HubPanelAppearance` (`'card' \| 'alert'`) | `'card'`         | Card views only: plain card or alert.                           |
| `variant`        | `HubPanelVariant \| string`                | `undefined`      | Accent of the card or alert.                                    |
| `flush`          | `boolean`                                  | `false`          | Card only: no body padding.                                     |
| `fill`           | `boolean`                                  | `false`          | Card only: fills the height of the parent and scrolls the body. |
| `standalone`     | `boolean`                                  | `false`          | A plain card even inside a `HubPanels`.                         |
| `id`             | `string`                                   | auto             | ARIA pairing id.                                                |
| `value`          | `unknown`                                  | `id`             | Value contributed to the form field.                            |
| `active`         | `boolean`                                  | `undefined`      | Active or expanded state.                                       |
| `defaultActive`  | `boolean`                                  | `false`          | Initial state when `active` is not set.                         |
| `disabled`       | `boolean`                                  | `false`          | Prevents activation.                                            |
| `removable`      | `boolean`                                  | `false`          | Shows a ✕ and enables the Delete key.                           |
| `removeLabel`    | `string`                                   | `'Remove panel'` | Accessible name of the ✕ button.                                |
| `routerLink`     | `string \| string[]`                       | `undefined`      | Makes the panel routed.                                         |
| `queryParams`    | `Record<string, unknown>`                  | `undefined`      | Query params for `routerLink`.                                  |
| `pathMatch`      | `'route' \| 'full'`                        | `'route'`        | URL comparison for routed panels.                               |
| `customClass`    | `string`                                   | `undefined`      | Extra classes on the nav item and the pane.                     |

### `HubPanel` events

| Prop              | Payload          | Description                         |
| ----------------- | ---------------- | ----------------------------------- |
| `onActiveChange`  | `boolean`        | The panel wants to change `active`. |
| `onSelectPanel`   | `HubPanelHandle` | The panel becomes active.           |
| `onDeselectPanel` | `HubPanelHandle` | The panel stops being active.       |
| `onRemoved`       | `HubPanelHandle` | Removed by the user (✕ or Delete).  |

### `HubTabNav`: value-bound strip

```tsx
const [selected, setSelected] = useState<unknown>('all');

<HubTabNav items={tabs} active={selected} onActiveChange={setSelected} appearance="pills" />;
```

| Prop             | Type                | Default     | Description                                               |
| ---------------- | ------------------- | ----------- | --------------------------------------------------------- |
| `items`          | `HubTabNavItem[]`   | `[]`        | The selectable tabs (`{ value, label, disabled?, id? }`). |
| `active`         | `unknown`           | `undefined` | Selected value.                                           |
| `defaultActive`  | `unknown`           | `undefined` | Initial selection when `active` is not set.               |
| `onActiveChange` | `(value) => void`   | —           | The user picks another tab.                               |
| `appearance`     | `'tabs' \| 'pills'` | `'tabs'`    | Underlined tabs or rounded pills.                         |
| `justified`      | `boolean`           | `false`     | Stretches tabs to equal width.                            |
| `vertical`       | `boolean`           | `false`     | Stacks the strip.                                         |

### `HubSidePanel`: non-modal side panel

A companion panel docked to one inline edge of a `HubSidePanelContainer`: an assistant, an
inspector, a detail pane. It has no backdrop, scroll lock, focus trap or `aria-modal`, so the
page stays usable while it is open.

```tsx
const assistant = useRef<HubSidePanelHandle>(null);
const [open, setOpen] = useState(false);

<HubSidePanelContainer className="app-shell">
	<main>…the page…</main>

	<HubSidePanel
		ref={assistant}
		open={open}
		onOpenChange={setOpen}
		ariaLabel="Assistant"
		autoFocus
		header={
			<header>
				Assistant
				<button type="button" onClick={() => assistant.current?.close()}>
					Close
				</button>
			</header>
		}
		footer={<textarea data-autofocus />}
	>
		<ChatThread />
	</HubSidePanel>
</HubSidePanelContainer>;
```

```css
.app-shell {
	height: 100dvh; /* the content area scrolls inside the container */
}
```

- **Two modes.** `mode="side"` (default) docks the panel and narrows the content. `mode="over"` floats it over the edge.
- **Responsive fallback.** Below `breakpoint` (default `768`, measured on the container) a `side` panel renders as `over`. `breakpoint={0}` keeps it docked. `effectiveMode` says which one is on screen.
- **Logical edge.** `position` is `'end'` (default) or `'start'`, so an end panel moves to the left under `dir="rtl"`.
- **State survives closing.** The content stays mounted: the panel is `inert` and hidden, and comes back as it was. Render the content only while open if you want it torn down.
- **Focus.** Nothing moves on open unless `autoFocus` is set. Mark the element with `data-autofocus` (React does not write the `autofocus` attribute); otherwise the first tabbable element takes it, else the panel. Closing with focus inside returns it where it was. Escape pressed inside the panel closes it (`closeOnEscape`).
- **Layout.** Give the container a block size and, in a flex row, `flex: 1` or a width. Panels written directly in the container are placed beside the content in the same order. One rendered by a component of yours is moved there once mounted, so on the server it appears inside the content.
- **Slots.** `header` and `footer`; everything else goes in the scrolling body. An empty slot renders nothing.
- **Theming.** `--hub-side-panel-*` tokens are read at the point of use, so set them on the panel, the container or any ancestor.

`HubSidePanelContainer` takes `children`. Its `ref` gives `inlineSize`, the measured width in px
(`null` before the first measurement and on the server).

| Prop                    | Type                                               | Default           | Description                                            |
| ----------------------- | -------------------------------------------------- | ----------------- | ------------------------------------------------------ |
| `mode`                  | `HubSidePanelMode` (`'side' \| 'over'`)            | `'side'`          | Docked or floating.                                    |
| `position`              | `HubSidePanelPosition` (`'start' \| 'end'`)        | `'end'`           | Inline edge of the container.                          |
| `open`                  | `boolean`                                          | `undefined`       | Whether the panel is open.                             |
| `defaultOpen`           | `boolean`                                          | `false`           | Initial state when `open` is not set.                  |
| `onOpenChange`          | `(open: boolean) => void`                          | —                 | The panel opens or closes.                             |
| `onEffectiveModeChange` | `(mode: HubSidePanelMode) => void`                 | —                 | The mode on screen changes; also called on mount.      |
| `closeOnEscape`         | `boolean`                                          | `true`            | Escape pressed inside the panel closes it.             |
| `breakpoint`            | `number`                                           | `768`             | Width (px) below which `side` renders as `over`.       |
| `autoFocus`             | `boolean`                                          | `false`           | Moves focus into the panel on open.                    |
| `role`                  | `HubSidePanelRole` (`'complementary' \| 'region'`) | `'complementary'` | Landmark role; `'region'` for a panel inside `<main>`. |
| `ariaLabel`             | `string`                                           | —                 | Accessible name of the landmark.                       |
| `ariaLabelledBy`        | `string`                                           | —                 | Id of the element that names the landmark.             |
| `header`                | `ReactNode`                                        | —                 | Header band.                                           |
| `footer`                | `ReactNode`                                        | —                 | Footer band.                                           |

| `ref` member    | Signature                   | Description                                      |
| --------------- | --------------------------- | ------------------------------------------------ |
| `toggle`        | `(force?: boolean) => void` | Opens or closes; `true` / `false` force a state. |
| `close`         | `() => void`                | Closes, returning focus if it was inside.        |
| `effectiveMode` | `HubSidePanelMode`          | The mode on screen once the fallback applies.    |

### Header and footer hooks

- `useHubPanelHeader()` gives the props of the element passed as `header`.
- `useHubPanelFooter()` gives the props of the element passed as `footer`.

### `HubPanels` ref methods

| Method                  | Signature                                                                           | Description                                                       |
| ----------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `selectPanel`           | `(panel: HubPanelHandle) => void`                                                   | Activates a panel as a click would.                               |
| `togglePanel`           | `(panel: HubPanelHandle) => void`                                                   | Accordion toggle, honouring `multiple`.                           |
| `removePanel`           | `(panel: HubPanelHandle, options?: { reselect?: boolean; emit?: boolean }) => void` | Removes a panel from the group.                                   |
| `removePanelAndRefocus` | `(panel: HubPanelHandle) => void`                                                   | Removes a panel and focuses the next header, or the previous one. |
| `setActivePanel`        | `() => void`                                                                        | Activates the routed panel of the current address.                |

### Configuration

Wrap your app, or part of it, in `HubPanelsConfigProvider` to change the defaults:
`type`, `isKeysAllowed`, `togglePosition`, `headingLevel`, `ariaLabel`,
`scrollBackwardAriaLabel` and `scrollForwardAriaLabel`.

```tsx
<HubPanelsConfigProvider config={{ type: 'pills' }}>
	<App />
</HubPanelsConfigProvider>
```

---

## Glass

With the glass layer of `ng-hub-ui-ds` on (an ancestor with `data-hub-glass` or `data-theme="glass"`), the card view takes a translucent background, a sheen and a light rim (no blur, since a card sits in the page flow), and its header and footer bands let the card's tint show through. Alert, strip and accordion views do not change. The side panel turns to glass, with backdrop blur, only in `over` mode. Without the layer nothing changes. The layer comes from `ng-hub-ui-ds`; `HubGlassLightProvider`, from `react-hub-ui-utils`, makes the sheen follow the pointer.

## 🎨 Styling

Everything is themed through `--hub-panels-*` CSS custom properties. See
[`docs/css-variables-reference.md`](https://github.com/hub-env/hub-ui/blob/main/projects/panels/docs/css-variables-reference.md) for the full list.

```css
hub-panels {
	--hub-panels-tab-color-active: #198754;
	--hub-panels-pill-bg-active: #198754;
}
```

The `card` view and the header/footer bands have their own tokens
(`--hub-panels-card-*`, `--hub-panels-card-gap`, `--hub-panels-panel-header-*`).
Because a standalone `HubPanel` has no `.hub-panels` ancestor, target the panel
itself when theming standalone cards:

```css
hub-panel {
	--hub-panels-card-border-radius: 0.75rem;
	--hub-panels-panel-header-bg: #eef2ff;
}
```

The accordion view also reads the `--hub-accordion-*` contract, so themes written
with those variables keep working.

### `hub-panels-theme` mixin

For the common knobs there is a one-call SCSS mixin, so a theme is a single include
instead of a list of custom properties. Every parameter is optional and only the ones
you pass are emitted.

```scss
@use 'react-hub-ui-panels/styles/index' as panels;

.settings {
	@include panels.hub-panels-theme($accent: var(--hub-sys-color-brand), $border-radius: 0.75rem);
}
```

`$accent` feeds `--hub-panels-accent`, from which the component derives the
`-emphasis` / `-subtle` / `-on` roles at runtime. Any token the mixin does not expose is
still set as a `--hub-panels-*` custom property.

---

## ♿ Accessibility

- `tabs` / `pills`: `role="tablist"`, `role="tab"`, `role="tabpanel"`, roving tabindex and `aria-selected`.
- `accordion`: a disclosure button per panel with `aria-expanded` / `aria-controls` and an inert collapsed region.
- Keyboard: Arrow keys, Home, End move focus; Delete removes a `removable` panel; Enter/Space toggle accordion headers.
- Side panel: a named `complementary` (or `region`) landmark, never a dialog — no `aria-modal`, no focus trap. A closed panel is `inert`; focus moves in on open only with `autoFocus`, and returns to where it was when the panel closes with focus inside.

---

## 📊 Changelog

See [CHANGELOG.md](./CHANGELOG.md).

---

## 💼 Commercial support

These libraries are maintained by [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), a freelance frontend architect working with teams that build and maintain web applications.

If your team depends on Hub-UI and needs more than an issue thread can solve, that is my day job: architecture audits, design systems, framework migrations and team mentoring. For projects that also need design and a full team, I run them through [Frog Hub](https://froghub.es), my development studio.

Have a look at [the services](https://www.carlosmorcillo.com/en/services/) or [tell me about your project](https://www.carlosmorcillo.com/en/contact/).

## 📄 License

MIT © [Carlos Morcillo Fernández](https://www.carlosmorcillo.com)
