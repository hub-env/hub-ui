# react-hub-ui-modal

[Español](./README.es.md) | **English**

[![NPM Version](https://img.shields.io/npm/v/react-hub-ui-modal.svg)](https://www.npmjs.com/package/react-hub-ui-modal)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![React](https://img.shields.io/badge/React-18%2B-blue.svg)](https://react.dev)

> A React modal library with content slots, placement support and theming through CSS variables. It does not need Bootstrap or any other UI framework.

---

## Documentation and Live Examples

This package is part of [Hub UI](https://hubui.dev/en/?framework=react), a collection of React component libraries.

- Docs: https://hubui.dev/en/modal/overview/?framework=react
- Live examples: https://hubui.dev/en/modal/examples/?framework=react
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
- [react-hub-ui-modal](https://www.npmjs.com/package/react-hub-ui-modal) ← You are here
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

---

## 📋 Table of Contents

- [Features](#features)
- [Installation](#installation)
- [Quick Start](#quick-start)
- [Examples](#examples)
- [API Reference](#api-reference)
- [Glass](#glass)
- [Styling](#styling)
- [Server-Side Rendering](#server-side-rendering)
- [Contributing](#contributing)
- [Support & License](#support--license)

---

## Features

- **No UI framework underneath**: the peers are React and `react-hub-ui-utils`, which holds the focus and transition helpers of the family.
- **Three content types**: open a modal with a node, a component or a plain string.
- **Content slots**: CSS selectors send parts of the content to the `header`, `body` and `footer`. The header nodes share one box, which CSS variables can turn into a column for a title with its subtitle.
- **Placement**: anchor a modal to any edge of the viewport (`start`, `end`, `top`, `bottom`) or keep it in the centre.
- **Stacking**: several modals can be open at once; the focus and `aria-hidden` follow the top one.
- **Dismiss guard**: `beforeDismiss` can stop a dismissal.
- **Keyboard and backdrop**: `Escape`, a static backdrop and clicks outside are configurable.
- **CSS variables**: the look changes without overriding internal classes.
- **BEM classes**: every structural class uses the `hub-modal__*` prefix.
- **Lifecycle**: `shown`, `hidden`, `closed` and `dismissed` can be subscribed to.
- **Defaults for the application**: `HubModalConfigProvider` sets them.

---

## Installation

```bash
npm install react-hub-ui-modal react-hub-ui-utils
```

Import the stylesheet once:

```ts
import 'react-hub-ui-modal/styles.css';
```

`react` and `react-dom` (`>=18.0.0`) and `react-hub-ui-utils` (`>=19.0.0`) are peer dependencies.

> **Theming (optional).** Every `--hub-modal-*` default falls back to a shared `--hub-sys-*` or
> `--hub-ref-*` token, so installing the design tokens makes the dialog read the same palette and
> dark mode colours as the rest of the family:
>
> ```bash
> npm install ng-hub-ui-ds
> ```
>
> It is an **optional** peer: every token this library reads has its own fallback value.

---

## Quick Start

`useHubModal()` gives the service and `open()` shows the modal. The content can be a function, which receives `close` and `dismiss`:

```tsx
import { useHubModal } from 'react-hub-ui-modal';
import 'react-hub-ui-modal/styles.css';

export function App() {
	const modal = useHubModal();

	const open = () =>
		modal
			.open(
				({ close }) => (
					<>
						<div className="my-header">
							<h5>Hello!</h5>
						</div>
						<p>Modal content goes here.</p>
						<div className="my-footer">
							<button onClick={() => close('done')}>Close</button>
						</div>
					</>
				),
				{ headerSelector: '.my-header', footerSelector: '.my-footer' }
			)
			.result.catch(() => {});

	return <button onClick={open}>Open Modal</button>;
}
```

A modal is painted outside the component that opens it. Put `HubOutletProvider`, from `react-hub-ui-utils`, inside your other providers so the content of the modals can read your contexts:

```tsx
import { HubOutletProvider } from 'react-hub-ui-utils';

<ThemeProvider>
	<HubOutletProvider>
		<App />
	</HubOutletProvider>
</ThemeProvider>;
```

Outside a component, `createHubModal()` gives the same service. Modals opened by either one share a single stack.

---

## Examples

### Open with an Element

The content can be any node. The triggers inside it are bound through `closeSelector` and `dismissSelector`:

```tsx
modal.open(
	<>
		<p>This is an element modal.</p>
		<button data-dismiss="modal">Cancel</button>
		<button data-close="modal">OK</button>
	</>
);
```

---

### Open with Component

A component used as content receives `activeModal`, `close` and `dismiss` as props. What it gives to its `ref` is `componentInstance`.

A content that suspends, such as a `lazy` component, is waited for inside the modal: the dialog shows once it is there and the rest of the page stays as it was.

```tsx
import { useHubModal, type HubModalContext } from 'react-hub-ui-modal';

function ConfirmDialog({ activeModal }: HubModalContext) {
	return (
		<>
			<div className="my-header">
				<h5>Confirm action</h5>
			</div>
			<p>Are you sure you want to proceed?</p>
			<div className="my-footer">
				<button onClick={() => activeModal.dismiss('no')}>Cancel</button>
				<button onClick={() => activeModal.close(true)}>Confirm</button>
			</div>
		</>
	);
}

export function Host() {
	const modal = useHubModal();

	const openConfirm = () =>
		modal
			.open(ConfirmDialog, { headerSelector: '.my-header', footerSelector: '.my-footer' })
			.result.then((confirmed) => {
				if (confirmed) {
					/* perform deletion */
				}
			})
			.catch(() => {});

	return <button onClick={openConfirm}>Delete</button>;
}
```

---

### Open with String

```tsx
modal.open('This is a simple string modal.');
```

---

### Placement

Anchor the modal to any edge of the viewport with `HubModalPlacement`.

```tsx
import { HubModalPlacement } from 'react-hub-ui-modal';

// Right side panel
modal.open(Panel, { placement: HubModalPlacement.End });

// Bottom sheet
modal.open(Panel, { placement: HubModalPlacement.Bottom });

// Left drawer, vertically centred
modal.open(Panel, { placement: HubModalPlacement.Start, centered: true });
```

| Value                      | Effect                            |
| -------------------------- | --------------------------------- |
| `HubModalPlacement.Center` | Centred in the viewport (default) |
| `HubModalPlacement.Start`  | Left-anchored drawer              |
| `HubModalPlacement.End`    | Right-anchored drawer             |
| `HubModalPlacement.Top`    | Top sheet                         |
| `HubModalPlacement.Bottom` | Bottom sheet                      |

#### Offcanvas: a drawer that touches its edge

`placement` slides a _floating_ dialog in from an edge and keeps everything a floating dialog has:
margins, rounding on all four corners and a height taken from its content. That is right for a dialog
that happens to enter from the side and wrong for a drawer.

`offcanvas: true` makes it a drawer:

```tsx
// With no placement it opens from the end edge.
modal.open(Panel, { offcanvas: true });

// Or name the edge.
modal.open(Panel, { offcanvas: true, placement: HubModalPlacement.Start });
```

It sits flush against its edge, square on the side it is attached to, stretched to the full height (or
width, from the top or bottom), and the body scrolls so the header and footer stay put. Passing
`placement` alone gives the floating dialog.

Its width does not come from the size scale: `size: 'lg'` is 800px, which on a narrow window covers
the document the drawer is meant to be read against. Three tokens carry it:

| Token                                 | Default            | Effect                                                                               |
| ------------------------------------- | ------------------ | ------------------------------------------------------------------------------------ |
| `--hub-modal-offcanvas-width`         | `min(28rem, 100%)` | Width of a start/end drawer                                                          |
| `--hub-modal-offcanvas-height`        | `min(60vh, 100%)`  | Height of a top/bottom sheet                                                         |
| `--hub-modal-offcanvas-border-radius` | `0`                | Rounding of the content; set `0 1rem 1rem 0` to round the far side of a start drawer |

---

### Size and Fullscreen

```tsx
// Predefined sizes
modal.open(Panel, { size: 'sm' }); // 'sm' | 'lg' | 'xl'

// Always fullscreen
modal.open(Panel, { fullscreen: true });

// Fullscreen only below the 'md' breakpoint
modal.open(Panel, { fullscreen: 'md' });
```

---

### Scrollable Content

```tsx
modal.open(LongContent, { scrollable: true });
```

---

### Static Backdrop

```tsx
modal.open(Panel, { backdrop: 'static' });

// Also disable the Escape key
modal.open(Panel, { backdrop: 'static', keyboard: false });
```

---

### Before Dismiss Guard

`beforeDismiss` stops or delays a dismissal, for example to ask first.

```tsx
modal.open(FormContent, {
	beforeDismiss: () => (formIsDirty.current ? confirm('You have unsaved changes. Really close?') : true)
});

// Asynchronous guard with a promise
modal.open(Panel, { beforeDismiss: () => askToDiscard() });
```

---

### The Active Modal Inside the Content

The content receives `activeModal` as a prop, and any component below it can ask for it with `useHubActiveModal()`.

```tsx
import { useHubActiveModal } from 'react-hub-ui-modal';

function Actions() {
	const activeModal = useHubActiveModal()!;

	return (
		<>
			<button onClick={() => activeModal.close({ saved: true })}>Save</button>
			<button onClick={() => activeModal.dismiss('user_cancelled')}>Cancel</button>
		</>
	);
}
```

---

### Typed Data Payload

Pass `data` when opening and read it inside the content from `activeModal.data` or the `HUB_MODAL_DATA` context:

```tsx
import { useContext } from 'react';
import { HUB_MODAL_DATA, type HubModalContext } from 'react-hub-ui-modal';

interface EditUserData {
	userId: string;
}

modal.open(EditUser, { data: { userId: '42' } });

function EditUser({ activeModal }: HubModalContext<EditUserData>) {
	const data = useContext(HUB_MODAL_DATA) as EditUserData;
	// data.userId and activeModal.data.userId are the same value
	return <p>{data.userId}</p>;
}
```

---

### Dismiss and Close Selectors

Elements of the content that match these selectors dismiss or close the modal when clicked. Only the elements present when it opens are bound.

```tsx
modal.open(Panel, {
	dismissSelector: '[data-dismiss="modal"]',
	closeSelector: '[data-close="modal"]'
});
```

```tsx
<button data-dismiss="modal">Cancel</button>
<button data-close="modal">OK</button>
```

---

### Multiple Stacked Modals

Open a modal from inside another one. The focus stays in the top one.

```tsx
function Parent() {
	const modal = useHubModal();
	return <button onClick={() => modal.open(Child)}>Open another</button>;
}
```

---

### dismissAll and hasOpenModals

```tsx
const modal = useHubModal();

modal.dismissAll('route_change');
const anyOpen = modal.hasOpenModals();
```

`activeInstances` tells every change of the stack:

```tsx
useEffect(() => {
	const subscription = modal.activeInstances.subscribe((refs) => console.log(`${refs.length} modals open`));
	return () => subscription.unsubscribe();
}, [modal]);
```

---

## API Reference

### Modal service

`useHubModal()` returns it, and so does `createHubModal()`.

| Member            | Signature                                             | Description                                       |
| ----------------- | ----------------------------------------------------- | ------------------------------------------------- |
| `open`            | `open<C, R, D>(content, options?): HubModalRef<C, R>` | Opens a modal with the given content and options. |
| `dismissAll`      | `dismissAll(reason?): void`                           | Dismisses every open modal.                       |
| `hasOpenModals`   | `hasOpenModals(): boolean`                            | `true` if at least one modal is open.             |
| `activeInstances` | `HubStream<HubModalRef[]>`                            | Tells every change of the open modals.            |

`C` is what the content gives to its `ref`, `R` types the result and `D` the `data` payload.

#### Typed results

```tsx
const ref = modal.open<HTMLFormElement, boolean>(ConfirmDialog);

ref.componentInstance; // HTMLFormElement | void
ref.result.then((confirmed) => {
	// confirmed: boolean
});
```

---

### HubModalRef

The reference to an open modal that `open()` returns.

| Member              | Type              | Description                                                           |
| ------------------- | ----------------- | --------------------------------------------------------------------- |
| `result`            | `Promise<R>`      | Resolves on `close()`, rejects on `dismiss()`.                        |
| `componentInstance` | `C \| void`       | What the content component gives to its `ref`, once it is painted.    |
| `close(result?: R)` | `void`            | Closes the modal and resolves `result`.                               |
| `dismiss(reason?)`  | `void`            | Dismisses the modal and rejects `result`.                             |
| `update(options)`   | `void`            | Changes options of the open modal.                                    |
| `closed`            | `HubStream<R>`    | Gives the value passed to `close()`.                                  |
| `dismissed`         | `HubStream<any>`  | Gives the reason of a dismissal, yours or the reader's.               |
| `shown`             | `HubStream<void>` | Tells when the opening animation has finished.                        |
| `hidden`            | `HubStream<void>` | Tells when the closing animation has finished and the DOM is removed. |

---

### HubActiveModal

The modal as its content sees it, typed as `HubActiveModal<D, R>`.

| Member              | Description                           |
| ------------------- | ------------------------------------- |
| `data`              | The `data` of the options, or `null`. |
| `close(result?: R)` | Closes the modal.                     |
| `dismiss(reason?)`  | Dismisses the modal.                  |
| `update(options)`   | Changes options of the open modal.    |

---

### HubModalOptions

| Option              | Type                                                                  | Default                  | Description                                                                                                                                                                                            |
| ------------------- | --------------------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `animation`         | `boolean`                                                             | `true`                   | Fade transitions.                                                                                                                                                                                      |
| `ariaLabelledBy`    | `string`                                                              | —                        | ID of the element that labels the modal.                                                                                                                                                               |
| `ariaDescribedBy`   | `string`                                                              | —                        | ID of the element that describes the modal.                                                                                                                                                            |
| `closeAriaLabel`    | `string`                                                              | `'Close'`                | Accessible name of the close button of the header, which has no text of its own.                                                                                                                       |
| `closeButton`       | `boolean`                                                             | `true`                   | Whether the header has a close button. With `false` it is left out of the page. `backdrop: 'static'` and `keyboard: false` are the other two ways out.                                                 |
| `backdrop`          | `boolean \| 'static'`                                                 | `true`                   | `false` means no backdrop; with `'static'` a click does not close.                                                                                                                                     |
| `beforeDismiss`     | `() => boolean \| Promise<boolean>`                                   | —                        | Asked before a dismissal. `false` cancels it.                                                                                                                                                          |
| `centered`          | `boolean`                                                             | `false`                  | Centres the dialog on the cross axis for side placements.                                                                                                                                              |
| `placement`         | `HubModalPlacement`                                                   | `Center`                 | Where the modal sits.                                                                                                                                                                                  |
| `offcanvas`         | `boolean`                                                             | `false`                  | Opens the dialog as a drawer against the edge named by `placement`, with its width from `--hub-modal-offcanvas-width`.                                                                                 |
| `closeOnBack`       | `boolean`                                                             | `true`                   | The Back button of the browser dismisses the top modal with `ModalDismissReasons.ESC`, so `beforeDismiss` still asks. Each modal adds a history entry with the same URL and removes it when it closes. |
| `closeOnNavigation` | `boolean`                                                             | `true`                   | Dismisses the modal with `ModalDismissReasons.NAVIGATION` when the path or the query string changes, or the route of a hash router (`#/orders`). A change of anchor does not count.                    |
| `container`         | `string \| HTMLElement`                                               | `body`                   | Element, or its selector, the modal is appended to.                                                                                                                                                    |
| `fullscreen`        | `boolean \| 'sm' \| 'md' \| 'lg' \| 'xl' \| 'xxl' \| string`          | `false`                  | Fullscreen always or below a breakpoint.                                                                                                                                                               |
| `keyboard`          | `boolean`                                                             | `true`                   | Whether `Escape` dismisses the modal.                                                                                                                                                                  |
| `scrollable`        | `boolean`                                                             | `false`                  | The body scrolls inside the dialog.                                                                                                                                                                    |
| `size`              | `'sm' \| 'lg' \| 'xl' \| string`                                      | —                        | Width of the dialog.                                                                                                                                                                                   |
| `variant`           | `'primary' \| 'success' \| 'danger' \| 'warning' \| 'info' \| string` | —                        | Accent for a meaningful dialog. See [Styling](#semantic-variants).                                                                                                                                     |
| `windowClass`       | `string`                                                              | —                        | Class added to the `hub-modal` element.                                                                                                                                                                |
| `modalDialogClass`  | `string`                                                              | —                        | Class added to the `hub-modal__dialog` element.                                                                                                                                                        |
| `backdropClass`     | `string`                                                              | —                        | Class added to the `hub-modal__backdrop` element.                                                                                                                                                      |
| `headerSelector`    | `string`                                                              | —                        | Content that goes to the header, next to the close button.                                                                                                                                             |
| `footerSelector`    | `string`                                                              | —                        | Content that goes to the footer. Also what a component draws after its first render, such as the buttons of a stepper. If the footer comes and goes, put the condition inside the element the selector matches. |
| `bodySelector`      | `string`                                                              | —                        | Content that goes first in the body; what no selector claims follows it.                                                                                                                               |
| `dismissSelector`   | `string`                                                              | `[data-dismiss="modal"]` | Elements that dismiss the modal when clicked.                                                                                                                                                          |
| `closeSelector`     | `string`                                                              | `[data-close="modal"]`   | Elements that close the modal when clicked.                                                                                                                                                            |
| `data`              | `D`                                                                   | —                        | Data for the content, read from `activeModal.data` or `HUB_MODAL_DATA`.                                                                                                                                |

Autofocus: the focus goes to the element with the `hubautofocus` attribute (`{...{ hubautofocus: '' }}` in JSX) or, without one, to the first focusable element other than the close button. React's own `autoFocus` also works.

---

### HubModalUpdatableOptions

The options that `HubModalRef.update()` can change on an open modal:

`ariaLabelledBy`, `ariaDescribedBy`, `centered`, `placement`, `offcanvas`, `fullscreen`, `backdropClass`, `size`, `variant`, `windowClass`, `modalDialogClass`.

---

### HubModalPlacement

| Value                      | CSS class applied             | Description                              |
| -------------------------- | ----------------------------- | ---------------------------------------- |
| `HubModalPlacement.Center` | _(none)_                      | Modal centred in the viewport (default). |
| `HubModalPlacement.Start`  | `hub-modal--placement-start`  | Left edge anchor.                        |
| `HubModalPlacement.End`    | `hub-modal--placement-end`    | Right edge anchor.                       |
| `HubModalPlacement.Top`    | `hub-modal--placement-top`    | Top edge anchor.                         |
| `HubModalPlacement.Bottom` | `hub-modal--placement-bottom` | Bottom edge anchor.                      |

---

### ModalDismissReasons

```tsx
import { ModalDismissReasons } from 'react-hub-ui-modal';

ref.dismissed.subscribe((reason) => {
	if (reason === ModalDismissReasons.ESC) {
		/* Escape key */
	}
	if (reason === ModalDismissReasons.BACKDROP_CLICK) {
		/* backdrop */
	}
	if (reason === ModalDismissReasons.NAVIGATION) {
		/* the address changed under the dialog */
	}
});
```

---

### Defaults for the application

`HubModalConfigProvider` sets the default options of the modals opened by the components under it. `useHubModalConfig()` gives the object in use, a `HubModalConfig`, and `createHubModalConfig()` makes one for `createHubModal(config)`.

```tsx
import { HubModalConfigProvider } from 'react-hub-ui-modal';

<HubModalConfigProvider keyboard={false} backdrop="static" closeAriaLabel="Cerrar">
	<App />
</HubModalConfigProvider>;
```

---

## Glass

With the glass layer of `ng-hub-ui-ds` on (an ancestor with `data-hub-glass` or `data-theme="glass"`), the dialog takes a translucent background, a sheen, a backdrop blur and a light rim, and the footer lets the dialog's tint show through instead of adding its own. Without the layer nothing changes. The layer comes from `ng-hub-ui-ds`; `HubGlassLightProvider` from `react-hub-ui-utils` makes the sheen follow the pointer.

## Styling

Import `react-hub-ui-modal/styles.css` once. Where its defaults are declared decides how you override them:

> **Where the defaults are declared.** Every `--hub-modal-*` default is declared on
> `:where(.hub-modal)` — the dialog element itself, matched through a zero-specificity wrapper.
> Two things follow. Anything you write on that element wins, whatever the source order, because
> `:where()` contributes no specificity and the sheet of the library can no longer
> beat you on order. And every token derived from another one — the header's padding from
> `--hub-modal-padding-x`, the footer's background from `--hub-modal-bg`, the accent roles from
> `--hub-modal-accent` — resolves against the value that won **on that element**, so re-basing a
> parent token carries the whole family with it.
>
> So assign on a selector that matches the dialog: `.hub-modal`, `hub-modal-window`, or the class
> you pass as `windowClass`. Assigning on `:root`, `html` or `body` does **not** work — the
> library's own element-level default is closer to the dialog and wins. The exceptions are the
> six tokens the backdrop and the stacking order need (`--hub-modal-zindex`,
> `--hub-modal-backdrop-zindex`, `--hub-modal-backdrop-bg`, `--hub-modal-backdrop-opacity`,
> `--hub-modal-backdrop-opacity-hidden`, `--hub-modal-backdrop-transition`): `.hub-modal__backdrop`
> is a sibling of the dialog, not a descendant, so those stay on `:root` and are themed there.

### CSS Variables

All visual aspects are controlled via `--hub-modal-*` tokens.
Full reference: [docs/css-variables-reference.md](https://github.com/hub-env/hub-ui/blob/main/projects/modal/docs/css-variables-reference.md)

**Quick reference (most common tokens):**

| Variable                       | Default            | Description                |
| ------------------------------ | ------------------ | -------------------------- |
| `--hub-modal-max-width`        | `500px`            | Max dialog width           |
| `--hub-modal-border-radius`    | `0.5rem`           | Dialog corner radius       |
| `--hub-modal-bg`               | system surface     | Background color           |
| `--hub-modal-color`            | system text        | Text color                 |
| `--hub-modal-padding-x`        | `1rem`             | Content horizontal padding |
| `--hub-modal-padding-y`        | `1rem`             | Content vertical padding   |
| `--hub-modal-backdrop-opacity` | `0.5`              | Backdrop opacity           |
| `--hub-modal-transition`       | `0.2s ease-in-out` | Animation speed            |

### Customization Example

```scss
/* Dialog tokens go on the dialog. `hub-modal-window` and `.hub-modal` both match it. */
hub-modal-window {
	--hub-modal-max-width: 720px;
	--hub-modal-border-radius: 1rem;
}

/* Backdrop tokens do NOT: the backdrop is a sibling of the dialog, not a descendant,
   so it never sees a value declared here. Put them on `:root`, or on the class you
   pass as `backdropClass`. */
:root {
	--hub-modal-backdrop-opacity: 0.7;
}
```

### Header Layout

What `headerSelector` projects lands in `.hub-modal__heading`, a flex box that sits before the
close button and takes the room the button leaves. Four variables lay it out, and like every other
dialog token they go on the dialog: `.hub-modal`, `hub-modal-window` or your `windowClass`.

| Variable                          | Default                       | Description                                                                                              |
| --------------------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------- |
| `--hub-modal-heading-direction`   | `row`                         | Direction of the projected nodes. `column` stacks them.                                                  |
| `--hub-modal-heading-align-items` | `center`                      | Their cross-axis alignment. A `column` heading usually wants `stretch`, so each line starts at the edge. |
| `--hub-modal-heading-gap`         | `var(--hub-modal-header-gap)` | Space between them. Follows the header's gap until you set it.                                           |
| `--hub-modal-header-align-items`  | `center`                      | How the heading and the close button line up. `flex-start` pins the button to the top.                   |

The defaults give one centred row, which suits a title on its own or a title with a badge beside
it. For a title with a subtitle under it, stack the heading and pin the close button to the top:

```scss
/* Global stylesheet: the dialog is appended to the document body, outside your component. */
.titled-dialog {
	--hub-modal-heading-direction: column;
	--hub-modal-heading-align-items: stretch;
	--hub-modal-heading-gap: 0.25rem;
	--hub-modal-header-align-items: flex-start;
}

.dialog-subtitle {
	margin: 0;
}
```

```tsx
<div data-modal-header>
	<h5 className="hub-modal__title">Edit customer</h5>
	<p className="dialog-subtitle">Changes are saved when you press Save.</p>
</div>
```

```typescript
modal.open(EditCustomer, { windowClass: 'titled-dialog', headerSelector: '[data-modal-header]' });
```

### Semantic Variants

Set `variant` to give a dialog a semantic accent (a destructive confirm, a success notice…). A variant recolours the whole dialog: an accent-tinted background, accent-tinted borders (outer + header/footer rules) and an accent title. A top accent bar comes with it but ships at zero width — set `--hub-modal-accent-bar-width` to turn it on.

```typescript
modal.open(ConfirmDialog, { variant: 'danger' });
```

Nine variants ship compiled — `primary` · `secondary` · `success` · `danger` · `warning` · `info` · `neutral` · `light` · `dark` — one per canonical design-system accent, each reading `--hub-sys-color-<variant>` from the host application. The option's type also accepts any other string, and the window applies the matching `hub-modal--<variant>` class for it; giving that class a meaning is one rule you write, and the next section is that rule. The variant is updatable via `HubModalRef.update()` / `HubActiveModal.update()`, and can be applied directly with `windowClass: 'hub-modal--<variant>'`.

These tokens drive the accent system. A variant re-bases `--hub-modal-accent` alone; every role below is derived from it **on the dialog element**, so the whole family follows:

| Variable                       | Default                                                        | Description                                                                                                                                                                                                             |
| ------------------------------ | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--hub-modal-accent`           | `var(--hub-sys-color-primary, #0d6efd)`                        | Base accent. A variant re-bases it from `--hub-sys-color-<v>`. Paints the variant's title and its (opt-in) top bar, and the close button's focus ring.                                                                  |
| `--hub-modal-accent-emphasis`  | `oklch(from accent clamp(emphasis-min, l, emphasis-max) c h)`  | The accent held inside the theme's emphasis window, so it reads as text on the page and on the accent tint, in light and dark themes. Variant titles use it.                                                            |
| `--hub-modal-accent-subtle`    | `color-mix(in oklch, accent 12%, var(--hub-sys-surface-page))` | Accent-tinted surface. Under a variant it becomes `--hub-modal-bg`, and the footer follows it.                                                                                                                          |
| `--hub-modal-accent-on`        | `oklch(from accent clamp(0, (0.62 - l) * 1000, 1) 0 h)`        | Contrast colour for an accent-filled surface: black on a light accent, white on a dark one. Exposed for consumers — unused by the library.                                                                              |
| `--hub-modal-accent-border`    | `color-mix(in oklch, accent 35%, var(--hub-sys-surface-page))` | Accent-tinted border colour (outer + header/footer rules).                                                                                                                                                              |
| `--hub-modal-accent-bar-width` | `0`                                                            | Thickness of the top accent bar. Ships at `0`, so the bar is off until a host sets it. Assign it on the dialog: `.hub-modal` for every dialog, or a `windowClass` for some. Not on `:root`, which loses to the element. |
| `--hub-modal-title-color`      | `var(--hub-modal-color)`                                       | Title colour; a variant re-points it to `--hub-modal-accent-emphasis`. Read on a heading you class `modal-title` or `hub-modal__title` — the library styles both, because the heading is yours to write.                |

#### A custom accent, in one rule

The set of variants is open. A `brand` accent the host app added to its own design system — anything outside the nine — needs no recompilation of this library and no fork: give the class its accent and point the dialog's surface tokens at the derived roles.

```scss
.hub-modal--brand {
	--hub-modal-accent: var(--hub-sys-color-brand);
	--hub-modal-bg: var(--hub-modal-accent-subtle);
	--hub-modal-border-color: var(--hub-modal-accent-border);
	--hub-modal-title-color: var(--hub-modal-accent-emphasis);
}
```

```typescript
modal.open(ConfirmDialog, { variant: 'brand' });
// or, without the option: { windowClass: 'hub-modal--brand' }
```

`--hub-modal-accent-subtle` and `--hub-modal-accent-border` are declared on the dialog, so they re-mix from whichever accent wins there — the first line above is what moves them. That is exactly what the nine compiled variants do; there is no private path they use and you do not.

The one thing they have that this rule does not is the top-bar rule, which is drawn by a selector rather than carried by a token (and stays invisible until `--hub-modal-accent-bar-width` is set). Add it if you want your accent to have one too:

```scss
.hub-modal--brand .hub-modal__content {
	border-top: var(--hub-modal-accent-bar-width) solid var(--hub-modal-accent);
}
```

### Sass theme mixin

For full one-call theming, use the `hub-modal-theme()` mixin. Every parameter is optional and defaults to `null`, so only the ones you pass are emitted as `--hub-modal-*` overrides; the rest keep their defaults. Apply it to the class you pass as `windowClass` (or to `.hub-modal` to theme every dialog).

```scss
@use 'react-hub-ui-modal/styles/mixins/modal-theme' as *;

.branded-dialog {
	@include hub-modal-theme(
		$accent: var(--hub-sys-color-success),
		$bg: #f6fff9,
		$border-color: #b7e4c7,
		$border-radius: 0.75rem,
		$box-shadow: 0 1.5rem 4rem rgba(0, 0, 0, 0.2)
	);
}

// modal.open(MyDialog, { windowClass: 'branded-dialog' });
```

It covers accent, surfaces, colour, title, borders/radius/shadow, header/body/footer padding & gaps and the backdrop — token-based, with no Bootstrap dependency.

`$accent` now carries the whole accent family with it: the mixin emits it on the dialog element, which is where `--hub-modal-accent-subtle` / `-emphasis` / `-on` / `-border` re-mix from it. Pass them now only to break the derivation on purpose — a tint that is not a percentage of the accent. What the accent actually paints is still the variant's decision: the tinted surface, the accent title and the opt-in top bar come from a `hub-modal--<variant>` class or from a rule of your own, as above.

### Bootstrap Integration (optional)

```scss
hub-modal-window {
	--hub-modal-bg: var(--bs-body-bg);
	--hub-modal-color: var(--bs-body-color);
	--hub-modal-border-color: var(--bs-border-color);
}
```

### BEM Class Reference

| Class                            | Element               |
| -------------------------------- | --------------------- |
| `.hub-modal`                     | Modal window host     |
| `.hub-modal__backdrop`           | Backdrop overlay      |
| `.hub-modal__dialog`             | Dialog container      |
| `.hub-modal__content`            | Content wrapper       |
| `.hub-modal__header`             | Header region         |
| `.hub-modal__heading`            | Projected header box  |
| `.hub-modal__body`               | Body region           |
| `.hub-modal__footer`             | Footer region         |
| `.hub-modal__close`              | Built-in close button |
| `.hub-modal--placement-{value}`  | Placement modifier    |
| `.hub-modal__dialog--centered`   | Vertical centering    |
| `.hub-modal__dialog--scrollable` | Scrollable body       |
| `.hub-modal__dialog--fullscreen` | Fullscreen modifier   |

---

## Server-Side Rendering

Nothing touches `document` while a component renders. `open()` does, so call it in the browser: from an event handler or an effect.

---

## Contributing

The repository holds every Hub UI package:

```bash
git clone https://github.com/hub-env/hub-ui.git
cd hub-ui
npm install
npm run build modal
npm test modal
```

Commits follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat(modal): add new placement option
fix(modal): correct backdrop z-index
docs(modal): update CSS variable table
```

---

## Commercial support

These libraries are maintained by [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), a freelance frontend architect working with teams that build and maintain web applications.

If your team depends on Hub UI and needs more than an issue thread can solve, that is my day job: architecture audits, design systems, migrations and team mentoring. For projects that also need design and a full team, I run them through [Frog Hub](https://froghub.es), my development studio.

Have a look at [the services](https://www.carlosmorcillo.com/en/services/) or [tell me about your project](https://www.carlosmorcillo.com/en/contact/).

## Support & License

If this library saves you time, consider supporting further development:

☕ [Buy me a coffee](https://www.buymeacoffee.com/carlosmorcillo)

**MIT License** — © [Carlos Morcillo Fernández](https://www.carlosmorcillo.com)
