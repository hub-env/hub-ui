# react-hub-ui-portal

[Español](./README.es.md) | **English**

A portal library for React that renders components or any other content in any DOM container. It is part of Hub UI. It is headless and structural: it manages rendering, focus, the portal stack and the lifecycle, and leaves the geometry and the look to your own components and CSS.

## Documentation and Live Examples

This package is part of [Hub UI](https://hubui.dev/en/?framework=react).

- Docs: https://hubui.dev/en/portal/overview/?framework=react
- Live examples: https://hubui.dev/en/portal/examples/?framework=react
- Hub UI: https://hubui.dev/en/?framework=react
- Hub UI on GitHub (issues, roadmap and contributing): https://github.com/hub-env/hub-ui

## 🧩 Library Family `react-hub-ui`

This library is part of the Hub UI packages for React:

- [**react-hub-ui-action-sheet**](https://www.npmjs.com/package/react-hub-ui-action-sheet)
- [**react-hub-ui-avatar**](https://www.npmjs.com/package/react-hub-ui-avatar)
- [**react-hub-ui-badges**](https://www.npmjs.com/package/react-hub-ui-badges)
- [**react-hub-ui-board**](https://www.npmjs.com/package/react-hub-ui-board)
- [**react-hub-ui-breadcrumbs**](https://www.npmjs.com/package/react-hub-ui-breadcrumbs)
- [**react-hub-ui-buttons**](https://www.npmjs.com/package/react-hub-ui-buttons)
- [**react-hub-ui-calendar**](https://www.npmjs.com/package/react-hub-ui-calendar)
- [**ng-hub-ui-ds**](https://www.npmjs.com/package/ng-hub-ui-ds)
- [**react-hub-ui-forms**](https://www.npmjs.com/package/react-hub-ui-forms)
- [**react-hub-ui-history**](https://www.npmjs.com/package/react-hub-ui-history)
- [**react-hub-ui-milestones**](https://www.npmjs.com/package/react-hub-ui-milestones)
- [**react-hub-ui-modal**](https://www.npmjs.com/package/react-hub-ui-modal)
- [**react-hub-ui-nav**](https://www.npmjs.com/package/react-hub-ui-nav)
- [**react-hub-ui-paginable**](https://www.npmjs.com/package/react-hub-ui-paginable)
- [**react-hub-ui-panels**](https://www.npmjs.com/package/react-hub-ui-panels)
- [**react-hub-ui-portal**](https://www.npmjs.com/package/react-hub-ui-portal) ← You are here
- [**react-hub-ui-skeleton**](https://www.npmjs.com/package/react-hub-ui-skeleton)
- [**react-hub-ui-sortable**](https://www.npmjs.com/package/react-hub-ui-sortable)
- [**react-hub-ui-spreadsheet**](https://www.npmjs.com/package/react-hub-ui-spreadsheet)
- [**react-hub-ui-stepper**](https://www.npmjs.com/package/react-hub-ui-stepper)
- [**react-hub-ui-utils**](https://www.npmjs.com/package/react-hub-ui-utils)

## 📋 Table of Contents

- [🚀 Quick Start](#-quick-start)
- [✨ Inspiration](#-inspiration)
- [📦 Overview](#-overview)
- [🎯 Core Features](#-core-features)
- [🚀 Installation](#-installation)
- [⚙️ Basic Usage](#️-basic-usage)
- [📂 Container Management](#-container-management)
- [🪟 Portal Opening Strategies](#-portal-opening-strategies)
- [🔗 Working with Component Data](#-working-with-component-data)
- [⚙️ Configuration Options](#️-configuration-options)
- [🪄 Portal Reference](#-portal-reference)
- [🌐 Global Configuration](#-global-configuration)
- [🧱 Portal Stack Management](#-portal-stack-management)
- [🪄 API Reference](#-api-reference)
- [🧩 Styling](#-styling)
- [♿ Accessibility](#-accessibility)
- [🖥️ Server-Side Rendering](#️-server-side-rendering)
- [📊 Changelog](#-changelog)
- [🤝 Contribution](#-contribution)
- [☕ Support the Project](#-support-the-project)
- [📄 License](#-license)

---

## 🚀 Quick Start

Get a portal on screen in a few minutes.

### 1. Install

```bash
npm install react-hub-ui-portal react-hub-ui-utils
```

### 2. Use the hook

```tsx
import { useHubPortal } from 'react-hub-ui-portal';
import 'react-hub-ui-portal/styles.css';

export function App() {
	const portal = useHubPortal();

	return (
		<>
			<button onClick={() => portal.open(MyContent, { container: '#portalHost' })}>Open portal</button>
			<div id="portalHost" />
		</>
	);
}
```

### 3. Close from inside the content

```tsx
import type { HubPortalContext } from 'react-hub-ui-portal';

export function MyContent({ close }: HubPortalContext) {
	return (
		<>
			<div className="portal-body">Hello from a portal!</div>
			<button onClick={() => close('done')}>Close</button>
		</>
	);
}
```

The content of the portal can close or dismiss itself, and whoever opened it gets the result.

---

## ✨ Inspiration

The API follows the modal service of `ng-bootstrap`, turned into a portal that is not tied to a dialog. You keep the `open()` / `dismiss()` / `result` flow and can render content into any container, for stacked panels, inline overlays, drawers or wizard steps.

## 📦 Overview

`react-hub-ui-portal` creates portal windows that render a component, any React node or a string. They can live in any DOM container, not only over the page.

The library manages rendering, focus, the portal stack and the lifecycle promises and subscriptions. The look is yours.

## 🎯 Core Features

- Rendering of components, nodes and strings
- Any container, by CSS selector or `HTMLElement`
- Open and close transitions
- ARIA attributes
- Focus management
- Header and footer slots chosen by selector
- Dismiss and close triggers chosen by selector
- `result`, `closed`, `dismissed`, `shown` and `hidden`
- A stack for layered or exclusive portals

## 🚀 Installation

```bash
npm install react-hub-ui-portal react-hub-ui-utils
```

> **Peer dependencies:** `react` and `react-dom` 18 or later, and `react-hub-ui-utils` 19 or later.

Import the stylesheet once. It only holds the rules that `scrollable` needs.

```ts
import 'react-hub-ui-portal/styles.css';
```

## ⚙️ Basic Usage

`useHubPortal()` gives the portal service. Outside components, `createHubPortal()` does the same.

### Component content

A component receives `activePortal`, `close` and `dismiss` as props.

```tsx
import { useHubActivePortal, type HubPortalContext } from 'react-hub-ui-portal';

export function PortalContent({ close, dismiss }: HubPortalContext) {
	return (
		<>
			<div className="portal-header">
				<h4>Portal title</h4>
				<button type="button" data-dismiss="portal">
					Close
				</button>
			</div>
			<div className="portal-body">Your content here</div>
			<div className="portal-footer">
				<button onClick={() => close('Closed')}>Accept</button>
				<button onClick={() => dismiss('Dismissed')}>Cancel</button>
			</div>
		</>
	);
}

// Any component inside the portal can reach it.
function SaveButton() {
	const activePortal = useHubActivePortal();
	return <button onClick={() => activePortal?.close('saved')}>Save</button>;
}
```

### Functions, nodes and strings

A function receives the same object as its argument.

```tsx
portal.open(({ close }) => (
	<>
		<div className="portal-body">Inline content</div>
		<button onClick={() => close()}>Close</button>
	</>
));

// A React node or a string works too.
portal.open(<p className="portal-body">A paragraph</p>);
portal.open('Plain text');
```

### Reading your contexts

Portals are painted by the closest `HubOutletProvider` of `react-hub-ui-utils`. Put it inside your providers so the content can read them. Without one, portals open in a separate tree.

```tsx
import { HubOutletProvider } from 'react-hub-ui-utils';

root.render(
	<ThemeProvider>
		<HubOutletProvider>
			<App />
		</HubOutletProvider>
	</ThemeProvider>
);
```

> **Note:** the container defaults to `body`. Naming one gives you control over where the window goes. The window is in the page when `open()` returns; React paints its content right after.

## 📂 Container Management

The `container` option decides where in the DOM the portal is rendered.

### Specifying a container

```tsx
// With a CSS selector
portal.open(Content, { container: '#myContainer' });

// With toggle
portal.toggle(Content, { container: '#portalHost' });

// With an element
portal.open(Content, { container: hostRef.current! });
```

### Best practices

1. **Name the container.** `body` works by default, but an explicit one is easier to follow.
2. **Have it ready.** It has to exist before the portal opens.

```tsx
<div id="portalContainer" className="portal-host" />
```

3. **Style it** as your layout needs.

```css
.portal-host {
	position: relative;
	min-height: 100px;
}
```

## 🪟 Portal Opening Strategies

There are two ways to open a portal.

### `open()`: stacked

The new portal goes on top and the ones already open stay. Use it when the person needs the earlier ones, or when a flow has to keep its context.

```tsx
portal.open(First);
portal.open(Second);
portal.open(Third);
```

### `toggle()`: one at a time

Dismisses the open portals and shows the new one once they are gone. If one of them refuses through `beforeDismiss`, the new one is not shown.

```tsx
portal.toggle(First);
portal.toggle(Second);
portal.toggle(Third);
```

An open portal whose `beforeDismiss` says no stays, and `toggle()` does not show the new one: its `result` is rejected.

### Which one

- Use `open()` when several portals have to be visible at once
- Use `toggle()` to swap one content for another
- Several stacked portals can be hard to follow

## 🔗 Working with Component Data

Pass data as props:

```tsx
portal.open((context) => <UserDetails {...context} name="John Doe" />);
```

To call something on content that is already open, give it a handle with `useImperativeHandle`. `componentInstance` holds what the component gives to its `ref`. It is there once React has painted the content, so it is not available on the line after `open()`.

```tsx
import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { useHubPortal, type HubPortalContext, type HubPortalRef } from 'react-hub-ui-portal';

interface UserHandle {
	updateUser(role: string): void;
}

const UserDetails = forwardRef<UserHandle, HubPortalContext>(function UserDetails(_, ref) {
	const [role, setRole] = useState('User');
	useImperativeHandle(ref, () => ({ updateUser: setRole }), []);

	return <div className="portal-body">{role}</div>;
});

export function Parent() {
	const portal = useHubPortal();
	const opened = useRef<HubPortalRef<UserHandle> | null>(null);

	return (
		<>
			<button onClick={() => (opened.current = portal.open(UserDetails))}>Show user details</button>
			<button onClick={() => opened.current?.componentInstance?.updateUser('Admin')}>Promote user</button>
		</>
	);
}
```

### Types

The first type parameter is the handle of the content and the second one the value the portal closes with.

```tsx
const opened = portal.open<UserHandle, 'saved' | 'discarded'>(UserDetails);

opened.result.then((outcome) => {
	// 'saved' | 'discarded'
});
```

Both default to `any`.

## ⚙️ Configuration Options

Options of `open()` and `toggle()` (`HubPortalOptions`):

```tsx
portal.open(Content, {
	animation: true,
	container: 'body',
	keyboard: true,
	scrollable: true,
	windowClass: 'custom-portal',
	portalDialogClass: 'custom-dialog',
	portalContentClass: 'custom-content',
	headerSelector: '.portal-header',
	footerSelector: '.portal-footer',
	dismissSelector: '[data-dismiss="portal"]',
	closeSelector: '[data-close="portal"]',
	beforeDismiss: () => true,
	ariaLabelledBy: 'title-id',
	ariaDescribedBy: 'desc-id'
});
```

## 🪄 Portal Reference

`open()` and `toggle()` return a `HubPortalRef`. Each subscription returns an object with `unsubscribe()`.

```tsx
const opened = portal.open(Content);

opened.close('result');
opened.dismiss('reason');
opened.update({ ariaLabelledBy: 'new-title-id', portalContentClass: 'updated-content' });

opened.result.then(
	(result) => console.log('Closed with:', result),
	(reason) => console.log('Dismissed with:', reason)
);

const subscription = opened.closed.subscribe((result) => console.log(result));
opened.dismissed.subscribe((reason) => console.log(reason));
opened.hidden.subscribe(() => console.log('hidden'));
opened.shown.subscribe(() => console.log('shown'));
subscription.unsubscribe();
```

## 🌐 Global Configuration

`HubPortalConfigProvider` sets defaults for the portals opened under it. `useHubPortalConfig()` gives the object that applies where you are; without a provider it is the one of the application.

```tsx
import { HubPortalConfigProvider } from 'react-hub-ui-portal';

<HubPortalConfigProvider keyboard={false} scrollable>
	<App />
</HubPortalConfigProvider>;
```

## 🧱 Portal Stack Management

Methods to handle several portals:

```tsx
if (portal.hasOpenPortals()) {
	portal.dismissAll('reason');
}

portal.toggle(NewContent);

const subscription = portal.activeInstances.subscribe((portals) => console.log(portals.length));
```

## 🪄 API Reference

### `useHubPortal()` and `createHubPortal()`

| Member            | Signature                                                              | Description                                            |
| ----------------- | ---------------------------------------------------------------------- | ------------------------------------------------------ |
| `open`            | `<C, R>(content: HubPortalContent<C>, options?) => HubPortalRef<C, R>` | Opens a portal with a component, a node or a string.   |
| `toggle`          | `<C, R>(content: HubPortalContent<C>, options?) => HubPortalRef<C, R>` | Replaces the open portals with this one.               |
| `activeInstances` | `HubStream<HubPortalRef[]>`                                            | Gives the open portals every time one opens or leaves. |
| `dismissAll`      | `(reason?: any) => void`                                               | Dismisses every open portal with this reason.          |
| `hasOpenPortals`  | `() => boolean`                                                        | Whether any portal is open.                            |

### `HubActivePortal`

The `activePortal` prop of the content, also given by `useHubActivePortal()`.

| Member    | Signature                                      | Description                                             |
| --------- | ---------------------------------------------- | ------------------------------------------------------- |
| `update`  | `(options: HubPortalUpdatableOptions) => void` | Updates options of the open portal.                     |
| `close`   | `(result?: any) => void`                       | Closes the portal and resolves `HubPortalRef.result`.   |
| `dismiss` | `(reason?: any) => void`                       | Dismisses the portal and rejects `HubPortalRef.result`. |

### `HubPortalRef<C = any, R = any>`

`C` is what the content gives to its `ref` and `R` the value the portal closes with.

| Member              | Type                                           | Description                                        |
| ------------------- | ---------------------------------------------- | -------------------------------------------------- |
| `result`            | `Promise<R>`                                   | Resolves on close, rejects on dismiss.             |
| `componentInstance` | `C \| void`                                    | The `ref` of the content component, once painted.  |
| `closed`            | `HubStream<R>`                                 | Gives the value passed to `close()`.               |
| `dismissed`         | `HubStream<any>`                               | Gives the reason passed to `dismiss()`.            |
| `shown`             | `HubStream<void>`                              | The window has finished appearing.                 |
| `hidden`            | `HubStream<void>`                              | The window has finished closing and left the page. |
| `close`             | `(result?: R) => void`                         | Closes the portal with an optional result.         |
| `dismiss`           | `(reason?: any) => void`                       | Dismisses the portal with an optional reason.      |
| `update`            | `(options: HubPortalUpdatableOptions) => void` | Updates options of the open portal.                |

### Interfaces and types

- **`HubPortalOptions`**: options of `open()` and `toggle()` (see [Configuration Options](#️-configuration-options)).
- **`HubPortalUpdatableOptions`**: what can change on an open portal: `ariaLabelledBy`, `ariaDescribedBy`, `windowClass`, `portalDialogClass`, `portalContentClass`.
- **`HubPortalContent`** and **`HubPortalContext`**: what a portal can show and what that content receives.

### Other exports

- **`useHubPortalConfig`**, **`createHubPortalConfig`** and **`HubPortalConfigProvider`**: default options, kept in a `HubPortalConfig`.
- **`useHubPortalStack`** and **`createHubPortalStack`**: the low-level stack (`HubPortalStack`) that `HubPortal` uses. It does not add the defaults.
- **`PortalDismissReasons`**: built-in reasons. The library gives `ESC` when `Escape` dismisses a window. `BACKDROP_CLICK` is there for those who draw their own backdrop, since this library draws none.

## 🧩 Styling

`react-hub-ui-portal` is headless: it has no themed design and no CSS custom properties. The only built-in rules are the ones `scrollable` needs, which pin the content box and let the body scroll inside it. You control the look through your content components and these three options:

```tsx
portal.open(Content, {
	windowClass: 'app-portal',
	portalDialogClass: 'app-portal__dialog',
	portalContentClass: 'app-portal__content'
});
```

```css
.app-portal__dialog {
	max-width: 480px;
	margin: 2rem auto;
}

.app-portal__content {
	background: #fff;
	border-radius: 0.5rem;
	box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
}
```

While a portal is open the library marks `<body>` with `hub-portal-open`, so you can lock the page behind the window. The unprefixed `portal-open` is also written for now.

```css
body.hub-portal-open {
	overflow: hidden;
}
```

## ♿ Accessibility

- ARIA attributes (`ariaLabelledBy`, `ariaDescribedBy`)
- `Escape` dismisses the portal (`keyboard` option)
- Focus moves into the window, stays there and goes back when it closes
- Everything outside the window is hidden from screen readers

## 🖥️ Server-Side Rendering

**Not verified.** A portal only exists after a gesture. `open()` uses `document`, so do not call it while rendering on the server.

## 📊 Changelog

Every change is written in [CHANGELOG.md](./CHANGELOG.md), following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Breaking changes are explained in [BREAKING_CHANGES.md](./BREAKING_CHANGES.md).

## 🤝 Contribution

The repository holds every Hub UI package.

```bash
git clone https://github.com/hub-env/hub-ui.git
cd hub-ui
npm install
```

Follow [Conventional Commits](https://www.conventionalcommits.org/), add tests for new behaviour and update the documentation. When you open an issue, say which version of React and which browser you use.

## ☕ Support the Project

If this project helps you, you can buy me a coffee:

[!["Buy Me A Coffee"](https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png)](https://www.buymeacoffee.com/carlosmorcillo)

## 💼 Commercial support

These libraries are maintained by [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), a freelance frontend architect. If your team needs more than an issue thread can solve, that is my day job: architecture audits, design systems, migrations and mentoring. Projects that also need design and a full team go through [Frog Hub](https://froghub.es), my development studio.

Have a look at [the services](https://www.carlosmorcillo.com/en/services/) or [tell me about your project](https://www.carlosmorcillo.com/en/contact/).

## 📄 License

This project is licensed under the MIT License. See [LICENSE](LICENSE).

---

Made with ❤️ by [Carlos Morcillo Fernández](https://www.carlosmorcillo.com)
