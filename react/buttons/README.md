# react-hub-ui-buttons

[Español](./README.es.md) | **English**

[![NPM Version](https://img.shields.io/npm/v/react-hub-ui-buttons.svg)](https://www.npmjs.com/package/react-hub-ui-buttons)
[![React](https://img.shields.io/badge/React-18%2B-61dafb.svg)](https://react.dev)
[![License](https://img.shields.io/npm/l/react-hub-ui-buttons.svg)](LICENSE)

Buttons, FAB, speed dial and overlay dropdown for React 18 and 19, with no dependencies beyond `react-hub-ui-utils`.

## Documentation and Live Examples

This package is part of [Hub UI](https://hubui.dev/en/).

- Docs: https://hubui.dev/en/buttons/overview/?framework=react
- Live examples: https://hubui.dev/en/buttons/examples/?framework=react
- Hub UI: https://hubui.dev/en/
- Hub UI on GitHub (issues, roadmap and contributing): https://github.com/hub-env/hub-ui

## Library Family `react-hub-ui`

This library is part of the **react-hub-ui** ecosystem:

- [**react-hub-ui-action-sheet**](https://www.npmjs.com/package/react-hub-ui-action-sheet)
- [**react-hub-ui-avatar**](https://www.npmjs.com/package/react-hub-ui-avatar)
- [**react-hub-ui-badges**](https://www.npmjs.com/package/react-hub-ui-badges)
- [**react-hub-ui-board**](https://www.npmjs.com/package/react-hub-ui-board)
- [**react-hub-ui-breadcrumbs**](https://www.npmjs.com/package/react-hub-ui-breadcrumbs)
- [**react-hub-ui-buttons**](https://www.npmjs.com/package/react-hub-ui-buttons) ← You are here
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
- [**react-hub-ui-spreadsheet**](https://www.npmjs.com/package/react-hub-ui-spreadsheet)
- [**react-hub-ui-stepper**](https://www.npmjs.com/package/react-hub-ui-stepper)
- [**react-hub-ui-toast**](https://www.npmjs.com/package/react-hub-ui-toast)
- [**react-hub-ui-utils**](https://www.npmjs.com/package/react-hub-ui-utils)

---

## Description

`react-hub-ui-buttons` ships `HubButton` for buttons in the flow of the page, `HubFab` for floating actions, `HubSpeedDial` for expandable FAB menus and the `useHubDropdown` hook, which hangs a panel from any element. `HubButtonBar` folds a row of buttons into a menu, and `hubActionsAdapter` draws the row actions of another library. Every visual property is a CSS custom property.

## Features

- **Five variants and nine colours**: `solid`, `outline`, `soft`, `ghost` and `link`, each in `primary`, `secondary`, `success`, `danger`, `warning`, `info`, `neutral`, `light` and `dark`.
- **Four sizes**: `sm`, `md`, `lg`, `xl`.
- **FAB with nine positions**, placed with CSS logical properties, so it works right to left.
- **Speed dial** with controlled or uncontrolled state, four directions and Escape to close.
- **Overlay dropdown**: eight placements that flip when the panel does not fit, click or hover, and close on a click outside.
- **Row actions for other libraries**: `hubActionsAdapter` draws their buttons and menus with these components, with no dependency in either direction.
- **SCSS tokens** declared with `:where()`, so your rules win without `!important`.

---

## Quick Start

### 1. Install

```bash
npm install react-hub-ui-buttons react-hub-ui-utils
```

Import the stylesheet once:

```ts
import 'react-hub-ui-buttons/styles.css';
```

> **Theming (recommended):** install the shared design tokens:
>
> ```bash
> npm install ng-hub-ui-ds
> ```
>
> ```css
> @import 'ng-hub-ui-ds/styles/tokens/hub-tokens.css';
> ```

### 2. Use the components

```tsx
import { HubButton, HubDropdownItem, HubDropdownPanel, useHubDropdown } from 'react-hub-ui-buttons';

export function Actions({ edit, remove }: { edit: () => void; remove: () => void }) {
	const menu = useHubDropdown(
		<HubDropdownPanel>
			<HubDropdownItem onItemClick={edit}>Edit</HubDropdownItem>
			<HubDropdownItem color="danger" onItemClick={remove}>
				Delete
			</HubDropdownItem>
		</HubDropdownPanel>
	);

	return (
		<>
			<HubButton as="button" type="button" {...menu.props}>
				Actions
			</HubButton>
			{menu.panel}
		</>
	);
}
```

---

## Components and Hooks

### `HubButton`

Without `as` it draws a custom element named `hub-button`. With `as` it draws that element or component, which has to pass its `ref` to its root element.

| Prop              | Type                                                                                                      | Default             | Description                                                                              |
| ----------------- | --------------------------------------------------------------------------------------------------------- | ------------------- | ---------------------------------------------------------------------------------------- |
| `as`              | `ElementType`                                                                                             | none                | `'button'`, `'a'` or a router link                                                       |
| `variant`         | `solid \| outline \| soft \| ghost \| link`                                                               | `solid`             | Visual style                                                                             |
| `color`           | `HubSemanticColor`: the nine built-ins **or any accent of yours** registered with `hub-btn-color-rules()` | `primary`           | Colour                                                                                   |
| `size`            | `sm \| md \| lg \| xl`                                                                                    | `md`                | Size                                                                                     |
| `loading`         | `boolean`                                                                                                 | `false`             | Shows the spinner and leaves the button busy and disabled, with `aria-busy="true"`       |
| `disabled`        | `boolean`                                                                                                 | `false`             | Disables the button                                                                      |
| `holdToConfirm`   | `boolean`                                                                                                 | `false`             | The button has to be held; `onClick` is never called while it is on                      |
| `holdDuration`    | `number`                                                                                                  | `1500`              | Milliseconds of the hold                                                                 |
| `holdLabel`       | `string`                                                                                                  | `'Hold to confirm'` | Description read by screen readers while `holdToConfirm` is on; pass the translated text |
| `onHoldConfirmed` | `() => void`                                                                                              | none                | Called once when a hold lasts the whole `holdDuration`                                   |

The `ref` is the element.

```tsx
<HubButton color="primary">Save</HubButton>
<HubButton as="button" type="submit" variant="outline" color="success">Confirm</HubButton>
<HubButton as="a" variant="link" href="/docs">Read more</HubButton>
```

> **Tip:** use `as="button"` or `as="a"` when you need the semantics of those elements. The `hub-button` form reports `role="button"`, takes the focus and answers to Enter and Space, so do not nest it inside another control.

#### Loading

```tsx
<HubButton as="button" loading={saving}>
	Save
</HubButton>
```

While `loading` is `true` the button shows a spinner and cannot be activated, so a form in flight is not sent twice. The spinner is the `--hub-button-spinner` token, a `url("data:image/svg+xml,…")` painted through `mask`, so it takes the colour of the text:

```css
.hub-btn {
	--hub-button-spinner: url('data:image/svg+xml,%3Csvg …%3E'); /* your loader */
	--hub-button-spinner-duration: 1s;
}
```

#### Hold to confirm

```tsx
<HubButton as="button" color="danger" variant="outline" holdToConfirm holdLabel="Hold to delete" onHoldConfirmed={remove}>
	Delete
</HubButton>
```

For actions that must not happen by accident. The button fills while it is pressed and `onHoldConfirmed` is called when the hold ends; releasing, leaving the button or losing the focus before that cancels it. It works with mouse, touch and keyboard (hold Space or Enter), and the progress is read once per quarter. Under `prefers-reduced-motion` the fill does not move but the wait stays. Style it with `--hub-button-hold-fill` and `--hub-button-hold-fill-opacity`. A hold button cannot be held from the `⋮` menu of a `HubButtonBar`, so its entry is disabled there.

#### Default colour of the application

`HubButton`, `HubFab` and `HubSpeedDial` use `primary` when they have no `color`. `HubButtonsProvider` changes it:

```tsx
import { HubButtonsProvider } from 'react-hub-ui-buttons';

<HubButtonsProvider color="dark">
	<App />
</HubButtonsProvider>;
```

- A `color` written on a button wins.
- It takes what `color` takes: a built-in accent, one of yours or a literal colour (`#0f766e`, `var(--brand)`).
- It applies to every variant.
- It can wrap only a part of the application. Each button reads it when it is created.
- The actions of `HubActionsCell` and the `⋮` trigger of `HubButtonBar` stay `neutral`.

### `HubFab`

| Prop               | Type                                                                                                                        | Default      | Description                             |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------- | ------------ | --------------------------------------- |
| `position`         | `top-start \| top-center \| top-end \| middle-start \| center \| middle-end \| bottom-start \| bottom-center \| bottom-end` | `bottom-end` | Fixed place in the window               |
| `size`             | `mini \| standard \| large`                                                                                                 | `standard`   | Size                                    |
| `color`            | semantic                                                                                                                    | `primary`    | Colour                                  |
| `extended`         | `boolean`                                                                                                                   | `false`      | Pill with a label beside the icon       |
| `collapseOnScroll` | `boolean`                                                                                                                   | `false`      | Keeps only the icon past 50px of scroll |
| `disabled`         | `boolean`                                                                                                                   | `false`      | Disables the button                     |
| `icon`             | `ReactNode`                                                                                                                 | none         | Drawn in both forms                     |
| `label`            | `ReactNode`                                                                                                                 | none         | Drawn in the extended form              |
| `onFabClick`       | `() => void`                                                                                                                | none         | Called when the button is activated     |

A FAB that is not extended draws its `children` as well.

```tsx
<HubFab extended aria-label="New document" icon={<i className="fa-solid fa-plus" />} label="New document" />
```

> The element is the control: it has `role="button"`, takes the focus and answers to Enter and Space. Do not nest it inside another control, and give it an `aria-label` when it only holds an icon.

### `HubSpeedDial`

| Prop             | Type                          | Default      | Description                     |
| ---------------- | ----------------------------- | ------------ | ------------------------------- |
| `isOpen`         | `boolean`                     | none         | State, when you control it      |
| `defaultIsOpen`  | `boolean`                     | `false`      | State to start with             |
| `onIsOpenChange` | `(isOpen: boolean) => void`   | none         | Called when the state changes   |
| `position`       | same as the FAB               | `bottom-end` | Fixed place in the window       |
| `size`           | `mini \| standard \| large`   | `standard`   | Size of the trigger             |
| `color`          | semantic                      | `primary`    | Colour of the trigger           |
| `direction`      | `up \| down \| left \| right` | `up`         | Side the actions open towards   |
| `trigger`        | `click \| hover`              | `click`      | What opens it                   |
| `triggerContent` | `ReactNode`                   | none         | Content of the trigger button   |
| `onOpened`       | `() => void`                  | none         | Called on each request to open  |
| `onClosed`       | `() => void`                  | none         | Called on each request to close |

The `ref` gives `open()`, `close()`, `toggle()` and `element`. Escape closes the dial.

```tsx
<HubSpeedDial triggerContent={<i className="fa-solid fa-plus" />}>
	<HubSpeedDialItem icon="fa-solid fa-pen" label="Edit" onItemClick={edit} />
	<HubSpeedDialItem icon="fa-solid fa-trash" label="Delete" color="danger" onItemClick={remove} />
</HubSpeedDial>
```

### `HubSpeedDialItem`

| Prop          | Type                  | Default   | Description                    |
| ------------- | --------------------- | --------- | ------------------------------ |
| `icon`        | `string`              | required  | Classes of an `<i>` element    |
| `label`       | `string`              | `''`      | Text shown beside the item     |
| `color`       | semantic \| `default` | `default` | Colour of the button           |
| `disabled`    | `boolean`             | `false`   | Disables the item              |
| `onItemClick` | `() => void`          | none      | Called when the item is chosen |

### `useHubDropdown(content, options)`

`content` is what the panel holds, or a function that receives `{ close }`. The hook returns `props` for the trigger, the `panel` to paint (outside the trigger), `isOpen`, `open()`, `close()` and `toggle()`.

| Option           | Type                                                                                  | Default        | Description                                                                                        |
| ---------------- | ------------------------------------------------------------------------------------- | -------------- | -------------------------------------------------------------------------------------------------- |
| `placement`      | `bottom-start \| bottom \| bottom-end \| top-start \| top \| top-end \| start \| end` | `bottom-start` | Preferred place. It flips to the opposite edge when the panel does not fit, right to left included |
| `trigger`        | `click \| hover`                                                                      | `click`        | What opens it                                                                                      |
| `closeOnSelect`  | `boolean`                                                                             | `true`         | A click inside the panel closes it                                                                 |
| `disabled`       | `boolean`                                                                             | `false`        | Keeps it shut                                                                                      |
| `offsetY`        | `number`                                                                              | `4`            | Pixels between trigger and panel                                                                   |
| `panelClass`     | `string`                                                                              | `''`           | Extra class of the overlay                                                                         |
| `isOpen`         | `boolean`                                                                             | none           | State, when you control it: changing it opens or closes the panel                                  |
| `defaultIsOpen`  | `boolean`                                                                             | `false`        | State to start with                                                                                |
| `onIsOpenChange` | `(isOpen: boolean) => void`                                                           | none           | Called when the state changes                                                                      |
| `onOpened`       | `() => void`                                                                          | none           | Called after opening                                                                               |
| `onClosed`       | `() => void`                                                                          | none           | Called after closing                                                                               |

It closes on Escape and on a click outside. An open panel follows its trigger on scroll, on resize and when the trigger moves. Only one dropdown is open at a time.

### `HubDropdownPanel`

Container of the menu. Its `color` prop adds an accent to the top border.

### `HubDropdownItem`

| Prop          | Type                  | Default   | Description                    |
| ------------- | --------------------- | --------- | ------------------------------ |
| `color`       | semantic \| `default` | `default` | Colour of the text             |
| `icon`        | `string`              | none      | Classes of an `<i>` element    |
| `disabled`    | `boolean`             | `false`   | Prevents the click             |
| `selected`    | `boolean`             | `false`   | Shows a checkmark              |
| `onItemClick` | `() => void`          | none      | Called when the item is chosen |

### `HubDropdownDivider`

Line with `role="separator"`.

### `HubDropdownHeader`

Title of a group, in capitals.

### `hubActionsAdapter`

A host library describes what a row offers (icons, labels, `disabled`, the actions of a menu) and this adapter draws it with these components. Neither package imports the other. `create(element, config, outlet)` paints the actions inside an empty element and returns `update(config)` and `destroy()`. The `outlet` is optional: it is the one of `HubOutletScope`, from `react-hub-ui-utils`, and with it the actions read the contexts of the host.

### `HubActionsCell`

The component the adapter draws, from a `config: HubActionsCellConfig`. A click on one of its actions is stopped there, so an action inside a clickable row does not trigger the row.

---

### `HubButtonBar`

A row of your own `HubButton`s that folds into a `⋮` menu when its parent is too narrow. Variant, colour, handlers and links stay as you wrote them. The first `solid` button is the main one and never folds; when the parent is narrower than the group plus `minContentWidth`, the others go into the menu in the order written. A folded button stays in the page, hidden, and its entry clicks it, so handlers and links work the same, and a disabled or loading button stays inert. The entry takes the text of the button (or its `aria-label`), its first `<i>` icon and, for `color="danger"`, the danger colour. The buttons have to be direct children. The change is animated unless `prefers-reduced-motion` is set.

```tsx
<HubButtonBar
	options={<HubDropdownItem onItemClick={importFile}>Import</HubDropdownItem>}
	menu={<HubDropdownItem onItemClick={archive}>Archive</HubDropdownItem>}
>
	<HubButton as="button" onClick={create}>
		<i className="bi bi-plus-lg" /> New
	</HubButton>
	<HubButton as="button" variant="outline" color="neutral" onClick={exportAll}>
		Export
	</HubButton>
	<HubButton as="a" variant="ghost" color="neutral" href="/reports">
		Reports
	</HubButton>
</HubButtonBar>
```

| Prop              | Type        | Default          | Description                                                             |
| ----------------- | ----------- | ---------------- | ----------------------------------------------------------------------- |
| `options`         | `ReactNode` | none             | Options of the main button: a caret while wide, in the menu when narrow |
| `menu`            | `ReactNode` | none             | Entries that are always in the menu                                     |
| `minContentWidth` | `number`    | `240`            | Pixels the content beside the bar keeps                                 |
| `moreLabel`       | `string`    | `'More actions'` | Name and tooltip of the `⋮` trigger and the caret                       |

Token: `--hub-button-bar-gap`.

## Glass

With the glass layer of `ng-hub-ui-ds` on (an ancestor with `data-hub-glass` or `data-theme="glass"`), buttons and the dropdown panel take its values. Without it nothing changes.

- `outline`, `soft` and `ghost` become translucent; `outline` gets a frosted veil. `solid` stays opaque.
- `solid`, `outline` and `soft` take a gloss, a sheen and a light rim, which gives way to the focus ring. `ghost` takes gloss and sheen on hover. `link` is left out.
- Buttons do not blur what is behind them. The dropdown panel does.
- `HubGlassLightProvider`, from `react-hub-ui-utils`, makes the sheen follow the pointer.

## CSS Customisation

All visual properties are CSS custom properties declared with `:where()`, so your rules override them without `!important`.

```css
/* Button */
--hub-button-padding-x: var(--hub-ref-space-3, 1rem);
--hub-button-padding-y: var(--hub-ref-space-1, 0.25rem);
--hub-button-border-radius: var(--hub-sys-radius-md, 0.375rem);
--hub-button-border-width: 1.5px;
--hub-button-font-size: var(--hub-ref-font-size-base, 1rem);
--hub-button-line-height: var(--hub-ref-line-height-base, 1.5);
--hub-button-min-height: calc(
	var(--hub-button-line-height) * var(--hub-button-font-size) + 2 * 0.375rem + 2 * var(--hub-ref-border-width, 1px)
); /* a medium button stands as tall as a form field: 38px with the defaults; 0px on sm */
--hub-button-font-weight: var(--hub-ref-font-weight-medium, 500);
--hub-button-gap: var(--hub-ref-space-2, 0.5rem);
--hub-button-transition: var(--hub-sys-transition-fast, all 0.15s ease-in-out);
--hub-button-spinner-size: 0.875em;
--hub-button-spinner-duration: 0.7s;
--hub-button-spinner: url('data:image/svg+xml,…'); /* the loading glyph — swap for any SVG */
--hub-button-disabled-opacity: var(--hub-sys-opacity-disabled, 0.65);
--hub-button-hold-fill: currentColor;
--hub-button-hold-fill-opacity: 0.3;

/* Outline border — the accent steered into a lightness window so the edge clears 3:1 (WCAG 1.4.11) */
--hub-btn-border-lightness-min: var(--hub-sys-emphasis-lightness-min, 0);
--hub-btn-border-lightness-max: max(var(--hub-sys-emphasis-lightness-max, 0.45), 0.62);
--hub-btn-accent-border: oklch(
	from var(--hub-btn-accent) clamp(var(--hub-btn-border-lightness-min), l, var(--hub-btn-border-lightness-max)) c h
);

/* Button interaction slots (overridable hover / pressed families) */
--hub-btn-hover-bg: var(--hub-btn-accent-subtle);
--hub-btn-hover-border: transparent;
--hub-btn-hover-color: var(--hub-btn-accent-emphasis);
--hub-btn-active-bg: color-mix(in oklch, var(--hub-btn-accent) 70%, var(--hub-sys-color-ink, #212529));
--hub-btn-active-border: transparent;
--hub-btn-active-color: var(--hub-btn-accent-on);

/* FAB */
--hub-fab-size-mini: 2.5rem;
--hub-fab-size-standard: 3.5rem;
--hub-fab-size-large: 4.5rem;
--hub-fab-border-radius: 50%;
--hub-fab-shadow: var(--hub-sys-shadow-md, 0 0.5rem 1rem rgba(0, 0, 0, 0.15));
--hub-fab-shadow-hover: var(--hub-sys-shadow-lg, 0 1rem 3rem rgba(0, 0, 0, 0.175));
--hub-fab-offset: var(--hub-ref-space-3, 1rem);
--hub-fab-zindex: var(--hub-sys-zindex-fixed, 1030);
--hub-fab-transition: box-shadow 0.2s ease, transform 0.15s ease, translate 0.15s ease;
--hub-fab-extended-height: 3.5rem;
--hub-fab-extended-radius: 1.75rem;
--hub-fab-extended-padding-x: 1.25rem;

/* Speed Dial */
--hub-speed-dial-gap: 0.625rem;
--hub-speed-dial-zindex: var(--hub-sys-zindex-fixed, 1030);
--hub-speed-dial-animation: 0.2s ease;

/* Dropdown panel */
--hub-dropdown-panel-min-width: 11.25rem;
--hub-dropdown-panel-max-height: 20rem;
--hub-dropdown-panel-padding-y: var(--hub-ref-space-1, 0.25rem);
--hub-dropdown-panel-bg: var(--hub-sys-color-surface-default, #ffffff);
--hub-dropdown-panel-border-color: var(--hub-sys-color-border-subtle, #dee2e6);
--hub-dropdown-panel-border-radius: var(--hub-sys-radius-md, 0.375rem);
--hub-dropdown-panel-shadow: var(--hub-sys-shadow-lg, 0 1rem 3rem rgba(0, 0, 0, 0.175));
--hub-dropdown-panel-zindex: var(--hub-sys-zindex-dropdown, 1000);

/* Dropdown item */
--hub-dropdown-item-padding-x: var(--hub-ref-space-3, 1rem);
--hub-dropdown-item-padding-y: var(--hub-ref-space-2, 0.5rem);
--hub-dropdown-item-hover-bg: var(--hub-sys-color-surface-subtle, #f8f9fa);
--hub-dropdown-item-border-radius: var(--hub-sys-radius-sm, 0.25rem);
--hub-dropdown-item-disabled-opacity: 0.45;
```

Semantic colours resolve through the `--hub-sys-color-*` tokens of `ng-hub-ui-ds`.

---

## SCSS Mixin API

Register custom semantic colors without modifying the library. Import the mixin API from the distributed styles:

```scss
@use 'react-hub-ui-buttons/styles/index' as hub;
```

### Add a custom color to all five button variants

`hub-btn-color-rules('brand')` points the local `--hub-btn-accent` slot at
`--hub-sys-color-brand`. You only define that **one** value — the button derives
the whole role family (`-emphasis` / `-subtle` / `-on`) from it at runtime, so
every appearance (solid/outline/soft/ghost/link) works and `color="brand"`
type-checks (the `color` prop is an open set):

```scss
:root {
	--hub-sys-color-brand: #ff6b00; // the single accent — that's all it needs
}

.hub-btn {
	@include hub.hub-btn-color-rules('brand');
}
```

```tsx
<HubButton as="button" color="brand">Brand</HubButton>
<HubButton as="button" variant="outline" color="brand">Brand</HubButton>
```

### Create a fully custom variant

`hub-btn-variant-rules` is the generic primitive — **all parameters are named**
(there is no positional `$type`). Its defaults match the `ghost` variant, and
every colour reads the local `--hub-btn-accent*` slot family, so it stays
accent-agnostic. Override only the values that differ:

```scss
.hub-btn {
	&.hub-btn-inverted.hub-btn-brand {
		@include hub.hub-btn-variant-rules(
			$bg: var(--hub-btn-accent-on),
			$color: var(--hub-btn-accent),
			$border: var(--hub-btn-accent),
			$hover-bg: var(--hub-btn-accent),
			$hover-color: var(--hub-btn-accent-on)
		);
	}
}
```

### Add a custom FAB color

```scss
@include hub.hub-fab-color('brand');
```

### Add a custom dropdown color

```scss
// Panel accent border
@include hub.hub-dropdown-panel-color('brand');

// Item text + hover
@include hub.hub-dropdown-item-color('brand');
```

### Available mixins

| Mixin                                                                        | Context                                     | Description                                                                                                     |
| ---------------------------------------------------------------------------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `hub-btn-variant-rules($bg, $color, $border, $hover-*, $active-*, …)`        | inside a `.hub-btn` variant selector        | Generic primitive — every appearance property as a **named** param (no positional `$type`)                      |
| `hub-btn-color-rules($type)`                                                 | global `.hub-btn` block                     | Registers one custom accent (`--hub-btn-accent` → `--hub-sys-color-$type`); all five appearances derive from it |
| `hub-btn-theme($accent, $border-radius, $padding-x, $padding-y, $font-size)` | any selector holding buttons                | One-call token theming — every parameter optional, only the ones you pass are emitted                           |
| `hub-fab-color($type)`                                                       | root                                        | Global `.hub-fab-{type}` color rule                                                                             |
| `hub-dropdown-panel-color($type)`                                            | root                                        | Global color rule for `hub-dropdown-panel`                                                                      |
| `hub-dropdown-panel-color-rules($type)`                                      | inside `hub-dropdown-panel` selector        | CSS properties only — bring your own selector                                                                   |
| `hub-dropdown-item-color($type)`                                             | root                                        | Global color rule for `hub-dropdown-item`                                                                       |
| `hub-dropdown-item-color-rules($type)`                                       | inside `.hub-dropdown-item__inner` selector | CSS properties only — bring your own selector                                                                   |

---

## Contributing

Contributions are welcome! Please open an issue or submit a pull request on [GitHub](https://github.com/hub-env/hub-ui).

### Pull Request Process

1. Fork the repository
2. Create a new branch: `git checkout -b feat/my-new-feature`
3. Make your changes
4. Add tests for any new functionality
5. Update documentation if needed
6. Submit a pull request

### Development Guidelines

- Write unit tests for new features
- Follow the React rules of hooks
- Update documentation for API changes
- Maintain backward compatibility
- Add JSDoc comments for complex logic

### Commit Guidelines

We follow [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` New features
- `fix:` Bug fixes
- `docs:` Documentation changes
- `refactor:` Code refactors
- `test:` Adding or updating tests
- `chore:` Maintenance tasks

### Reporting Issues

Before creating an issue, please:

- Check existing issues
- Include reproduction steps
- Specify your environment (React version, browser)

---

## Breaking Changes

See [BREAKING_CHANGES.md](./BREAKING_CHANGES.md).

## Changelog

See [CHANGELOG.md](./CHANGELOG.md).

---

## ☕ Support the Project

If you find this project helpful and would like to support its development, you can buy me a coffee:

[!["Buy Me A Coffee"](https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png)](https://www.buymeacoffee.com/carlosmorcillo)

Your support is greatly appreciated and helps maintain and improve this project!

## 💼 Commercial support

These libraries are maintained by [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), a freelance frontend architect working with teams that build and maintain React and Angular applications.

If your team depends on Hub-UI and needs more than an issue thread can solve, that is my day job: architecture audits, design systems, framework migrations and team mentoring. For projects that also need design and a full team, I run them through [Frog Hub](https://froghub.es), my development studio.

Have a look at [the services](https://www.carlosmorcillo.com/en/services/) or [tell me about your project](https://www.carlosmorcillo.com/en/contact/).

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

Made with ❤️ by [Carlos Morcillo Fernández](https://www.carlosmorcillo.com)
