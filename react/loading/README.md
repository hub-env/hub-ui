# react-hub-ui-loading

[Español](./README.es.md) | **English**

[![NPM Version](https://img.shields.io/npm/v/react-hub-ui-loading.svg)](https://www.npmjs.com/package/react-hub-ui-loading)
[![React](https://img.shields.io/badge/React-18%2B-blue.svg)](https://react.dev)
[![License](https://img.shields.io/npm/l/react-hub-ui-loading.svg)](LICENSE)

Loading indicators for React: inline, over a container or fullscreen, plus a progress bar for page changes.

## Documentation and Live Examples

This package is part of [Hub UI](https://hubui.dev/en/?framework=react), a collection of React component libraries.

- Docs: https://hubui.dev/en/loading/overview/?framework=react
- Live examples: https://hubui.dev/en/loading/examples/?framework=react
- Hub UI: https://hubui.dev/en/?framework=react
- Hub UI on GitHub (issues, roadmap and contributing): https://github.com/hub-env/hub-ui

## Library Family `react-hub-ui`

This library is part of the **Hub UI** ecosystem:

- [react-hub-ui-action-sheet](https://www.npmjs.com/package/react-hub-ui-action-sheet)
- [react-hub-ui-avatar](https://www.npmjs.com/package/react-hub-ui-avatar)
- [react-hub-ui-badges](https://www.npmjs.com/package/react-hub-ui-badges)
- [react-hub-ui-board](https://www.npmjs.com/package/react-hub-ui-board)
- [react-hub-ui-breadcrumbs](https://www.npmjs.com/package/react-hub-ui-breadcrumbs)
- [react-hub-ui-buttons](https://www.npmjs.com/package/react-hub-ui-buttons)
- [react-hub-ui-calendar](https://www.npmjs.com/package/react-hub-ui-calendar)
- [ng-hub-ui-ds](https://www.npmjs.com/package/ng-hub-ui-ds)
- [react-hub-ui-forms](https://www.npmjs.com/package/react-hub-ui-forms)
- [react-hub-ui-history](https://www.npmjs.com/package/react-hub-ui-history)
- [react-hub-ui-icons](https://www.npmjs.com/package/react-hub-ui-icons)
- [react-hub-ui-loading](https://www.npmjs.com/package/react-hub-ui-loading) ← You are here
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

## Table of Contents

- [Description](#description)
- [Features](#features)
- [Quick Start](#quick-start)
- [Modes](#modes)
- [Variants](#variants)
- [Image and Branding](#image-and-branding)
- [Programmatic API](#programmatic-api)
- [Page Progress Bar](#page-progress-bar)
- [API Reference](#api-reference)
- [Styling / CSS Variables](#-styling--css-variables)
- [Accessibility](#-accessibility)
- [Server-Side Rendering](#server-side-rendering)
- [Peer Dependencies](#peer-dependencies)

## Description

`react-hub-ui-loading` is a block with an activity indicator, an optional image or logo and an optional message. It renders in the flow, over its container or over the window.

### When to reach for which library

| Package                                                                        | Use it when                                                                         |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| **`react-hub-ui-loading`**                                                     | You cannot say how far the work is and the shape of the result does not matter yet. |
| [`react-hub-ui-skeleton`](https://www.npmjs.com/package/react-hub-ui-skeleton) | You know the shape of what is coming and want the layout to hold its place.         |
| [`react-hub-ui-metrics`](https://www.npmjs.com/package/react-hub-ui-metrics)   | You know the figure: a progress bar, meter or ring that reports a value.            |

## Features

- Three modes: `inline`, `overlay` and `fullscreen`.
- Five variants drawn with CSS only.
- A brand image instead of the indicator.
- A hook for work that no component owns, with a reference count.
- A progress bar for page changes, driven by your router and your requests.
- Defaults for the whole application through providers.
- CSS variables and Sass mixins.

## Quick Start

### 1. Install

```bash
npm install react-hub-ui-loading react-hub-ui-utils
npm install ng-hub-ui-ds # optional
```

### 2. Render it

```tsx
import { HubLoading } from 'react-hub-ui-loading';
import 'react-hub-ui-loading/styles.css';

export function Report() {
	return <HubLoading message="Loading the report…" />;
}
```

## Modes

### `inline` (default)

Takes its place in the flow, like any block.

```tsx
<HubLoading variant="dots" message="Loading orders…" />
```

### `overlay`

Covers the closest positioned ancestor, so that ancestor needs `position: relative`.

```tsx
<div style={{ position: 'relative' }}>
	<OrdersTable />
	{busy && <HubLoading mode="overlay" />}
</div>
```

### `fullscreen`

Fixed to the window. It is rendered in `<body>` (`appendTo`) so no ancestor with a transform or a stacking context can clip it. Moving it mounts it again, so its own content starts over.

```tsx
<HubLoading mode="fullscreen" message="Signing you in…" />;

{
	/* Stays where you write it */
}
<HubLoading mode="fullscreen" appendTo={null} />;
```

### Backdrop

`overlay` and `fullscreen` paint a translucent scrim. `inline` never does.

```tsx
<HubLoading mode="overlay" backdrop={false} />
```

## Variants

`spinner` (default), `dots`, `bars`, `pulse` and `ring`. With `prefers-reduced-motion` they fade instead of moving.

```tsx
<HubLoading variant="bars" />
```

## Image and Branding

`image` replaces the indicator with a URL or data URI; `imageAnimation` is `none`, `spin` or `pulse`.

```tsx
<HubLoading image="/assets/logo.svg" imageAnimation="pulse" />
```

## Programmatic API

`useHubLoading()` covers work that no component owns. It puts one fullscreen indicator in `document.body` the first time it is needed. `createHubLoading()` gives the same outside components, over the same count.

```tsx
import { useHubLoading } from 'react-hub-ui-loading';

export function ExportButton() {
	const loading = useHubLoading();

	const run = async () => {
		loading.show({ message: 'Building the report…' });
		try {
			await buildReport();
		} finally {
			loading.hide();
		}
	};

	return <button onClick={run}>Export</button>;
}
```

### Reference counting

```ts
loading.show(); // counter 1: the overlay appears
loading.show(); // counter 2: the same overlay
loading.hide(); // counter 1: it stays
loading.hide(); // counter 0: it goes
```

Two tasks can each call `show()` and `hide()` without the first to finish taking the overlay from the other. `hideAll()` sets the count to zero, for a global error handler. The count never goes below zero.

### Updating a live overlay

```ts
loading.show({ variant: 'ring', message: 'Connecting…' });
loading.update({ message: 'Downloading…' });
loading.update({ message: 'Almost there…' });
loading.hide();
```

Options add up. An omitted key (or `undefined`) keeps the value and `null` clears it. They are forgotten when the count reaches zero. `isLoading` is a boolean, and a component that reads it renders again when it changes.

### Defaults with `HubLoadingProvider`

It reaches the components and the hook. A prop or an option of a call still wins.

```tsx
import { HubLoadingProvider } from 'react-hub-ui-loading';

<HubLoadingProvider variant="ring" color="brand" ariaLabel="Loading, please wait">
	<App />
</HubLoadingProvider>;
```

## Page Progress Bar

`HubLoadingBar` is the thin strip under a navbar that says the page is on its way.

### The three decisions that make it believable

- **It counts its callers.** It finishes when the last one does.
- **It waits before painting.** Work that ends within `delay` (100 ms) never shows a bar.
- **Its trickle never arrives.** It stops at `max` (99). Only `complete()` shows 100%.

### Placement

```tsx
{
	/* On the bottom edge of a navbar, which has to be positioned */
}
<nav style={{ position: 'relative' }}>
	<HubLoadingBar mode="overlay" placement="bottom" />
</nav>;

{
	/* Under a fixed navbar */
}
<HubLoadingBar mode="fixed" style={{ '--hub-loading-bar-offset': '56px' } as React.CSSProperties} />;

{
	/* In the flow, with its own row */
}
<HubLoadingBar />;
```

### Wiring it to the page

The library depends on no router and no HTTP client. You tell it when a navigation is in progress and you wrap the function that makes your requests.

```tsx
import { useCallback } from 'react';
import { useNavigation } from 'react-router';
import {
	HubLoadingBar,
	HubLoadingBarProvider,
	HubLoadingBarRouterProvider,
	hubLoadingBarInterceptor,
	withoutHubLoadingBar
} from 'react-hub-ui-loading';

/* One reference per request, released on success, error and abort. */
export const api = hubLoadingBarInterceptor(fetch);

export function Shell() {
	const navigation = useNavigation();

	return (
		<HubLoadingBarProvider color="primary" delay={120}>
			{/* One reference per navigation */}
			<HubLoadingBarRouterProvider navigating={navigation.state !== 'idle'}>
				<HubLoadingBar mode="fixed" />
				<Pages />
			</HubLoadingBarRouterProvider>
		</HubLoadingBarProvider>
	);
}

/* A request nobody asked for stays out of the count */
api('/api/heartbeat', withoutHubLoadingBar());
```

For routers that report events:

```tsx
const subscribe = useCallback((started: () => void, settled: () => void) => {
	const stop = [router.on('start', started), router.on('end', settled)];
	return () => stop.forEach((off) => off());
}, []);

<HubLoadingBarRouterProvider subscribe={subscribe}>…</HubLoadingBarRouterProvider>;
```

### Driving it by hand

```tsx
const bar = useHubLoadingBar();

const importFile = async () => {
	bar.start();
	try {
		await upload();
	} finally {
		bar.complete(); // every start() needs exactly one complete()
	}
};
```

When the percentage is real, pass it:

```tsx
<HubLoadingBar progress={uploaded} color="success" />;

{
	/* null hides it; without the prop it follows the service again */
}
<HubLoadingBar progress={null} />;

{
	/* Sweep when there is no percentage to show */
}
<HubLoadingBar indeterminate progress={100} />;
```

## API Reference

### `HubLoading`

| Prop             | Type                                                 | Default     | Description                                                                                                                                                                                                                                                             |
| ---------------- | ---------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mode`           | `'inline' \| 'overlay' \| 'fullscreen'`              | `'inline'`  | Where the block paints. `overlay` is absolutely positioned over the parent (which needs `position: relative`); `fullscreen` is fixed to the viewport.                                                                                                                   |
| `variant`        | `'spinner' \| 'dots' \| 'bars' \| 'pulse' \| 'ring'` | `'spinner'` | Which pure-CSS indicator to draw. Ignored when `image` is set.                                                                                                                                                                                                          |
| `image`          | `string \| null`                                     | `null`      | URL or data URI rendered instead of the built-in indicator.                                                                                                                                                                                                             |
| `imageAnimation` | `'none' \| 'spin' \| 'pulse'`                        | `'none'`    | Animation applied to `image`.                                                                                                                                                                                                                                           |
| `message`        | `string \| null`                                     | `null`      | Text rendered under the indicator.                                                                                                                                                                                                                                      |
| `size`           | `'sm' \| 'md' \| 'lg'`                               | `'md'`      | Indicator scale; maps onto `--hub-loading-size`, which always overrides it.                                                                                                                                                                                             |
| `color`          | `string \| null`                                     | `null`      | Accent colour: semantic name, hex, `rgb()`, `oklch()` or `var(...)`. Resolved with `resolveHubAccent()`.                                                                                                                                                                |
| `backdrop`       | `boolean`                                            | `true`      | Translucent layer behind the indicator. Applies to `overlay` and `fullscreen` only.                                                                                                                                                                                     |
| `ariaLabel`      | `string`                                             | `'Loading'` | Accessible name of the status region.                                                                                                                                                                                                                                   |
| `appendTo`       | `string \| null`                                     | `'body'`    | CSS selector of the element a `fullscreen` indicator is re-parented to, so it is not trapped by an ancestor's containment or stacking context. `null` keeps it where it is declared; a selector that matches nothing does the same. Ignored for `inline` and `overlay`. |

`appendTo` is a CSS selector, `body` by default; with `null`, or no match, the element stays where it is. `children` go under the message, and the other props and the `ref` go to the element.

### `useHubLoading()`

| Member      | Signature                               | Description                                                                                                                                                      |
| ----------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `show`      | `(options?: HubLoadingOptions) => void` | Increments the counter and creates the overlay if it is not mounted yet.                                                                                         |
| `hide`      | `() => void`                            | Decrements the counter; destroys the overlay when it reaches zero.                                                                                               |
| `hideAll`   | `() => void`                            | Forces the counter to zero and destroys the overlay.                                                                                                             |
| `update`    | `(options: HubLoadingOptions) => void`  | Applies new options to the visible overlay.                                                                                                                      |
| `isLoading` | `boolean`                               | `true` while at least one caller still holds a reference — the counter, not the mount. During server rendering it is truthful even though no overlay is mounted. |

### `HubLoadingProvider`

Takes any key of `HubLoadingConfig` as a prop. `HUB_LOADING_CONFIG` is the context it fills and `HUB_LOADING_DEFAULT_CONFIG` the built-in values.

### `HubLoadingOptions`

| Option           | Type                                                 | Description                             |
| ---------------- | ---------------------------------------------------- | --------------------------------------- |
| `variant`        | `'spinner' \| 'dots' \| 'bars' \| 'pulse' \| 'ring'` | Indicator to draw.                      |
| `image`          | `string \| null`                                     | Image or logo replacing the indicator.  |
| `imageAnimation` | `'none' \| 'spin' \| 'pulse'`                        | Animation applied to `image`.           |
| `message`        | `string \| null`                                     | Text under the indicator.               |
| `size`           | `'sm' \| 'md' \| 'lg'`                               | Indicator scale.                        |
| `color`          | `string \| null`                                     | Accent colour.                          |
| `backdrop`       | `boolean`                                            | Translucent layer behind the indicator. |
| `ariaLabel`      | `string`                                             | Accessible name of the status region.   |

### `HubLoadingBar`

| Prop            | Type                               | Default     | Description                                                                                                                                                                                                   |
| --------------- | ---------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mode`          | `'inline' \| 'overlay' \| 'fixed'` | `'inline'`  | Where the strip sits. `inline` reserves its own row in the flow; `overlay` is absolutely positioned against the nearest positioned ancestor; `fixed` is pinned to the viewport at `--hub-loading-bar-offset`. |
| `placement`     | `'top' \| 'bottom'`                | `'top'`     | Edge the `overlay` and `fixed` modes attach to. `inline` ignores it.                                                                                                                                          |
| `progress`      | `number \| null \| undefined`      | `undefined` | Three meanings. Unbound: follow `useHubLoadingBar()`. A number (0–100): drive the bar directly, and publish it as `aria-valuenow`. `null`: hide the bar.                                                      |
| `indeterminate` | `boolean`                          | `false`     | Sweep a fragment across instead of filling.                                                                                                                                                                   |
| `glow`          | `boolean`                          | `true`      | Soft glow trailing the leading edge.                                                                                                                                                                          |
| `color`         | `string \| null`                   | `null`      | Accent for the fill: semantic name, hex, `oklch()` or `var(...)`. Resolved with `resolveHubAccent()`.                                                                                                         |
| `ariaLabel`     | `string`                           | `'Loading'` | Accessible name of the progressbar.                                                                                                                                                                           |

### `useHubLoadingBar()`

| Member        | Signature                   | Description                                                                                                          |
| ------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `start`       | `() => void`                | Registers one caller. The first begins a cycle — after the grace period, not immediately.                            |
| `complete`    | `() => void`                | Retires one caller. At zero the bar runs to 100% and fades, or disappears unseen if it never got painted.            |
| `completeAll` | `() => void`                | Drops every pending caller and completes the bar at once.                                                            |
| `set`         | `(value: number) => void`   | Moves the bar to an exact value and reveals it without waiting out the grace period. Clamped to 0–100, not to `max`. |
| `inc`         | `(amount?: number) => void` | Advances the bar and reveals it. Without an amount the configured trickle curve decides. Capped at `max`.            |
| `reset`       | `() => void`                | Cancels everything: no completion animation, no pending callers, nothing on screen.                                  |
| `progress`    | `number`                    | Current fill, 0–100.                                                                                                 |
| `isActive`    | `boolean`                   | Whether any caller is still waiting — true even during the grace period.                                             |
| `isVisible`   | `boolean`                   | Whether the bar is actually painted — false during the grace period, still true through the completion tail.         |

`createHubLoadingBar()` gives the same outside components. A component that uses the hook renders again when `isActive` or `isVisible` change, and follows `progress` only if it reads it.

### `HubLoadingBarProvider`

Takes any key of `HubLoadingBarConfig` as a prop. The page has one bar, so put it once, around the application. With `isolated`, what is inside gets a bar of its own, with its own count of callers and the defaults of the closest provider:

```tsx
<HubLoadingBarProvider isolated>
	<ImportPanel />
</HubLoadingBarProvider>
```

`HUB_LOADING_BAR_CONFIG` is the context it fills (filled by hand it reaches the look and the label of the bars, not their pace) and `HUB_LOADING_BAR_DEFAULT_CONFIG` the built-in values, which stay for every key you leave out.

### `HubLoadingBarConfig`

| Key             | Type                           | Default                | Description                                                                                                                                                                 |
| --------------- | ------------------------------ | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `min`           | `number`                       | `8`                    | Value the bar jumps to when it appears. Never zero — an empty bar reads as a bar that is not working.                                                                       |
| `max`           | `number`                       | `99`                   | Ceiling the trickle may not cross, so it cannot promise an ending it does not know about.                                                                                   |
| `trickleSpeed`  | `number`                       | `250`                  | Milliseconds between trickle ticks.                                                                                                                                         |
| `trickle`       | `boolean`                      | `true`                 | Whether the bar advances on its own while it waits.                                                                                                                         |
| `trickleFn`     | `(progress: number) => number` | `hubLoadingBarTrickle` | Step function. The exported default returns 10 / 4 / 2 / 0.5 as the bar fills.                                                                                              |
| `delay`         | `number`                       | `100`                  | Grace period before anything is painted. Work finishing inside it shows no bar. `0` reveals the bar synchronously, so work that settles within its own task is still shown. |
| `completeDelay` | `number`                       | `300`                  | How long the completed bar stays at 100% before fading. Wants to be at least `--hub-loading-bar-speed`.                                                                     |
| `color`         | `string \| null`               | `null`                 | Default accent.                                                                                                                                                             |
| `glow`          | `boolean`                      | `true`                 | Default glow.                                                                                                                                                               |
| `ariaLabel`     | `string`                       | `'Loading'`            | Default accessible name.                                                                                                                                                    |

### `HubLoadingBarRouterProvider`

| Prop         | Type                                | Description                                                       |
| ------------ | ----------------------------------- | ----------------------------------------------------------------- |
| `navigating` | `boolean`                           | Whether a navigation is in progress.                              |
| `subscribe`  | `(started, settled) => unsubscribe` | For routers that report events. Keep it the same between renders. |

### `hubLoadingBarInterceptor` and `withoutHubLoadingBar()`

`hubLoadingBarInterceptor(fetch, bar?)` returns a function with the shape of `fetch` that holds the bar while the request is pending. It completes when the response arrives, fails or is aborted; reading the body is not counted. `withoutHubLoadingBar(init?)` returns request options that leave the bar alone, and `HUB_LOADING_BAR_SKIP` is the key they set.

### Exported types

`HubLoadingMode`, `HubLoadingVariant`, `HubLoadingSize`, `HubLoadingImageAnimation`, `HubLoadingOptions`, `HubLoadingConfig`, `HubLoadingBarMode`, `HubLoadingBarPlacement`, `HubLoadingBarTrickle`, `HubLoadingBarConfig`, `HubLoadingProps`, `HubLoadingBarProps`, `HubLoadingApi`, `HubLoadingBarApi`.

## 🎨 Styling / CSS Variables

The component declares its token defaults on its own root element at zero specificity
(`:where(.hub-loading)`), so any consumer rule wins — and each one climbs the family's ladder: the semantic `--hub-sys-*`
layer first, the `--hub-ref-*` primitive next, a literal last. That is why the block already
matches your theme, and its dark mode, before you override anything. Values with no honest
counterpart in the design system (an indicator's diameter, a loop period, a blur radius)
carry a literal rather than borrowing a `sys` token that means something else.

The rules live in `react-hub-ui-loading/styles.css` and hang from the `hub-loading` class,
so a rule you write against `.hub-loading` reaches the block, and a custom property set there
inherits down to every element inside. The overlay `useHubLoading()` mounts on `document.body`
is the same `HubLoading` component and takes the same stylesheet.

| Variable                      | Default                                                                  | Description                                                                                                                                                        |
| ----------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `--hub-loading-accent`        | `var(--hub-sys-color-primary, #0d6efd)`                                  | Indicator colour. What the `color` prop writes into.                                                                                                               |
| `--hub-loading-size`          | `2.5rem`                                                                 | Indicator box size. What the `size` prop maps onto.                                                                                                                |
| `--hub-loading-thickness`     | `calc(var(--hub-ref-border-width, 1px) * 3)`                             | Stroke width of the `spinner` and `ring` indicators.                                                                                                               |
| `--hub-loading-speed`         | `0.9s`                                                                   | Duration of one animation cycle, for the indicators and the image animations.                                                                                      |
| `--hub-loading-gap`           | `var(--hub-sys-gap-2, var(--hub-ref-space-2, 0.5rem))`                   | Space between indicator, message and projected content.                                                                                                            |
| `--hub-loading-text-color`    | `var(--hub-sys-text-body, var(--hub-ref-color-gray-900, #212529))`       | Message colour.                                                                                                                                                    |
| `--hub-loading-font-size`     | `var(--hub-ref-font-size-sm, 0.875rem)`                                  | Message font size.                                                                                                                                                 |
| `--hub-loading-backdrop-bg`   | `color-mix(in srgb, var(--hub-sys-surface-page, #fff) 72%, transparent)` | Backdrop background in `overlay` / `fullscreen`. Follows the theme's own page surface, so the scrim is a white veil on light themes and a dark one on dark themes. |
| `--hub-loading-backdrop-blur` | `2px`                                                                    | Backdrop blur radius.                                                                                                                                              |
| `--hub-loading-z-index`       | `var(--hub-sys-zindex-modal, 1055)`                                      | Stack order of the `fullscreen` layer.                                                                                                                             |
| `--hub-loading-image-size`    | `var(--hub-loading-size)`                                                | Rendered size of the `image` asset — it follows the indicator size until you say otherwise.                                                                        |

```css
hub-loading {
	--hub-loading-accent: var(--hub-sys-color-brand);
	--hub-loading-size: 3rem;
	--hub-loading-speed: 1.2s;
	--hub-loading-backdrop-blur: 4px;
}
```

### The `hub-loading-theme()` Sass mixin

For Sass projects, `hub-loading-theme()` re-skins the block in a single include. Every
parameter is optional and defaults to `null`, so only the ones you pass are emitted as
`--hub-loading-*` overrides — the rest keep the component defaults. It is token-based and
self-contained (no Bootstrap dependency).

```scss
@use 'react-hub-ui-loading/styles/index' as hub;

.app-shell {
	@include hub.hub-loading-theme(
		$accent: var(--hub-sys-color-brand),
		$size: 3.5rem,
		$speed: 1.2s,
		$backdrop-bg: rgba(15, 23, 42, 0.72),
		$backdrop-blur: 4px
	);
}
```

Available parameters: `$accent`, `$size`, `$thickness`, `$speed`, `$gap`, `$text-color`,
`$font-size`, `$backdrop-bg`, `$backdrop-blur`, `$z-index`, `$image-size`.

### The loading bar's variables

Declared on the bar's own root element (`:where(.hub-loading-bar)`), same zero-specificity contract. The two durations
are literals rather than `--hub-sys-transition-*`: the fill has to arrive roughly as the
next trickle tick lands, so it is coupled to `trickleSpeed`, and borrowing the application's
transition scale would let a slow theme leave the bar a tick behind the number it is drawing.

| Variable                                | Default                                 | Description                                                                                              |
| --------------------------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `--hub-loading-bar-accent`              | `var(--hub-sys-color-primary, #0d6efd)` | Fill colour. What the `color` prop writes into.                                                          |
| `--hub-loading-bar-height`              | `3px`                                   | Thickness of the strip.                                                                                  |
| `--hub-loading-bar-track-bg`            | `transparent`                           | Unfilled track. Transparent so an idle bar draws no permanent line under the navbar.                     |
| `--hub-loading-bar-radius`              | `0`                                     | Corner radius of the strip and its fill.                                                                 |
| `--hub-loading-bar-speed`               | `200ms`                                 | How long the fill takes to catch up with a new value.                                                    |
| `--hub-loading-bar-fade`                | `300ms`                                 | Fade in and out of the whole strip.                                                                      |
| `--hub-loading-bar-easing`              | `linear`                                | Easing of the fill. Linear reads as steady progress rather than as a flourish.                           |
| `--hub-loading-bar-glow-color`          | `var(--hub-loading-bar-accent)`         | Colour of the glow at the leading edge.                                                                  |
| `--hub-loading-bar-glow-blur`           | `10px`                                  | Blur radius of that glow.                                                                                |
| `--hub-loading-bar-glow-spread`         | `1px`                                   | Spread radius of that glow.                                                                              |
| `--hub-loading-bar-indeterminate-speed` | `1.6s`                                  | Period of one `indeterminate` sweep. Calmed under `prefers-reduced-motion`.                              |
| `--hub-loading-bar-offset`              | `0px`                                   | Distance from the edge the `overlay` and `fixed` modes attach to — how far under a navbar the bar hangs. |
| `--hub-loading-bar-z-index`             | `var(--hub-sys-zindex-sticky, 1020)`    | Stack order of the positioned modes. Chrome level, deliberately below dialogs and toasts.                |

```css
hub-loading-bar {
	--hub-loading-bar-accent: var(--hub-sys-color-brand);
	--hub-loading-bar-height: 2px;
	--hub-loading-bar-offset: 56px;
}
```

`hub-loading-bar-theme()` is the matching Sass mixin, with the same optional-parameter
contract as `hub-loading-theme()`.

### BEM classes

The internal structure is stable and addressable, for the cases a token cannot reach:

| Class                                                 | Element                                                                                           |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `.hub-loading`                                        | Host block.                                                                                       |
| `.hub-loading--inline` · `--overlay` · `--fullscreen` | Mode modifiers.                                                                                   |
| `.hub-loading--sm` · `--md` · `--lg`                  | Size modifiers; each retunes the size, thickness and font-size tokens.                            |
| `.hub-loading--backdrop`                              | Present only when the scrim is painted (never in `inline` mode).                                  |
| `.hub-loading__indicator`                             | The pure-CSS indicator, plus a `--spinner` / `--dots` / `--bars` / `--pulse` / `--ring` modifier. |
| `.hub-loading__dot` · `.hub-loading__bar`             | The individual parts of the `dots` and `bars` indicators.                                         |
| `.hub-loading__image`                                 | The `image` asset, plus `--spin` / `--pulse` when animated.                                       |
| `.hub-loading__message`                               | The message text.                                                                                 |

The bar has its own set, and it is worth knowing because most of it is state you can style
against rather than structure you have to reach into:

| Class                                                | Element                                                                                                                          |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `.hub-loading-bar`                                   | Host block.                                                                                                                      |
| `.hub-loading-bar--inline` · `--overlay` · `--fixed` | Mode modifiers.                                                                                                                  |
| `.hub-loading-bar--top` · `--bottom`                 | Placement modifiers; emitted only by the two positioned modes, so they can never reach an inline bar.                            |
| `.hub-loading-bar--visible`                          | Present only while the bar is painted. The fill transition is scoped to it, so a rewind between cycles never animates backwards. |
| `.hub-loading-bar--indeterminate`                    | The sweep is running instead of a fill.                                                                                          |
| `.hub-loading-bar--glow`                             | The leading-edge glow is on — the shipped default, unless `glow={false}` or a re-based `HubLoadingBarProvider` turns it off.     |
| `.hub-loading-bar__indicator`                        | The fill itself; its `::after` paints the glow.                                                                                  |

### Right-to-left

Under `[dir='rtl']` the `indeterminate` sweep reverses, so it travels with the text instead
of against it. Nothing to switch on: the stylesheet reads the direction from the bar itself
or from any ancestor carrying the attribute, which is where an RTL application already sets
it. The determinate fill needs no such rule — it is laid out with logical properties and
mirrors on its own.

## ♿ Accessibility

- The block is a **status region**: `role="status"`, `aria-live="polite"` and
  `aria-busy="true"`. A polite live region is announced at the next natural pause, so
  starting a load never interrupts what the user is reading.
- `ariaLabel` (default `'Loading'`) names that region. Give it something specific when the
  page can have several — `"Loading invoices"` beats a second generic "Loading".
- Because `message` lives inside the live region, changing it — including through
  `useHubLoading().update()` — is announced, which is what makes a phased task readable
  without sight.
- The indicator and the `image` are decorative (`aria-hidden`, empty `alt`), so nothing is
  announced twice. What carries the meaning is `ariaLabel` and the `message`.
- Render the block only while the work is actually running. A permanently mounted
  `aria-busy="true"` region tells assistive technology the app is forever loading.
- Under `prefers-reduced-motion: reduce` the animation is **calmed, not frozen** — a frozen
  loader reads as a hung UI. The cycle slows to `2.4s` and every rotation or scale is
  swapped for a plain fade, so nothing spins or jumps.

### The loading bar

- The bar is a `role="progressbar"` with static `aria-valuemin` / `aria-valuemax`, named by
  `ariaLabel`, and `aria-hidden` while it is not painted.
- **`aria-valuenow` is withheld unless the value is real.** While the service trickles, the
  number on screen is invented — nothing knows the real percentage of a page load — and a
  progressbar without `aria-valuenow` is exactly how ARIA spells "indeterminate". Announcing
  a made-up "43%" would be worse than announcing nothing. The value appears only when a
  caller has bound one, and is withheld again under `indeterminate`.
- Under `prefers-reduced-motion: reduce` the `indeterminate` sweep slows considerably. The
  determinate fill is left alone on purpose: it is not decoration, it is the value being
  reported, and freezing it would leave a bar that says nothing.

## Server-Side Rendering

`HubLoading` renders in place on the server and moves to `<body>` in the browser. `show()` paints nothing on the server, and the bar starts no timer there.

## Peer Dependencies

```json
{
	"react": ">=18.0.0",
	"react-dom": ">=18.0.0",
	"react-hub-ui-utils": ">=19.0.0",
	"ng-hub-ui-ds": ">=22.14.1"
}
```

## Changelog

See [CHANGELOG.md](./CHANGELOG.md).

## Contributing

Issues and pull requests are welcome at https://github.com/hub-env/hub-ui.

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
