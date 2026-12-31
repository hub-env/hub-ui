# react-hub-ui-breadcrumbs

[Español](./README.es.md) | **English**

[![NPM Version](https://img.shields.io/npm/v/react-hub-ui-breadcrumbs.svg)](https://www.npmjs.com/package/react-hub-ui-breadcrumbs)
[![React](https://img.shields.io/badge/React-18%2B-blue.svg)](https://react.dev)
[![License](https://img.shields.io/npm/l/react-hub-ui-breadcrumbs.svg)](LICENSE)

A breadcrumb trail for React, written by hand or built from the matches of your router.

## Documentation and Live Examples

This package is part of [Hub UI](https://hubui.dev/en/?framework=react), a collection of React component libraries.

- Docs: https://hubui.dev/en/breadcrumbs/overview/?framework=react
- Live examples: https://hubui.dev/en/breadcrumbs/examples/?framework=react
- Hub UI: https://hubui.dev/en/?framework=react
- Hub UI on GitHub (issues, roadmap and contributing): https://github.com/hub-env/hub-ui

## Library Family `react-hub-ui`

This library is part of the **Hub UI** ecosystem:

- [react-hub-ui-action-sheet](https://www.npmjs.com/package/react-hub-ui-action-sheet)
- [react-hub-ui-avatar](https://www.npmjs.com/package/react-hub-ui-avatar)
- [react-hub-ui-badges](https://www.npmjs.com/package/react-hub-ui-badges)
- [react-hub-ui-board](https://www.npmjs.com/package/react-hub-ui-board)
- [react-hub-ui-breadcrumbs](https://www.npmjs.com/package/react-hub-ui-breadcrumbs) ← You are here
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

## Table of Contents

- [Description](#description)
- [Features](#features)
- [Installation](#installation)
- [Quick Start](#quick-start)
- [Usage](#usage)
- [API Reference](#api-reference)
- [Styling](#styling)
- [Changelog](#changelog)
- [Contributing](#contributing)
- [Support](#support)
- [License](#license)

## Description

`react-hub-ui-breadcrumbs` draws the trail of levels above the current page. Give it the matches of your router and each route adds its own crumb from `handle.breadcrumb`, or pass the trail yourself with `items`. It depends on no router: the matches of `useMatches()` of React Router fit as they are.

## Features

- Trail built from the matches of your router, or written by hand.
- Labels that are text, a function of the loader data, or a `{key}` pattern.
- Your own content for each crumb with `renderItem`.
- Long labels clipped with a tooltip, on request.
- Long trails folded behind a `…` button that opens them in place.
- Crumbs that leave the application or download a file.
- In-app links through your router with `HubLinkProvider`.
- Keyboard focus ring, CSS variables and a Sass mixin.

## Installation

```bash
npm install react-hub-ui-breadcrumbs
npm install ng-hub-ui-ds # optional
```

## Quick Start

### 1. Declare the crumb of each route

```tsx
const router = createBrowserRouter([
	{
		path: '/',
		Component: Layout,
		handle: { breadcrumb: 'Home' },
		children: [{ path: 'products', Component: Products, handle: { breadcrumb: 'Products' } }]
	}
]);
```

### 2. Give the matches to the trail

```tsx
import { forwardRef } from 'react';
import { Link, Outlet, useMatches } from 'react-router';
import { HubBreadcrumb, HubBreadcrumbsProvider, HubLinkProvider, type HubLinkProps } from 'react-hub-ui-breadcrumbs';
import 'react-hub-ui-breadcrumbs/styles.css';

const RouterLink = forwardRef<HTMLAnchorElement, HubLinkProps>(({ href, ...props }, ref) => (
	<Link {...props} ref={ref} to={href} />
));

export function Layout() {
	return (
		<HubLinkProvider component={RouterLink}>
			<HubBreadcrumbsProvider matches={useMatches()}>
				<HubBreadcrumb />
			</HubBreadcrumbsProvider>
			<Outlet />
		</HubLinkProvider>
	);
}
```

Without `HubLinkProvider` the crumbs are plain `<a>` elements, which load the page again.

## Usage

### A trail written by hand

```tsx
<HubBreadcrumb items={[{ label: 'Home', url: '/' }, { label: 'Products', url: '/products' }, { label: 'Keyboard' }]} />
```

The last crumb is the current page and is never a link.

### Labels from the loader data

A function receives what the loader of the route returned.

```tsx
{
	path: 'users/:id',
	loader: userLoader,
	handle: { breadcrumb: (data: any) => `User: ${data.name}` }
}
```

A `{key}` pattern reads from `resolvedData` inside that data.

```tsx
{
	path: 'product/:id',
	loader: async ({ params }) => ({ resolvedData: await getProduct(params.id) }),
	handle: { breadcrumb: 'Product: {name}' }
}
```

### Your own content

`renderItem` paints each crumb. The route data is in `item.data`, and you can draw your own separator.

```tsx
<HubBreadcrumb
	renderItem={({ $implicit: item, isLast }) => (
		<>
			{item.data?.icon && <i className={item.data.icon} />}
			{isLast ? item.label : <Link to={item.url!}>{item.label}</Link>}
		</>
	)}
/>
```

## API Reference

### `HubBreadcrumb`

The root element is a `hub-breadcrumb` tag with the class `hub-breadcrumb`. It takes any HTML attribute, a `ref`, and these props.

| Prop                  | Type                       | Default                              | Description                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --------------------- | -------------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `variant`             | `string`                   | `undefined`                          | Selects a **semantic accent** for the breadcrumb links and their hover. The built-in values (`primary`, `secondary`, `success`, `danger`, `warning`, `info`, `neutral`, `light`, `dark`) map to the exact design-system tints; **any other string is also accepted** and resolves through `--hub-sys-color-<variant>`. The current (last) item always stays muted. When omitted, links use the standard link colour (no visual change).        |
| `truncateItems`       | `boolean`                  | `false`                              | When `true`, clips each label to `--hub-breadcrumb-max-item-width` (default `12rem`) with an ellipsis and shows the full text as a tooltip when a label overflows. Off by default, so the standard layout and wrapping are unchanged. It covers a `renderItem` too: the component draws the clipping box (`span.hub-breadcrumb__custom`) around the content you paint, since scoped styles cannot reach elements the consuming component owns. |
| `items`               | `BreadcrumbItem[] \| null` | `null`                               | Trail supplied by you, replacing the one derived from the router. The way in for crumbs the route tree cannot express — an ancestor served by another application, or a trail assembled by hand. Left `null`, the component keeps reading `HubBreadcrumbsProvider`.                                                                                                                                                                            |
| `maxItems`            | `number \| undefined`      | `undefined`                          | Length above which the trail collapses behind an indicator. Undefined never collapses, however long the trail grows.                                                                                                                                                                                                                                                                                                                           |
| `itemsBeforeCollapse` | `number`                   | `1`                                  | Crumbs kept at the head of a collapsed trail.                                                                                                                                                                                                                                                                                                                                                                                                  |
| `itemsAfterCollapse`  | `number`                   | `1`                                  | Crumbs kept at the tail of a collapsed trail, the current page included.                                                                                                                                                                                                                                                                                                                                                                       |
| `collapsedAriaLabel`  | `string`                   | `'Show the hidden breadcrumb items'` | Accessible name of the collapsed indicator. It is a prop because it is the one string this component announces, and the library carries no translations of its own.                                                                                                                                                                                                                                                                            |

| Prop               | Type                                                | Default | Description                                                                  |
| ------------------ | --------------------------------------------------- | ------- | ---------------------------------------------------------------------------- |
| `renderItem`       | `(context: BreadcrumbTemplateContext) => ReactNode` |         | Paints each crumb instead of the built-in link or text.                      |
| `onCollapsedClick` | `() => void`                                        |         | Called when the collapsed indicator is activated. The trail opens by itself. |

```tsx
<HubBreadcrumb variant="success" />
<HubBreadcrumb variant="brand" /> {/* reads var(--hub-sys-color-brand) */}
<HubBreadcrumb truncateItems />
<HubBreadcrumb maxItems={4} />
<HubBreadcrumb maxItems={4} itemsBeforeCollapse={2} itemsAfterCollapse={2} />
```

#### Collapsing long trails

Above `maxItems` crumbs the middle folds behind a `…` button. The button takes keyboard focus, announces itself with `collapsedAriaLabel`, opens the trail in place and calls `onCollapsedClick`. Opening removes the button, so focus moves to the first crumb it revealed. A different trail is folded again.

#### Crumbs that leave the application

A crumb with `href` is a plain anchor, not a router link, with `target`, `rel` and `download` passed through. A `_blank` crumb with no `rel` gets `rel="noopener noreferrer"`.

```ts
handle: { breadcrumb: { label: 'Invoices', href: 'https://legacy.example.com/invoices', target: '_blank' } }
```

```ts
const trail: BreadcrumbItem[] = [
	{ label: 'Example.com', url: '/', href: 'https://example.com', target: '_blank' },
	{ label: 'Handbook', href: '/assets/handbook.pdf', download: 'handbook.pdf' },
	{ label: 'Docs', url: '/docs' },
	{ label: 'Breadcrumbs' }
];
```

#### Tooltip on truncated labels

With `truncateItems`, a clipped label shows its full text on hover through the native `title` attribute. For the themeable Hub UI tooltip, give the adapter of `react-hub-ui-utils` once:

```tsx
import { HubBreadcrumbTooltipProvider } from 'react-hub-ui-breadcrumbs';
import { hubTooltipAdapter } from 'react-hub-ui-utils';

<HubBreadcrumbTooltipProvider adapter={hubTooltipAdapter}>
	<App />
</HubBreadcrumbTooltipProvider>;
```

### `useHubBreadcrumbLabel(text?)`

Returns the props that give an element the overflow tooltip. `HubBreadcrumb` already puts it on its labels and around what `renderItem` paints. Use it when the tooltip has to say something else, such as a full path. With no text, it is the content of the element, shown only while that content is clipped.

```tsx
function Crumb({ item }: { item: BreadcrumbItem }) {
	const label = useHubBreadcrumbLabel(item.url);
	return <span {...label}>{item.label}</span>;
}
```

### `HubBreadcrumbsProvider`

| Prop      | Type                            | Description                                                           |
| --------- | ------------------------------- | --------------------------------------------------------------------- |
| `matches` | `readonly HubBreadcrumbMatch[]` | Matches of your router for the current location, the outermost first. |

### `useHubBreadcrumbs(matches?)`

Returns `{ breadcrumbs }`, built from the matches given or, without them, the trail of the closest provider. `createHubBreadcrumbs(matches)` builds the same list outside a component.

### `HubLinkProvider`

One provider serves every Hub UI component with links. `react-hub-ui-utils` offers the same one, for an application without breadcrumbs.

| Prop        | Type                        | Description                                                                                         |
| ----------- | --------------------------- | --------------------------------------------------------------------------------------------------- |
| `component` | `ElementType<HubLinkProps>` | Link of your router. It receives `href` and has to pass the other props and the `ref` to its `<a>`. |

`useHubLink()` returns the component in use, or `'a'`.

### Tooltip adapter

| Export                           | Description                                                            |
| -------------------------------- | ---------------------------------------------------------------------- |
| `HubBreadcrumbTooltipProvider`   | Sets the `adapter` for the breadcrumbs inside it.                      |
| `HUB_BREADCRUMB_TOOLTIP_ADAPTER` | The context the provider fills. `null` means the native `title`.       |
| `HubBreadcrumbTooltipAdapter`    | `attach(host: HTMLElement, text: string): HubBreadcrumbTooltipHandle`. |
| `HubBreadcrumbTooltipHandle`     | `update(text: string): void` and `destroy(): void`.                    |

### Interfaces

#### BreadcrumbItem

| Property   | Type     | Description                                                                                                             |
| ---------- | -------- | ----------------------------------------------------------------------------------------------------------------------- |
| `label`    | `string` | The resolved text to display for the breadcrumb.                                                                        |
| `url`      | `string` | Optional. The in-app destination, handed to the router link. A crumb with no `url` and no `href` renders as plain text. |
| `data`     | `any`    | Optional. The original route data object (useful for icons, etc.).                                                      |
| `href`     | `string` | Optional. External destination. When present the crumb renders a plain anchor instead of the router link.               |
| `target`   | `string` | Optional. Anchor `target` (e.g. `_blank`). Only meaningful alongside `href`.                                            |
| `rel`      | `string` | Optional. Anchor `rel`. Left unset, a `_blank` crumb still gets `noopener noreferrer`.                                  |
| `download` | `string` | Optional. Anchor `download`: the crumb points at a file to save instead of a page to open.                              |

#### BreadcrumbRouteConfig

The object form accepted by a route's `handle.breadcrumb`, for crumbs whose destination lies outside the router. The string and function forms stay valid and remain the right choice for an ordinary in-app crumb.

| Property   | Type                                | Description                                                        |
| ---------- | ----------------------------------- | ------------------------------------------------------------------ |
| `label`    | `string \| ((data: any) => string)` | Static label, or a function receiving the route's resolved `data`. |
| `href`     | `string`                            | Optional. Same as on `BreadcrumbItem`.                             |
| `target`   | `string`                            | Optional. Same as on `BreadcrumbItem`.                             |
| `rel`      | `string`                            | Optional. Same as on `BreadcrumbItem`.                             |
| `download` | `string`                            | Optional. Same as on `BreadcrumbItem`.                             |

#### BreadcrumbTemplateContext

| Property    | Type             | Description                                                     |
| ----------- | ---------------- | --------------------------------------------------------------- |
| `$implicit` | `BreadcrumbItem` | The current breadcrumb item object.                             |
| `isLast`    | `boolean`        | `true` if this item is the last one in the list (current page). |

#### HubBreadcrumbMatch

| Property     | Type      | Description                                             |
| ------------ | --------- | ------------------------------------------------------- |
| `pathname`   | `string`  | URL of the route, the parents included.                 |
| `handle`     | `unknown` | Static data of the route. `breadcrumb` is read from it. |
| `loaderData` | `unknown` | What the loader of the route returned.                  |
| `data`       | `unknown` | The same, under its older name.                         |

## Styling

`react-hub-ui-breadcrumbs` is fully style-configurable through CSS custom properties. Import `react-hub-ui-breadcrumbs/styles.css` once.

For a complete and up-to-date token catalog, see [CSS Variables Reference](https://github.com/hub-env/hub-ui/blob/main/projects/breadcrumbs/docs/css-variables-reference.md).

### Quick customization example (framework-agnostic)

```scss
.hub-breadcrumb__list {
	--hub-breadcrumb-bg: #f8f9fa;
	--hub-breadcrumb-divider: '→';
	--hub-breadcrumb-link-color: #0d6efd;
	--hub-breadcrumb-item-active-color: #6c757d;
}
```

Under `dir="rtl"` the divider is the one of `--hub-breadcrumb-divider-flipped` (`'<'` by default). Change both when you change the character.

### Semantic accent token

The link colour follows the `--hub-breadcrumb-accent` token (which itself defaults to the standard link colour). Setting a `variant` re-bases this token; you can also override it directly:

```scss
/* The accent slot is deliberately not declared on the component's root element, so any rule of
   yours wins with no scoping trick: the crumb element by tag or by class, or an ancestor
   it inherits from. A `variant` still wins over both — that is what a variant is for.
   The remaining tokens keep their defaults on `.hub-breadcrumb`, so those go on the crumb element
   itself or on `.hub-breadcrumb__list`. */
hub-breadcrumb {
	--hub-breadcrumb-accent: var(--hub-sys-color-info);
}
```

### Focus ring and collapsed indicator

Keyboard focus is drawn with the design-system ring, so a breadcrumb focus looks like focus everywhere else in the application. Re-tint it without touching the outline:

```scss
/* These defaults are declared on the root element, so an override has to land on the crumb element
   itself or inside it — a value set on an ancestor never reaches them. (The accent is the
   exception: it is deliberately left undeclared, so it does inherit.) */
.hub-breadcrumb__list {
	--hub-breadcrumb-focus-ring-color: rgba(25, 135, 84, 0.35);
	--hub-breadcrumb-focus-ring-width: 0.25rem;
	--hub-breadcrumb-focus-ring-radius: 0.25rem;
	--hub-breadcrumb-link-focus-color: #146c43;
	--hub-breadcrumb-focus-bg: rgba(25, 135, 84, 0.08);

	/* The `…` button shown when `maxItems` folds the trail */
	--hub-breadcrumb-collapsed-color: #6c757d;
	--hub-breadcrumb-collapsed-hover-color: #146c43;
	--hub-breadcrumb-collapsed-bg: transparent;
	--hub-breadcrumb-collapsed-hover-bg: rgba(25, 135, 84, 0.08);
}
```

### Bootstrap integration (optional)

```scss
.hub-breadcrumb__list {
	--hub-breadcrumb-bg: var(--bs-light);
	--hub-breadcrumb-link-color: var(--bs-primary);
	--hub-breadcrumb-link-hover-color: var(--bs-primary-text-emphasis);
	--hub-breadcrumb-item-active-color: var(--bs-secondary-color);
}
```

### Theming with the `hub-breadcrumb-theme()` Sass mixin

For a one-call theme that sets surface, spacing, divider, current-item colour, links and accent, use the `hub-breadcrumb-theme()` mixin. Every parameter is optional and defaults to `null`, so only the ones you pass are emitted as `--hub-breadcrumb-*` overrides. It is token-based with no Bootstrap dependency.

Include it on the element of `HubBreadcrumb`. The defaults carry no specificity, so any
selector that reaches the element wins. A class on a wrapper never reaches the component,
because a declaration on the element always beats an inherited value.

```tsx
<HubBreadcrumb className="docs-breadcrumb" />
```

```scss
@use 'react-hub-ui-breadcrumbs/styles/index' as *;

hub-breadcrumb.docs-breadcrumb {
	@include hub-breadcrumb-theme(
		$bg: #f8fafc,
		$padding-x: 0.75rem,
		$divider: "'/'",
		// keep the inner quotes — it feeds CSS `content`
		$accent: var(--hub-sys-color-info)
	);
}
```

An include that passes `$accent` and nothing else is the one exception: the accent slot is
not declared on the host, so it may sit on an ancestor and still recolour the links.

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
