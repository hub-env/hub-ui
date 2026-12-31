# react-hub-ui-nav

**Español** | [English](./README.md)

[![NPM Version](https://img.shields.io/npm/v/react-hub-ui-nav.svg)](https://www.npmjs.com/package/react-hub-ui-nav)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Navegación para React 18 y 19: menús horizontales, barras laterales, paneles que se apilan, menú para móvil y carril de iconos. Los enlaces funcionan con cualquier enrutador.

## Documentación y ejemplos en vivo

Este paquete forma parte de [Hub UI](https://hubui.dev/es/?framework=react), una colección de bibliotecas de componentes para Angular y React.

- Documentación: https://hubui.dev/es/nav/overview/?framework=react
- Ejemplos en vivo: https://hubui.dev/es/nav/examples/?framework=react
- Hub UI: https://hubui.dev/es/?framework=react
- Hub UI en GitHub (incidencias, hoja de ruta y contribuciones): https://github.com/hub-env/hub-ui

## Familia de bibliotecas `react-hub-ui`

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
- [react-hub-ui-modal](https://www.npmjs.com/package/react-hub-ui-modal)
- [react-hub-ui-nav](https://www.npmjs.com/package/react-hub-ui-nav) ← estás aquí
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

## Características

- Disposición horizontal y vertical, con menú `offcanvas`, `dropdown` o `fullscreen` en pantallas pequeñas
- Hijos que se abren en acordeón, en desplegable lateral o en paneles apilados
- Bloques propios al principio y al final, y entradas, iconos y cabeceras de panel a medida
- Entrada activa que sigue la URL, con fragmentos y parámetros
- Scroll spy para páginas de documentación y de una sola página
- Carril de iconos en las barras verticales, con tooltips y botón incluido
- Una píldora que devuelve a la entrada activa cuando queda fuera de la vista
- Manejo con teclado y roles ARIA
- Etiquetas largas cortadas con puntos suspensivos, con el texto entero en un tooltip solo cuando no caben. `HubTooltipProvider`, de `react-hub-ui-utils`, cambia el tooltip
- Se tematiza con las variables CSS `--hub-nav-*`

## Instalación

```bash
npm install react-hub-ui-nav react-hub-ui-utils
```

```ts
import 'react-hub-ui-utils/styles.css';
import 'react-hub-ui-nav/styles.css';
```

## Uso

```tsx
import { HubNav, type HubNavItem } from 'react-hub-ui-nav';

const items: HubNavItem[] = [
	{ id: 'home', label: 'Inicio', type: 'link', route: '/' },
	{
		id: 'components',
		label: 'Componentes',
		type: 'dropdown',
		children: [
			{ id: 'accordion', label: 'Acordeón', type: 'link', route: '/accordion' },
			{ id: 'calendar', label: 'Calendario', type: 'link', route: '/calendar' }
		]
	}
];

export function Header() {
	return <HubNav items={items} config={{ orientation: 'horizontal', dropdownTrigger: 'click' }} />;
}
```

### Con tu enrutador

Las entradas con `route` son elementos `<a>` hasta que se le pasa a la biblioteca el enlace del enrutador. La navegación también necesita saber dónde está quien lee: la ruta, con parámetros y fragmento, va en `url`. Con React Router:

```tsx
import { forwardRef } from 'react';
import { Link, useLocation, useNavigationType } from 'react-router';
import { HubLinkProvider, HubNav, type HubLinkProps } from 'react-hub-ui-nav';

const RouterLink = forwardRef<HTMLAnchorElement, HubLinkProps>(({ href, ...props }, ref) => (
	<Link {...props} ref={ref} to={href} />
));

export function Sidebar() {
	const location = useLocation();
	const action = useNavigationType();

	return (
		<HubLinkProvider component={RouterLink}>
			<HubNav
				items={items}
				url={location.pathname + location.search + location.hash}
				urlReplaced={action === 'REPLACE'}
				autoOpenFromRoute
				config={{ orientation: 'vertical' }}
			/>
		</HubLinkProvider>
	);
}
```

Sin `url`, la navegación lee la dirección de la página y se entera de los botones de atrás y adelante y de los cambios de fragmento. No se entera de un `history.pushState` hecho por un enrutador, así que con uno hay que pasar `url`. Con `url` y `autoOpenFromRoute`, una página pintada en el servidor sale ya con su sección abierta.

### Paneles laterales

```tsx
<HubNav
	items={items}
	config={{
		orientation: 'vertical',
		verticalExpandMode: 'panel',
		panelMaxVisible: 2,
		panelWidth: '18rem',
		position: 'sticky',
		stickyTop: '1rem'
	}}
	renderPanelHeader={({ $implicit, level }) => (level === 1 ? <strong>{$implicit.label}</strong> : null)}
/>
```

### Bloques al principio y al final

```tsx
<HubNav
	items={items}
	renderStart={({ rail }) => <strong>{rail ? 'A' : 'Acme ERP'}</strong>}
	renderEnd={() => <button type="button">Perfil</button>}
/>
```

### Carril de iconos

```tsx
const [rail, setRail] = useState(false);

<HubNav items={items} rail={rail} onRailChange={setRail} config={{ orientation: 'vertical' }} />;
```

Con el carril activado, la navegación mide `--hub-nav-rail-width` (`4rem`), las etiquetas conservan su nombre accesible y salen como tooltips, y los grupos se abren en un desplegable al pulsarlos.

El botón incluido está en el borde exterior de la barra; `config.railToggle: false` lo oculta. Su tamaño, su relleno, su borde, sus colores, su sombra y su posición son las variables `--hub-nav-rail-toggle-*`, y la flecha es la máscara SVG de `--hub-nav-rail-toggle-icon`. Por debajo de `collapseBreakpoint` el carril se ignora y manda el menú móvil. La biblioteca no guarda nada: para recordar la preferencia hay que guardarla en `onRailChange`.

### Scroll spy

`useHubNavScrollSpy` da un `ref` para el elemento que contiene las secciones. Si recibe la navegación, la sección que se está leyendo marca la entrada con ese `id` o `fragment`, y al pulsar una entrada se desplaza hasta su sección. No se escribe ninguna URL. El spy sigue al ancestro con desplazamiento más cercano a las secciones; si es otro elemento, se le pasa en `scrollContainer`. `clickSettleMs` mantiene la sección pedida con un clic mientras la página llega a ella, para que un giro suelto de la rueda no deje la marca a medio camino.

```tsx
import { useRef } from 'react';
import { HubNav, useHubNavScrollSpy, useHubNavScrollSpySection, type HubNavHandle } from 'react-hub-ui-nav';

const sections = [
	{ id: 'overview', label: 'Overview', type: 'link' as const },
	{ id: 'api', label: 'API', type: 'link' as const }
];

function Section({ id }: { id: string }) {
	return <section {...useHubNavScrollSpySection(id)}>...</section>;
}

export function Page() {
	const nav = useRef<HubNavHandle>(null);
	const spy = useHubNavScrollSpy<HTMLDivElement>(true, { nav, clickSettleMs: 1000, offset: 96 });

	return (
		<>
			<HubNav ref={nav} items={sections} config={{ orientation: 'vertical' }} />
			<div ref={spy.ref}>
				<Section id="overview" />
				<Section id="api" />
			</div>
		</>
	);
}
```

## API

### `HubNav`

| Prop                                   | Tipo                                                                  | Por defecto            | Descripción                                                                                     |
| -------------------------------------- | --------------------------------------------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------- |
| `items`                                | `HubNavItem[]`                                                        | obligatoria            | Entradas del menú.                                                                              |
| `config`                               | `Partial<HubNavConfig>`                                               | `{}`                   | Configuración de esta navegación, por encima de la común.                                       |
| `navClass`                             | `string`                                                              | `''`                   | Clase del `<nav>` interior.                                                                     |
| `rail` / `defaultRail`                 | `boolean`                                                             | `false`                | Carril de iconos de una barra vertical en escritorio, controlado o no.                          |
| `onRailChange`                         | `(rail: boolean) => void`                                             |                        | El botón incluido ha activado o quitado el carril.                                              |
| `activeItemId` / `defaultActiveItemId` | `string \| null`                                                      | `null`                 | Entrada marcada, por `id` o `fragment`. Mientras exista, la URL no decide.                      |
| `onActiveItemIdChange`                 | `(id: string \| null) => void`                                        |                        | La marca ha cambiado desde dentro, como hace un scroll spy.                                     |
| `url`                                  | `string`                                                              | dirección de la página | Ruta de la página actual, con parámetros y fragmento.                                           |
| `urlReplaced`                          | `boolean`                                                             | `false`                | El último cambio de `url` ha sustituido la entrada del historial.                               |
| `autoOpenFromRoute`                    | `boolean`                                                             | `false`                | Abre los desplegables y paneles de la URL actual.                                               |
| `color`                                | `'primary' \| 'success' \| 'danger' \| 'warning' \| 'info' \| string` |                        | Acento de los estados activo y con el puntero encima: un nombre semántico o un color CSS.       |
| `itemTemplate`                         | `(context) => ReactNode`                                              |                        | Pinta el contenido de cada entrada.                                                             |
| `iconTemplate`                         | `(context) => ReactNode`                                              |                        | Pinta el icono de las entradas con `icon`. Contexto: la entrada en `$implicit` y `rail`.        |
| `renderStart` / `renderEnd`            | `(context) => ReactNode`                                              |                        | Bloques al principio y al final. Contexto: `collapsed`, `rail` y, en el menú móvil, `inDrawer`. |
| `renderPanelHeader`                    | `(context) => ReactNode`                                              |                        | Cabecera de cada panel. Contexto: la entrada dueña en `$implicit`, `level` y `ancestors`.       |
| `onItemClick`                          | `(item: HubNavItem) => void`                                          |                        | Se ha pulsado una entrada. Las cabeceras, separadores y entradas desactivadas no la llaman.     |
| `onDropdownOpen` / `onDropdownClose`   | `(item: HubNavItem) => void`                                          |                        | Se ha abierto o cerrado un desplegable.                                                         |
| `onMobileToggle`                       | `(open: boolean) => void`                                             |                        | Se ha abierto o cerrado el menú móvil.                                                          |
| `onPanelChange`                        | `(event: HubNavPanelEvent) => void`                                   |                        | Un panel se ha abierto, ha bajado de nivel, ha vuelto o se ha cerrado.                          |

El resto de props van al elemento raíz. El `ref` ofrece `element`, `state`, `setActiveItemId(id)` y `subscribeItemClick(listener)`.

### `HubNavConfig`

```typescript
interface HubNavConfig {
	orientation: 'horizontal' | 'vertical';
	verticalExpandMode: 'accordion' | 'flyout' | 'panel';
	dropdownTrigger: 'hover' | 'click' | 'both';
	position: 'static' | 'sticky' | 'fixed';
	stickyTop: string;
	collapseMode: 'offcanvas' | 'dropdown' | 'fullscreen';
	collapseBreakpoint: number;
	offcanvasPosition: 'start' | 'end' | 'top' | 'bottom';
	ariaLabel: string;
	panelMaxVisible: number;
	sidebarSide: 'left' | 'right';
	panelWidth: string;
	panelCloseOnReclick?: boolean;
	dropdownRenderMode: 'inline' | 'overlay';
	railToggle?: boolean;
	activeIndicator?: boolean;
	followReplacedUrls?: boolean | number;
	outOfViewHint?: HubNavOutOfViewHint; // 'off' | 'hover' | 'always'
	labels?: Partial<HubNavLabels>;
}
```

`railToggle` (por defecto `true`) dibuja el botón del carril en una barra vertical de escritorio.

`activeIndicator` (por defecto `false`) pinta la marca activa como un único elemento que viaja entre hermanas. Con ella activada, una regla propia sobre `.hub-nav-item__link--active` deja de aplicarse. Respeta `prefers-reduced-motion`.

`followReplacedUrls` (por defecto `true`) dice cuánto tarda la navegación en seguir una URL sustituida, como hace un scroll spy. Con un número espera esos milisegundos de calma; con `false` solo marca donde se ha elegido ir.

`outOfViewHint` (por defecto `'off'`) coloca una píldora en el borde de la lista mientras la entrada activa está fuera de la vista; al pulsarla se vuelve a ella y el foco va detrás. `'hover'` la muestra solo con el puntero o el foco dentro de la navegación. Funciona en la navegación de escritorio vertical y horizontal, en el carril, donde solo enseña el icono, y en cada panel lateral. Los submenús y el menú móvil no la tienen. Sus variables son `--hub-nav-active-hint-*`.

`panelCloseOnReclick` (por defecto `true`) cierra un panel al pulsar otra vez su entrada. Ponlo a `false` cuando el panel forma parte de la página; Escape dentro del panel lo sigue cerrando.

Los textos incluidos salen de `labels`, después de las claves `HUBUI.NAV.*` de un `HubTranslationProvider` de `react-hub-ui-utils` y, por último, del inglés. Son `toggleNavigation`, `closeNavigation`, `collapseNavigation`, `expandNavigation`, `goBack`, `closePanel`, `toggleSection`, `scrollToActive`, `navigation` y `panelNavigation`. `toggleSection`, `scrollToActive` y `panelNavigation` pueden llevar `{label}`, el nombre de la entrada. `navigation` da nombre a la región `<nav>`, salvo que `ariaLabel` diga otra cosa, y `panelNavigation`, a cada panel lateral.

Para dar los mismos valores de partida a todas las navegaciones, envuelve la aplicación en `<HUB_NAV_CONFIG.Provider value={{ orientation: 'vertical' }}>`. `useHubNavConfig().updateConfig({ ... })` los cambia después y `resetToDefaults()` vuelve a los del proveedor. En cada opción, la prop `config` de una navegación manda sobre los dos.

### `HubNavItem`

```typescript
interface HubNavItem {
	id: string;
	label: string;
	type: 'link' | 'dropdown' | 'header' | 'separator' | 'custom';
	icon?: string;
	route?: string | string[];
	queryParams?: Record<string, string>;
	fragment?: string;
	routerLinkActiveOptions?: { exact: boolean };
	children?: HubNavItem[];
	badge?: string;
	badgeClass?: string;
	disabled?: boolean;
	active?: boolean;
	cssClass?: string;
	data?: unknown;
	expandMode?: 'accordion' | 'flyout' | 'panel';
}
```

#### Entrada activa

Una entrada está activa en su ruta y en todo lo que cuelga de ella, así que `/customers` sigue marcada en `/customers/42/edit`. La comparación va por segmentos completos e ignora los parámetros. Una entrada raíz (`/`) solo coincide consigo misma y, cuando una ruta está dentro de otra, se marca la más concreta. `routerLinkActiveOptions: { exact: true }` marca la entrada solo en su ruta exacta.

Dos cosas mandan sobre la URL, en este orden: `active` en la entrada, también con `false`, que sirve para que una entrada no se marque en su propia ruta, y `activeItemId` en la navegación. Mientras `activeItemId` tiene valor no se compara ninguna ruta, y con `null` vuelve a decidir la URL. Una entrada marcada de cualquiera de las dos maneras anuncia `aria-current="location"` en vez de `page`.

### Piezas y hooks

| Exportación                                                 | Qué es                                                  |
| ----------------------------------------------------------- | ------------------------------------------------------- |
| `HubNavItemList`                                            | Las entradas de un nivel, con su teclado.               |
| `HubNavItemComponent`                                       | Una entrada.                                            |
| `HubNavPanel`, `HubNavPanelContainer`                       | Un panel lateral y la pila de paneles.                  |
| `HubNavSeparator`                                           | La línea de una entrada `separator`.                    |
| `useHubNavState`, `createHubNavState`, `HubNavStateContext` | Estado de una navegación, para usar sus piezas sueltas. |
| `useHubNavConfig`                                           | Configuración común.                                    |
| `useHubNavScrollSpy`, `useHubNavScrollSpySection`           | Scroll spy.                                             |
| `HubLinkProvider`, `useHubLink`                             | El enlace de tu enrutador.                              |

`useHubNavScrollSpy(enabled, options)` admite `offset`, `sectionSelector`, `nav`, `scrollContainer`, `clickSettleMs` y `onActiveSectionChange`. Da la `ref` del contenedor y `scrollTo(sectionId, behavior?)`.

## Estilos

Todas las variables empiezan por `--hub-nav-*`.

### Recolorear toda la navegación desde un único acento

Los estados hover/activo y la superficie de la navegación derivan todos de un único acento. Defínelo (o usa la prop `color`) para re-tematizar la navegación entera:

```css
.my-sidebar {
	--hub-nav-panel-width: 18rem;
	/* Único punto de recoloreo — el fondo activo con tinte, el texto de acento,
	   el tinte de hover, la barra indicadora y el lavado de la superficie siguen
	   este único acento. */
	--hub-nav-accent: var(--hub-sys-color-success);
	--hub-nav-dropdown-shadow: 0 0.75rem 1.5rem rgba(0, 0, 0, 0.16);
}
```

### Vestir la barra con un degradado

El relleno son un color y una imagen en dos propiedades distintas, así que un degradado va en
`--hub-nav-bg-image` y nunca en `--hub-nav-bg`. No es una manía de estilo: un degradado es una
`<image>`, así que un `var()` que lo lleve sustituido dentro de `background-color` computa a un
valor inválido y tira la declaración entera — la barra se quedaría sin fondo en vez de caer al
color de respaldo. Separados, `--hub-nav-bg` se queda debajo como reserva.

```css
.my-sidebar {
	--hub-nav-bg: #4c1d95;
	--hub-nav-bg-image: linear-gradient(180deg, #6d28d9, #4c1d95);
}
```

### Entrada activa con relleno sólido

La entrada activa lleva un tinte suave del acento. Para un relleno sólido con texto blanco:

```css
.my-sidebar {
	--hub-nav-item-active-bg: #0d6efd;
	--hub-nav-item-active-color: #ffffff;
	--hub-nav-item-hover-bg: rgba(0, 0, 0, 0.04);
	--hub-nav-bg: #ffffff;
}
```

### Mixin de SCSS

`hub-nav-theme` escribe de una vez varias variables de una navegación. Solo escribe las que le des.

```scss
@use 'react-hub-ui-nav/styles/index' as hub;

.my-sidebar {
	@include hub.hub-nav-theme($accent: #6d28d9, $bg: #ffffff);
}
```

### Cristal

Con la capa de cristal de `ng-hub-ui-ds` (`[data-hub-glass]` en un ancestro, o `data-theme="glass"`),
la barra se vuelve translúcida, con el brillo y el filo de luz, y un panel abierto dentro de ella deja
ver el tinte de la barra. Ninguno de los dos desenfoca, porque la barra forma parte del flujo de la
página. Sin la capa, el menú se pinta exactamente igual que antes.

## Changelog

Consulta [CHANGELOG.md](./CHANGELOG.md) y, antes de actualizar, [BREAKING_CHANGES.md](./BREAKING_CHANGES.md).

## Contribuir

Las incidencias y las pull requests se reciben en https://github.com/hub-env/hub-ui.

## Soporte

- [Buy Me a Coffee](https://buymeacoffee.com/carlosmorcillo)

## Licencia

MIT © [Carlos Morcillo Fernández](https://www.carlosmorcillo.com). Ver [LICENSE](./LICENSE).
