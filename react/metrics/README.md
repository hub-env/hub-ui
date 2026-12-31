# react-hub-ui-metrics

[Español](./README.es.md) | **English**

[![npm](https://img.shields.io/npm/v/react-hub-ui-metrics.svg)](https://www.npmjs.com/package/react-hub-ui-metrics)
[![license](https://img.shields.io/npm/l/react-hub-ui-metrics.svg)](LICENSE)

Read-only value visualizations for React: a **progress** bar, a **meter** gauge, a circular **ring** and an inline **sparkline**. Colours and sizes are `--hub-*` CSS variables taken from the shared design tokens.

## Documentation and Live Examples

This package is part of [Hub UI](https://hubui.dev/en/?framework=react), a collection of component libraries for Angular and React.

- Docs: https://hubui.dev/en/metrics/overview/?framework=react
- Live examples: https://hubui.dev/en/metrics/examples/?framework=react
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
- [**react-hub-ui-metrics**](https://www.npmjs.com/package/react-hub-ui-metrics) ← You are here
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

## 🚀 Quick Start

### 1. Install

```bash
npm install react-hub-ui-metrics react-hub-ui-utils
```

`react-hub-ui-utils` is a required peer dependency (`>=19.0.0`). `react` and `react-dom` 18 or later are needed too.

> **Theming (recommended):** install the shared design tokens so every Hub UI library reads the same palette and dark-mode colours. It is an optional peer dependency and the components work without it.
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
import { HubMeter, HubProgress, HubRing, HubSparkline } from 'react-hub-ui-metrics';
import 'react-hub-ui-metrics/styles.css';

export function Dashboard() {
	return (
		<>
			<HubProgress value={72} label="Upload" showValue color="info" />
			<HubMeter value={0.82} low={0.3} high={0.7} optimum={0.9} />
			<HubRing value={0.86} thresholds={{ low: 0.4, high: 0.75 }}>
				Score
			</HubRing>
			<HubSparkline values={[120, 132, 128, 150, 171, 165, 190]} showChange label="Visits" />
		</>
	);
}
```

---

## 📦 Description

`react-hub-ui-metrics` covers the read-only values a product dashboard shows: a linear bar, a graded gauge, a circular ring and an inline trend. They share the design tokens and each one carries its ARIA contract.

## 🎯 Components

Every component also takes the HTML attributes of its root (`className`, `style`, `id`, `data-*`, events) and a `ref` to that element.

### `<HubProgress>`

A determinate or indeterminate progress bar. Root role `progressbar`.

| Prop            | Type                   | Default     | Description                                                                                        |
| --------------- | ---------------------- | ----------- | -------------------------------------------------------------------------------------------------- |
| `value`         | `number`               | `0`         | Current value on the `[0, max]` scale.                                                             |
| `max`           | `number`               | `100`       | Upper bound of the scale.                                                                          |
| `indeterminate` | `boolean`              | `false`     | Loops the bar and drops `aria-valuenow`.                                                           |
| `color`         | `HubMetricsColor`      | `undefined` | Semantic accent (`primary`, `success`, `neutral`…) or any CSS colour. Left out, the theme decides. |
| `size`          | `'sm' \| 'md' \| 'lg'` | `'md'`      | Bar thickness.                                                                                     |
| `showValue`     | `boolean`              | `false`     | Shows the rounded percentage.                                                                      |
| `label`         | `string`               | `''`        | Accessible name (`aria-label`) and caption before the bar.                                         |

### `<HubMeter>`

A gauge with the semantics of the HTML `<meter>`; the fill colour follows the band of the value. Root role `meter`.

| Prop      | Type     | Default  | Description                                                        |
| --------- | -------- | -------- | ------------------------------------------------------------------ |
| `value`   | `number` | `0`      | Current measurement.                                               |
| `min`     | `number` | `0`      | Lower bound of the scale.                                          |
| `max`     | `number` | `1`      | Upper bound of the scale.                                          |
| `low`     | `number` | `min`    | Upper limit of the low region.                                     |
| `high`    | `number` | `max`    | Lower limit of the high region.                                    |
| `optimum` | `number` | midpoint | Preferred point.                                                   |
| `label`   | `string` | `''`     | Accessible name. A `meter` is only named by its author, so set it. |

The band is exposed as `data-band` (`low` / `optimum` / `high`) and maps to `--hub-meter-low-bg`, `--hub-meter-optimum-bg` and `--hub-meter-high-bg`.

### `<HubRing>`

A normalized score drawn as an SVG arc. Its `children` are a caption in the centre. Root role `meter`.

| Prop         | Type                              | Default     | Description                                                                      |
| ------------ | --------------------------------- | ----------- | -------------------------------------------------------------------------------- |
| `value`      | `number`                          | `0`         | Score as a `0..1` ratio or a `0..max` figure.                                    |
| `max`        | `number`                          | `1`         | The value is measured against it.                                                |
| `size`       | `number \| string`                | `undefined` | Diameter (a number is pixels). Left out, `--hub-ring-size` decides (`4rem`).     |
| `thickness`  | `number \| string`                | `undefined` | Stroke width. Left out, `--hub-ring-thickness` decides (`0.5rem`).               |
| `thresholds` | `{ low?: number; high?: number }` | `undefined` | Recolours the arc by band.                                                       |
| `showValue`  | `boolean`                         | `true`      | Shows the rounded percentage in the centre.                                      |
| `label`      | `string`                          | `''`        | Accessible name. Neither the caption nor the percentage can give one, so set it. |

### `<HubSparkline>`

A short series drawn as a line or bars, with the last value highlighted and, optionally, the change against the first one. The drawing is hidden from assistive technology and the root is an image named by a sentence, so the trend never depends on colour.

| Prop            | Type                | Default                                     | Description                                                    |
| --------------- | ------------------- | ------------------------------------------- | -------------------------------------------------------------- |
| `values`        | `readonly number[]` | `[]`                                        | Series, oldest first. Entries that are not finite are ignored. |
| `labels`        | `readonly string[]` | `[]`                                        | Caption of each value, shown as a native tooltip.              |
| `type`          | `'line' \| 'bar'`   | `'line'`                                    | Polyline, or one bar per value on a zero baseline.             |
| `showChange`    | `boolean`           | `false`                                     | Prints the change with an arrow and a sign.                    |
| `lowerIsBetter` | `boolean`           | `false`                                     | Paints a fall as good and a rise as bad.                       |
| `label`         | `string`            | `''`                                        | What the series measures; it goes before the summary.          |
| `summaryLabel`  | `string`            | `'Trend: from {first} to {last}, {change}'` | Spoken sentence. Pass it translated.                           |
| `locale`        | `string`            | `'en-US'`                                   | Locale that formats the figures.                               |

The change is a percentage of the first value, or the absolute difference when that value is `0`. The root carries `hub-sparkline--up`, `--down` or `--flat`, and `hub-sparkline--positive`, `--negative` or `--neutral`.

---

## 🎨 Styling

Every visual detail is a `--hub-*` CSS custom property. Each component declares
its defaults on its own host element, at zero specificity (`:where(.hub-ring)` and its siblings), so a
value set **on the element** wins over one inherited from a bare ancestor. Import the stylesheet once with `import 'react-hub-ui-metrics/styles.css'`. Set the tokens on the component element, or on a wrapper that
_targets the components as descendants_ (`.wrapper :where(.hub-ring) { … }`) — which
is exactly what the `hub-metrics-theme()` mixin emits. For `<HubProgress>` prefer the
per-instance `color` prop for one-off semantic tints.

### `hub-progress`

| Token                         | Default                   | Description                                                                                     |
| ----------------------------- | ------------------------- | ----------------------------------------------------------------------------------------------- |
| `--hub-progress-accent`       | `--hub-sys-color-primary` | Root accent the other slots derive from; what the `color` prop and the mixin's `$accent` write. |
| `--hub-progress-track-bg`     | tint of the accent        | Track background.                                                                               |
| `--hub-progress-indicator-bg` | `--hub-progress-accent`   | Filled indicator colour.                                                                        |
| `--hub-progress-height`       | `0.5rem`                  | Bar thickness.                                                                                  |
| `--hub-progress-radius`       | `50rem`                   | Corner radius.                                                                                  |

### `hub-meter`

| Token                    | Default                   | Description          |
| ------------------------ | ------------------------- | -------------------- |
| `--hub-meter-track-bg`   | subtle neutral            | Track background.    |
| `--hub-meter-low-bg`     | `--hub-sys-color-danger`  | "Below target" fill. |
| `--hub-meter-optimum-bg` | `--hub-sys-color-success` | "On target" fill.    |
| `--hub-meter-high-bg`    | `--hub-sys-color-warning` | "Above target" fill. |
| `--hub-meter-height`     | `0.5rem`                  | Bar thickness.       |
| `--hub-meter-radius`     | `50rem`                   | Corner radius.       |

### `hub-ring`

| Token                      | Default                   | Description                         |
| -------------------------- | ------------------------- | ----------------------------------- |
| `--hub-ring-size`          | `4rem`                    | Outer diameter.                     |
| `--hub-ring-thickness`     | `0.5rem`                  | Stroke width.                       |
| `--hub-ring-track`         | subtle neutral            | Track (unfilled) stroke.            |
| `--hub-ring-indicator`     | `--hub-sys-color-primary` | Indicator stroke.                   |
| `--hub-ring-caption-color` | `--hub-sys-text-body`     | Centre caption colour.              |
| `--hub-ring-low-color`     | `--hub-sys-color-danger`  | Stroke below the low threshold.     |
| `--hub-ring-high-color`    | `--hub-sys-color-success` | Stroke at/above the high threshold. |

### `hub-sparkline`

| Token                          | Default                   | Description                                                                       |
| ------------------------------ | ------------------------- | --------------------------------------------------------------------------------- |
| `--hub-sparkline-width`        | `6rem`                    | Chart width.                                                                      |
| `--hub-sparkline-height`       | `2rem`                    | Chart height.                                                                     |
| `--hub-sparkline-thickness`    | `2px`                     | Line weight; the last-value dot is three times this.                              |
| `--hub-sparkline-color`        | `--hub-sys-color-primary` | Line colour.                                                                      |
| `--hub-sparkline-bar-color`    | tint of the line colour   | Bars before the last one.                                                         |
| `--hub-sparkline-highlight`    | `--hub-sparkline-color`   | Last point or last bar.                                                           |
| `--hub-sparkline-positive`     | `--hub-sys-color-success` | Change indicator when the move is the good one.                                   |
| `--hub-sparkline-negative`     | `--hub-sys-color-danger`  | Change indicator when the move is the bad one.                                    |
| `--hub-sparkline-flat`         | `--hub-sys-text-muted`    | Change indicator when first and last are equal.                                   |
| `--hub-sparkline-change-color` | `--hub-sparkline-flat`    | Resolved change colour; the tone class swaps it for the positive or negative one. |

### One-call Sass theming

```scss
@use 'react-hub-ui-metrics/styles/index' as hub;

.app-dashboard {
	@include hub.hub-metrics-theme($accent: var(--hub-sys-color-info), $radius: 0.25rem);
}
```

## 💼 Commercial support

These libraries are maintained by [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), a freelance frontend architect working with teams that build and maintain web applications.

If your team depends on Hub-UI and needs more than an issue thread can solve, that is my day job: architecture audits, design systems, migrations and team mentoring. For projects that also need design and a full team, I run them through [Frog Hub](https://froghub.es), my development studio.

Have a look at [the services](https://www.carlosmorcillo.com/en/services/) or [tell me about your project](https://www.carlosmorcillo.com/en/contact/).

## 📄 License

MIT © [Carlos Morcillo Fernández](https://www.carlosmorcillo.com)
