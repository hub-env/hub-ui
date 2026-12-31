# react-hub-ui-breadcrumbs

**Español** | [English](./README.md)

[![NPM Version](https://img.shields.io/npm/v/react-hub-ui-breadcrumbs.svg)](https://www.npmjs.com/package/react-hub-ui-breadcrumbs)
[![React](https://img.shields.io/badge/React-18%2B-blue.svg)](https://react.dev)
[![License](https://img.shields.io/npm/l/react-hub-ui-breadcrumbs.svg)](LICENSE)

Una ruta de migas para React, escrita a mano o construida a partir de las rutas que casa tu router.

## Documentación y ejemplos en vivo

Este paquete forma parte de [Hub UI](https://hubui.dev/es/?framework=react), una colección de bibliotecas de componentes para React.

- Documentación: https://hubui.dev/es/breadcrumbs/overview/?framework=react
- Ejemplos en vivo: https://hubui.dev/es/breadcrumbs/examples/?framework=react
- Hub UI: https://hubui.dev/es/?framework=react
- Hub UI en GitHub (incidencias, hoja de ruta y contribución): https://github.com/hub-env/hub-ui

## Familia de librerías `react-hub-ui`

Esta librería forma parte del ecosistema **Hub UI**:

- [react-hub-ui-action-sheet](https://www.npmjs.com/package/react-hub-ui-action-sheet)
- [react-hub-ui-avatar](https://www.npmjs.com/package/react-hub-ui-avatar)
- [react-hub-ui-badges](https://www.npmjs.com/package/react-hub-ui-badges)
- [react-hub-ui-board](https://www.npmjs.com/package/react-hub-ui-board)
- [react-hub-ui-breadcrumbs](https://www.npmjs.com/package/react-hub-ui-breadcrumbs) ← Estás aquí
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

## Índice

- [Descripción](#descripción)
- [Características](#características)
- [Instalación](#instalación)
- [Inicio rápido](#inicio-rápido)
- [Uso](#uso)
- [Referencia de la API](#referencia-de-la-api)
- [Estilos](#estilos)
- [Changelog](#changelog)
- [Contribuir](#contribuir)
- [Apoyo](#apoyo)
- [Licencia](#licencia)

## Descripción

`react-hub-ui-breadcrumbs` pinta la ruta de niveles que hay por encima de la página actual. Dale las rutas que casa tu router y cada una aporta su miga desde `handle.breadcrumb`, o pasa tú la ruta con `items`. No depende de ningún router: lo que devuelve `useMatches()` de React Router encaja tal cual.

## Características

- Ruta construida a partir de lo que casa tu router, o escrita a mano.
- Etiquetas de texto, con una función de los datos del loader o con un patrón `{key}`.
- Contenido propio para cada miga con `renderItem`.
- Etiquetas largas recortadas con tooltip, si lo pides.
- Rutas largas plegadas tras un botón `…` que las abre en el sitio.
- Migas que salen de la aplicación o descargan un fichero.
- Enlaces internos a través de tu router con `HubLinkProvider`.
- Anillo de foco de teclado, variables CSS y un mixin Sass.

## Instalación

```bash
npm install react-hub-ui-breadcrumbs
npm install ng-hub-ui-ds # opcional
```

## Inicio rápido

### 1. Declara la miga de cada ruta

```tsx
const router = createBrowserRouter([
	{
		path: '/',
		Component: Layout,
		handle: { breadcrumb: 'Inicio' },
		children: [{ path: 'products', Component: Products, handle: { breadcrumb: 'Productos' } }]
	}
]);
```

### 2. Da las rutas casadas a las migas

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

Sin `HubLinkProvider` las migas son elementos `<a>` normales, que vuelven a cargar la página.

## Uso

### Una ruta escrita a mano

```tsx
<HubBreadcrumb items={[{ label: 'Inicio', url: '/' }, { label: 'Productos', url: '/products' }, { label: 'Teclado' }]} />
```

La última miga es la página actual y nunca es un enlace.

### Etiquetas a partir de los datos del loader

Una función recibe lo que ha devuelto el loader de la ruta.

```tsx
{
	path: 'users/:id',
	loader: userLoader,
	handle: { breadcrumb: (data: any) => `Usuario: ${data.name}` }
}
```

Un patrón `{key}` lee de `resolvedData` dentro de esos datos.

```tsx
{
	path: 'product/:id',
	loader: async ({ params }) => ({ resolvedData: await getProduct(params.id) }),
	handle: { breadcrumb: 'Producto: {name}' }
}
```

### Contenido propio

`renderItem` pinta cada miga. Los datos de la ruta están en `item.data`, y puedes dibujar tu propio separador.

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

## Referencia de la API

### `HubBreadcrumb`

El elemento raíz es una etiqueta `hub-breadcrumb` con la clase `hub-breadcrumb`. Acepta cualquier atributo HTML, una `ref` y estas props.

| Prop                  | Tipo                       | Por defecto                          | Descripción                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --------------------- | -------------------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `variant`             | `string`                   | `undefined`                          | Selecciona un **acento semántico** para los enlaces del breadcrumb y su hover. Los valores integrados (`primary`, `secondary`, `success`, `danger`, `warning`, `info`, `neutral`, `light`, `dark`) mapean a los tintes exactos del sistema de diseño; **también se acepta cualquier otra cadena**, que se resuelve a través de `--hub-sys-color-<variant>`. El elemento actual (el último) permanece siempre atenuado. Si se omite, los enlaces usan el color de enlace estándar (sin cambio visual). |
| `truncateItems`       | `boolean`                  | `false`                              | Si es `true`, recorta cada etiqueta a `--hub-breadcrumb-max-item-width` (por defecto `12rem`) con puntos suspensivos y muestra el texto completo como tooltip cuando una etiqueta desborda. Desactivado por defecto, así el layout estándar no cambia. También alcanza a una `renderItem`: el componente dibuja la caja de recorte (`span.hub-breadcrumb__custom`) alrededor del contenido que pintas, porque los estilos encapsulados no llegan a elementos que pertenecen al componente consumidor. |
| `items`               | `BreadcrumbItem[] \| null` | `null`                               | Ruta proporcionada por ti, que sustituye a la derivada del router. Es la vía para las migas que el árbol de rutas no puede expresar: un ancestro servido por otra aplicación, o una ruta compuesta a mano. Si se deja en `null`, el componente sigue leyendo `HubBreadcrumbsProvider`.                                                                                                                                                                                                                |
| `maxItems`            | `number \| undefined`      | `undefined`                          | Longitud a partir de la cual la ruta se colapsa tras un indicador. `undefined` no colapsa nunca, por larga que sea la ruta.                                                                                                                                                                                                                                                                                                                                                                           |
| `itemsBeforeCollapse` | `number`                   | `1`                                  | Migas que se conservan al principio de una ruta colapsada.                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `itemsAfterCollapse`  | `number`                   | `1`                                  | Migas que se conservan al final de una ruta colapsada, incluida la página actual.                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `collapsedAriaLabel`  | `string`                   | `'Show the hidden breadcrumb items'` | Nombre accesible del indicador colapsado. Es una prop porque es la única cadena que anuncia este componente, y la librería no incluye traducciones propias.                                                                                                                                                                                                                                                                                                                                           |

| Prop               | Tipo                                                | Por defecto | Descripción                                                            |
| ------------------ | --------------------------------------------------- | ----------- | ---------------------------------------------------------------------- |
| `renderItem`       | `(context: BreadcrumbTemplateContext) => ReactNode` |             | Pinta cada miga en lugar del enlace o el texto de serie.               |
| `onCollapsedClick` | `() => void`                                        |             | Se llama al activar el indicador plegado. La ruta se abre por sí sola. |

```tsx
<HubBreadcrumb variant="success" />
<HubBreadcrumb variant="brand" /> {/* lee var(--hub-sys-color-brand) */}
<HubBreadcrumb truncateItems />
<HubBreadcrumb maxItems={4} />
<HubBreadcrumb maxItems={4} itemsBeforeCollapse={2} itemsAfterCollapse={2} />
```

#### Plegado de rutas largas

Por encima de `maxItems` migas, las del medio se pliegan tras un botón `…`. El botón recibe el foco de teclado, se anuncia con `collapsedAriaLabel`, abre la ruta en el sitio y llama a `onCollapsedClick`. Al abrirse, el botón desaparece y el foco pasa a la primera miga que ha descubierto. Una ruta distinta vuelve a plegarse.

#### Migas que salen de la aplicación

Una miga con `href` es un ancla normal, no un enlace del router, y lleva `target`, `rel` y `download`. Una miga `_blank` sin `rel` recibe `rel="noopener noreferrer"`.

```ts
handle: { breadcrumb: { label: 'Facturas', href: 'https://legacy.example.com/invoices', target: '_blank' } }
```

```ts
const trail: BreadcrumbItem[] = [
	{ label: 'Example.com', url: '/', href: 'https://example.com', target: '_blank' },
	{ label: 'Manual', href: '/assets/handbook.pdf', download: 'handbook.pdf' },
	{ label: 'Documentación', url: '/docs' },
	{ label: 'Migas' }
];
```

#### Tooltip en las etiquetas recortadas

Con `truncateItems`, una etiqueta recortada enseña su texto completo al pasar el ratón con el atributo nativo `title`. Para el tooltip tematizable de Hub UI, da una vez el adaptador de `react-hub-ui-utils`:

```tsx
import { HubBreadcrumbTooltipProvider } from 'react-hub-ui-breadcrumbs';
import { hubTooltipAdapter } from 'react-hub-ui-utils';

<HubBreadcrumbTooltipProvider adapter={hubTooltipAdapter}>
	<App />
</HubBreadcrumbTooltipProvider>;
```

### `useHubBreadcrumbLabel(text?)`

Devuelve las props que ponen a un elemento el tooltip de desbordamiento. `HubBreadcrumb` ya lo pone en sus etiquetas y alrededor de lo que pinta `renderItem`. Úsalo cuando el tooltip tenga que decir otra cosa, como una ruta completa. Sin texto, es el contenido del elemento, y solo se enseña mientras está recortado.

```tsx
function Crumb({ item }: { item: BreadcrumbItem }) {
	const label = useHubBreadcrumbLabel(item.url);
	return <span {...label}>{item.label}</span>;
}
```

### `HubBreadcrumbsProvider`

| Prop      | Tipo                            | Descripción                                                              |
| --------- | ------------------------------- | ------------------------------------------------------------------------ |
| `matches` | `readonly HubBreadcrumbMatch[]` | Rutas que casa tu router en la ubicación actual, la más externa primero. |

### `useHubBreadcrumbs(matches?)`

Devuelve `{ breadcrumbs }`, construido con las rutas que le pases o, sin ellas, el del proveedor más cercano. `createHubBreadcrumbs(matches)` construye la misma lista fuera de un componente.

### `HubLinkProvider`

Un solo proveedor sirve para todos los componentes de Hub UI con enlaces. `react-hub-ui-utils` ofrece el mismo, para una aplicación sin migas.

| Prop        | Tipo                        | Descripción                                                                                   |
| ----------- | --------------------------- | --------------------------------------------------------------------------------------------- |
| `component` | `ElementType<HubLinkProps>` | Enlace de tu router. Recibe `href` y tiene que pasar el resto de props y la `ref` a su `<a>`. |

`useHubLink()` devuelve el componente en uso, o `'a'`.

### Adaptador de tooltip

| Export                           | Descripción                                                            |
| -------------------------------- | ---------------------------------------------------------------------- |
| `HubBreadcrumbTooltipProvider`   | Fija el `adapter` para las migas que contiene.                         |
| `HUB_BREADCRUMB_TOOLTIP_ADAPTER` | El contexto que rellena el proveedor. `null` significa `title` nativo. |
| `HubBreadcrumbTooltipAdapter`    | `attach(host: HTMLElement, text: string): HubBreadcrumbTooltipHandle`. |
| `HubBreadcrumbTooltipHandle`     | `update(text: string): void` y `destroy(): void`.                      |

### Interfaces

#### BreadcrumbItem

| Propiedad  | Tipo     | Descripción                                                                                                                        |
| ---------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `label`    | `string` | El texto resuelto que se muestra para el breadcrumb.                                                                               |
| `url`      | `string` | Opcional. El destino dentro de la aplicación, que se pasa al enlace del router. Una miga sin `url` ni `href` se dibuja como texto. |
| `data`     | `any`    | Opcional. El objeto data original de la ruta (útil para iconos, etc.).                                                             |
| `href`     | `string` | Opcional. Destino externo. Si está presente, la miga se renderiza como enlace simple en lugar del enlace del router.               |
| `target`   | `string` | Opcional. `target` del enlace (p. ej. `_blank`). Solo tiene sentido junto a `href`.                                                |
| `rel`      | `string` | Opcional. `rel` del enlace. Si se omite, una miga con `_blank` recibe igualmente `noopener noreferrer`.                            |
| `download` | `string` | Opcional. `download` del enlace: la miga apunta a un archivo que se guarda, no a una página que se abre.                           |

#### BreadcrumbRouteConfig

La forma de objeto que admite `handle.breadcrumb` en una ruta, para las migas cuyo destino está fuera del router. Las formas de cadena y de función siguen siendo válidas y son la opción correcta para una miga interna normal.

| Propiedad  | Tipo                                | Descripción                                                            |
| ---------- | ----------------------------------- | ---------------------------------------------------------------------- |
| `label`    | `string \| ((data: any) => string)` | Etiqueta estática, o función que recibe el `data` resuelto de la ruta. |
| `href`     | `string`                            | Opcional. Igual que en `BreadcrumbItem`.                               |
| `target`   | `string`                            | Opcional. Igual que en `BreadcrumbItem`.                               |
| `rel`      | `string`                            | Opcional. Igual que en `BreadcrumbItem`.                               |
| `download` | `string`                            | Opcional. Igual que en `BreadcrumbItem`.                               |

#### BreadcrumbTemplateContext

| Propiedad   | Tipo             | Descripción                                                       |
| ----------- | ---------------- | ----------------------------------------------------------------- |
| `$implicit` | `BreadcrumbItem` | El objeto del elemento actual.                                    |
| `isLast`    | `boolean`        | `true` si este elemento es el último de la lista (página actual). |

#### HubBreadcrumbMatch

| Propiedad    | Tipo      | Descripción                                              |
| ------------ | --------- | -------------------------------------------------------- |
| `pathname`   | `string`  | URL de la ruta, con las de sus padres.                   |
| `handle`     | `unknown` | Datos estáticos de la ruta. De aquí se lee `breadcrumb`. |
| `loaderData` | `unknown` | Lo que ha devuelto el loader de la ruta.                 |
| `data`       | `unknown` | Lo mismo, con su nombre antiguo.                         |

## Estilos

`react-hub-ui-breadcrumbs` es totalmente configurable mediante propiedades personalizadas CSS. Importa `react-hub-ui-breadcrumbs/styles.css` una vez.

Para un catálogo completo y actualizado de tokens, consulta la [Referencia de variables CSS](https://github.com/hub-env/hub-ui/blob/main/projects/breadcrumbs/docs/css-variables-reference.md).

### Ejemplo de personalización rápida (agnóstico de framework)

```scss
.hub-breadcrumb__list {
	--hub-breadcrumb-bg: #f8f9fa;
	--hub-breadcrumb-divider: '→';
	--hub-breadcrumb-link-color: #0d6efd;
	--hub-breadcrumb-item-active-color: #6c757d;
}
```

Con `dir="rtl"` el separador es el de `--hub-breadcrumb-divider-flipped` (`'<'` por defecto). Si cambias el carácter, cambia los dos.

### Token de acento semántico

El color del enlace sigue al token `--hub-breadcrumb-accent` (que a su vez toma por defecto el color de enlace estándar). Al definir un `variant` se re-basa este token; también puedes sobrescribirlo directamente:

```scss
/* El acento no se declara a propósito en el elemento raíz del componente, así que cualquier regla
   tuya gana sin trucos de especificidad: el elemento del breadcrumb por etiqueta o por
   clase, o un ancestro del que lo herede. Un `variant` sigue ganando a ambos, que para eso
   está. Los demás tokens conservan sus valores por defecto en `.hub-breadcrumb`, así que esos van en
   el propio elemento del breadcrumb o en `.hub-breadcrumb__list`. */
hub-breadcrumb {
	--hub-breadcrumb-accent: var(--hub-sys-color-info);
}
```

### Anillo de foco e indicador colapsado

El foco de teclado se dibuja con el anillo del sistema de diseño, de modo que el foco de un breadcrumb se ve como el foco de cualquier otro elemento de la aplicación. Se retinta sin tocar el `outline`:

```scss
/* Estos valores por defecto se declaran en el elemento raíz, así que la sobrescritura debe caer en
   el propio elemento del breadcrumb o dentro de él: un valor definido en un ancestro nunca
   les llega. (El acento es la excepción: se deja sin declarar a propósito, así que sí se
   hereda.) */
.hub-breadcrumb__list {
	--hub-breadcrumb-focus-ring-color: rgba(25, 135, 84, 0.35);
	--hub-breadcrumb-focus-ring-width: 0.25rem;
	--hub-breadcrumb-focus-ring-radius: 0.25rem;
	--hub-breadcrumb-link-focus-color: #146c43;
	--hub-breadcrumb-focus-bg: rgba(25, 135, 84, 0.08);

	/* El botón `…` que aparece cuando `maxItems` pliega la ruta */
	--hub-breadcrumb-collapsed-color: #6c757d;
	--hub-breadcrumb-collapsed-hover-color: #146c43;
	--hub-breadcrumb-collapsed-bg: transparent;
	--hub-breadcrumb-collapsed-hover-bg: rgba(25, 135, 84, 0.08);
}
```

### Integración con Bootstrap (opcional)

```scss
.hub-breadcrumb__list {
	--hub-breadcrumb-bg: var(--bs-light);
	--hub-breadcrumb-link-color: var(--bs-primary);
	--hub-breadcrumb-link-hover-color: var(--bs-primary-text-emphasis);
	--hub-breadcrumb-item-active-color: var(--bs-secondary-color);
}
```

### Tematización con el mixin Sass `hub-breadcrumb-theme()`

Para un tema en una sola llamada que ajuste la superficie, el espaciado, el separador, el color del elemento actual, los enlaces y el acento, usa el mixin `hub-breadcrumb-theme()`. Cada parámetro es opcional y vale `null` por defecto, de modo que solo se emiten como sobrescrituras `--hub-breadcrumb-*` los que pases. Está basado en tokens y no depende de Bootstrap.

Inclúyelo sobre el elemento de `HubBreadcrumb`. Los valores por defecto no tienen
especificidad, así que cualquier selector que llegue a ese elemento gana. Una clase en un
envoltorio no llega al componente, porque una declaración en el elemento siempre gana a un
valor heredado.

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
		// mantén las comillas interiores — alimenta `content` de CSS
		$accent: var(--hub-sys-color-info)
	);
}
```

Una llamada que solo pase `$accent` es la excepción: el acento no se declara en el host, así
que puede vivir en un ancestro y aun así recolorear los enlaces.

## Changelog

Consulta [CHANGELOG.md](./CHANGELOG.md).

## Contribuir

Las incidencias y los pull requests se reciben en https://github.com/hub-env/hub-ui.

## Apoyo

Si este proyecto te resulta útil y quieres apoyar su desarrollo, puedes invitarme a un café:

[!["Buy Me A Coffee"](https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png)](https://buymeacoffee.com/carlosmorcillo)

- **Incidencias**: [GitHub Issues](https://github.com/hub-env/hub-ui/issues)
- **Autor**: [Carlos Morcillo Fernández](https://www.carlosmorcillo.com)

## Soporte comercial

Mantengo estas librerías yo mismo: soy [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), arquitecto frontend autónomo, y trabajo con equipos que construyen y mantienen aplicaciones frontend.

Si tu equipo depende de Hub-UI y necesita más de lo que se resuelve en un hilo de incidencias, eso es a lo que me dedico: auditorías de arquitectura, sistemas de diseño, migraciones de Angular y mentoría de equipos. Cuando el proyecto pide además diseño y un equipo completo, lo llevo por [Frog Hub](https://froghub.es), mi estudio de desarrollo.

Aquí están [los servicios](https://www.carlosmorcillo.com/servicios/) y aquí puedes [contarme tu proyecto](https://www.carlosmorcillo.com/contacto/).

## Licencia

Este proyecto está licenciado bajo la licencia MIT.
