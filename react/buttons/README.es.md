# react-hub-ui-buttons

**Español** | [English](./README.md)

[![NPM Version](https://img.shields.io/npm/v/react-hub-ui-buttons.svg)](https://www.npmjs.com/package/react-hub-ui-buttons)
[![React](https://img.shields.io/badge/React-18%2B-61dafb.svg)](https://react.dev)
[![License](https://img.shields.io/npm/l/react-hub-ui-buttons.svg)](LICENSE)

Botones, FAB, speed dial y menús desplegables para React 18 y 19, sin más dependencias que `react-hub-ui-utils`.

## Documentación y ejemplos

Este paquete forma parte de [Hub UI](https://hubui.dev/en/).

- Docs: https://hubui.dev/en/buttons/overview/?framework=react
- Ejemplos: https://hubui.dev/en/buttons/examples/?framework=react
- Hub UI: https://hubui.dev/en/
- Hub UI en GitHub (incidencias, roadmap y cómo contribuir): https://github.com/hub-env/hub-ui

## Familia de librerías `react-hub-ui`

Esta librería forma parte del ecosistema **react-hub-ui**:

- [**react-hub-ui-action-sheet**](https://www.npmjs.com/package/react-hub-ui-action-sheet)
- [**react-hub-ui-avatar**](https://www.npmjs.com/package/react-hub-ui-avatar)
- [**react-hub-ui-badges**](https://www.npmjs.com/package/react-hub-ui-badges)
- [**react-hub-ui-board**](https://www.npmjs.com/package/react-hub-ui-board)
- [**react-hub-ui-breadcrumbs**](https://www.npmjs.com/package/react-hub-ui-breadcrumbs)
- [**react-hub-ui-buttons**](https://www.npmjs.com/package/react-hub-ui-buttons) ← Estás aquí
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
- [**react-hub-ui-utils**](https://www.npmjs.com/package/react-hub-ui-utils)

---

## Descripción

`react-hub-ui-buttons` trae `HubButton` para los botones de la página, `HubFab` para las acciones flotantes, `HubSpeedDial` para los menús que se despliegan desde un FAB y el hook `useHubDropdown`, que cuelga un panel de cualquier elemento. `HubButtonBar` pliega una fila de botones en un menú y `hubActionsAdapter` pinta las acciones de fila de otra librería. Cada propiedad visual es una variable CSS.

## Características

- **Cinco variantes y nueve colores**: `solid`, `outline`, `soft`, `ghost` y `link`, cada una en `primary`, `secondary`, `success`, `danger`, `warning`, `info`, `neutral`, `light` y `dark`.
- **Cuatro tamaños**: `sm`, `md`, `lg`, `xl`.
- **FAB con nueve posiciones**, colocado con propiedades lógicas de CSS, así que funciona de derecha a izquierda.
- **Speed dial** con estado controlado o libre, cuatro direcciones y cierre con Escape.
- **Dropdown en overlay**: ocho posiciones que se invierten cuando el panel no cabe, con clic o con el puntero encima, y cierre al pulsar fuera.
- **Acciones de fila para otras librerías**: `hubActionsAdapter` pinta sus botones y menús con estos componentes, sin dependencias en ningún sentido.
- **Variables de SCSS** declaradas con `:where()`, así que tus reglas ganan sin `!important`.

---

## Primeros pasos

### 1. Instalación

```bash
npm install react-hub-ui-buttons react-hub-ui-utils
```

Importa la hoja de estilos una vez:

```ts
import 'react-hub-ui-buttons/styles.css';
```

> **Temas (recomendado):** instala las variables de diseño compartidas:
>
> ```bash
> npm install ng-hub-ui-ds
> ```
>
> ```css
> @import 'ng-hub-ui-ds/styles/tokens/hub-tokens.css';
> ```

### 2. Usa los componentes

```tsx
import { HubButton, HubDropdownItem, HubDropdownPanel, useHubDropdown } from 'react-hub-ui-buttons';

export function Acciones({ editar, borrar }: { editar: () => void; borrar: () => void }) {
	const menu = useHubDropdown(
		<HubDropdownPanel>
			<HubDropdownItem onItemClick={editar}>Editar</HubDropdownItem>
			<HubDropdownItem color="danger" onItemClick={borrar}>
				Borrar
			</HubDropdownItem>
		</HubDropdownPanel>
	);

	return (
		<>
			<HubButton as="button" type="button" {...menu.props}>
				Acciones
			</HubButton>
			{menu.panel}
		</>
	);
}
```

---

## Componentes y hooks

### `HubButton`

Sin `as` pinta un elemento propio llamado `hub-button`. Con `as` pinta ese elemento o componente, que tiene que pasar su `ref` a su elemento raíz.

| Prop              | Tipo                                                                                                       | Por defecto         | Descripción                                                                        |
| ----------------- | ---------------------------------------------------------------------------------------------------------- | ------------------- | ---------------------------------------------------------------------------------- |
| `as`              | `ElementType`                                                                                              | ninguno             | `'button'`, `'a'` o el enlace de un router                                         |
| `variant`         | `solid \| outline \| soft \| ghost \| link`                                                                | `solid`             | Estilo visual                                                                      |
| `color`           | `HubSemanticColor`: los nueve incluidos **o cualquier acento tuyo** registrado con `hub-btn-color-rules()` | `primary`           | Color                                                                              |
| `size`            | `sm \| md \| lg \| xl`                                                                                     | `md`                | Tamaño                                                                             |
| `loading`         | `boolean`                                                                                                  | `false`             | Muestra el indicador y deja el botón ocupado y desactivado, con `aria-busy="true"` |
| `disabled`        | `boolean`                                                                                                  | `false`             | Desactiva el botón                                                                 |
| `holdToConfirm`   | `boolean`                                                                                                  | `false`             | Hay que mantener pulsado; mientras está activo nunca se llama a `onClick`          |
| `holdDuration`    | `number`                                                                                                   | `1500`              | Milisegundos de la pulsación                                                       |
| `holdLabel`       | `string`                                                                                                   | `'Hold to confirm'` | Descripción que leen los lectores de pantalla; pásala traducida                    |
| `onHoldConfirmed` | `() => void`                                                                                               | ninguno             | Se llama una vez cuando la pulsación dura todo `holdDuration`                      |

La `ref` es el elemento.

```tsx
<HubButton color="primary">Guardar</HubButton>
<HubButton as="button" type="submit" variant="outline" color="success">Confirmar</HubButton>
<HubButton as="a" variant="link" href="/docs">Leer más</HubButton>
```

> **Consejo:** usa `as="button"` o `as="a"` cuando necesites la semántica de esos elementos. La forma `hub-button` se anuncia con `role="button"`, recibe el foco y responde a Enter y Espacio, así que no la metas dentro de otro control.

#### Carga

```tsx
<HubButton as="button" loading={guardando}>
	Guardar
</HubButton>
```

Mientras `loading` es `true` el botón muestra un indicador y no se puede activar, así que un formulario en curso no se envía dos veces. El indicador es la variable `--hub-button-spinner`, una `url("data:image/svg+xml,…")` pintada con `mask`, de modo que toma el color del texto:

```css
.hub-btn {
	--hub-button-spinner: url('data:image/svg+xml,%3Csvg …%3E'); /* tu indicador */
	--hub-button-spinner-duration: 1s;
}
```

#### Mantener pulsado para confirmar

```tsx
<HubButton
	as="button"
	color="danger"
	variant="outline"
	holdToConfirm
	holdLabel="Mantén pulsado para borrar"
	onHoldConfirmed={borrar}
>
	Borrar
</HubButton>
```

Para acciones que no deben ocurrir por accidente. El botón se rellena mientras se pulsa y `onHoldConfirmed` se llama al terminar; soltar, salir del botón o perder el foco antes lo cancela. Funciona con ratón, táctil y teclado (mantener Espacio o Enter), y el progreso se lee una vez por cuarto. Con `prefers-reduced-motion` el relleno no se mueve, pero la espera se mantiene. Se cambia con `--hub-button-hold-fill` y `--hub-button-hold-fill-opacity`. Desde el menú `⋮` de un `HubButtonBar` no se puede mantener pulsado, así que esa entrada sale desactivada.

#### Color por defecto de la aplicación

`HubButton`, `HubFab` y `HubSpeedDial` usan `primary` cuando no tienen `color`. `HubButtonsProvider` lo cambia:

```tsx
import { HubButtonsProvider } from 'react-hub-ui-buttons';

<HubButtonsProvider color="dark">
	<App />
</HubButtonsProvider>;
```

- Un `color` escrito en un botón gana.
- Admite lo mismo que `color`: un acento incluido, uno tuyo o un color literal (`#0f766e`, `var(--brand)`).
- Vale para todas las variantes.
- Puede envolver solo una parte de la aplicación. Cada botón lo lee al crearse.
- Las acciones de `HubActionsCell` y el disparador `⋮` de `HubButtonBar` siguen en `neutral`.

### `HubFab`

| Prop               | Tipo                                                                                                                        | Por defecto  | Descripción                               |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------- | ------------ | ----------------------------------------- |
| `position`         | `top-start \| top-center \| top-end \| middle-start \| center \| middle-end \| bottom-start \| bottom-center \| bottom-end` | `bottom-end` | Lugar fijo en la ventana                  |
| `size`             | `mini \| standard \| large`                                                                                                 | `standard`   | Tamaño                                    |
| `color`            | semántico                                                                                                                   | `primary`    | Color                                     |
| `extended`         | `boolean`                                                                                                                   | `false`      | Píldora con texto junto al icono          |
| `collapseOnScroll` | `boolean`                                                                                                                   | `false`      | Deja solo el icono pasados 50px de scroll |
| `disabled`         | `boolean`                                                                                                                   | `false`      | Desactiva el botón                        |
| `icon`             | `ReactNode`                                                                                                                 | ninguno      | Se pinta en las dos formas                |
| `label`            | `ReactNode`                                                                                                                 | ninguno      | Se pinta en la forma extendida            |
| `onFabClick`       | `() => void`                                                                                                                | ninguno      | Se llama al activar el botón              |

Un FAB no extendido pinta además sus `children`.

```tsx
<HubFab extended aria-label="Documento nuevo" icon={<i className="fa-solid fa-plus" />} label="Documento nuevo" />
```

> El elemento es el control: tiene `role="button"`, recibe el foco y responde a Enter y Espacio. No lo metas dentro de otro control y ponle un `aria-label` cuando solo lleve un icono.

### `HubSpeedDial`

| Prop             | Tipo                          | Por defecto  | Descripción                         |
| ---------------- | ----------------------------- | ------------ | ----------------------------------- |
| `isOpen`         | `boolean`                     | ninguno      | Estado, cuando lo controlas         |
| `defaultIsOpen`  | `boolean`                     | `false`      | Estado inicial                      |
| `onIsOpenChange` | `(isOpen: boolean) => void`   | ninguno      | Se llama al cambiar el estado       |
| `position`       | igual que el FAB              | `bottom-end` | Lugar fijo en la ventana            |
| `size`           | `mini \| standard \| large`   | `standard`   | Tamaño del disparador               |
| `color`          | semántico                     | `primary`    | Color del disparador                |
| `direction`      | `up \| down \| left \| right` | `up`         | Hacia dónde se abren las acciones   |
| `trigger`        | `click \| hover`              | `click`      | Qué lo abre                         |
| `triggerContent` | `ReactNode`                   | ninguno      | Contenido del botón disparador      |
| `onOpened`       | `() => void`                  | ninguno      | Se llama en cada petición de abrir  |
| `onClosed`       | `() => void`                  | ninguno      | Se llama en cada petición de cerrar |

La `ref` da `open()`, `close()`, `toggle()` y `element`. Escape lo cierra.

```tsx
<HubSpeedDial triggerContent={<i className="fa-solid fa-plus" />}>
	<HubSpeedDialItem icon="fa-solid fa-pen" label="Editar" onItemClick={editar} />
	<HubSpeedDialItem icon="fa-solid fa-trash" label="Borrar" color="danger" onItemClick={borrar} />
</HubSpeedDial>
```

### `HubSpeedDialItem`

| Prop          | Tipo                   | Por defecto | Descripción                 |
| ------------- | ---------------------- | ----------- | --------------------------- |
| `icon`        | `string`               | obligatoria | Clases de un elemento `<i>` |
| `label`       | `string`               | `''`        | Texto junto a la acción     |
| `color`       | semántico \| `default` | `default`   | Color del botón             |
| `disabled`    | `boolean`              | `false`     | Desactiva la acción         |
| `onItemClick` | `() => void`           | ninguno     | Se llama al elegirla        |

### `useHubDropdown(content, options)`

`content` es lo que contiene el panel, o una función que recibe `{ close }`. El hook devuelve `props` para el disparador, el `panel` que hay que pintar (fuera del disparador), `isOpen`, `open()`, `close()` y `toggle()`.

| Opción           | Tipo                                                                                  | Por defecto    | Descripción                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------- | -------------- | --------------------------------------------------------------------------------------------------- |
| `placement`      | `bottom-start \| bottom \| bottom-end \| top-start \| top \| top-end \| start \| end` | `bottom-start` | Lugar preferido. Se invierte al borde contrario si el panel no cabe, también de derecha a izquierda |
| `trigger`        | `click \| hover`                                                                      | `click`        | Qué lo abre                                                                                         |
| `closeOnSelect`  | `boolean`                                                                             | `true`         | Un clic dentro del panel lo cierra                                                                  |
| `disabled`       | `boolean`                                                                             | `false`        | Impide abrirlo                                                                                      |
| `offsetY`        | `number`                                                                              | `4`            | Píxeles entre disparador y panel                                                                    |
| `panelClass`     | `string`                                                                              | `''`           | Clase añadida al overlay                                                                            |
| `isOpen`         | `boolean`                                                                             | ninguno        | Estado que seguir. Cambiarlo no abre ni quita el panel: usa `open()` y `close()`                    |
| `defaultIsOpen`  | `boolean`                                                                             | `false`        | Estado inicial                                                                                      |
| `onIsOpenChange` | `(isOpen: boolean) => void`                                                           | ninguno        | Se llama al cambiar el estado                                                                       |
| `onOpened`       | `() => void`                                                                          | ninguno        | Se llama tras abrir                                                                                 |
| `onClosed`       | `() => void`                                                                          | ninguno        | Se llama tras cerrar                                                                                |

Se cierra con Escape y al pulsar fuera. El panel abierto sigue a su disparador con el scroll, al cambiar el tamaño de la ventana y cuando el disparador se mueve. Solo hay un dropdown abierto a la vez.

### `HubDropdownPanel`

Contenedor del menú. Su prop `color` añade un acento al borde superior.

### `HubDropdownItem`

| Prop          | Tipo                   | Por defecto | Descripción                 |
| ------------- | ---------------------- | ----------- | --------------------------- |
| `color`       | semántico \| `default` | `default`   | Color del texto             |
| `icon`        | `string`               | ninguno     | Clases de un elemento `<i>` |
| `disabled`    | `boolean`              | `false`     | Impide el clic              |
| `selected`    | `boolean`              | `false`     | Muestra una marca           |
| `onItemClick` | `() => void`           | ninguno     | Se llama al elegirlo        |

### `HubDropdownDivider`

Línea con `role="separator"`.

### `HubDropdownHeader`

Título de un grupo, en mayúsculas.

### `hubActionsAdapter`

Una librería anfitriona describe lo que ofrece una fila (iconos, textos, `disabled`, las acciones de un menú) y este adaptador lo pinta con estos componentes. Ningún paquete importa al otro. `create(element, config, outlet)` pinta las acciones dentro de un elemento vacío y devuelve `update(config)` y `destroy()`. El `outlet` es opcional: es el de `HubOutletScope`, de `react-hub-ui-utils`, y con él las acciones leen los contextos de la anfitriona.

### `HubActionsCell`

El componente que pinta el adaptador, a partir de un `config: HubActionsCellConfig`. El clic en una de sus acciones se detiene allí, así que una acción dentro de una fila pulsable no activa la fila.

---

### `HubButtonBar`

Una fila con tus `HubButton` que se pliega en un menú `⋮` cuando su contenedor es estrecho. Variante, color, manejadores y enlaces se quedan como los escribiste. El primer botón `solid` es el principal y no se pliega; cuando el contenedor es más estrecho que el grupo más `minContentWidth`, los demás pasan al menú en el orden escrito. Un botón plegado sigue en la página, oculto, y su entrada lo pulsa, así que manejadores y enlaces funcionan igual, y un botón desactivado o cargando sigue inerte. La entrada toma el texto del botón (o su `aria-label`), su primer icono `<i>` y, con `color="danger"`, el color de peligro. Los botones tienen que ser hijos directos. El cambio se anima salvo con `prefers-reduced-motion`.

```tsx
<HubButtonBar
	options={<HubDropdownItem onItemClick={importar}>Importar</HubDropdownItem>}
	menu={<HubDropdownItem onItemClick={archivar}>Archivar</HubDropdownItem>}
>
	<HubButton as="button" onClick={crear}>
		<i className="bi bi-plus-lg" /> Nuevo
	</HubButton>
	<HubButton as="button" variant="outline" color="neutral" onClick={exportar}>
		Exportar
	</HubButton>
	<HubButton as="a" variant="ghost" color="neutral" href="/informes">
		Informes
	</HubButton>
</HubButtonBar>
```

| Prop              | Tipo        | Por defecto      | Descripción                                                                 |
| ----------------- | ----------- | ---------------- | --------------------------------------------------------------------------- |
| `options`         | `ReactNode` | ninguno          | Opciones del botón principal: una flecha si cabe, en el menú si es estrecho |
| `menu`            | `ReactNode` | ninguno          | Entradas que están siempre en el menú                                       |
| `minContentWidth` | `number`    | `240`            | Píxeles que conserva el contenido junto a la barra                          |
| `moreLabel`       | `string`    | `'More actions'` | Nombre y tooltip del disparador `⋮` y de la flecha                          |

Variable: `--hub-button-bar-gap`.

## Cristal

Con la capa de cristal de `ng-hub-ui-ds` activada (un antecesor con `data-hub-glass` o `data-theme="glass"`), los botones y el panel del dropdown toman sus valores. Sin ella no cambia nada.

- `outline`, `soft` y `ghost` pasan a ser translúcidos; `outline` recibe un velo esmerilado. `solid` sigue opaco.
- `solid`, `outline` y `soft` tienen brillo, reflejo y un borde de luz, que cede ante el anillo de foco. `ghost` tiene brillo y reflejo con el puntero encima. `link` queda fuera.
- Los botones no desenfocan lo que hay detrás. El panel del dropdown sí.
- `HubGlassLightProvider`, de `react-hub-ui-utils`, hace que el reflejo siga al puntero.

## Personalización con CSS

Todas las propiedades visuales son variables CSS declaradas con `:where()`, así que tus reglas las cambian sin `!important`.

```css
/* Botón */
--hub-button-padding-x: var(--hub-ref-space-3, 1rem);
--hub-button-padding-y: var(--hub-ref-space-1, 0.25rem);
--hub-button-border-radius: var(--hub-sys-radius-md, 0.375rem);
--hub-button-border-width: 1.5px;
--hub-button-font-size: var(--hub-ref-font-size-base, 1rem);
--hub-button-line-height: var(--hub-ref-line-height-base, 1.5);
--hub-button-min-height: calc(
	var(--hub-button-line-height) * var(--hub-button-font-size) + 2 * 0.375rem + 2 * var(--hub-ref-border-width, 1px)
); /* un botón mediano mide lo mismo que un campo de formulario: 38px por defecto; 0px en sm */
--hub-button-font-weight: var(--hub-ref-font-weight-medium, 500);
--hub-button-gap: var(--hub-ref-space-2, 0.5rem);
--hub-button-transition: var(--hub-sys-transition-fast, all 0.15s ease-in-out);
--hub-button-spinner-size: 0.875em;
--hub-button-spinner-duration: 0.7s;
--hub-button-spinner: url('data:image/svg+xml,…'); /* el glifo de carga — cámbialo por cualquier SVG */
--hub-button-disabled-opacity: var(--hub-sys-opacity-disabled, 0.65);
--hub-button-hold-fill: currentColor;
--hub-button-hold-fill-opacity: 0.3;

/* Borde del botón de contorno — el acento llevado a una ventana de luminosidad para que el borde llegue a 3:1 (WCAG 1.4.11) */
--hub-btn-border-lightness-min: var(--hub-sys-emphasis-lightness-min, 0);
--hub-btn-border-lightness-max: max(var(--hub-sys-emphasis-lightness-max, 0.45), 0.62);
--hub-btn-accent-border: oklch(
	from var(--hub-btn-accent) clamp(var(--hub-btn-border-lightness-min), l, var(--hub-btn-border-lightness-max)) c h
);

/* Slots de interacción del botón (familias hover / pressed reconfigurables) */
--hub-btn-hover-bg: var(--hub-btn-accent-subtle);
--hub-btn-hover-border: transparent;
--hub-btn-hover-color: var(--hub-btn-accent-emphasis);
--hub-btn-active-bg: color-mix(in oklch, var(--hub-btn-accent) 70%, var(--hub-sys-color-ink, #212529));
--hub-btn-active-border: transparent;
--hub-btn-active-color: var(--hub-btn-accent-on);

/* FAB */
--hub-fab-size-mini: 2.5rem;
--hub-fab-size-standard: 3.5rem;
--hub-fab-size-large: 4.5rem;
--hub-fab-border-radius: 50%;
--hub-fab-shadow: var(--hub-sys-shadow-md, 0 0.5rem 1rem rgba(0, 0, 0, 0.15));
--hub-fab-shadow-hover: var(--hub-sys-shadow-lg, 0 1rem 3rem rgba(0, 0, 0, 0.175));
--hub-fab-offset: var(--hub-ref-space-3, 1rem);
--hub-fab-zindex: var(--hub-sys-zindex-fixed, 1030);
--hub-fab-transition: box-shadow 0.2s ease, transform 0.15s ease, translate 0.15s ease;
--hub-fab-extended-height: 3.5rem;
--hub-fab-extended-radius: 1.75rem;
--hub-fab-extended-padding-x: 1.25rem;

/* Speed Dial */
--hub-speed-dial-gap: 0.625rem;
--hub-speed-dial-zindex: var(--hub-sys-zindex-fixed, 1030);
--hub-speed-dial-animation: 0.2s ease;

/* Panel del dropdown */
--hub-dropdown-panel-min-width: 11.25rem;
--hub-dropdown-panel-max-height: 20rem;
--hub-dropdown-panel-padding-y: var(--hub-ref-space-1, 0.25rem);
--hub-dropdown-panel-bg: var(--hub-sys-color-surface-default, #ffffff);
--hub-dropdown-panel-border-color: var(--hub-sys-color-border-subtle, #dee2e6);
--hub-dropdown-panel-border-radius: var(--hub-sys-radius-md, 0.375rem);
--hub-dropdown-panel-shadow: var(--hub-sys-shadow-lg, 0 1rem 3rem rgba(0, 0, 0, 0.175));
--hub-dropdown-panel-zindex: var(--hub-sys-zindex-dropdown, 1000);

/* Item del dropdown */
--hub-dropdown-item-padding-x: var(--hub-ref-space-3, 1rem);
--hub-dropdown-item-padding-y: var(--hub-ref-space-2, 0.5rem);
--hub-dropdown-item-hover-bg: var(--hub-sys-color-surface-subtle, #f8f9fa);
--hub-dropdown-item-border-radius: var(--hub-sys-radius-sm, 0.25rem);
--hub-dropdown-item-disabled-opacity: 0.45;
```

Los colores semánticos salen de las variables `--hub-sys-color-*` de `ng-hub-ui-ds`.

---

## API de mixins SCSS

Registra colores semánticos personalizados sin modificar la librería. Importa la API de mixins desde los estilos distribuidos:

```scss
@use 'react-hub-ui-buttons/styles/index' as hub;
```

### Añadir un color personalizado a las cinco variantes de botón

`hub-btn-color-rules('brand')` apunta el slot local `--hub-btn-accent` a
`--hub-sys-color-brand`. Solo defines ese **único** valor — el botón deriva toda
la familia de roles (`-emphasis` / `-subtle` / `-on`) en runtime, así que cada
apariencia (solid/outline/soft/ghost/link) funciona y `color="brand"` compila
(la prop `color` es un conjunto abierto):

```scss
:root {
	--hub-sys-color-brand: #ff6b00; // el único acento — con eso basta
}

.hub-btn {
	@include hub.hub-btn-color-rules('brand');
}
```

### Crear una variante completamente personalizada

`hub-btn-variant-rules` es el primitivo genérico — **todos los parámetros van con
nombre** (no hay `$type` posicional). Sus defaults coinciden con la variante
`ghost` y cada color lee la familia local `--hub-btn-accent*`, así que es
agnóstico al acento. Sobreescribe solo lo que difiera:

```scss
.hub-btn {
	&.hub-btn-inverted.hub-btn-brand {
		@include hub.hub-btn-variant-rules(
			$bg: var(--hub-btn-accent-on),
			$color: var(--hub-btn-accent),
			$border: var(--hub-btn-accent),
			$hover-bg: var(--hub-btn-accent),
			$hover-color: var(--hub-btn-accent-on)
		);
	}
}
```

### Añadir un color personalizado al FAB

```scss
@include hub.hub-fab-color('brand');
```

### Añadir un color personalizado al dropdown

```scss
// Borde de acento del panel
@include hub.hub-dropdown-panel-color('brand');

// Texto y hover del item
@include hub.hub-dropdown-item-color('brand');
```

### Mixins disponibles

| Mixin                                                                        | Contexto                                     | Descripción                                                                                                          |
| ---------------------------------------------------------------------------- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `hub-btn-variant-rules($bg, $color, $border, $hover-*, $active-*, …)`        | dentro de un selector de variante `.hub-btn` | Primitivo genérico — cada propiedad de apariencia como parámetro **con nombre** (sin `$type` posicional)             |
| `hub-btn-color-rules($type)`                                                 | bloque `.hub-btn`                            | Registra un acento personalizado (`--hub-btn-accent` → `--hub-sys-color-$type`); las cinco apariencias derivan de él |
| `hub-btn-theme($accent, $border-radius, $padding-x, $padding-y, $font-size)` | cualquier selector que contenga botones      | Tematización por tokens en una llamada — todos los parámetros son opcionales y solo se emiten los que pases          |
| `hub-fab-color($type)`                                                       | raíz                                         | Regla global `.hub-fab-{type}`                                                                                       |
| `hub-dropdown-panel-color($type)`                                            | raíz                                         | Regla global de color para `hub-dropdown-panel`                                                                      |
| `hub-dropdown-panel-color-rules($type)`                                      | dentro de selector `hub-dropdown-panel`      | Solo propiedades CSS — tú eliges el selector                                                                         |
| `hub-dropdown-item-color($type)`                                             | raíz                                         | Regla global de color para `hub-dropdown-item`                                                                       |
| `hub-dropdown-item-color-rules($type)`                                       | dentro de `.hub-dropdown-item__inner`        | Solo propiedades CSS — tú eliges el selector                                                                         |

---

## Contribuir

¡Las contribuciones son bienvenidas! Abre una issue o envía un pull request en [GitHub](https://github.com/hub-env/hub-ui).

### Proceso de Pull Request

1. Haz un fork del repositorio
2. Crea una nueva rama: `git checkout -b feat/mi-nueva-feature`
3. Realiza tus cambios
4. Añade pruebas para cualquier funcionalidad nueva
5. Actualiza la documentación si es necesario
6. Envía un Pull Request

### Directrices de desarrollo

- Escribe pruebas unitarias para las nuevas funcionalidades
- Sigue la guía de estilo de React
- Actualiza la documentación ante cambios en la API
- Mantén la compatibilidad hacia atrás
- Añade comentarios JSDoc para la lógica compleja

### Convención de commits

Seguimos [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` Nuevas funcionalidades
- `fix:` Corrección de errores
- `docs:` Cambios en documentación
- `refactor:` Refactorizaciones
- `test:` Añadir o actualizar tests
- `chore:` Tareas de mantenimiento

### Reportar incidencias

Antes de crear una incidencia, por favor:

- Revisa las incidencias existentes
- Incluye los pasos para reproducir el problema
- Especifica tu entorno (versión de React, navegador)

---

## Breaking changes

Ver [BREAKING_CHANGES.md](./BREAKING_CHANGES.md).

## Changelog

Ver [CHANGELOG.md](./CHANGELOG.md).

---

## ☕ Apoyar el proyecto

Si este proyecto te resulta útil y quieres apoyar su desarrollo, puedes invitarme a un café:

[!["Buy Me A Coffee"](https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png)](https://www.buymeacoffee.com/carlosmorcillo)

¡Tu apoyo es muy apreciado y ayuda a mantener y mejorar este proyecto!

## 💼 Soporte comercial

Mantengo estas librerías yo mismo: soy [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), arquitecto frontend autónomo, y trabajo con equipos que construyen y mantienen aplicaciones React y Angular.

Si tu equipo depende de Hub-UI y necesita más de lo que se resuelve en un hilo de incidencias, eso es a lo que me dedico: auditorías de arquitectura, sistemas de diseño, migraciones de framework y mentoría de equipos. Cuando el proyecto pide además diseño y un equipo completo, lo llevo por [Frog Hub](https://froghub.es), mi estudio de desarrollo.

Aquí están [los servicios](https://www.carlosmorcillo.com/servicios/) y aquí puedes [contarme tu proyecto](https://www.carlosmorcillo.com/contacto/).

## 📄 Licencia

Este proyecto está licenciado bajo la Licencia MIT — consulta el archivo [LICENSE](LICENSE) para más detalles.

---

Hecho con ❤️ por [Carlos Morcillo Fernández](https://www.carlosmorcillo.com)
