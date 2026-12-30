# react-hub-ui-avatar

[Español](./README.es.md) | **English**

[![npm](https://img.shields.io/npm/v/react-hub-ui-avatar.svg)](https://www.npmjs.com/package/react-hub-ui-avatar)
[![license](https://img.shields.io/npm/l/react-hub-ui-avatar.svg)](LICENSE)

An avatar component for React that paints a picture or initials from several sources and moves to the next one when a source fails.

## Documentation and Live Examples

This package is part of [Hub UI](https://hubui.dev/en/?framework=react).

- Docs: https://hubui.dev/en/avatar/overview/?framework=react
- Live examples: https://hubui.dev/en/avatar/examples/?framework=react
- Hub UI on GitHub (issues, roadmap and contributing): https://github.com/hub-env/hub-ui

## Description

Supported sources: Gravatar, GitHub, Facebook, custom image (`src`), initials (`name`) and text (`value`).

> **Three of these sources contact a third party.** The visitor's browser reaches `secure.gravatar.com`, `api.github.com` and `graph.facebook.com`, so those services see the visitor's IP address, and Gravatar also receives a hash of the email you pass, which is enough to follow a person across every site that uses it. If you cannot send that data, use the custom image, initials or text sources.

The sources are tried in priority order until one succeeds. Without a configuration that order is Facebook, Gravatar, GitHub, custom image, initials and text.

> This project is a fork of [ngx-avatars](https://github.com/Heatmanofurioso/ngx-avatars).

## Features

- **Several sources**: Gravatar, GitHub, Facebook, images, initials and text.
- **Your own content**: an icon, an SVG, an image or an emoji inside `<HubAvatar>`, sized and centred.
- **Fallback**: configurable source priority.
- **Readable initials**: black or white, whichever reaches WCAG AA against the background, with your own palette too.
- **Remote sources**: GitHub is asked for the picture address with `fetch`.
- **Shape**: round or square, with corner radius and border.
- **CSS variables**: `--hub-avatar-*`.

## Installation

```bash
npm install react-hub-ui-avatar react-hub-ui-utils
```

```ts
import 'react-hub-ui-avatar/styles.css';
```

## Quick Start

```tsx
import { HubAvatar } from 'react-hub-ui-avatar';

export function Profile() {
	return <HubAvatar name="John Doe" size={64} />;
}
```

## Usage

### Configuration (`HubAvatarProvider`)

It sets the source priority, the palette of the initials and the image cache of the avatars it wraps. It is optional.

```tsx
import { AvatarSource, HubAvatarProvider } from 'react-hub-ui-avatar';

<HubAvatarProvider
	sourcePriorityOrder={[AvatarSource.CUSTOM, AvatarSource.INITIALS]}
	colors={['#FFB6C1', '#2c3e50', '#95a5a6', '#f39c12', '#1abc9c']}
	disableSrcCache={false}
>
	<App />
</HubAvatarProvider>;
```

| Prop                  | Type                       | Description                                                                                                 |
| --------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `colors`              | `string[]`                 | Palette of the initials                                                                                     |
| `sourcePriorityOrder` | `AvatarSource[]`           | Order of the sources                                                                                        |
| `disableSrcCache`     | `boolean`                  | Disables the cache of custom images                                                                         |
| `service`             | `HubAvatarServiceOverride` | Replaces the service, to fetch avatars your own way (headers, proxy). Keep the same object between renders. |

`colors`, `sourcePriorityOrder` and `disableSrcCache` are the fields of `AvatarConfig`, the object `createHubAvatar` takes.

`AvatarSource`: `FACEBOOK`, `GRAVATAR`, `GITHUB`, `CUSTOM`, `INITIALS`, `VALUE`.

> Your palette does not have to carry white text: each avatar picks black or white. Set `fgColor` to force a colour.

> `facebookId` is kept for compatibility and may fail because of the restrictions of the external API.

### Examples

```tsx
<HubAvatar gravatarId="adde9b2b981a8083cf084c63ad86f753" />
<HubAvatar gravatarId="user@gmail.com" />
<HubAvatar githubId="angular" />
<HubAvatar facebookId="nasa" />
<HubAvatar src="assets/avatar.jpg" />
<HubAvatar name="John Doe" />
<HubAvatar value="75%" />
<HubAvatar
	facebookId="userFacebookID"
	name="Haithem Mosbahi"
	src="assets/avatar.jpg"
	value="28%"
	gravatarId="adde9b2b981a8083cf084c63ad86f753"
	size={100}
	round
/>
```

The last one declares five sources: if Facebook does not answer, the avatar moves on to the next one of the priority order.

### Clickable avatars

`onClickOnAvatar` alone only answers the mouse. Add `interactive` and the avatar becomes a button: `role="button"`, reachable with Tab, activated with Enter or Space.

```tsx
<HubAvatar name="John Doe" interactive onClickOnAvatar={(source) => openProfile(source)} />
```

### Custom content (icons, SVG, images)

Children are centred, padded and clipped to the shape, and they take precedence over every source. The avatar looks at them when it mounts; content that appears later is not picked up.

```tsx
{
	/* FontAwesome, or any icon font */
}
<HubAvatar>
	<i className="fa-solid fa-user" />
</HubAvatar>;

{
	/* Material Symbols */
}
<HubAvatar size={72}>
	<span className="material-symbols-outlined">rocket_launch</span>
</HubAvatar>;

{
	/* Inline SVG */
}
<HubAvatar size={64}>
	<svg viewBox="0 0 24 24" fill="currentColor">
		<path d="M12 2 2 7l10 5 10-5-10-5Z" />
	</svg>
</HubAvatar>;

{
	/* Emoji */
}
<HubAvatar>🚀</HubAvatar>;
```

Font icons take a size and a color from the avatar; an SVG or an image fills it. Everything grows with `size`. The background is the one of the avatar (`--hub-avatar-bg-color`, the accent of the design system by default) and the content is white. With `bgColor` the content turns black or white, whichever reads, unless `fgColor` says otherwise. The space around the content is set with the `--hub-avatar-content-*` variables, in [Styling](#styling).

## API Reference

### Props

| Prop             | Type                                    | Default | Description                                                                                                    |
| ---------------- | --------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------- |
| `facebookId`     | `string \| null`                        |         | Facebook user id                                                                                               |
| `gravatarId`     | `string \| null`                        |         | Gravatar email or hash                                                                                         |
| `githubId`       | `string \| null`                        |         | GitHub user                                                                                                    |
| `src`            | `string \| null`                        |         | Picture address                                                                                                |
| `alt`            | `string \| null`                        |         | Alternative text; without it, `name`                                                                           |
| `name`           | `string \| null`                        |         | Name shown as initials                                                                                         |
| `value`          | `string \| null`                        |         | Text shown as it is                                                                                            |
| `size`           | `number \| string`                      | `50`    | A bare number is px; a CSS length is used as written                                                           |
| `textSizeRatio`  | `number`                                | `3`     | Text size is `size / textSizeRatio`                                                                            |
| `initialsSize`   | `number \| string`                      | `0`     | Largest number of initials, `0` for all                                                                        |
| `round`          | `boolean`                               | `true`  | Circle                                                                                                         |
| `cornerRadius`   | `number \| string`                      | `0`     | Radius in px when not round                                                                                    |
| `bgColor`        | `string`                                |         | Background                                                                                                     |
| `autoColor`      | `boolean`                               | `true`  | Background taken from `name`; with `false`, theme it with `--hub-avatar-bg-color`                              |
| `fgColor`        | `string`                                |         | Colour of the initials and content; without it, black or white                                                 |
| `borderColor`    | `string`                                |         | 1px border                                                                                                     |
| `style`          | `CSSProperties \| string`               | `{}`    | Styles of the painted element (image, initials or content). It does not reach the root; use `className` there. |
| `placeholder`    | `string`                                |         | Picture painted only while nothing else is. It is not a source, and it is dropped if it fails.                 |
| `referrerpolicy` | `HTMLAttributeReferrerPolicy \| null`   |         | Referrer policy of the picture                                                                                 |
| `interactive`    | `boolean`                               | `false` | Button that answers Enter and Space                                                                            |
| `badge`          | `string \| number \| boolean \| null`   | `null`  | `true` is a dot, a text is a label                                                                             |
| `badgeColor`     | `HubAvatarBadgeColor \| string \| null` | `null`  | `primary`, `secondary`, `success`, `danger`, `warning`, `info`, `light`, `dark` or any CSS colour              |

Other attributes go to the root element.

`HubAvatarBadgeColor` is the exported type with the eight semantic colors. For presence, `success` reads as online, `warning` as away, `danger` as busy and `secondary` as offline.

### Events

| Event             | Type                               | Description                                                                       |
| ----------------- | ---------------------------------- | --------------------------------------------------------------------------------- |
| `onClickOnAvatar` | `(source: Source \| null) => void` | Click, and Enter or Space when `interactive`. `null` when no source is on screen. |

`Source` is exported, so the handler can be typed:

```ts
import type { Source } from 'react-hub-ui-avatar';

function onAvatarClick(source: Source | null): void {
	console.log(source?.sourceType, source?.sourceId);
}
```

- `sourceType`: `facebook`, `gravatar`, `github`, `custom`, `initials` or `value`.
- `sourceId`: the identifier that source uses.
- `getAvatar(size)`: gives the address or the text of the avatar.

It is `null` when the avatar shows only its children, or when every source has failed. The click arrives all the same.

### `ref`

`ref` gives `element` and `fetchAvatarSource()`, which gives up on the current source.

### `useHubAvatar()`

Returns the service: `fetchAvatar(url)` (a promise), `compareSources`, `sourceHasFailedBefore`, `markSourceAsFailed`, `getRandomColor`, `isSource` and `isTextAvatar`. `createHubAvatar(config)` makes one outside a component. `defaultSources`, `defaultColors` and `defaultDisableSrcCache` are exported.

## Styling

The size comes from the `size` prop, not from a variable. Full list of variables: [css-variables-reference.md](https://github.com/hub-env/hub-ui/blob/main/projects/avatar/docs/css-variables-reference.md).

```scss
hub-avatar {
	--hub-avatar-border-radius: 16px;
	--hub-avatar-fg-color: #ffffff;
	--hub-avatar-bg-color: #0d6efd;
	--hub-avatar-border-width: 2px;
	--hub-avatar-border-color: #0a58ca;
}
```

With Bootstrap:

```scss
hub-avatar {
	--hub-avatar-bg-color: var(--bs-primary);
	--hub-avatar-fg-color: var(--bs-white);
	--hub-avatar-border-color: var(--bs-border-color);
}
```

### Custom content

| Token                            | Default                               | Description                  |
| -------------------------------- | ------------------------------------- | ---------------------------- |
| `--hub-avatar-content-padding`   | `calc(var(--hub-avatar-size) * 0.2)`  | Space around the content     |
| `--hub-avatar-content-icon-size` | `calc(var(--hub-avatar-size) * 0.55)` | Font size of icons and emoji |

```scss
hub-avatar {
	--hub-avatar-bg-color: #e7f1ff; // the circle behind the content
	--hub-avatar-fg-color: #0d6efd; // the icon, or the `fgColor` prop
	--hub-avatar-content-icon-size: calc(var(--hub-avatar-size) * 0.6);
}
```

### Badge (dot or label)

```tsx
{/* Presence: online, away, busy and offline */}
<HubAvatar name="Ada Lovelace" badge badgeColor="success" />
<HubAvatar name="Grace Hopper" badge badgeColor="warning" />
<HubAvatar name="Alan Turing" badge badgeColor="danger" />
<HubAvatar name="Linus T" badge badgeColor="secondary" />

{/* With a label */}
<HubAvatar name="Carlos M" badge="4k" badgeColor="danger" />
```

`badgeColor` reads `--hub-sys-color-*`. For a color of your own, set `--hub-avatar-badge-color`:

```scss
hub-avatar[data-badge-color='brand'] {
	--hub-avatar-badge-color: #9333ea;
}
```

| Variable                        | Default                                               | Use                           |
| ------------------------------- | ----------------------------------------------------- | ----------------------------- |
| `--hub-avatar-badge-size`       | `calc(var(--hub-avatar-size, 50px) * 0.28)`           | Dot diameter and label height |
| `--hub-avatar-badge-offset`     | `0px`                                                 | Inset from the corner         |
| `--hub-avatar-badge-ring-width` | `max(2px, calc(var(--hub-avatar-size, 50px) * 0.05))` | Ring width                    |
| `--hub-avatar-badge-ring-color` | `var(--hub-sys-surface-page, #fff)`                   | Ring colour                   |
| `--hub-avatar-badge-color`      | `var(--hub-sys-color-secondary, #6c757d)`             | Fill                          |
| `--hub-avatar-badge-text-color` | `var(--hub-ref-color-white, #fff)`                    | Label text                    |
| `--hub-avatar-badge-font-size`  | `calc(var(--hub-avatar-size, 50px) * 0.22)`           | Label font size               |
| `--hub-avatar-badge-padding`    | `calc(var(--hub-avatar-size, 50px) * 0.08)`           | Label inline padding          |

### Colour variants and mixins

```scss
@use 'react-hub-ui-avatar/styles/mixins/avatar-theme' as avatar;

@include avatar.hub-avatar-color-variants();

@include avatar.hub-avatar-color-variants(
	(
		'brand': var(--my-brand),
		'accent': #00d4aa
	)
);
```

### Avatar group

```tsx
<div className="hub-avatar-group">
	<HubAvatar name="John Doe" />
	<HubAvatar name="Jane Doe" />
	<HubAvatar name="Sam Smith" />
</div>
```

| Variable                        | Default                                               | Use         |
| ------------------------------- | ----------------------------------------------------- | ----------- |
| `--hub-avatar-group-overlap`    | `calc(var(--hub-avatar-size, 50px) * 0.3)`            | Overlap     |
| `--hub-avatar-group-ring-width` | `max(2px, calc(var(--hub-avatar-size, 50px) * 0.04))` | Ring width  |
| `--hub-avatar-group-ring-color` | `var(--hub-sys-surface-page, #fff)`                   | Ring colour |

### Theming mixin

```scss
hub-avatar.brand {
	@include avatar.hub-avatar-theme($size: 64px, $border-radius: 1rem, $bg: #ede9fe, $fg: #5b21b6, $badge-color: #f43f5e);
}
```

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
