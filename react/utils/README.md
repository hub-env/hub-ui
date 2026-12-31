# react-hub-ui-utils

[![NPM Version](https://img.shields.io/npm/v/react-hub-ui-utils.svg)](https://www.npmjs.com/package/react-hub-ui-utils)
[![React](https://img.shields.io/badge/React-18%2B-61dafb.svg)](https://react.dev)
[![License](https://img.shields.io/npm/l/react-hub-ui-utils.svg)](LICENSE)

> Common utilities library for React, fundamental support for the Hub UI ecosystem.

[Español](./README.es.md) | **English**

## 📝 Description

`react-hub-ui-utils` is the base library of the Hub UI packages for React. It holds helper functions, type guards, hooks, an overlay and popup system, focus-trap and accessibility helpers, scrollbar compensation, a transition engine and a small internationalization (i18n) system. It has no visual components: the other `react-hub-ui` libraries use it for their shared low-level behaviour. It is tree-shakable, so your bundle only gets what you import.

## 📑 Table of Contents

- [Description](#-description)
- [Documentation and Live Examples](#-documentation-and-live-examples)
- [Library Family `react-hub-ui`](#-library-family-react-hub-ui)
- [Inspiration](#-inspiration)
- [Features](#-features)
- [Installation](#-installation)
- [Quick Start](#-quick-start)
- [Internationalization (i18n)](#-internationalization-i18n)
- [Utilities API](#-utilities-api)
- [Support Components](#-support-components)
- [Compatibility](#-compatibility)
- [Development](#-development)
- [Testing](#-testing)
- [Changelog](#-changelog)
- [Issues and Support](#-issues-and-support)
- [Support the Project](#-support-the-project)
- [Contributions](#-contributions)
- [License](#-license)

## 📚 Documentation and Live Examples

This package is part of [Hub UI](https://hubui.dev/en/).

- Docs: https://hubui.dev/en/utils/overview/?framework=react
- Live examples: https://hubui.dev/en/utils/examples/?framework=react
- Hub UI: https://hubui.dev/en/

## 🧩 Library Family `react-hub-ui`

This library is part of the **react-hub-ui** family:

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
- [**react-hub-ui-utils**](https://www.npmjs.com/package/react-hub-ui-utils) ← You are here

## 💡 Inspiration

The Hub UI libraries needed the same support functions, written once. The design takes ideas from the internal utilities of libraries like Angular Bootstrap and Material Design.

## ✨ Features

### 🔧 Focus Management and Accessibility

Focus handling, focus trapping and keyboard navigation.

```tsx
import { useEffect, useRef, type ReactNode } from 'react';
import { getFocusableBoundaryElements, hubFocusTrap } from 'react-hub-ui-utils';

export function Dialog({ children }: { children: ReactNode }) {
	const ref = useRef<HTMLDivElement>(null);

	useEffect(() => {
		// First and last focusable elements of the container
		const [first] = getFocusableBoundaryElements(ref.current!);
		first?.focus();

		// The function it returns removes the trap
		return hubFocusTrap(ref.current!);
	}, []);

	return (
		<div ref={ref} role="dialog">
			{children}
		</div>
	);
}
```

The trap does nothing until something inside the element has the focus.

### 🪟 Overlay

Overlays and floating panels with flexible positioning. `useHubOverlay()` gives you the same `create()` and `position()` in any component; `createHubOverlay()` does it outside React.

```tsx
import { useRef } from 'react';
import { useHubOverlay } from 'react-hub-ui-utils';

export function Example() {
	const overlay = useHubOverlay();
	const button = useRef<HTMLButtonElement>(null);

	const open = () => {
		const overlayRef = overlay.create({
			hasBackdrop: true,
			backdropClass: 'custom-backdrop',
			positionStrategy: overlay
				.position()
				.flexibleConnectedTo(button.current!)
				.withPositions([{ originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' }])
		});

		// Paints the content and returns the container element
		overlayRef.attach(<div className="my-panel">Panel</div>);
		overlayRef.onBackdropClick(() => overlayRef.dispose());
	};

	return (
		<button ref={button} type="button" onClick={open}>
			Open
		</button>
	);
}
```

Import the stylesheet once. It has the styles of the overlay and of the tooltip:

```ts
import 'react-hub-ui-utils/styles.css';
```

In a Sass application you can load only this part, with `@use 'react-hub-ui-utils/styles/overlay';`.

**Stacking (z-index).** `OverlayRef` reads its z-index from design-system tokens: `var(--hub-overlay-zindex, 1000)` for the container and `var(--hub-overlay-backdrop-zindex, 999)` for the backdrop. To re-stack an overlay, such as a dropdown above a modal, override the variable in CSS. For a single instance, pass the layer:

```ts
overlay.create({ zIndex: 1100 }); // number | string, takes precedence over the token
```

### 🎯 Popup Service

`PopupService<Props>` opens and closes one window component at a time and runs the transition of its `show` class. The window receives the content as `children` and must pass its `ref` to its root element.

```tsx
import { forwardRef, type ReactNode, type Ref } from 'react';
import { PopupService } from 'react-hub-ui-utils';

const PopupWindow = forwardRef<HTMLElement, { children?: ReactNode }>(({ children }, ref) => (
	<div ref={ref as Ref<HTMLDivElement>} className="my-popup">
		{children}
	</div>
));

const popup = new PopupService(PopupWindow);

const { windowRef, transition$ } = popup.open('Saved', undefined, true);
transition$.subscribe(() => console.log('Open', windowRef.element));

popup.close(true);
```

### 📜 Scrollbar Management

Hides the page scrollbar and fills its gap, so nothing jumps sideways.

```tsx
import { useHubScrollBar } from 'react-hub-ui-utils';

export function OpenButton() {
	const scrollBar = useHubScrollBar();

	const openModal = () => {
		const revert = scrollBar.hide();
		// Call revert() when the modal closes
	};

	return (
		<button type="button" onClick={openModal}>
			Open
		</button>
	);
}
```

Outside a component, use `createHubScrollBar()`.

### ⚡ Transition System

Waits for a CSS transition to end, so what fades out can be removed afterwards.

```ts
import { hubRunTransition } from 'react-hub-ui-utils';

hubRunTransition(
	element,
	(element, animation, context) => {
		element.classList.add('transitioning');

		// Runs when the transition ends
		return () => element.classList.remove('transitioning');
	},
	{ animation: true, runningTransition: 'continue', context: { customData: 'value' } }
).subscribe(() => console.log('Transition completed'));
```

### 🌐 Internationalization (i18n)

A small translation system based on context. Give your dictionaries to `HubTranslationProvider` and translate keys with `useHubTranslation()`.

```tsx
import { HubTranslationProvider, useHubTranslation } from 'react-hub-ui-utils';

function Greeting() {
	const { translate } = useHubTranslation();

	return <p>{translate('greeting', { name: 'Carlos' })}</p>;
}

export function App() {
	return (
		<HubTranslationProvider
			language="en"
			fallbackLanguage="en"
			dictionaries={{
				en: { greeting: 'Hello {{name}}!' },
				es: { greeting: '¡Hola, {{name}}!' }
			}}
		>
			<Greeting />
		</HubTranslationProvider>
	);
}
```

See [Internationalization (i18n)](#-internationalization-i18n) for the full API.

### 🧰 Value Helpers and Hooks

Helpers to read, check and transform values while rendering.

```tsx
import { hubGet, hubIsString, ucfirst, useHubUnwrapAsync } from 'react-hub-ui-utils';

export function Profile({ user, title, source }: { user: unknown; title: string; source: Promise<string> }) {
	const value = useHubUnwrapAsync(source);

	return (
		<>
			<p>{hubGet(user, 'address.city', 'Unknown')}</p>
			<h1>{ucfirst(title)}</h1>
			{hubIsString(value) && <span>{value}</span>}
		</>
	);
}
```

- **`hubGet(value, path, defaultValue)`**: safe nested property access with a default value
- **`hubIsString(value)`**: whether the value is a string
- **`hubIsObject(value)`**: whether `typeof` says it is an object (arrays and `null` count)
- **`hubIsObservable(value)`**: whether it is an Observable of rxjs or a stream of these packages
- **`ucfirst(value)`**: uppercases the first letter
- **`useHubUnwrapAsync(source)`**: the last value of a promise or of anything with `subscribe`; a plain value is returned as it is, and `null` until the first one arrives

### 🛠️ General Utility Functions

```ts
import {
	toInteger,
	toString,
	getValueInRange,
	isString,
	isNumber,
	isInteger,
	isDefined,
	isPromise,
	padNumber,
	regExpEscape,
	closest,
	reflow,
	removeAccents,
	getActiveElement
} from 'react-hub-ui-utils';

// Safe conversions
const numValue = toInteger('42'); // 42
const strValue = toString(null); // ''

// Type validations
if (isString(value)) {
	/* ... */
}
if (isPromise(result)) {
	/* ... */
}

// DOM
const parent = closest(element, '.container');
reflow(element); // Force browser reflow

// Strings
const clean = removeAccents('niño'); // "nino"
const escaped = regExpEscape('hello?'); // "hello\\?"

// Focus
const activeEl = getActiveElement(); // Includes shadow DOM
```

### 🎯 Full TypeScript Support

Strict typing with defined interfaces and types.

```ts
// Transition types
type TransitionStartFn<T> = (element: HTMLElement, animation: boolean, context: T) => TransitionEndFn | void;

interface TransitionOptions<T> {
	animation: boolean;
	runningTransition: 'continue' | 'stop';
	context?: T;
}

// Scrollbar reverter type
type ScrollbarReverter = () => void;
```

### ⚡ Tree-shaking

Import only what you need.

```ts
import { toInteger, isString, createHubScrollBar, hubRunTransition, hubGet } from 'react-hub-ui-utils';
```

### 🏷️ Tooltip

`useHubTooltip` adds a themeable tooltip to any element. The label is appended to `<body>`, so no container clips it, and it shows on hover and focus.

```tsx
import { useHubTooltip } from 'react-hub-ui-utils';

export function SaveButton() {
	const tooltip = useHubTooltip('Save changes', { placement: 'top' });

	return (
		<button type="button" {...tooltip}>
			Save
		</button>
	);
}
```

Import the stylesheet once in your app:

```ts
import 'react-hub-ui-utils/styles.css';
```

With Sass, `@use 'react-hub-ui-utils/styles/tooltip';` loads only the tooltip.

Arguments: the text, and the options `placement` (`top` | `bottom` | `left` | `right`, default `top`), `delay` (fade ms, default `150`), `showDelay` (ms a hover has to last before it opens, default `0`; keyboard focus opens it at once) and `offset` (px, default `8`). To join the returned `ref` with other props, use `hubMergeProps`.

**The placement is a preference.** A tooltip that would open off the window opens on the opposite side, at all four edges. One centred on an element near the side edge is slid back inside instead of flipped. It only moves when it has no room, and the fit is repeated while the label is open, on resize and on scroll. Under RTL the flip follows the text direction, and `placement: 'left'` still means the left edge of the element. The class of the bubble (`hub-tooltip--top`, `--bottom`, `--left`, `--right`) names the side it ended up on.

Show the label **only while the element is truncated** with `useHubOverflowTooltip`. It follows the truncation as it changes and gets its tooltip from `HUB_TOOLTIP_ADAPTER`:

```tsx
const tooltip = useHubOverflowTooltip(item.label);

return (
	<span className="label" {...tooltip}>
		{item.label}
	</span>
);
```

The element that is hovered and the one that is measured can differ. When a child box clips the text, point `measure` at it with a CSS selector, resolved inside the element:

```tsx
const tooltip = useHubOverflowTooltip(item.label, { measure: '.chip__title' });

return (
	<div className="chip" {...tooltip}>
		<span className="chip__icon" />
		<span className="chip__title">{item.label}</span>
	</div>
);
```

Without `measure`, or when it matches nothing, the element measures itself.

Theme it from any scope with `--hub-tooltip-*` variables:

```css
.my-scope {
	--hub-tooltip-bg: var(--hub-sys-color-primary);
	--hub-tooltip-color: #fff;
	--hub-tooltip-border-radius: 999px;
	--hub-tooltip-opacity: 1;
}
```

Available tokens: `--hub-tooltip-bg`, `--hub-tooltip-color`, `--hub-tooltip-opacity`, `--hub-tooltip-padding-x`, `--hub-tooltip-padding-y`, `--hub-tooltip-border-radius`, `--hub-tooltip-font-size`, `--hub-tooltip-font-weight`, `--hub-tooltip-line-height`, `--hub-tooltip-max-width`, `--hub-tooltip-zindex`, `--hub-tooltip-transition-duration`, `--hub-tooltip-shadow`, `--hub-tooltip-font-family`, `--hub-tooltip-white-space`, `--hub-tooltip-text-align`.

Set `--hub-tooltip-white-space` and `--hub-tooltip-text-align` on the element that has the tooltip: the bubble lives on `<body>`, outside your component styles.

#### Tooltip adapter for other libraries (`hubTooltipAdapter`)

The same tooltip is exposed as an adapter, so other libraries can offer it without depending on this package:

```tsx
import { hubTooltipAdapter } from 'react-hub-ui-utils';
import { HubBadgeTooltipProvider } from 'react-hub-ui-badges';
import { HubBreadcrumbTooltipProvider } from 'react-hub-ui-breadcrumbs';

<HubBadgeTooltipProvider adapter={hubTooltipAdapter}>
	<HubBreadcrumbTooltipProvider adapter={hubTooltipAdapter}>
		<App />
	</HubBreadcrumbTooltipProvider>
</HubBadgeTooltipProvider>;
```

Inside this package, `useHubOverflowTooltip` reads `HUB_TOOLTIP_ADAPTER`, which is `hubTooltipAdapter` by default. Replace it for the whole app or for a subtree with `HubTooltipProvider`:

```tsx
import { HubTooltipProvider, type HubTooltipAdapter } from 'react-hub-ui-utils';

const myTooltip: HubTooltipAdapter = {
	attach(host, text, options) {
		/* … returns a HubTooltipHandle with update(text) and destroy() */
		return { update: () => {}, destroy: () => {} };
	}
};

<HubTooltipProvider adapter={myTooltip}>
	<App />
</HubTooltipProvider>;
```

Also available: the `HubTooltipController` engine, `hubTooltipTextOf(element)` and the types `HubTooltipAdapter`, `HubTooltipHandle`, `HubTooltipOptions` and `HubTooltipPlacement`.

### 🔢 Grid Primitives

The arithmetic of a sheet of cells, with no DOM and no framework: where the cursor goes at an edge, what rectangle two corners describe, which cell a merged block covers, and which rows and columns are worth drawing. `react-hub-ui-spreadsheet` is built on them.

```ts
import {
	resolveGridIntent,
	moveGridFocus,
	gridRangeBetween,
	buildSpanMap,
	anchorOf,
	gridWindow,
	growWindowToSpans
} from 'react-hub-ui-utils';

// A key read as an intent. In a React handler, pass event.nativeEvent.
const intent = resolveGridIntent(event.nativeEvent, { pageSize: 20 });

// The cursor at the end of a row
const next = moveGridFocus(cursor, { row: 0, col: 1 }, bounds, { horizontal: 'continuous' });

// A selection kept as two corners
const range = gridRangeBetween(anchor, cursor);

// Merged blocks: the cursor lands on the block and never inside it
const spans = buildSpanMap([{ row: 4, col: 0, rowSpan: 3, colSpan: 2 }]);
const landing = anchorOf(spans, cursor);

// Only what the viewport covers, widened until every block it touches is drawn whole
const visible = growWindowToSpans(
	gridWindow({ offset: scrollTop, viewport: height, sizes: 32, count: rows.length, pinned: 1 }),
	blocks,
	'row',
	32,
	{ count: rows.length, pinned: 1 }
);
```

Also exported: `resolveGridEdge`, `isWithinGridRange`, `gridRangeCells`, `gridRangeSize`, `clampGridRange`, `spanAt`, `isCovered`, `coversRange`, `gridCellTabIndex`, and the types `HubGridCoords`, `HubGridBounds`, `HubGridRange`, `HubGridSpan`, `HubGridSpanMap`, `HubGridWrap`, `HubGridEdge`, `HubGridIntent`, `HubGridWindow` and `HubGridTrackSizes`.

For a selection of several rectangles: `isWithinGridSelection`, `addGridRange`, `gridSelectionCells`, `gridSelectionSize`, `gridSelectionBounds`, `clampGridSelection` and `gridSelectionTable`. The last one tells whether a disjoint selection can be copied: it can when the rectangles line up, and it returns `null` when there is no table to write.

## 🚀 Installation

```bash
npm install react-hub-ui-utils
# or
yarn add react-hub-ui-utils
```

`react` and `react-dom` 18 or later are required. `ng-hub-ui-ds` is optional.

## 📖 Quick Start

```tsx
import { useEffect, useRef } from 'react';
import { getFocusableBoundaryElements, hubGet, toInteger, ucfirst, useHubScrollBar } from 'react-hub-ui-utils';

export function Example({ user }: { user: { name?: string } }) {
	const container = useRef<HTMLDivElement>(null);
	const scrollBar = useHubScrollBar();

	useEffect(() => {
		const [first, last] = getFocusableBoundaryElements(container.current!);
		const value = toInteger('42');
	}, []);

	const openOverlay = () => {
		const revert = scrollBar.hide();
		// Call revert() when the overlay closes
	};

	return (
		<div ref={container}>
			<h1>{ucfirst('welcome')}</h1>
			<p>{hubGet(user, 'name', 'Anonymous')}</p>
			<button type="button" onClick={openOverlay}>
				Open
			</button>
		</div>
	);
}
```

## Glass

Under the glass layer of `ng-hub-ui-ds` (an ancestor with `data-hub-glass` or `data-theme="glass"`), the overlay container reads the opacity, sheen, blur and rim of the layer. Without it, the container keeps its opaque background. A panel that dresses itself as glass, such as the dropdown panel of `react-hub-ui-buttons`, is not doubled: the container drops its own background, blur and shadow.

`HubGlassLightProvider` makes the sheen of every `.hub-glass-surface` follow the pointer. It writes `--hub-glass-light-x` and `--hub-glass-light-y` in pixels on every glass surface under the pointer and removes them when the pointer leaves. Brightness, size and colour stay in CSS (`--hub-sys-glass-light-*`). It does nothing on the server or for readers who prefer reduced motion.

```tsx
import { HubGlassLightProvider } from 'react-hub-ui-utils';

<HubGlassLightProvider>
	<App />
</HubGlassLightProvider>;
```

## 🌐 Internationalization (i18n)

Register your dictionaries with a provider and resolve keys in your components. When the active labels change, the components that use `useHubTranslation()` render again.

### `HubTranslationProvider`

| Prop               | Type                                  | Default | Description                                                             |
| ------------------ | ------------------------------------- | ------- | ----------------------------------------------------------------------- |
| `dictionaries`     | `Record<string, Record<string, any>>` |         | Labels by language                                                      |
| `language`         | `string`                              |         | Language in use; the fallback language when left out                    |
| `fallbackLanguage` | `string`                              | `'en'`  | Language that fills what the one in use lacks                           |
| `store`            | `HubTranslationStore`                 |         | A store made with `createHubTranslation()`; the other props are ignored |

The configuration is also exposed through the `HUB_TRANSLATION_CONFIG` context.

### `HubTranslationAdapterProvider`

Use it when your application already owns the translations, for example with i18next or another store. `source` is something with `subscribe` that emits complete dictionaries, the same with a `namespace` and `overrides`, or a function that creates either. It is read once, and every Hub UI library receives the language changes.

```tsx
import i18next from 'i18next';
import { HubTranslationAdapterProvider, type HubTranslationSource } from 'react-hub-ui-utils';

const source: HubTranslationSource = {
	subscribe(next) {
		const emit = () => next(i18next.getResourceBundle(i18next.language, 'translation'));
		emit();
		i18next.on('languageChanged', emit);

		return { unsubscribe: () => i18next.off('languageChanged', emit) };
	}
};

<HubTranslationAdapterProvider source={source}>
	<App />
</HubTranslationAdapterProvider>;
```

The adapter types are exported: `HubTranslationSource`, `HubTranslationOverrides`, `HubTranslationAdapterConfig`, `HubTranslationAdapterFactory`, and the `HUB_TRANSLATION_SOURCE` context.

### `HUB_TRANSLATION_PREFIX`

A context that scopes the lookups of a library to a `HUBUI.<LIBRARY>.*` namespace. `translate` looks for the prefixed key first and then for the bare key, so a flat dictionary keeps working.

```tsx
<HUB_TRANSLATION_PREFIX.Provider value="HUBUI.TABLE">{children}</HUB_TRANSLATION_PREFIX.Provider>
```

### `useHubTranslation()`

```ts
const {
	defaultTranslations, // dictionaries as configured
	translations, // labels in use
	translationObserver, // emits when the labels change
	initialize, // back to the labels of the configured language
	getTranslation, // (key) reads a label, with dot paths
	setTranslations, // (translations) replaces the labels over the fallback ones
	translate // (key, params?) translates and fills the placeholders
} = useHubTranslation();
```

```ts
translate('greeting');
translate('greeting', { name: 'Carlos' });
translate('greeting', "{name: 'Carlos'}"); // params written as text
```

Placeholders use the `{{name}}` syntax. A key with no translation gives an empty string. `hubTranslate(labels, key, params, prefix)` does the same with the labels you pass it, and `createHubTranslation(config)` creates a store to change the labels from outside React.

### Supporting utilities

- `getValue(target, key)`: reads a nested value by a dot-notation key
- `interpolateString(expr, params)`: replaces `{{token}}` placeholders in a string
- `equals(o1, o2)`: deep equality check

## 📊 Utilities API

### Conversion Functions

- `toInteger(value: any): number`: converts to integer
- `toString(value: any): string`: converts to string, handling null and undefined
- `getValueInRange(value: number, max: number, min?: number): number`: limits a value to a range
- `padNumber(value: number): string`: adds a leading zero to numbers

### Validation Functions

- `isString(value): value is string`
- `isNumber(value): value is number`
- `isInteger(value): value is number`
- `isDefined(value): boolean`: not null nor undefined
- `isPromise<T>(v): v is Promise<T>`

### String Functions

- `regExpEscape(text)`: escapes special characters for a RegExp
- `removeAccents(str)`: removes accents
- `interpolateString(expr?, params?, templateMatcher?)`: replaces `{{ token }}` placeholders
- `generateUniqueId(length)`: random alphanumeric id, for a DOM node that needs one

### Object Functions

- `equals(o1, o2)`: deep equality
- `getValue(target, key)`: reads a nested value by a dot-notation key
- `isObject(item)`: whether the value is a non-array object
- `mergeDeep(target, source)`: recursive merge

### Hooks

- `useHubDebouncedValue(value, delay?)`: the value once it has stopped changing
- `useHubControlled(controlled, initial, onChange)`: a value that the caller may control or leave to the component
- `useHubEvent(handler)`: a function that never changes and calls the last handler
- `useHubHandle(ref, handle)`: gives a `ref` one object that lasts as long as the component, with methods that act on its last render
- `useHubId(prefix?)`: an id that is the same on server and browser and can be used in a CSS selector
- `useHubLayoutEffect`: `useLayoutEffect` in the browser, nothing on the server
- `useHubUnwrapAsync(source)`: the last value of a promise or subscribable

### Rendering Helpers

- `hubClassNames(...names)`: joins class names, or `undefined` when none applies
- `hubMergeRefs(...refs)` / `hubMergeProps(...sets)`: join the refs or the props of several hooks for one element
- `HubHost`: renders a root element with a custom tag name (`as`), such as `hub-badge`
- `HubLinkProvider` / `useHubLink()`: make in-app links navigate with your router
- `HubOutletProvider` / `useHubOutlet()` / `hubOutlet()`: where what is opened from code (dialogs, toasts, menus) is painted, so it can read your contexts
- `HubOutletScope` / `useHubOutletScope()`: for a component that lets an adapter draw its controls. Hand the outlet to the adapter and what it paints reads the contexts of the component
- `HubEmitter`, `hubStreamOf`, `isHubSubscribable` and the types `HubStream`, `HubSubscribable`, `HubSubscription`

### DOM Functions

- `closest(element, selector?): HTMLElement | null`
- `reflow(element): DOMRect | null`: forces a browser reflow
- `getActiveElement(root?): Element | null`: includes Shadow DOM

### Accent Resolution

- `resolveHubAccent(value): string | null`: a bareword becomes `var(--hub-sys-color-<name>, <name>)`, a literal `#hex` / `rgb()` / `oklch()` / `var()` passes through, and an empty value gives `null`

### Colour Functions

- `parseColor(value): HubRgb | null`: parses hex (3/4/6/8), `rgb()`, `hsl()`, `oklch()`, `oklab()`, the 148 CSS named colours and `transparent`, in modern and legacy syntax. No DOM, so it runs on the server. It returns `null` for what it cannot resolve, `var()` and `currentColor` included
- `toRgb(color): HubRgb | null`
- `toHex(color): string | null`: `#rrggbb`, or `#rrggbbaa` when translucent
- `isValidColor(value): boolean`
- `HUB_NAMED_COLORS`: the 148 CSS named colours

### Contrast Functions

- `relativeLuminance(color): number | null`: WCAG 2 relative luminance, 0 to 1
- `contrastRatio(a, b): number | null`: WCAG 2 contrast ratio, 1 to 21
- `contrastAPCA(text, background): number | null`: APCA lightness contrast, polarity-aware
- `compositeOver(foreground, background): HubColor`: blends translucent over opaque
- `readableOn(background, metric?): string`: black or white, whichever reads better. The default `'lightness'` is the same decision `--hub-sys-color-*-on` makes in CSS; `'apca'` and `'wcag'` are also available
- `HUB_INK_LIGHTNESS_THRESHOLD`: the OKLCh lightness above which a surface takes dark ink

### OKLCh Functions

- `rgbToOklch(color)` / `oklchToRgb(color)`: conversions in the space the design system mixes in
- `maxSrgbChroma(l, h)`: highest in-gamut chroma for a hue at a lightness. At L 0.578 blue reaches 0.232 and amber only 0.119, so a palette cannot give every hue the same chroma
- `isInSrgbGamut(color)`: whether the colour survives the trip to sRGB
- `clampToSrgbGamut(color)`: reduces chroma until it fits, keeping lightness and hue

### Palette Derivation

One brand colour, the whole palette.

- `harmoniseSemantics(primary, options?): HubSemanticPalette | null`: rotates `success`, `warning`, `danger` and `info` towards the brand hue and returns hex values. Lightness stays where the anchor had it, unless the new hue would read worse with its ink; then it moves away from the ink by the smallest amount that gives the ratio back. Chroma is reduced only when the new hue cannot hold it inside sRGB
- `tintNeutrals(primary, options?): HubNeutralRamp | null`: leans the grey ramp (`100` … `900`) the same way, keeping the lightness of each step
- `HUB_MAX_HUE_SHIFT` (15): how far a role may rotate, in degrees. Success and danger sit 135.8° apart in OKLCh and a viewer with deuteranopia separates them by hue alone. A brand hue between the two pulls both inwards, so the gap closes by up to twice the limit; at 22.9° it would reach the 90° floor, and 15° leaves the worst case at 105.8°
- `HUB_MAX_NEUTRAL_CHROMA` (0.015): the most chroma a tinted neutral may carry. In the ramp of the design system `gray-600` measures 0.0165 and `gray-500` 0.0145
- `HUB_SEMANTIC_ANCHORS` / `HUB_NEUTRAL_ANCHORS`: the untinted starting points
- Types: `HubSemanticRole`, `HubSemanticPalette`, `HubNeutralStep`, `HubNeutralRamp`, `HubHarmoniseOptions`, `HubTintNeutralsOptions`

```ts
import { harmoniseSemantics, tintNeutrals } from 'react-hub-ui-utils';

harmoniseSemantics('#6f42c1');
// { success: '#00866b', warning: '#ffbf71', danger: '#d8336b', info: '#4bc5ff' }

tintNeutrals('#6f42c1'); // greys leaning violet, chroma never above 0.015
```

A brand with no hue of its own (a pure grey) leaves both sets untouched.

### Focus Functions

- `getFocusableBoundaryElements(element)`: first and last focusable elements
- `hubFocusTrap(element, refocusOnClick?): () => void`: traps the focus and returns the function that removes the trap
- `FOCUSABLE_ELEMENTS_SELECTOR`: CSS selector for focusable elements

### Drag and Drop

The shared half of native HTML5 drag and drop. Handles, placeholders and previews stay in each library.

- `hubDragDrop` (a `HubDragDrop`) and `useHubDragDrop()`: one coordinator for the page. A drag spans two components and the native `dataTransfer` cannot be read during `dragover`, so the shared coordinator holds what is being dragged and from where. Owners call `register()` / `unregister()`; `begin()`, `setTarget()`, `end()` and the `active` / `target` / `isDragging` values report the drag. `canDrop()`, `refreshSource()`, `requestCommit()` and `resolveTargetAt()` cover drags between owners. It never changes your collections
- `moveItemInArray`, `transferArrayItem`, `copyArrayItem`: array moves
- `clamp`, `computeTargetIndex`, `toAbsoluteIndex`, `containsNode`: index arithmetic for sliced and nested lists
- `resolveDropPosition(...)` with `DropRect` and `DragAxis`: `'before'` or `'after'`, on a vertical, horizontal or grid axis
- `createNativeDragImage(render, context, container?, outlet?)`: paints the drag preview and returns `{ node, destroy }`, or `null`
- `createPointerDragSession(config)`: Pointer Events fallback for touch
- Types: `DropPosition`, `DragPointerMode`, `DragContainerRef`, `ActiveDrag`, `DragTarget`, `DragRegistration`, `DragImageResult`, `PointerDragSession`, `PointerDragSessionConfig`

### Form Field Feedback

- `HUB_FIELD_FEEDBACK`: a context that lets a container decide where the form fields inside it show their validation message: `'bottom'`, under the control, or `'tooltip'`, where the field is ringed in the danger colour and the message opens on hover. `react-hub-ui-forms` honours it
- Type: `HubFieldFeedbackPlacement` (`'bottom' | 'tooltip'`)

### Tooltip Hooks

- `useHubTooltip(text, options?)`: tooltip on hover and focus, flipped away from the window edges. Options: `placement`, `delay`, `showDelay`, `offset`
- `useHubOverflowTooltip(text?, options?)`: tooltip only while the label is truncated. Options: `placement`, `measure`, `showDelay`
- `HubTooltipProvider` and `HUB_TOOLTIP_ADAPTER`: replace the tooltip behind `useHubOverflowTooltip`

### Overlay

```ts
const overlay = useHubOverlay(); // or createHubOverlay()
overlay.create(config?); // OverlayRef
overlay.position(); // OverlayPosition
```

`OverlayRef` members:

| Member                      | Description                                                       |
| --------------------------- | ----------------------------------------------------------------- |
| `attach(content?)`          | Paints React content and returns the container element            |
| `container`                 | Container element, or `null` before `attach` and after `dispose`  |
| `getConfig()`               | The configuration                                                 |
| `detach()`                  | Takes the content out without disposing                           |
| `dispose()`                 | Closes and removes everything                                     |
| `hasAttached()`             | Whether it is open                                                |
| `updatePosition()`          | Places it again                                                   |
| `onBackdropClick(callback)` | Backdrop clicks; the last callback wins                           |
| `onKeydown(callback)`       | Keys while this is the topmost overlay, so Escape closes only one |

`OverlayConfig`: `hasBackdrop` (`false`), `backdropClass`, `positionStrategy`, `width`, `height`, `panelClass`, `zIndex`, `host`, `topLayer` (`false`).

`OverlayPosition`: `flexibleConnectedTo(element | ref)`, `withPositions(positions)`, `withDirection('ltr' | 'rtl' | null)`, `onPositionChange(callback)` and `origin`.

`HUB_DROPDOWN_POSITIONS` is a ready list for a dropdown: below the origin, above when there is no room, in logical terms so it works in both text directions.

```ts
import { HUB_DROPDOWN_POSITIONS } from 'react-hub-ui-utils';

overlay
	.position()
	.flexibleConnectedTo(origin)
	.withPositions([...HUB_DROPDOWN_POSITIONS]);
```

#### Viewport fitting

The arithmetic behind the overlay and the tooltip. It takes plain numbers, touches no DOM and runs on the server.

```ts
import { hubAnchorToViewport, hubToAnchorSide, hubToPhysicalSide, hubViewportOf } from 'react-hub-ui-utils';

const rtl = getComputedStyle(host).direction === 'rtl';

const placed = hubAnchorToViewport({
	anchor: host.getBoundingClientRect(),
	box: { width: panel.offsetWidth, height: panel.offsetHeight },
	viewport: hubViewportOf(panel), // null on the server: nothing flips
	side: hubToAnchorSide('bottom', rtl),
	align: 'start', // logical: mirrors under RTL
	offset: 8,
	margin: 0,
	rtl
});

// placed.x / placed.y are viewport coordinates
panel.dataset['side'] = hubToPhysicalSide(placed.side, rtl);
```

The requested side is kept unless it cannot hold the box and the opposite side has more room. Also exported: `hubFitsInViewport`, `hubClampToViewport` and `hubOppositeSide`.

#### ScrollBar

`createHubScrollBar(document?)` and `useHubScrollBar()` give `hide()`, which returns the function that restores the scrollbar.

#### PopupService

```ts
class PopupService<Props> {
	constructor(window, options?: { container?: HTMLElement; outlet?: HubOutlet });
	open(content?, context?, animation?): { windowRef: { element; setProps(props) }; transition$: HubStream<void> };
	close(animation?): HubStream<void>;
}
```

`content` is a node or a function that receives `context`.

### Transition Utilities

- `hubRunTransition(element, startFn, options)`: runs a transition and returns a `HubStream<void>`
- `hubCompleteTransition(element)`: ends the running transition of an element

## 🎨 Support Components

This library has no visual components. The other Hub UI packages use its utilities:

| Utility       | Description                         | Used by                        |
| ------------- | ----------------------------------- | ------------------------------ |
| Overlay       | Flexible overlay positioning        | buttons, forms, nav, paginable |
| Focus Trap    | Focus management in modals          | modal                          |
| Scrollbar     | Scrollbar compensation              | modal                          |
| Popup Service | Host for popups created from code   | your application               |
| Transitions   | Animations                          | modal, portal                  |
| Value helpers | `hubGet`, `ucfirst`, `hubTranslate` | paginable                      |

## 🤝 Compatibility

- React 18 or later
- Browsers: Chrome 90+, Firefox 88+, Safari 14+, Edge 90+

## 🛠️ Development

The repository holds every Hub UI package:

```bash
git clone https://github.com/hub-env/hub-ui.git
cd hub-ui
npm install
npm run react:build utils
npx vitest run -c react/vitest.config.mjs react/utils
npm run format:check
```

## 🧪 Testing

```ts
import { describe, expect, it } from 'vitest';
import { createHubScrollBar, hubGet, isString, toInteger } from 'react-hub-ui-utils';

describe('react-hub-ui-utils', () => {
	it('converts values safely', () => {
		expect(toInteger('42')).toBe(42);
		expect(toInteger('invalid')).toBe(NaN);
		expect(isString('hello')).toBe(true);
		expect(isString(42)).toBe(false);
	});

	it('restores the scrollbar', () => {
		const revert = createHubScrollBar().hide();

		expect(typeof revert).toBe('function');
		revert();
	});

	it('reads nested properties safely', () => {
		const data = { user: { name: 'John' } };

		expect(hubGet(data, 'user.name')).toBe('John');
		expect(hubGet(data, 'user.age', 0)).toBe(0);
	});
});
```

## 📋 Changelog

See [CHANGELOG.md](./CHANGELOG.md). The major version of the package is the major of React it is written for, so breaking changes ship in a minor version and are explained in [BREAKING_CHANGES.md](./BREAKING_CHANGES.md).

### External translation services

Applications with their own translation library can connect it with `HubTranslationAdapterProvider`, or pass a namespace to `setTranslations()` when the language changes. Libraries such as Paginable read the labels from there; their README files say which namespace each one expects.

## 🐛 Issues and Support

- [Report a bug](https://github.com/hub-env/hub-ui/issues)
- [Request a feature](https://github.com/hub-env/hub-ui/issues/new?template=feature_request.yml)
- [Repository](https://github.com/hub-env/hub-ui)
- **Author**: [Carlos Morcillo](https://www.carlosmorcillo.com)

## ☕ Support the Project

If Hub UI has been useful to you, consider supporting its development:

[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20A%20Coffee-support-yellow.svg?style=flat-square&logo=buy-me-a-coffee)](https://buymeacoffee.com/carlosmorcillo)
[![Sponsor](https://img.shields.io/badge/Sponsor-GitHub-red.svg?style=flat-square&logo=github)](https://github.com/sponsors/carlos-morcillo)

Your support helps to:

- 🚀 Keep the project active
- 🐛 Fix bugs faster
- ✨ Develop new features
- 📚 Improve documentation

## 🤝 Contributions

Contributions are welcome. Please:

1. 🍴 Fork the repository
2. 🌿 Create a branch for your feature (`git checkout -b feature/new-utility`)
3. ✍️ Commit your changes (`git commit -am 'feat: add new utility'`)
4. 📤 Push to the branch (`git push origin feature/new-utility`)
5. 🔄 Open a Pull Request

See the [contribution guidelines](https://github.com/hub-env/hub-ui/blob/main/CONTRIBUTING.md).

## 💼 Commercial support

These libraries are maintained by [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), a freelance frontend architect working with teams that build and maintain React and Angular applications.

If your team depends on Hub-UI and needs more than an issue thread can solve, that is my day job: architecture audits, design systems, framework migrations and team mentoring. For projects that also need design and a full team, I run them through [Frog Hub](https://froghub.es), my development studio.

Have a look at [the services](https://www.carlosmorcillo.com/en/services/) or [tell me about your project](https://www.carlosmorcillo.com/en/contact/).

## 📄 License

MIT © Hub UI contributors

```
MIT License

Copyright (c) 2025 Hub UI Team

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

⭐ **If you like this project, don't forget to give it a star on GitHub!**

[![GitHub stars](https://img.shields.io/github/stars/hub-env/hub-ui.svg?style=social&label=Star)](https://github.com/hub-env/hub-ui)
