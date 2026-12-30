# react-hub-ui-avatar

**Español** | [English](./README.md)

[![npm](https://img.shields.io/npm/v/react-hub-ui-avatar.svg)](https://www.npmjs.com/package/react-hub-ui-avatar)
[![license](https://img.shields.io/npm/l/react-hub-ui-avatar.svg)](LICENSE)

Un componente de avatar para React que pinta una imagen o unas iniciales a partir de varias fuentes y pasa a la siguiente cuando una falla.

## Documentación y ejemplos en vivo

Este paquete forma parte de [Hub UI](https://hubui.dev/en/?framework=react).

- Documentación: https://hubui.dev/en/avatar/overview/?framework=react
- Ejemplos en vivo: https://hubui.dev/en/avatar/examples/?framework=react
- Hub UI en GitHub (incidencias, hoja de ruta y contribución): https://github.com/hub-env/hub-ui

## Descripción

Fuentes admitidas: Gravatar, GitHub, Facebook, imagen propia (`src`), iniciales (`name`) y texto (`value`).

> **Tres de estas fuentes contactan con un tercero.** El navegador de quien visita llama a `secure.gravatar.com`, `api.github.com` y `graph.facebook.com`, así que esos servicios ven su dirección IP, y Gravatar recibe además un hash del correo que le pasas, con lo que se puede seguir a una persona por todos los sitios que lo usan. Si no puedes enviar esos datos, usa la imagen propia, las iniciales o el texto.

Las fuentes se prueban por orden de prioridad hasta que una funciona. Sin configurar nada, ese orden es Facebook, Gravatar, GitHub, imagen propia, iniciales y texto.

> Este proyecto es un fork de [ngx-avatars](https://github.com/Heatmanofurioso/ngx-avatars).

## Características

- **Varias fuentes**: Gravatar, GitHub, Facebook, imágenes, iniciales y texto.
- **Contenido propio**: un icono, un SVG, una imagen o un emoji dentro de `<HubAvatar>`, ajustado y centrado.
- **Fallback**: prioridad de fuentes configurable.
- **Iniciales legibles**: en negro o blanco, el que alcance WCAG AA sobre el fondo, también con tu paleta.
- **Fuentes remotas**: a GitHub se le pide la dirección de la imagen con `fetch`.
- **Forma**: redondo o cuadrado, con radio y borde.
- **Variables CSS**: `--hub-avatar-*`.

## Instalación

```bash
npm install react-hub-ui-avatar react-hub-ui-utils
```

```ts
import 'react-hub-ui-avatar/styles.css';
```

## Inicio rápido

```tsx
import { HubAvatar } from 'react-hub-ui-avatar';

export function Profile() {
	return <HubAvatar name="John Doe" size={64} />;
}
```

## Uso

### Configuración (`HubAvatarProvider`)

Fija la prioridad de fuentes, la paleta de las iniciales y la caché de imágenes de los avatares que envuelve. Es opcional.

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

| Prop                  | Tipo                       | Descripción                                                                                                           |
| --------------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `colors`              | `string[]`                 | Paleta de las iniciales                                                                                               |
| `sourcePriorityOrder` | `AvatarSource[]`           | Orden de las fuentes                                                                                                  |
| `disableSrcCache`     | `boolean`                  | Desactiva la caché de las imágenes propias                                                                            |
| `service`             | `HubAvatarServiceOverride` | Sustituye el servicio para pedir los avatares a tu manera (cabeceras, proxy). Usa el mismo objeto entre renderizados. |

`colors`, `sourcePriorityOrder` y `disableSrcCache` son los campos de `AvatarConfig`, el objeto que recibe `createHubAvatar`.

`AvatarSource`: `FACEBOOK`, `GRAVATAR`, `GITHUB`, `CUSTOM`, `INITIALS`, `VALUE`.

> Tu paleta no tiene que admitir texto blanco: cada avatar elige negro o blanco. Usa `fgColor` para imponer un color.

> `facebookId` se mantiene por compatibilidad y puede fallar por las restricciones de la API externa.

### Ejemplos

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

El último declara cinco fuentes: si Facebook no contesta, el avatar pasa a la siguiente del orden de prioridad.

### Avatares clicables

`onClickOnAvatar` por sí solo solo responde al ratón. Con `interactive` el avatar pasa a ser un botón: `role="button"`, alcanzable con Tab y activable con Intro o Espacio.

```tsx
<HubAvatar name="John Doe" interactive onClickOnAvatar={(source) => openProfile(source)} />
```

### Contenido propio (iconos, SVG, imágenes)

Los hijos se centran, llevan margen y se recortan a la forma, y tienen prioridad sobre todas las fuentes. El avatar los mira al montarse; el contenido que llegue después no se tiene en cuenta.

```tsx
{
	/* FontAwesome, o cualquier fuente de iconos */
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
	/* SVG en línea */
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

Los iconos de fuente toman el tamaño y el color del avatar; un SVG o una imagen lo llenan. Todo crece con `size`. El fondo es el del avatar (`--hub-avatar-bg-color`, por defecto el acento del sistema de diseño) y el contenido es blanco. Con `bgColor`, el contenido pasa a negro o blanco, el que se lea, salvo que `fgColor` diga otra cosa. El espacio alrededor del contenido se ajusta con las variables `--hub-avatar-content-*`, en [Estilos](#estilos).

## Referencia de la API

### Props

| Prop             | Tipo                                    | Por defecto | Descripción                                                                                               |
| ---------------- | --------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------- |
| `facebookId`     | `string \| null`                        |             | Usuario de Facebook                                                                                       |
| `gravatarId`     | `string \| null`                        |             | Correo o hash de Gravatar                                                                                 |
| `githubId`       | `string \| null`                        |             | Usuario de GitHub                                                                                         |
| `src`            | `string \| null`                        |             | Dirección de una imagen                                                                                   |
| `alt`            | `string \| null`                        |             | Texto alternativo; sin él, `name`                                                                         |
| `name`           | `string \| null`                        |             | Nombre que se muestra como iniciales                                                                      |
| `value`          | `string \| null`                        |             | Texto que se muestra tal cual                                                                             |
| `size`           | `number \| string`                      | `50`        | Un número suelto son px; una medida CSS se usa tal cual                                                   |
| `textSizeRatio`  | `number`                                | `3`         | El texto mide `size / textSizeRatio`                                                                      |
| `initialsSize`   | `number \| string`                      | `0`         | Máximo de iniciales, `0` sin límite                                                                       |
| `round`          | `boolean`                               | `true`      | Círculo                                                                                                   |
| `cornerRadius`   | `number \| string`                      | `0`         | Radio en px si no es redondo                                                                              |
| `bgColor`        | `string`                                |             | Fondo                                                                                                     |
| `autoColor`      | `boolean`                               | `true`      | Fondo calculado a partir de `name`; con `false`, se tematiza con `--hub-avatar-bg-color`                  |
| `fgColor`        | `string`                                |             | Color de las iniciales y del contenido; sin él, negro o blanco                                            |
| `borderColor`    | `string`                                |             | Borde de 1px                                                                                              |
| `style`          | `CSSProperties \| string`               | `{}`        | Estilos del elemento pintado (imagen, iniciales o contenido). No llega a la raíz; ahí se usa `className`. |
| `placeholder`    | `string`                                |             | Imagen que se pinta solo cuando no hay otra cosa. No es una fuente y se descarta si falla.                |
| `referrerpolicy` | `HTMLAttributeReferrerPolicy \| null`   |             | Política de referrer de la imagen                                                                         |
| `interactive`    | `boolean`                               | `false`     | Botón que responde a Intro y Espacio                                                                      |
| `badge`          | `string \| number \| boolean \| null`   | `null`      | `true` es un punto y un texto es una etiqueta                                                             |
| `badgeColor`     | `HubAvatarBadgeColor \| string \| null` | `null`      | `primary`, `secondary`, `success`, `danger`, `warning`, `info`, `light`, `dark` o cualquier color CSS     |

El resto de atributos van al elemento raíz.

`HubAvatarBadgeColor` es el tipo exportado con los ocho colores semánticos. Para la presencia, `success` se lee como conectado, `warning` como ausente, `danger` como ocupado y `secondary` como desconectado.

### Eventos

| Evento            | Tipo                               | Descripción                                                                                         |
| ----------------- | ---------------------------------- | --------------------------------------------------------------------------------------------------- |
| `onClickOnAvatar` | `(source: Source \| null) => void` | Clic, y también Intro o Espacio con `interactive`. `null` cuando no hay ninguna fuente en pantalla. |

`Source` se exporta, así que la función puede llevar su tipo:

```ts
import type { Source } from 'react-hub-ui-avatar';

function onAvatarClick(source: Source | null): void {
	console.log(source?.sourceType, source?.sourceId);
}
```

- `sourceType`: `facebook`, `gravatar`, `github`, `custom`, `initials` o `value`.
- `sourceId`: el identificador que usa esa fuente.
- `getAvatar(size)`: da la dirección o el texto del avatar.

Es `null` cuando el avatar solo enseña sus hijos o cuando han fallado todas las fuentes. El clic llega igual.

### `ref`

La `ref` da `element` y `fetchAvatarSource()`, que abandona la fuente actual.

### `useHubAvatar()`

Devuelve el servicio: `fetchAvatar(url)` (una promesa), `compareSources`, `sourceHasFailedBefore`, `markSourceAsFailed`, `getRandomColor`, `isSource` e `isTextAvatar`. `createHubAvatar(config)` crea uno fuera de un componente. Se exportan `defaultSources`, `defaultColors` y `defaultDisableSrcCache`.

## Estilos

El tamaño sale de la prop `size`, no de una variable. Lista completa de variables: [css-variables-reference.md](https://github.com/hub-env/hub-ui/blob/main/projects/avatar/docs/css-variables-reference.md).

```scss
hub-avatar {
	--hub-avatar-border-radius: 16px;
	--hub-avatar-fg-color: #ffffff;
	--hub-avatar-bg-color: #0d6efd;
	--hub-avatar-border-width: 2px;
	--hub-avatar-border-color: #0a58ca;
}
```

Con Bootstrap:

```scss
hub-avatar {
	--hub-avatar-bg-color: var(--bs-primary);
	--hub-avatar-fg-color: var(--bs-white);
	--hub-avatar-border-color: var(--bs-border-color);
}
```

### Contenido propio

| Token                            | Por defecto                           | Descripción                    |
| -------------------------------- | ------------------------------------- | ------------------------------ |
| `--hub-avatar-content-padding`   | `calc(var(--hub-avatar-size) * 0.2)`  | Margen alrededor del contenido |
| `--hub-avatar-content-icon-size` | `calc(var(--hub-avatar-size) * 0.55)` | Tamaño de iconos y emojis      |

```scss
hub-avatar {
	--hub-avatar-bg-color: #e7f1ff; // el círculo detrás del contenido
	--hub-avatar-fg-color: #0d6efd; // el icono, o la prop `fgColor`
	--hub-avatar-content-icon-size: calc(var(--hub-avatar-size) * 0.6);
}
```

### Badge (punto o etiqueta)

```tsx
{/* Presencia: conectado, ausente, ocupado y desconectado */}
<HubAvatar name="Ada Lovelace" badge badgeColor="success" />
<HubAvatar name="Grace Hopper" badge badgeColor="warning" />
<HubAvatar name="Alan Turing" badge badgeColor="danger" />
<HubAvatar name="Linus T" badge badgeColor="secondary" />

{/* Con etiqueta */}
<HubAvatar name="Carlos M" badge="4k" badgeColor="danger" />
```

`badgeColor` lee `--hub-sys-color-*`. Para un color propio, usa `--hub-avatar-badge-color`:

```scss
hub-avatar[data-badge-color='brand'] {
	--hub-avatar-badge-color: #9333ea;
}
```

| Variable                        | Por defecto                                           | Uso                                      |
| ------------------------------- | ----------------------------------------------------- | ---------------------------------------- |
| `--hub-avatar-badge-size`       | `calc(var(--hub-avatar-size, 50px) * 0.28)`           | Diámetro del punto y alto de la etiqueta |
| `--hub-avatar-badge-offset`     | `0px`                                                 | Separación de la esquina                 |
| `--hub-avatar-badge-ring-width` | `max(2px, calc(var(--hub-avatar-size, 50px) * 0.05))` | Grosor del anillo                        |
| `--hub-avatar-badge-ring-color` | `var(--hub-sys-surface-page, #fff)`                   | Color del anillo                         |
| `--hub-avatar-badge-color`      | `var(--hub-sys-color-secondary, #6c757d)`             | Relleno                                  |
| `--hub-avatar-badge-text-color` | `var(--hub-ref-color-white, #fff)`                    | Texto de la etiqueta                     |
| `--hub-avatar-badge-font-size`  | `calc(var(--hub-avatar-size, 50px) * 0.22)`           | Tamaño del texto                         |
| `--hub-avatar-badge-padding`    | `calc(var(--hub-avatar-size, 50px) * 0.08)`           | Margen lateral de la etiqueta            |

### Variantes de color y mixins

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

### Grupo de avatares

```tsx
<div className="hub-avatar-group">
	<HubAvatar name="John Doe" />
	<HubAvatar name="Jane Doe" />
	<HubAvatar name="Sam Smith" />
</div>
```

| Variable                        | Por defecto                                           | Uso               |
| ------------------------------- | ----------------------------------------------------- | ----------------- |
| `--hub-avatar-group-overlap`    | `calc(var(--hub-avatar-size, 50px) * 0.3)`            | Solapamiento      |
| `--hub-avatar-group-ring-width` | `max(2px, calc(var(--hub-avatar-size, 50px) * 0.04))` | Grosor del anillo |
| `--hub-avatar-group-ring-color` | `var(--hub-sys-surface-page, #fff)`                   | Color del anillo  |

### Mixin de tematización

```scss
hub-avatar.brand {
	@include avatar.hub-avatar-theme($size: 64px, $border-radius: 1rem, $bg: #ede9fe, $fg: #5b21b6, $badge-color: #f43f5e);
}
```

## Changelog

Consulta [CHANGELOG.md](./CHANGELOG.md).

## Contribuir

Las contribuciones son bienvenidas. Abre una incidencia antes de un cambio grande y apunta cada cambio de la biblioteca en `CHANGELOG.md`.

## Soporte

- **Incidencias**: [GitHub Issues](https://github.com/hub-env/hub-ui/issues)
- **Autor**: [Carlos Morcillo](https://www.carlosmorcillo.com)

## Soporte comercial

Mantengo estas librerías yo mismo: soy [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), arquitecto frontend autónomo, y trabajo con equipos que construyen y mantienen aplicaciones frontend.

Si tu equipo depende de Hub-UI y necesita más de lo que se resuelve en un hilo de incidencias, eso es a lo que me dedico: auditorías de arquitectura, sistemas de diseño, migraciones de Angular y mentoría de equipos. Cuando el proyecto pide además diseño y un equipo completo, lo llevo por [Frog Hub](https://froghub.es), mi estudio de desarrollo.

Aquí están [los servicios](https://www.carlosmorcillo.com/servicios/) y aquí puedes [contarme tu proyecto](https://www.carlosmorcillo.com/contacto/).

## Licencia

MIT © [Carlos Morcillo Fernández](https://www.carlosmorcillo.com)
