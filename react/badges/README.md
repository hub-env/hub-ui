# react-hub-ui-badges

[Español](./README.es.md) | **English**

[![NPM Version](https://img.shields.io/npm/v/react-hub-ui-badges.svg)](https://www.npmjs.com/package/react-hub-ui-badges)
[![React](https://img.shields.io/badge/React-18%2B-blue.svg)](https://react.dev)
[![License](https://img.shields.io/npm/l/react-hub-ui-badges.svg)](LICENSE)

Semantic React badges for statuses, counters and removable filter tags, with CSS variables and public SCSS mixins for custom colour families.

## Documentation and Live Examples

This package is part of [Hub UI](https://hubui.dev/en/?framework=react), a collection of React component libraries.

- Docs: https://hubui.dev/en/badges/overview/?framework=react
- Live examples: https://hubui.dev/en/badges/examples/?framework=react
- Hub UI: https://hubui.dev/en/?framework=react
- Hub UI on GitHub (issues, roadmap and contributing): https://github.com/hub-env/hub-ui

## Library Family `react-hub-ui`

This library is part of the **Hub UI** ecosystem:

- [react-hub-ui-action-sheet](https://www.npmjs.com/package/react-hub-ui-action-sheet)
- [react-hub-ui-avatar](https://www.npmjs.com/package/react-hub-ui-avatar)
- [react-hub-ui-badges](https://www.npmjs.com/package/react-hub-ui-badges) ← You are here
- [react-hub-ui-board](https://www.npmjs.com/package/react-hub-ui-board)
- [react-hub-ui-breadcrumbs](https://www.npmjs.com/package/react-hub-ui-breadcrumbs)
- [react-hub-ui-buttons](https://www.npmjs.com/package/react-hub-ui-buttons)
- [react-hub-ui-calendar](https://www.npmjs.com/package/react-hub-ui-calendar)
- [ng-hub-ui-ds](https://www.npmjs.com/package/ng-hub-ui-ds)
- [react-hub-ui-forms](https://www.npmjs.com/package/react-hub-ui-forms)
- [react-hub-ui-history](https://www.npmjs.com/package/react-hub-ui-history)
- [react-hub-ui-icons](https://www.npmjs.com/package/react-hub-ui-icons)
- [react-hub-ui-loading](https://www.npmjs.com/package/react-hub-ui-loading)
- [react-hub-ui-metrics](https://www.npmjs.com/package/react-hub-ui-metrics)
- [react-hub-ui-milestones](https://www.npmjs.com/package/react-hub-ui-milestones)
- [react-hub-ui-modal](https://www.npmjs.com/package/react-hub-ui-modal)
- [react-hub-ui-nav](https://www.npmjs.com/package/react-hub-ui-nav)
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

- `HubBadge` for labels, counters, status pills, removable tags and interactive toggles.
- `HubChip` and `HubChipSet` for togglable filter chips with single or multiple selection.
- Six visual treatments: `solid`, `soft`, `outline`, `ghost`, `subtle`, `surface`.
- Nine built-in semantic colours — `primary`, `secondary`, `success`, `danger`, `warning`, `info`, `neutral`, `light`, `dark` — plus registered custom names and literal colours.
- Size scale `xs`–`lg` and shapes `pill`, `rounded`, `square`.
- Optional status dot, inline or pinned to a corner, and an accessible dismiss action; icons are projected as content.
- Public SCSS mixins at `react-hub-ui-badges/styles`: `hub-badge-theme` to retheme the token shell, `hub-badge-variant-rules` / `hub-badge-color-rules` to register custom semantic colours.

## Installation

```bash
npm install react-hub-ui-badges
```

Optional shared tokens:

```bash
npm install ng-hub-ui-ds
```

```css
@import 'ng-hub-ui-ds/styles/tokens/hub-tokens.css';
```

## Quick Start

```tsx
import { HubBadge } from 'react-hub-ui-badges';
import 'react-hub-ui-badges/styles.css';

export function Example() {
	return (
		<div className="d-flex flex-wrap gap-2 align-items-center">
			<HubBadge color="success" dot>
				Online
			</HubBadge>
			<HubBadge variant="soft" color="danger" removable removeLabel="Remove urgent filter">
				Urgent
			</HubBadge>
		</div>
	);
}
```

## API

### `HubBadge`

| Prop           | Type                       | Default          |
| -------------- | -------------------------- | ---------------- |
| `variant`      | `HubBadgeVariant`          | `'solid'`        |
| `color`        | `HubBadgeColor`            | `'primary'`      |
| `size`         | `HubBadgeSize`             | `'md'`           |
| `shape`        | `HubBadgeShape`            | `'pill'`         |
| `dot`          | `boolean`                  | `false`          |
| `removable`    | `boolean`                  | `false`          |
| `removeLabel`  | `string`                   | `'Remove badge'` |
| `disabled`     | `boolean`                  | `false`          |
| `tooltip`      | `string`                   | `''`             |
| `interactive`  | `boolean`                  | `false`          |
| `active`       | `boolean`                  | `false`          |
| `dotOverlay`   | `boolean`                  | `false`          |
| `dotPlacement` | `HubBadgeOverlayPlacement` | `'top-end'`      |

Events: `onRemoved`, `onSelected` (on click / Enter / Space while `interactive`). A `ref` gives the root element.

Set `interactive` to turn a badge into a toggle; pair it with `active` to reflect the
pressed state (`--hub-badge-active-bg`). The role, the tab stop and `aria-pressed` go on
the badge's content element, not on the root, so a `removable` badge keeps its dismiss
button as a sibling control instead of nesting it inside the toggle. `dotOverlay` pins the status dot
to a corner (`dotPlacement`, offset via `--hub-badge-overlay-offset`) instead of the inline
leading dot.

Long content is truncated with an ellipsis (bounded by `--hub-badge-max-width`).
The full text is exposed as a tooltip: the explicit `tooltip` input always wins,
otherwise the badge's own content is shown **only while it overflows**.

Icons are not a prop: put them as children next to the label. The internal layout
(`--hub-badge-gap`, `--hub-badge-direction`, `--hub-badge-align`) keeps them aligned:

```tsx
<HubBadge color="danger">
	<i className="fa-solid fa-bell"></i> 5 alerts
</HubBadge>
```

> Arrange badges with the standard flex utilities — `<div className="d-flex flex-wrap gap-2">` — rather than a dedicated component.

### `HubChip`

Interactive, togglable filter chip. Reuses the badge accent contract for its colours.

| Prop              | Type            | Default         |
| ----------------- | --------------- | --------------- |
| `selected`        | `boolean`       | —               |
| `defaultSelected` | `boolean`       | `false`         |
| `leading`         | `ReactNode`     | —               |
| `value`           | `unknown`       | —               |
| `color`           | `HubBadgeColor` | `'primary'`     |
| `disabled`        | `boolean`       | `false`         |
| `removable`       | `boolean`       | `false`         |
| `removeLabel`     | `string`        | `'Remove chip'` |

Events: `onSelectedChange`, `onRemoved`, `onChipClick`. A `ref` gives `element` and `setSelected(selected)`, which changes the state without telling the set.

Pass a leading icon or avatar in the `leading` prop; the label is the children. The toggle is a real `<button class="hub-chip__action">` — `aria-pressed`,
Space and Enter included — and the dismiss button is its sibling, so both actions are
announced and reached separately.

```tsx
const [onlyFailed, setOnlyFailed] = useState(false);

<HubChip
	selected={onlyFailed}
	onSelectedChange={setOnlyFailed}
	value="failed"
	color="danger"
	leading={<i className="fa-solid fa-triangle-exclamation" />}
>
	Failed
</HubChip>;
```

### `HubChipSet`

Groups chips into a single- or multi-select set.

| Prop            | Type                     | Default    |
| --------------- | ------------------------ | ---------- |
| `selectionMode` | `'single' \| 'multiple'` | `'single'` |
| `value`         | `unknown`                | —          |
| `defaultValue`  | `unknown`                | —          |

Event: `onValueChange`. A `ref` gives the root element.

In `single` mode `value` holds the selected chip's `value`; in `multiple` mode it holds
the array of selected values. Selecting a chip in `single` mode deselects its siblings.

```tsx
const [status, setStatus] = useState<unknown>('open');

<HubChipSet value={status} onValueChange={setStatus}>
	<HubChip value="open">Open</HubChip>
	<HubChip value="done">Done</HubChip>
</HubChipSet>;
```

## Tooltip synergy (optional, agnostic)

By default the overflow tooltip uses the native browser `title` attribute — **zero
dependencies**. To upgrade every badge to the richer, themeable hub-ui tooltip,
provide an adapter once (e.g. the one shipped by `react-hub-ui-utils`):

```tsx
import { HubBadgeTooltipProvider } from 'react-hub-ui-badges';
import { hubTooltipAdapter } from 'react-hub-ui-utils';
import 'react-hub-ui-utils/styles.css';

<HubBadgeTooltipProvider adapter={hubTooltipAdapter}>
	<App />
</HubBadgeTooltipProvider>;
```

Remove the provider and badges fall back to the native tooltip. See the
ecosystem-wide [Synergies & agnosticism](../../README.md#synergies--agnosticism)
section for the full pattern.

## Custom semantic colours

Every built-in colour — and any custom one — derives from a single semantic accent. There
are three ways to register a custom colour, from simplest to most explicit.

Registering is only needed for a **name you want to reuse**. `color` also
takes a literal colour straight in the JSX — `#7c3aed`, `rgb(124 58 237)`,
`oklch(...)`, a CSS named colour — and the role family derives from it exactly the same way:

```tsx
<HubBadge color="#7c3aed">One-off</HubBadge>
<HubBadge variant="soft" color="rebeccapurple">Named colour</HubBadge>
```

A bareword resolves to `var(--hub-sys-color-<name>, <name>)`, so an unregistered word still
paints when it happens to be a CSS colour keyword; a literal is used as written.

### 1. Accent token only (no SCSS)

Set `--hub-sys-color-<name>` in any scope. The badge derives the `soft`, `outline`,
`subtle`, … role colours from it automatically, across every variant:

```scss
:root {
	--hub-sys-color-brand: #7c3aed;
}
```

```tsx
<HubBadge color="brand">Brand</HubBadge>
<HubBadge variant="soft" color="brand">Brand soft</HubBadge>
```

### 2. `hub-badge-color-rules` — full design-system family

When you already publish the complete `--hub-sys-color-<name>-*` token family, this helper
pins every role to it. Run it inside a selector that targets `.hub-badge`:

```scss
@use 'react-hub-ui-badges/styles/index' as hub;

:root {
	--hub-sys-color-brand: #7c3aed;
	--hub-sys-color-brand-subtle: #ede9fe;
	--hub-sys-color-brand-emphasis: #5b21b6;
	--hub-sys-color-brand-border-subtle: #c4b5fd;
}

.hub-badge {
	@include hub.hub-badge-color-rules('brand');
}
```

### 3. `hub-badge-variant-rules` — explicit values

To register a variant while pinning one or more **final** role slots to a designed value,
pass the optional overrides. Anything you omit keeps the automatic runtime derivation, so
this stays backward compatible with the accent-only form:

```scss
@use 'react-hub-ui-badges/styles/index' as hub;

.hub-badge {
	@include hub.hub-badge-variant-rules(
		'brand',
		$accent: #7c3aed,
		// --hub-badge-bg
		$bg: #ede9fe,
		// --hub-badge-color
		$fg: #5b21b6,
		// --hub-badge-border-color
		$border: #c4b5fd,
		// --hub-badge-accent-subtle
		$subtle: #ede9fe
	);
}
```

Then use any of them from React with `color="brand"`.

## Styling

The public token family includes:

- `--hub-badge-font-size`
- `--hub-badge-padding-x`
- `--hub-badge-padding-y`
- `--hub-badge-border-radius`
- `--hub-badge-gap`
- `--hub-badge-direction`
- `--hub-badge-align`
- `--hub-badge-accent`
- `--hub-badge-accent-subtle`
- `--hub-badge-accent-emphasis`
- `--hub-badge-accent-border`
- `--hub-badge-dot-size`
- `--hub-badge-remove-size`

See [`docs/css-variables-reference.md`](https://github.com/hub-env/hub-ui/blob/main/projects/badges/docs/css-variables-reference.md) for the full reference.

### `hub-badge-theme` — one-call token theming

Overriding the tokens one by one is fine for one or two; past that, `hub-badge-theme`
declares the whole shell in a single include. Every parameter is optional and defaults to
`null`, so only what you pass is emitted and the rest keeps the component defaults. It
themes `<HubChip>` too, which reads the same accent contract:

```scss
@use 'react-hub-ui-badges/styles/index' as hub;

.toolbar-badge {
	@include hub.hub-badge-theme(
		$accent: var(--hub-sys-color-brand),
		$border-radius: 0.25rem,
		$padding-x: 0.75rem,
		$font-weight: 500
	);
}
```

Accepted parameters: `$accent`, `$bg`, `$color`, `$border-color`, `$border-radius`,
`$border-width`, `$padding-x`, `$padding-y`, `$gap`, `$font-size`, `$font-weight`.

Use it to tune an existing scope; use `hub-badge-variant-rules` / `hub-badge-color-rules`
above to register a **new named accent** that `color` can then select.

## Changelog

See [CHANGELOG.md](./CHANGELOG.md).

## Contributing

Contributions and collaboration are welcome.

- Fork the repository.
- Create a feature branch.
- Commit and push your changes.
- Open a pull request.

## Support

If you find this project helpful and would like to support its development, you can buy me a coffee:

[!["Buy Me A Coffee"](https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png)](https://buymeacoffee.com/carlosmorcillo)

- **Issues**: [GitHub Issues](https://github.com/hub-env/hub-ui/issues)
- **Author**: [Carlos Morcillo](https://www.carlosmorcillo.com)

## Commercial support

These libraries are maintained by [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), a freelance frontend architect working with teams that build and maintain frontend applications.

If your team depends on Hub-UI and needs more than an issue thread can solve, that is my day job: architecture audits, design systems, Angular migrations and team mentoring. For projects that also need design and a full team, I run them through [Frog Hub](https://froghub.es), my development studio.

Have a look at [the services](https://www.carlosmorcillo.com/en/services/) or [tell me about your project](https://www.carlosmorcillo.com/en/contact/).

## License

This project is licensed under the MIT License.
