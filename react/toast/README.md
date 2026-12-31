# react-hub-ui-toast

[Español](./README.es.md) | **English**

[![NPM Version](https://img.shields.io/npm/v/react-hub-ui-toast.svg)](https://www.npmjs.com/package/react-hub-ui-toast)
[![React](https://img.shields.io/badge/React-18%2B-blue.svg)](https://react.dev)
[![License](https://img.shields.io/npm/l/react-hub-ui-toast.svg)](LICENSE)

Toast notifications for React: call them from a component or from any function, follow their lifecycle and theme them with CSS variables.

## Documentation and Live Examples

This package is part of [Hub UI](https://hubui.dev/en/?framework=react), a collection of React component libraries.

- Docs: https://hubui.dev/en/toast/overview/?framework=react
- Live examples: https://hubui.dev/en/toast/examples/?framework=react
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
- [react-hub-ui-toast](https://www.npmjs.com/package/react-hub-ui-toast) ← You are here
- [react-hub-ui-utils](https://www.npmjs.com/package/react-hub-ui-utils)

## Quick Start

### 1. Install

```bash
npm install react-hub-ui-toast react-hub-ui-utils
```

The shared design tokens are optional. Install them so toasts read the same palette and dark mode as the rest of Hub UI:

```bash
npm install ng-hub-ui-ds
```

```css
@import 'ng-hub-ui-ds/styles/tokens/hub-tokens.css';
```

### 2. Add the provider

Optional. It sets the defaults of every toast. The stylesheet is imported once.

```tsx
import { HubToastProvider } from 'react-hub-ui-toast';
import 'react-hub-ui-toast/styles.css';

root.render(
	<HubToastProvider progressBar timeOut={4000}>
		<App />
	</HubToastProvider>
);
```

### 3. Call it

```tsx
import { useHubToast } from 'react-hub-ui-toast';

export function SaveButton() {
	const toast = useHubToast();

	return <button onClick={() => toast.success('Record saved.', 'Success')}>Save</button>;
}
```

Outside a component, `createHubToast()` gives the same methods over the same stack:

```ts
import { createHubToast } from 'react-hub-ui-toast';

export const toast = createHubToast({ timeOut: 8000 });

toast.error('The connection was lost.');
```

Wrap the application in `HubOutletProvider` of `react-hub-ui-utils` if you want the toasts painted inside your tree. Without it they open all the same.

## Description

Call `success()`, `error()`, `warning()` or `info()`. The container of a corner is added to `document.body` the first time a notification asks for it, so each position keeps its own stack. Each call returns a `HubToastRef` with `onShown`, `onHidden` and `onTap`, plus `manualClose()` and `resetTimeout()`.

## Features

- **One container per position**, mounted when the first toast asks for that corner. A notification opened in one corner never moves the ones in another.
- **`HubToastRef`**: lifecycle subscriptions, `manualClose()`, `resetTimeout()` and a `dropped` flag that says whether the notification was shown.
- **Per-call options** over the defaults of `HubToastProvider`.
- **Six positions.**
- **Progress bar and close button.**
- **CSS variables**: every colour, radius, shadow and dimension is a `--hub-toast-*` token.
- **Semantic types**: `success`, `error`, `warning` and `info` have their own method; the stylesheet also covers `primary`, `secondary`, `neutral`, `light` and `dark` through `show()`. `error` uses the `danger` colours.
- **Custom types**: any string given to `show()`.
- **Limits**: `maxOpened` caps the whole stack, `autoDismiss` removes the oldest toast and `preventDuplicates` silences repeats.

## Configuration

### `HubToastProvider`

Every prop is optional and is merged over the built-in defaults.

| Option                 | Type                                        | Default             | Description                                                                                                                     |
| ---------------------- | ------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `timeOut`              | `number`                                    | `5000`              | Auto-dismiss delay (ms). `0` = persistent.                                                                                      |
| `extendedTimeOut`      | `number`                                    | `2500`              | Time (ms) left once the pointer leaves the toast.                                                                               |
| `closeButton`          | `boolean`                                   | `true`              | Show a × close button.                                                                                                          |
| `closeButtonAriaLabel` | `string`                                    | `'Close'`           | Accessible name of the close button. Translate it for non-English applications.                                                 |
| `progressBar`          | `boolean`                                   | `false`             | Show a countdown progress bar.                                                                                                  |
| `tapToDismiss`         | `boolean`                                   | `true`              | Dismiss on click.                                                                                                               |
| `disableTimeOut`       | `boolean \| 'timeOut' \| 'extendedTimeOut'` | `false`             | Disable the auto-dismiss timer.                                                                                                 |
| `newestOnTop`          | `boolean`                                   | `true`              | Stack newest toasts at the top. Either way, a toast that has just opened is painted above the ones already there.               |
| `positionClass`        | `HubToastPosition \| string`                | `'toast-top-right'` | Corner this toast is shown in. Each position has its own container.                                                             |
| `maxOpened`            | `number`                                    | `0`                 | Max simultaneous toasts, **counted across every position**, not per corner (`0` = unlimited).                                   |
| `autoDismiss`          | `boolean`                                   | `false`             | Auto-remove the oldest toast on screen when `maxOpened` is reached — which, the cap being global, may be one in another corner. |
| `preventDuplicates`    | `boolean`                                   | `false`             | Drop new toasts with a matching visible message.                                                                                |

A toast with `disableTimeOut` (`true` or `'timeOut'`) or `timeOut: 0` stays until somebody closes it, also after the pointer has been over it. To have it count down once the pointer leaves, set `extendedTimeOut` in the same call.

## API Reference

### Public exports

| Export                                                                                             | Kind           | Purpose                                                                                                                  |
| -------------------------------------------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `useHubToast()`                                                                                    | hook           | The toasts, with the options of the closest provider.                                                                    |
| `createHubToast(config?)`                                                                          | function       | The same outside components.                                                                                             |
| `HubToastProvider`                                                                                 | component      | Sets the default options.                                                                                                |
| `useHubToastConfig()`, `createHubToastConfig(config?)`                                             | hook, function | Resolve the options of one toast.                                                                                        |
| `HUB_TOAST_CONFIG`                                                                                 | context        | What the provider fills.                                                                                                 |
| `HUB_TOAST_DEFAULT_CONFIG`                                                                         | object         | The built-in defaults.                                                                                                   |
| `HubToast`                                                                                         | component      | One toast. Props: `data` and `onClosed(toastId)`.                                                                        |
| `HubToastContainer`                                                                                | component      | The stack of one position, set with `position` (default `'toast-top-right'`). The library puts them in the page for you. |
| `HubToastApi`, `HubToastRef`, `HubToastConfig`, `HubToastType`, `HubToastData`, `HubToastPosition` | types          | The public types.                                                                                                        |

### `useHubToast()`

| Member    | Signature                                         | Description                                                                |
| --------- | ------------------------------------------------- | -------------------------------------------------------------------------- |
| `success` | `(message, title?, config?) → HubToastRef`        | Success toast.                                                             |
| `error`   | `(message, title?, config?) → HubToastRef`        | Error toast.                                                               |
| `warning` | `(message, title?, config?) → HubToastRef`        | Warning toast.                                                             |
| `info`    | `(message, title?, config?) → HubToastRef`        | Information toast.                                                         |
| `show`    | `(message, title?, config?, type?) → HubToastRef` | Toast of any type.                                                         |
| `remove`  | `(toastId) → void`                                | Removes one toast.                                                         |
| `clear`   | `() → void`                                       | Removes all of them.                                                       |
| `toasts`  | `HubToastData[]`                                  | The open toasts. A component that reads it renders again when they change. |

### `HubToastRef`

```ts
interface HubToastRef {
	readonly toastId: number; // -1 when the notification was dropped
	readonly dropped: boolean; // true when it was never shown
	readonly onShown: HubStream<void>; // fires once when the toast appears
	readonly onHidden: HubStream<void>; // fires once when the toast is removed
	readonly onTap: HubStream<void>; // fires each time the toast body is clicked
	manualClose(): void; // removes the toast now
	resetTimeout(): void; // restarts the auto-dismiss timer from zero
}
```

`subscribe(next, complete)` returns an object with `unsubscribe()`. The three end when the toast closes, so nothing is left subscribed.

#### When the notification is dropped

With the stack at `maxOpened` and `autoDismiss` off, no toast opens. The handle says so with `dropped`:

```ts
const ref = toast.info('Sync finished', '', { maxOpened: 3 });

if (ref.dropped) {
	// The stack was full. Nothing is on screen; log it, or queue it for later.
}

await new Promise<void>((done) => ref.onHidden.subscribe(() => done())); // resolves at once on a dropped handle
```

A dropped handle does nothing: `toastId` is `-1`, `onHidden` fires and ends at once, `onShown` and `onTap` end without firing, and its methods have no effect.

### Lifecycle example

```ts
const ref = toast.success('Upload complete', 'Done', { timeOut: 0 });

ref.onTap.subscribe(() => navigate('/uploads'));
ref.onHidden.subscribe(() => console.log('toast dismissed'));

// close it later
ref.manualClose();
```

### Positions

| Class                 | Location                   |
| --------------------- | -------------------------- |
| `toast-top-right`     | Top-right corner (default) |
| `toast-top-left`      | Top-left corner            |
| `toast-top-center`    | Top-center                 |
| `toast-bottom-right`  | Bottom-right corner        |
| `toast-bottom-left`   | Bottom-left corner         |
| `toast-bottom-center` | Bottom-center              |

```ts
toast.info('Message', '', { positionClass: 'toast-bottom-center' });
```

Each position has its own `hub-toast-container`, mounted the first time it is needed and kept afterwards. Within a container, a toast that has just opened is painted above the older ones, whatever `newestOnTop` says about the order. `maxOpened` counts all positions, so with `autoDismiss` a toast at the bottom left can be removed to make room for one at the top right.

```css
hub-toast-container.toast-bottom-center {
	--hub-toast-container-offset: 2rem;
}
```

## Glass

With the glass layer of `ng-hub-ui-ds` on (an ancestor with `data-hub-glass` or `data-theme="glass"`), the toast gets a translucent background, a sheen, a backdrop blur and a light rim. Without the layer nothing changes. `HubGlassLightProvider` of `react-hub-ui-utils` makes the sheen follow the pointer.

## 🎨 Styling

Every visual detail is controlled by `--hub-toast-*` CSS custom properties.

### Toast element

| Variable                          | Default                                                         | Description                                                  |
| --------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------ |
| `--hub-toast-bg`                  | `var(--hub-sys-surface-page, #fff)`                             | Background colour.                                           |
| `--hub-toast-color`               | `var(--hub-sys-text-body, #212529)`                             | Text colour.                                                 |
| `--hub-toast-border`              | `var(--hub-sys-border-color-default, #dee2e6)`                  | Border colour.                                               |
| `--hub-toast-accent`              | `var(--hub-sys-border-color-default, #dee2e6)`                  | Accent colour — drives the full border and the progress bar. |
| `--hub-toast-min-width`           | `18rem`                                                         | Minimum width.                                               |
| `--hub-toast-max-width`           | `26rem`                                                         | Maximum width.                                               |
| `--hub-toast-padding-x`           | `var(--hub-ref-space-3, 1rem)`                                  | Horizontal padding.                                          |
| `--hub-toast-padding-y`           | `var(--hub-ref-space-3, 1rem)`                                  | Vertical padding.                                            |
| `--hub-toast-border-radius`       | `var(--hub-ref-radius-md, 0.375rem)`                            | Border radius.                                               |
| `--hub-toast-border-width`        | `var(--hub-ref-border-width, 1px)`                              | Border width.                                                |
| `--hub-toast-shadow`              | `var(--hub-sys-shadow-md, 0 0.5rem 1rem rgba(0, 0, 0, 0.15))`   | Box shadow.                                                  |
| `--hub-toast-gap`                 | `var(--hub-ref-space-1, 0.25rem)`                               | Gap between title and message.                               |
| `--hub-toast-font-size`           | `var(--hub-ref-font-size-base, 1rem)`                           | Message font size.                                           |
| `--hub-toast-title-font-size`     | `var(--hub-ref-font-size-base, 1rem)`                           | Title font size.                                             |
| `--hub-toast-title-font-weight`   | `var(--hub-ref-font-weight-semibold, 600)`                      | Title font weight.                                           |
| `--hub-toast-progress-height`     | `0.25rem`                                                       | Progress bar height.                                         |
| `--hub-toast-progress-bg`         | `color-mix(in oklch, var(--hub-toast-accent) 30%, transparent)` | Progress bar colour.                                         |
| `--hub-toast-close-opacity`       | `0.5`                                                           | Close button opacity.                                        |
| `--hub-toast-close-opacity-hover` | `1`                                                             | Close button hover opacity.                                  |

### Accent roles

Derived from the single `--hub-toast-accent` slot: re-base the accent — with a `data-type`,
with the `hub-toast-theme()` mixin or by hand — and the three roles recompute at runtime.

| Variable                      | Default                                                                                  | Description                                                                                              |
| ----------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `--hub-toast-accent-subtle`   | `color-mix(in oklch, var(--hub-toast-accent) 12%, var(--hub-sys-surface-page, #ffffff))` | Tinted surface a `data-type` toast paints as its background.                                             |
| `--hub-toast-accent-emphasis` | `color-mix(in oklch, var(--hub-toast-accent) 80%, var(--hub-sys-color-ink, #212529))`    | Text colour of a `data-type` toast.                                                                      |
| `--hub-toast-accent-on`       | `oklch(from var(--hub-toast-accent) clamp(0, (0.62 - l) * 1000, 1) 0 h)`                 | Contrast colour for anything drawn ON the accent; the grayscale flip follows the accent's own lightness. |

### Container

| Variable                       | Default                             | Description                 |
| ------------------------------ | ----------------------------------- | --------------------------- |
| `--hub-toast-container-gap`    | `var(--hub-ref-space-2, 0.5rem)`    | Gap between stacked toasts. |
| `--hub-toast-container-offset` | `var(--hub-ref-space-3, 1rem)`      | Distance from screen edges. |
| `--hub-toast-container-zindex` | `var(--hub-sys-zindex-toast, 1090)` | Stack order.                |

### Theming example

```css
:root {
	--hub-toast-border-radius: 0.5rem;
	--hub-toast-container-offset: 1.5rem;
}
```

### Theming with the `hub-toast-theme()` mixin

For Sass projects, the `hub-toast-theme()` mixin lets you re-skin a toast in a single call. Every parameter is optional and defaults to `null`, so only the ones you pass are emitted as `--hub-toast-*` overrides — the rest keep their defaults. It is token-based and has no Bootstrap dependency. The semantic `data-type` tints are still applied automatically; use the mixin to re-skin the shared shell or to brand a custom toast type on its own selector.

```scss
@use 'react-hub-ui-toast/styles/index' as *;

// Brand the shared shell:
hub-toast {
	@include hub-toast-theme($border-radius: 0.75rem, $border-width: 2px, $shadow: 0 0.5rem 1.5rem rgba(0, 0, 0, 0.18));
}

// Or a custom semantic type (data-type="brand"):
hub-toast[data-type='brand'] {
	@include hub-toast-theme($accent: #6f42c1, $bg: #f5f0fb, $color: #4a2c82);
}
```

### Custom toast types

Give any string as the `type` of `show()` and set `--hub-toast-accent` on the element to colour it:

```ts
toast.show('Sync queued.', 'Offline', { timeOut: 0 }, 'offline');
```

```css
hub-toast[data-type='offline'] {
	--hub-toast-accent: #6c757d;
}
```

## Peer Dependencies

```json
{
	"react": ">=18.0.0",
	"react-dom": ">=18.0.0",
	"react-hub-ui-utils": ">=19.0.0",
	"ng-hub-ui-ds": ">=22.14.1"
}
```

`react-hub-ui-utils` resolves a custom `type` into a colour. `ng-hub-ui-ds` is optional: without it every token falls back to a built-in value.

## Changelog

See [CHANGELOG.md](./CHANGELOG.md).

## Commercial support

These libraries are maintained by [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), a freelance frontend architect working with teams that build and maintain frontend applications.

If your team depends on Hub-UI and needs more than an issue thread can solve, that is my day job: architecture audits, design systems, Angular migrations and team mentoring. For projects that also need design and a full team, I run them through [Frog Hub](https://froghub.es), my development studio.

Have a look at [the services](https://www.carlosmorcillo.com/en/services/) or [tell me about your project](https://www.carlosmorcillo.com/en/contact/).

## License

This project is licensed under the MIT License.
