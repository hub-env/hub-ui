# react-hub-ui-action-sheet

[Español](./README.es.md) | **English**

[![npm](https://img.shields.io/npm/v/react-hub-ui-action-sheet.svg)](https://www.npmjs.com/package/react-hub-ui-action-sheet)
[![license](https://img.shields.io/npm/l/react-hub-ui-action-sheet.svg)](LICENSE)

> Accessible, mobile-first action sheets for React, part of Hub UI.

## Documentation and Live Examples

This package is part of [Hub UI](https://hubui.dev/en/?framework=react).

- Docs: https://hubui.dev/en/action-sheet/overview/?framework=react
- Live examples: https://hubui.dev/en/action-sheet/examples/?framework=react
- Hub UI on GitHub (issues, roadmap and contributing): https://github.com/hub-env/hub-ui

## Description

`react-hub-ui-action-sheet` shows a short list of actions over the current screen: the sheet that rises from the bottom when a row is held down or a "more" button is tapped. It is opened with a hook, so nothing sits in the page while it is closed, and the call resolves with what the reader chose. Its only dependency is React.

## Features

- **Actions with roles**: `cancel` goes apart at the end, `destructive` uses the danger colour, `selected` is marked, and any other text reaches the result untouched.
- **Handlers that can refuse**: returning `false`, or a promise of it, keeps the sheet open.
- **Groups** with an optional title, plus header and sub-header.
- **Three ways out**: backdrop, `Escape` and dragging down, each with its own role and each running the cancel handler first.
- **Accessible**: `role="dialog"` with `aria-modal`, named by its header; focus moves in, is trapped and returns to where it was.
- **CSS variables**: `--hub-action-sheet-*`; animations stop under `prefers-reduced-motion`.

## Installation

```bash
npm install react-hub-ui-action-sheet
```

```ts
import 'react-hub-ui-action-sheet/styles.css';
```

## Usage

### Open a sheet

```tsx
import { useHubActionSheet } from 'react-hub-ui-action-sheet';

export function InvoiceRow() {
	const sheet = useHubActionSheet();

	async function openActions() {
		const { role, data } = await sheet.open<string>({
			header: 'Invoice 2026-0184',
			subHeader: 'Issued 12 August · 1.240,00 €',
			buttons: [
				{ text: 'Download PDF', icon: 'fa-solid fa-download', data: 'pdf' },
				{ text: 'Send by email', icon: 'fa-solid fa-envelope', data: 'email' },
				{ text: 'Delete', role: 'destructive', icon: 'fa-solid fa-trash' },
				{ text: 'Cancel', role: 'cancel' }
			]
		}).result;

		if (role === 'destructive') remove();
		else if (data === 'pdf') download();
	}

	return (
		<button type="button" onClick={openActions}>
			More
		</button>
	);
}
```

The promise resolves once: with the role and data of the chosen action, or with `{ role: 'backdrop' | 'escape' | 'swipe' }` when the sheet was dismissed.

### A handler that refuses to close

```tsx
sheet.open({
	buttons: [
		{ text: 'Delete', role: 'destructive', handler: async () => await api.delete(invoice.id) },
		{ text: 'Cancel', role: 'cancel' }
	]
});
```

### Grouped actions

```tsx
sheet.open({
	header: 'Document',
	buttons: [
		{ title: 'Share', buttons: [{ text: 'Copy link' }, { text: 'Send by email' }] },
		{ title: 'Danger zone', buttons: [{ text: 'Delete', role: 'destructive' }] },
		{ text: 'Cancel', role: 'cancel' }
	]
});
```

### Application-wide defaults

```tsx
import { HubActionSheetProvider } from 'react-hub-ui-action-sheet';

<HubActionSheetProvider swipeToClose={false} variant="brand" panelClass="app-sheet">
	<App />
</HubActionSheetProvider>;
```

The provider takes the fields of `HubActionSheetConfig`. What a single `open()` passes wins, and the keys it leaves `undefined` take the configured defaults. A provider inside another starts again from the built-in defaults.

## API Reference

### `useHubActionSheet()`

| Method | Signature                                                          | Description                                     |
| ------ | ------------------------------------------------------------------ | ----------------------------------------------- |
| `open` | `open<D>(options: HubActionSheetOptions<D>): HubActionSheetRef<D>` | Puts a sheet on the page and returns its handle |

`createHubActionSheet(config)` gives the same outside a component.

### `HubActionSheetRef<D>`

| Member    | Type                               | Description                                                      |
| --------- | ---------------------------------- | ---------------------------------------------------------------- |
| `result`  | `Promise<HubActionSheetResult<D>>` | Resolves once with the action or the dismissal                   |
| `closed`  | `{ subscribe(next) }`              | The same value by subscription; `subscribe` returns how to leave |
| `dismiss` | `(role?) => void`                  | Closes the sheet from the outside                                |
| `settled` | `boolean`                          | Whether it has already answered                                  |

### `HubActionSheetOptions<D>`

| Property          | Type                                                    | Default | Description                                 |
| ----------------- | ------------------------------------------------------- | ------- | ------------------------------------------- |
| `buttons`         | `(HubActionSheetButton<D> \| HubActionSheetGroup<D>)[]` |         | Actions, flat or grouped                    |
| `header`          | `string`                                                |         | Title and accessible name                   |
| `subHeader`       | `string`                                                |         | Line under the header                       |
| `variant`         | `string`                                                |         | Accent, read as `--hub-sys-color-<variant>` |
| `backdropDismiss` | `boolean`                                               | `true`  | A click on the backdrop dismisses           |
| `keyboard`        | `boolean`                                               | `true`  | `Escape` dismisses                          |
| `swipeToClose`    | `boolean`                                               | `true`  | Dragging down dismisses                     |
| `animation`       | `boolean`                                               | `true`  | Entry and exit animation                    |
| `panelClass`      | `string \| string[]`                                    |         | Classes of the sheet                        |
| `ariaLabel`       | `string`                                                |         | Name when there is no header                |

### `HubActionSheetButton<D>`

| Property   | Type                                                | Description                                    |
| ---------- | --------------------------------------------------- | ---------------------------------------------- |
| `text`     | `string`                                            | Visible text and accessible name               |
| `role`     | `'cancel' \| 'destructive' \| 'selected' \| string` | Where it sits and how it reads                 |
| `icon`     | `string`                                            | Icon class before the text                     |
| `disabled` | `boolean`                                           | Inert                                          |
| `data`     | `D`                                                 | Returned in the result                         |
| `cssClass` | `string \| string[]`                                | Extra classes                                  |
| `handler`  | `() => boolean \| void \| Promise<boolean \| void>` | Runs when chosen; `false` keeps the sheet open |

### `HubActionSheetGroup<D>`

`title` (optional heading) and `buttons`.

### `HubActionSheetConfig`

`backdropDismiss`, `keyboard`, `swipeToClose`, `animation` (all `true`), `variant` and `panelClass`.

### Configuration

| Export                      | Description                                                                  |
| --------------------------- | ---------------------------------------------------------------------------- |
| `HubActionSheetProvider`    | Sets the defaults, merged over `HUB_ACTION_SHEET_DEFAULTS`                   |
| `HUB_ACTION_SHEET_CONFIG`   | The context the service reads; providing it replaces the whole configuration |
| `HUB_ACTION_SHEET_DEFAULTS` | The four flags, all `true`                                                   |

### Result and roles

`result` resolves with `{ role?, data? }`. The cancel handler runs on the three dismissals and can refuse them by returning `false`.

### `HubActionSheetComponent` (deprecated)

The sheet component is exported for parity and should not be used by hand: a sheet placed in your JSX resolves its result and stays on screen. Open sheets with `useHubActionSheet().open()`.

## Styling

Every visual decision is a CSS variable. Set them on the sheet (`panelClass` gives it a class) or on `:root`; the component declares no default on the element, so `:root` reaches it.

| Variable                               | Default                                        | Description                  |
| -------------------------------------- | ---------------------------------------------- | ---------------------------- |
| `--hub-action-sheet-bg`                | `var(--hub-sys-surface-page, #fff)`            | Background                   |
| `--hub-action-sheet-color`             | `var(--hub-sys-text-body, #212529)`            | Text                         |
| `--hub-action-sheet-backdrop-bg`       | `rgba(0, 0, 0, 0.45)`                          | Backdrop                     |
| `--hub-action-sheet-border-radius`     | `var(--hub-ref-radius-lg, 0.5rem)`             | Radius                       |
| `--hub-action-sheet-max-width`         | `34rem`                                        | Width on wide screens        |
| `--hub-action-sheet-action-min-height` | `3rem`                                         | Touch target                 |
| `--hub-action-sheet-destructive-color` | `var(--hub-sys-color-danger, #dc3545)`         | Destructive action           |
| `--hub-action-sheet-accent`            | `var(--hub-sys-color-primary, #0d6efd)`        | Accent, changed by `variant` |
| `--hub-action-sheet-handle-color`      | `var(--hub-sys-border-color-default, #dee2e6)` | Drag handle                  |
| `--hub-action-sheet-duration`          | `240ms`                                        | Animations                   |

Full list: [css-variables-reference.md](https://github.com/hub-env/hub-ui/blob/main/projects/action-sheet/docs/css-variables-reference.md).

```scss
.branded-sheet {
	--hub-action-sheet-border-radius: 1.25rem;
	--hub-action-sheet-accent: #7c3aed;
	--hub-action-sheet-action-min-height: 3.5rem;
}
```

## Glass

Glass comes from the glass layer of `ng-hub-ui-ds`: put `[data-hub-glass]`, or `data-theme="glass"`, on `<body>` or `<html>`, because the sheet is mounted on `document.body`. Without the layer nothing changes. The pointer light needs `HubGlassLightProvider` from `react-hub-ui-utils`.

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
