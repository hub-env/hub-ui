# react-hub-ui-milestones

[Español](./README.es.md) | **English**

[![npm](https://img.shields.io/npm/v/react-hub-ui-milestones.svg)](https://www.npmjs.com/package/react-hub-ui-milestones)
[![license](https://img.shields.io/npm/l/react-hub-ui-milestones.svg)](LICENSE)

A presentational timeline / progress-steps component for React: lay out milestone nodes vertically or horizontally, put any content in each node and theme it with CSS variables.

## Documentation and Live Examples

This package is part of [Hub UI](https://hubui.dev/en/?framework=react), a collection of component libraries for Angular and React.

- Docs: https://hubui.dev/en/milestones/overview/?framework=react
- Live examples: https://hubui.dev/en/milestones/examples/?framework=react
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
- [**react-hub-ui-milestones**](https://www.npmjs.com/package/react-hub-ui-milestones) ← You are here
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

## 📑 Table of Contents

- [Description](#-description)
- [Features](#-features)
- [Installation](#-installation)
- [Usage](#-usage)
- [API Reference](#-api-reference)
- [Styling](#-styling)
- [Changelog](#-changelog)
- [Contributing](#-contributing)
- [Support](#-support)
- [License](#-license)

## 📖 Description

`react-hub-ui-milestones` renders a timeline (also known as progress steps) made of milestone nodes connected by a rail. It is presentational and knows nothing about your data: you compose it with two components.

- `HubMilestones` is the container. It lays out its steps vertically or horizontally, draws the rail and numbers the nodes in order.
- `HubMilestone` is one step. It has a visual `state` (`complete` · `active` · `pending` · `error`), an optional `color`, a `label` and a `node` prop for custom content inside the circle. Its `children` are the body of the step.

## ✨ Features

- **Two orientations**: `vertical` and `horizontal`.
- **Automatic numbering**: nodes are numbered (1, 2, 3 …) in the order you write them.
- **Visual states**: `complete`, `active`, `pending` and `error` drive node and connector colors.
- **Custom node content**: numbers, icons or avatars through `node`.
- **Per-node color**: any CSS color through `color`.
- **Reveal animation**: the accent trail fills up to the active node when the timeline scrolls into view. On by default, set globally with `HubMilestonesProvider` or per timeline with `reveal`. Off under `prefers-reduced-motion`.
- **Active-node pulse** (`pulse`): a soft wave on the current step.
- **RTL ready**: layout, connectors and animation flip under `dir="rtl"`.
- **CSS-variable theming** through `--hub-milestone-*` tokens.
- **Server rendering**: the server paints the full trail.

## 📦 Installation

```bash
npm install react-hub-ui-milestones react-hub-ui-utils
```

### Peer Dependencies

```json
{
	"react": ">=18.0.0",
	"react-dom": ">=18.0.0",
	"react-hub-ui-utils": ">=19.0.0"
}
```

## 🚀 Usage

```tsx
import { HubMilestone, HubMilestones } from 'react-hub-ui-milestones';
import 'react-hub-ui-milestones/styles.css';

export function Roadmap() {
	return (
		<HubMilestones orientation="vertical">
			<HubMilestone state="complete">
				<h4>Project kickoff</h4>
				<p>Requirements gathered and approved.</p>
			</HubMilestone>

			<HubMilestone state="active">
				<h4>Development</h4>
				<p>Building the core features.</p>
			</HubMilestone>

			<HubMilestone state="pending" node="★">
				<h4>Release</h4>
				<p>Ship to production.</p>
			</HubMilestone>
		</HubMilestones>
	);
}
```

`HubMilestones` shows elements only and counts each one as a step. Write the steps as its direct children, in a list or inside fragments. A component of yours that renders a `HubMilestone` works too.

### Horizontal orientation

```tsx
<HubMilestones orientation="horizontal">
	<HubMilestone state="complete">
		<h4>Step 1</h4>
	</HubMilestone>
	<HubMilestone state="active">
		<h4>Step 2</h4>
	</HubMilestone>
</HubMilestones>
```

### The state without the colour

An `error` node is the one state a reader must not miss, and colour alone cannot carry it. Two things are automatic:

- **A mark on the circle**, so the difference survives greyscale and colour blindness.
- **The state as a word in the body**, clipped out of the page, so it is not seen and is read with the step.

```tsx
<HubMilestones>
	<HubMilestone state="complete">
		<h4>Ordered</h4>
	</HubMilestone>
	<HubMilestone state="error">
		<h4>Payment declined</h4>
	</HubMilestone>
	<HubMilestone state="pending" stateLabel="Pendiente">
		<h4>Delivery</h4>
	</HubMilestone>
</HubMilestones>
```

The defaults are English (`Completed`, `Pending`, `Error`, and nothing for `active`, which `aria-current="step"` already names). Translate them once:

```tsx
import { HubMilestonesProvider } from 'react-hub-ui-milestones';

// Outside the component, so the same object is used on every render.
const stateLabels = { complete: 'Completado', pending: 'Pendiente', error: 'Error' };

export function Root() {
	return (
		<HubMilestonesProvider stateLabels={stateLabels}>
			<App />
		</HubMilestonesProvider>
	);
}
```

Each node also carries `data-state`.

### Labels and per-node color

```tsx
<HubMilestones>
	<HubMilestone state="complete" label="A">
		<h4>Phase A</h4>
	</HubMilestone>
	<HubMilestone state="active" color="#0d6efd">
		<h4>Phase B</h4>
	</HubMilestone>
	<HubMilestone state="error">
		<h4>Phase C</h4>
	</HubMilestone>
</HubMilestones>
```

A node with neither `node` nor `label` shows its number. A `false` `node`, as in `node={done && <Check />}`, counts as none.

### Active-node pulse

```tsx
<HubMilestones orientation="horizontal" pulse>
	<HubMilestone state="active">
		<h4>In transit</h4>
	</HubMilestone>
</HubMilestones>
```

### Viewport reveal animation

The trail fills the first time the timeline scrolls into view. Turn it off everywhere with `<HubMilestonesProvider reveal={false}>`. The `reveal` prop of a timeline wins over the provider; it is read when the timeline mounts.

## 📚 API Reference

Both components also take the HTML attributes of their root (`className`, `style`, `id`, `data-*`, events).

### `HubMilestones`

| Prop          | Type                       | Default      | Description                                                         |
| ------------- | -------------------------- | ------------ | ------------------------------------------------------------------- |
| `orientation` | `HubMilestonesOrientation` | `'vertical'` | Layout direction.                                                   |
| `pulse`       | `boolean`                  | `false`      | Soft wave on the `active` node.                                     |
| `reveal`      | `boolean`                  | _(provider)_ | Reveal animation. Takes the value of the provider, `true` if unset. |

Its `ref` is the root element.

### `HubMilestonesProvider`

| Prop          | Type                                         | Default     | Description                                |
| ------------- | -------------------------------------------- | ----------- | ------------------------------------------ |
| `reveal`      | `boolean`                                    | `true`      | Default of the reveal animation.           |
| `stateLabels` | `Partial<Record<HubMilestoneState, string>>` | _(English)_ | The word of each state; `''` silences one. |

### `HubMilestone`

| Prop         | Type                | Default      | Description                                    |
| ------------ | ------------------- | ------------ | ---------------------------------------------- |
| `state`      | `HubMilestoneState` | `'pending'`  | Visual state.                                  |
| `color`      | `string`            | `''`         | Color of this node; wins over the state color. |
| `label`      | `string`            | `''`         | Text inside the node when there is no `node`.  |
| `stateLabel` | `string`            | _(provider)_ | Word of this node; `''` silences it.           |
| `node`       | `ReactNode`         |              | Content of the circle.                         |

Its `ref` holds `element` and `setAutoIndex(index)`, which numbers the node by hand, from zero.

### Exported types and contexts

| Type                       | Values                                                                           |
| -------------------------- | -------------------------------------------------------------------------------- |
| `HubMilestonesOrientation` | `'vertical' \| 'horizontal'`                                                     |
| `HubMilestoneState`        | `'complete' \| 'active' \| 'pending' \| 'error'`                                 |
| `HubMilestonesConfig`      | `{ reveal?: boolean; stateLabels?: Partial<Record<HubMilestoneState, string>> }` |

`HUB_MILESTONES_CONFIG` is the context that `HubMilestonesProvider` fills. Read it with `useContext(HUB_MILESTONES_CONFIG)`; it is `null` with no provider.

## 🎨 Styling

The library is themed entirely through `--hub-milestone-*` CSS variables, with safe fallbacks so it works standalone and re-themes at runtime. Import the stylesheet once with `import 'react-hub-ui-milestones/styles.css'`. Override them on `:root`, on a `hub-milestones` selector, or per node via the `color` prop.

All three reach the component. The defaults ship inside a `:where(:root)` block, which scores zero specificity, so a rule you write anywhere — `:root`, `html`, `hub-milestones`, a wrapper class — outranks them without `!important`. The closer the selector, the narrower the scope: `:root` re-themes every timeline in the application, `hub-milestones` only the ones matching that selector, and the `color` prop a single node.

| CSS Variable                           | Default                                        | Description                                                                                                            |
| -------------------------------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `--hub-milestone-node-size`            | `2.75rem`                                      | Diameter of the node circle.                                                                                           |
| `--hub-milestone-node-font-size`       | `1.05rem`                                      | Font size of the node content.                                                                                         |
| `--hub-milestone-node-color`           | `var(--hub-sys-color-primary, #0d6efd)`        | Node background color (complete/active). Also drives the trail.                                                        |
| `--hub-milestone-node-text`            | derived from `--hub-milestone-node-color`      | Node text/content color. Unset, it is the black or white end of the ramp, chosen from the node colour's own lightness. |
| `--hub-milestone-pending-bg`           | `var(--hub-sys-surface-elevated, #f8f9fa)`     | Background of a pending node.                                                                                          |
| `--hub-milestone-pending-color`        | `var(--hub-sys-text-muted, #6a737b)`           | Text color of a pending node.                                                                                          |
| `--hub-milestone-pending-border`       | `var(--hub-sys-border-color-default, #dee2e6)` | Border of a pending node.                                                                                              |
| `--hub-milestone-error-bg`             | `var(--hub-sys-color-danger, #dc3545)`         | Background of an error node.                                                                                           |
| `--hub-milestone-connector-thickness`  | `3px`                                          | Thickness of the connecting rail.                                                                                      |
| `--hub-milestone-connector-bg`         | falls back to `--hub-milestone-node-color`     | Connector fill for completed segments. Unset, it follows the node accent, including a per-node `color`.                |
| `--hub-milestone-connector-pending-bg` | `var(--hub-sys-border-color-default, #dee2e6)` | Connector fill for segments leading into a pending node.                                                               |
| `--hub-milestone-gap`                  | `1rem`                                         | Gap between the node and its body.                                                                                     |
| `--hub-milestone-spacing`              | `1.75rem`                                      | Spacing between consecutive milestones.                                                                                |
| `--hub-milestone-body-color`           | `var(--hub-sys-text-body, #212529)`            | Body text color.                                                                                                       |
| `--hub-milestone-body-muted`           | `var(--hub-sys-text-muted, #6a737b)`           | Muted body text color.                                                                                                 |
| `--hub-milestone-pulse-color`          | `var(--hub-milestone-node-color)`              | Color of the active-node pulse wave (`[pulse]`).                                                                       |
| `--hub-milestone-pulse-duration`       | `1.6s`                                         | Duration of one pulse cycle.                                                                                           |
| `--hub-milestone-pulse-spread`         | `0.75rem`                                      | How far the pulse wave expands from the node.                                                                          |
| `--hub-milestone-reveal-duration`      | `0.5s`                                         | Duration of each connector's fill during the viewport reveal.                                                          |
| `--hub-milestone-reveal-stagger`       | `0.14s`                                        | Delay between consecutive connectors filling (cascading reveal).                                                       |

Framework-agnostic customization example:

```scss
hub-milestones {
	--hub-milestone-node-size: 3rem;
	--hub-milestone-node-color: #2563eb; // also tints the connector trail
	--hub-milestone-spacing: 2rem;
}
```

Bootstrap integration example (optional):

```scss
hub-milestones {
	--hub-milestone-node-color: var(--bs-primary);
	--hub-milestone-error-bg: var(--bs-danger);
	--hub-milestone-pending-bg: var(--bs-secondary-bg);
	--hub-milestone-body-color: var(--bs-body-color);
}
```

### One-call Sass theming

For Sass projects the library ships its stylesheets at `react-hub-ui-milestones/styles`, where the `hub-milestones-theme()` mixin writes the `--hub-milestone-*` tokens in a single include. Every parameter is optional and defaults to `null`, so only the ones you pass are emitted and the rest keep the component defaults.

```scss
@use 'react-hub-ui-milestones/styles/index' as *;

.onboarding {
	@include hub-milestones-theme($node-color: var(--hub-sys-color-primary), $connector-thickness: 3px);
}
```

Available parameters: `$node-color`, `$node-text`, `$node-size`, `$node-font-size`, `$connector-bg`, `$connector-pending-bg`, `$connector-thickness`, `$pending-bg`, `$pending-border`, `$pending-color`, `$error-bg`, `$body-color`, `$body-muted`, `$gap`, `$spacing`.

> The component tokens are singular (`--hub-milestone-*`) while the package and the mixin are plural (`react-hub-ui-milestones` / `hub-milestones-theme`).

## 📝 Changelog

See [CHANGELOG.md](./CHANGELOG.md).

## 🤝 Contributing

Contributions are welcome. Open an issue to discuss significant changes before a pull request, and follow the existing code style.

- Repository: https://github.com/hub-env/hub-ui
- Issues: https://github.com/hub-env/hub-ui/issues

## 📞 Support

- **Issues**: [GitHub Issues](https://github.com/hub-env/hub-ui/issues)
- **Author**: [Carlos Morcillo](https://www.carlosmorcillo.com)

## 💼 Commercial support

These libraries are maintained by [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), a freelance frontend architect working with teams that build and maintain web applications.

If your team depends on Hub-UI and needs more than an issue thread can solve, that is my day job: architecture audits, design systems, migrations and team mentoring. For projects that also need design and a full team, I run them through [Frog Hub](https://froghub.es), my development studio.

Have a look at [the services](https://www.carlosmorcillo.com/en/services/) or [tell me about your project](https://www.carlosmorcillo.com/en/contact/).

## 📄 License

MIT © [Carlos Morcillo Fernández](https://www.carlosmorcillo.com)
