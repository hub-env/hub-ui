# react-hub-ui-skeleton

[Español](./README.es.md) | **English**

[![npm](https://img.shields.io/npm/v/react-hub-ui-skeleton.svg)](https://www.npmjs.com/package/react-hub-ui-skeleton)
[![license](https://img.shields.io/npm/l/react-hub-ui-skeleton.svg)](LICENSE)

Loading placeholders for React drawn from a compact Emmet-like DSL, with reusable presets, responsive values, variants and presets of your own.

## Documentation and Live Examples

This package is part of [Hub UI](https://hubui.dev/en/?framework=react).

- Docs: https://hubui.dev/en/skeleton/overview/?framework=react
- Live examples: https://hubui.dev/en/skeleton/examples/?framework=react
- Hub UI on GitHub (issues, roadmap and contributing): https://github.com/hub-env/hub-ui

## Description

`react-hub-ui-skeleton` renders loading placeholders. Instead of writing a markup tree for each loading state, you describe the placeholder with one string, a small DSL inspired by Emmet, or you pick one of the bundled presets. Values can change per breakpoint, presets have variants and you can add your own.

`<HubSkeleton>` takes the active breakpoint from the viewport width, expands presets and aliases, fills the `{{param}}` placeholders and paints shimmer surfaces with CSS. It has no dependencies besides React.

## Features

- **Compact DSL**: a whole placeholder tree in one string.
- **Bundled presets**: cards, lists, tables, forms, dashboards, charts, profiles, feeds and empty states.
- **Preset composition**: any preset name can be used inside the DSL (`list-item*4`).
- **Responsive values**: tokens per breakpoint (`base`, `sm`, `md`, `lg`, `xl`).
- **Variants**: named preset variants such as `compact`, picked with `variant` or `name@variant`.
- **Parameters**: `{{param}}` values set through `params`.
- **Your own presets**: added with `HubSkeletonPresetsProvider`.
- **Appearances**: `default`, `subtle` and `contrast`.
- **CSS shimmer**: can be turned off; no JavaScript animation loop.
- **Server rendering**: the server paints the layout for a 1200px wide screen and the browser adjusts it.

## Installation

```bash
npm install react-hub-ui-skeleton
```

Import the stylesheet once:

```ts
import 'react-hub-ui-skeleton/styles.css';
```

## Usage

### Render a bundled preset

```tsx
import { HubSkeleton } from 'react-hub-ui-skeleton';

<>
	<HubSkeleton preset="card" />
	<HubSkeleton preset="list-item" />
	<HubSkeleton preset="dashboard-widget" />
</>;
```

Bundled preset names: `card`, `list-item`, `table-row`, `detail-view`, `form-section`, `dashboard-widget`, `stat-card`, `chart-panel`, `profile-summary`, `master-detail`, `kanban-card`, `feed-item`, `search-result`, `table-toolbar`, `filter-bar`, `empty-state-skeleton`.

### Render an inline DSL template

```tsx
<HubSkeleton template="stack(gap:12)>circle(size:48)+stack(gap:8)>line(width:40%)+line(width:72%)" />
```

A template definition object also works (see Responsive templates).

### Parameterized presets

Presets have `{{param}}` placeholders. What you pass in `params` goes on top of the preset defaults.

```tsx
<>
	<HubSkeleton preset="card" params={{ rows: 4, radius: 8 }} />
	<HubSkeleton preset="table-row" params={{ columns: 6 }} />
</>
```

### Variants

`card` and `list-item` have a `compact` variant.

```tsx
<>
	<HubSkeleton preset="card" variant="compact" />
	<HubSkeleton template="card@compact" />
</>
```

### Responsive templates

```tsx
import type { HubSkeletonTemplateDefinition } from 'react-hub-ui-skeleton';

const grid: HubSkeletonTemplateDefinition = {
	dsl: 'grid(columns:1,gap:12)>block(height:120)*2',
	responsive: {
		md: 'grid(columns:2,gap:16)>block(height:160)*4',
		lg: 'grid(columns:4,gap:20)>block(height:200)*4'
	}
};

<HubSkeleton template={grid} />;
```

### Register custom presets

Wrap the application, or part of it. A preset with the name of a bundled one replaces it. Keep the array outside the component.

```tsx
import { HubSkeleton, HubSkeletonPresetsProvider, type HubSkeletonPreset } from 'react-hub-ui-skeleton';

const presets: HubSkeletonPreset[] = [
	{
		name: 'profile-card',
		template:
			'stack(gap:16)>circle(size:72)+line(width:52%,height:18)+line(width:70%,height:12)+grid(columns:2|md=4,gap:10)>block(height:56)*4',
		defaults: { rows: 2 },
		variants: { compact: { defaults: { rows: 1 } } }
	}
];

<HubSkeletonPresetsProvider presets={presets}>
	<HubSkeleton preset="profile-card" />
</HubSkeletonPresetsProvider>;
```

## The Template DSL

The DSL compiles into a tree of skeleton nodes.

### Node types

| Node     | Surface? | Description                       |
| -------- | -------- | --------------------------------- |
| `line`   | Yes      | Thin text line                    |
| `block`  | Yes      | Rectangle (media, button, image)  |
| `circle` | Yes      | Circle (avatar, icon)             |
| `stack`  | No       | Flex container, column by default |
| `grid`   | No       | CSS grid container                |

Any other name is taken as a preset alias and expanded.

### Operators

| Operator    | Meaning        | Example                       |
| ----------- | -------------- | ----------------------------- |
| `>`         | Child          | `stack>line+line`             |
| `+`         | Sibling        | `circle+line`                 |
| `*N`        | Repeat         | `line*3`                      |
| `(k:v,...)` | Modifiers      | `block(height:120,radius:18)` |
| `@variant`  | Preset variant | `card@compact`                |
| `{{param}}` | Parameter      | `line(width:{{titleWidth}})`  |

### Modifiers

A modifier with no value is `true`.

| Modifier    | Applies to          | Description                                   |
| ----------- | ------------------- | --------------------------------------------- |
| `width`     | line, block, circle | Width, a percentage or a length with its unit |
| `height`    | line, block, circle | Height (bare numbers are px)                  |
| `size`      | circle              | Diameter (bare numbers are px)                |
| `radius`    | surfaces            | Border radius                                 |
| `gap`       | stack, grid         | Space between children                        |
| `columns`   | grid                | Number of columns                             |
| `direction` | stack               | `column` (default) or `row`                   |
| `align`     | stack, grid         | `align-items`                                 |
| `justify`   | stack               | `justify-content`                             |
| `grow`      | any node            | With `true`, the node grows to fill the space |

### Responsive modifier values

A value can change per breakpoint with `|` and `breakpoint=value`. The bare value is the `base` one, and each breakpoint applies from its width up.

```
grid(columns:1|md=2|lg=4)
block(height:220|lg=280)
```

Breakpoints and minimum widths: `sm` (576px), `md` (768px), `lg` (992px), `xl` (1280px). `base` applies below `sm`.

### Full example

```
stack(gap:16)>block(height:180,radius:18)+line(height:18,width:56%)+stack(gap:10)>line(width:100%)*2+line(width:76%)
```

## API Reference

### `HubSkeleton`

| Prop         | Type                               | Default                 | Description                                   |
| ------------ | ---------------------------------- | ----------------------- | --------------------------------------------- |
| `preset`     | `string \| null`                   | `null`                  | Bundled or registered preset                  |
| `template`   | `HubSkeletonTemplateInput \| null` | `null`                  | DSL string or definition object               |
| `params`     | `HubSkeletonParams`                | `{}`                    | Values for the `{{param}}` placeholders       |
| `variant`    | `string \| null`                   | `null`                  | Named preset variant                          |
| `animated`   | `boolean`                          | `true`                  | Shimmer animation                             |
| `appearance` | `HubSkeletonAppearance`            | `'default'`             | `'default' \| 'subtle' \| 'contrast'`         |
| `ariaLabel`  | `string`                           | `'Loading placeholder'` | Accessible name of the `role="status"` region |

`preset` or `template` is required; without them, with an unknown preset or with a template that cannot be read, the error is logged to the console and the last drawing that worked stays (none, the first time). Other attributes and the `ref` go to the root element. It has no events.

### `HubSkeletonPresetsProvider`

Prop `presets` adds custom presets for what it wraps. Providers add up and the inner one wins. `HUB_SKELETON_PRESETS` is the context behind it.

### `useHubSkeletonPresetRegistry()`

| Member      | Signature                                          | Description         |
| ----------- | -------------------------------------------------- | ------------------- |
| `presets`   | `ReadonlyMap<string, HubSkeletonPreset>`           | All presets by name |
| `getPreset` | `(name: string) => HubSkeletonPreset \| undefined` | One preset          |

`createHubSkeletonPresetRegistry(groups)` makes the same outside a component.

### Exported types

`HubSkeletonBreakpoint`, `HubSkeletonPrimitive`, `HubSkeletonResponsiveValue`, `HubSkeletonParams`, `HubSkeletonAppearance`, `HubSkeletonTemplateInput`, `HubSkeletonTemplateDefinition`, `HubSkeletonPreset`, `HubSkeletonAstNode`, `HubSkeletonRenderNode`. The `HUB_SKELETON_DEFAULT_PRESETS` catalogue is exported too.

## Styling / CSS Variables

The variables are declared on the `.hub-skeleton` element inside the root, so override them there, with a selector stronger than `.hub-skeleton.hub-skeleton`, which is the one of the stylesheet.

| Variable                            | Default                     | Description             |
| ----------------------------------- | --------------------------- | ----------------------- |
| `--hub-skeleton-bg`                 | `rgba(148, 163, 184, 0.18)` | Surface colour          |
| `--hub-skeleton-highlight`          | `rgba(255, 255, 255, 0.52)` | Shimmer colour          |
| `--hub-skeleton-radius`             | `12px`                      | Surface radius          |
| `--hub-skeleton-gap`                | `12px`                      | Gap of stacks and grids |
| `--hub-skeleton-animation-duration` | `1.35s`                     | Shimmer duration        |

```scss
hub-skeleton .hub-skeleton.hub-skeleton {
	--hub-skeleton-bg: rgba(0, 0, 0, 0.08);
	--hub-skeleton-highlight: rgba(255, 255, 255, 0.6);
	--hub-skeleton-radius: 8px;
	--hub-skeleton-animation-duration: 1.6s;
}
```

`appearance` swaps the two colours for the `subtle` and `contrast` tones. The node modifiers are applied as `--hub-skeleton-node-*` properties.

### The `hub-skeleton-theme()` Sass mixin

Every parameter is optional and only the ones you pass are written.

```scss
@use 'react-hub-ui-skeleton/styles/index' as *;

hub-skeleton.on-dark .hub-skeleton {
	@include hub-skeleton-theme(
		$bg: rgba(255, 255, 255, 0.1),
		$highlight: rgba(255, 255, 255, 0.22),
		$radius: 8px,
		$animation-duration: 1.8s
	);
}
```

Parameters: `$bg`, `$highlight`, `$radius`, `$gap`, `$animation-duration`.

## Changelog

See [CHANGELOG.md](./CHANGELOG.md).

## Contributing

Contributions are welcome. Open an issue before a substantial change, and record every change of the library in `CHANGELOG.md`.

## Support

- **Issues**: [GitHub Issues](https://github.com/hub-env/hub-ui/issues)
- **Author**: [Carlos Morcillo](https://www.carlosmorcillo.com)

## Commercial support

These libraries are maintained by [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), a freelance frontend architect working with teams that build and maintain frontend applications.

If your team depends on Hub-UI and needs more than an issue thread can solve, that is my day job: architecture audits, design systems, Angular migrations and team mentoring. For projects that also need design and a full team, I run them through [Frog Hub](https://froghub.es), my development studio.

Have a look at [the services](https://www.carlosmorcillo.com/en/services/) or [tell me about your project](https://www.carlosmorcillo.com/en/contact/).

## License

MIT © [Carlos Morcillo Fernández](https://www.carlosmorcillo.com)
