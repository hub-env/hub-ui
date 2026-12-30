# react-hub-ui-paginable

**Español** | [English](./README.md)

## Documentación y ejemplos en vivo

Este paquete forma parte de [Hub UI](https://hubui.dev/en/?framework=react), una colección de bibliotecas de componentes.

- Documentación: https://hubui.dev/en/paginable/overview/?framework=react
- Ejemplos en vivo: https://hubui.dev/en/paginable/examples/?framework=react
- Hub UI: https://hubui.dev/en/?framework=react
- Hub UI en GitHub (incidencias, roadmap y cómo contribuir): https://github.com/hub-env/hub-ui

## 🧩 Familia de bibliotecas `react-hub-ui`

Esta biblioteca forma parte del ecosistema **Hub UI**:

- [react-hub-ui-action-sheet](https://www.npmjs.com/package/react-hub-ui-action-sheet)
- [react-hub-ui-avatar](https://www.npmjs.com/package/react-hub-ui-avatar)
- [react-hub-ui-badges](https://www.npmjs.com/package/react-hub-ui-badges)
- [react-hub-ui-board](https://www.npmjs.com/package/react-hub-ui-board)
- [react-hub-ui-breadcrumbs](https://www.npmjs.com/package/react-hub-ui-breadcrumbs)
- [react-hub-ui-buttons](https://www.npmjs.com/package/react-hub-ui-buttons)
- [react-hub-ui-calendar](https://www.npmjs.com/package/react-hub-ui-calendar)
- [ng-hub-ui-ds](https://www.npmjs.com/package/ng-hub-ui-ds)
- [react-hub-ui-forms](https://www.npmjs.com/package/react-hub-ui-forms)
- [react-hub-ui-history](https://www.npmjs.com/package/react-hub-ui-history)
- [react-hub-ui-milestones](https://www.npmjs.com/package/react-hub-ui-milestones)
- [react-hub-ui-modal](https://www.npmjs.com/package/react-hub-ui-modal)
- [react-hub-ui-nav](https://www.npmjs.com/package/react-hub-ui-nav)
- [react-hub-ui-paginable](https://www.npmjs.com/package/react-hub-ui-paginable) ← Estás aquí
- [react-hub-ui-panels](https://www.npmjs.com/package/react-hub-ui-panels)
- [react-hub-ui-portal](https://www.npmjs.com/package/react-hub-ui-portal)
- [react-hub-ui-skeleton](https://www.npmjs.com/package/react-hub-ui-skeleton)
- [react-hub-ui-sortable](https://www.npmjs.com/package/react-hub-ui-sortable)
- [react-hub-ui-spreadsheet](https://www.npmjs.com/package/react-hub-ui-spreadsheet)
- [react-hub-ui-stepper](https://www.npmjs.com/package/react-hub-ui-stepper)
- [react-hub-ui-utils](https://www.npmjs.com/package/react-hub-ui-utils)

---

## 📋 Índice

- [🚀 Inicio rápido](#-inicio-rápido)
- [✨ Inspiración](#-inspiración)
- [📦 Descripción](#-descripción)
- [🎯 Funcionalidades](#-funcionalidades)
- [🏗️ Arquitectura de componentes](#️-arquitectura-de-componentes)
- [🚀 Instalación](#-instalación)
- [⚙️ Uso](#️-uso)
- [🏗️ Configuración de cabeceras de tabla](#️-configuración-de-cabeceras-de-tabla-paginabletableheader)
- [🔧 Columnas redimensionables](#-columnas-redimensionables)
- [📱 Layouts](#-layouts)
- [🎪 Componentes adicionales](#-componentes-adicionales)
- [🪄 Referencia de API](#-referencia-de-api)
- [🎠 Plantillas](#-plantillas)
- [🧩 Estilos](#-estilos)
- [⚡ Consejos de rendimiento](#-consejos-de-rendimiento)
- [🔧 Solución de problemas](#-solución-de-problemas)
- [♿ Accesibilidad](#-accesibilidad)
- [🧪 Guía de testing](#-guía-de-testing)
- [📚 Guía de migración](#-guía-de-migración)
- [❓ FAQ](#-faq)
- [🔍 Filtros personalizados](#-filtros-personalizados-renderfilter)
- [🧠 Paginación y gestión de datos](#-paginación-y-gestión-de-datos)
- [🧬 Interfaz PaginationState](#-interfaz-paginationstatet)
- [🌍 Internacionalización y traducciones](#-internacionalización-y-traducciones)
- [📊 Changelog](#-changelog)
- [🤝 Contribuir](#-contribuir)
- [☕ Soporte](#-soporte)
- [🏆 Colaboradores](#-colaboradores)
- [📄 Licencia](#-licencia)

---

## 🚀 Inicio rápido

### 1. Instalar

```bash
npm install react-hub-ui-paginable react-hub-ui-utils
```

### 2. Importar

```tsx
import { HubPaginableProvider, HubTable } from 'react-hub-ui-paginable';
import 'react-hub-ui-paginable/styles.css';
```

### 3. Usar

`HubPaginableProvider` aporta los textos propios y los valores por defecto de la aplicación.

```tsx
<HubPaginableProvider>
	<HubTable
		headers={[
			{ property: 'name', title: 'Nombre' },
			{ property: 'email', title: 'Correo' }
		]}
		data={[{ name: 'John', email: 'john@example.com' }]}
	/>
</HubPaginableProvider>
```

### 4. Funcionalidades avanzadas

```tsx
const [searchTerm, setSearchTerm] = useState('');
const [page, setPage] = useState<number | null>(1);

<HubTable
	headers={headers}
	data={data}
	selectable
	multiple
	searchTerm={searchTerm}
	onSearchTermChange={setSearchTerm}
	page={page}
	onPageChange={setPage}
/>;
```

---

## Sinergia con los controles de formulario (opcional, agnóstica)

La tabla pinta su buscador y su selector de filas por página con controles nativos. No depende de ninguna biblioteca de
formularios. Con el adaptador de `react-hub-ui-forms` pasan a ser campos de Hub:

```tsx
import { HubPaginableFormControlsProvider } from 'react-hub-ui-paginable';
import { hubFormControlAdapter } from 'react-hub-ui-forms';

<HubPaginableFormControlsProvider adapter={hubFormControlAdapter}>
	<App />
</HubPaginableFormControlsProvider>;
```

Para limitarlo a una tabla, se rodea solo esa tabla. `useHubPaginableControl` pinta un control con el adaptador en uso.

## Sinergia con las acciones de fila (opcional, agnóstica)

La tabla pinta los botones y menús de cada fila. El adaptador de `react-hub-ui-buttons` los pinta con sus componentes,
que colocan el menú, lo cierran al pulsar fuera o con Escape y siguen el desplazamiento:

```tsx
import { HubPaginableActionsProvider } from 'react-hub-ui-paginable';
import { hubActionsAdapter } from 'react-hub-ui-buttons';

<HubPaginableActionsProvider adapter={hubActionsAdapter}>
	<App />
</HubPaginableActionsProvider>;
```

La declaración de las acciones no cambia. El adaptador las recibe resueltas para la fila: las ocultas no llegan y los
valores que llegan más tarde son planos. En una tabla estrecha se le pide además plegar las acciones de una fila tras un
solo disparador (`actionsMenu`, desactivado por defecto, mismos valores que `list`) y las acciones en lote tras otro.
Una fila con una sola acción la mantiene a la vista. `useHubPaginableActions` pinta una lista de acciones con el
adaptador.

---

## ✨ Inspiración

La biblioteca cubre listas, tablas y paginación configurables y pintables a tu manera, con accesibilidad incluida.

## 📦 Descripción

`react-hub-ui-paginable` tiene tres componentes principales:

- **`HubTable`**: tabla de datos con paginación, filtros, orden y selección.
- **`HubPaginableList`**: lista jerárquica con elementos plegables, selección, arrastrar y soltar y contenido propio.
- **`HubPaginator`**: controles de paginación independientes.
- **Otros**: `HubPaginableIcon`, `HubDropdown`, `HubPaginableTableDropdown`, `HubPaginableTableRangeInput` y los filtros
  de menú de la tabla.

---

## 🎯 Funcionalidades

### Funcionalidades centrales

- **📊 Entrada de datos flexible**: un array, un `PaginationState` o un `resource`.
- **🔍 Filtros** por columna de tipo texto, desplegable, booleano, rango de fechas y rango numérico.
- **📋 Orden** ascendente y descendente, con indicadores.
- **☑️ Selección** de una o varias filas, acciones en lote, controlada o no.
- **📈 Filas desplegables** con contenido propio.
- **📄 Paginación** en el navegador para un array, o en el servidor con `totalItems` o un `PaginationState`.
- **🎨 Props de pintado** para cabeceras, celdas, filtros y estados vacío, de carga y de error.
- **📱 Layouts adaptables** de lista y cuadrícula.
- **♿ Accesibilidad**: etiquetas ARIA y teclado.
- **🌍 Internacionalización** con traducciones incluidas.

### Funcionalidades avanzadas

- **📌 Columnas fijas** al principio o al final.
- **🎭 Visibilidad de columnas** por valor, función, promesa o flujo.
- **🔘 Acciones de fila** con menús y condiciones.
- **🔍 Filtros de menú** con varias reglas unidas por Y u O, comprobación de nulos y modos de coincidencia.
- **📋 Listas jerárquicas** con nodos plegables.
- **↔️ Variables de la barra inferior** para ordenar paginador, ajustes e información.

## 🏗️ Arquitectura de componentes

### Estructura de la librería

```
react-hub-ui-paginable
├── HubTable, HubPaginableList, HubPaginator
├── HubPaginableIcon, HubDropdown, HubPaginableTableDropdown, HubPaginableTableRangeInput
├── HubPaginableProvider, HubPaginableActionsProvider, HubPaginableFormControlsProvider, HubTableTooltipProvider
└── useHubPaginableActions, useHubPaginableControl, useHubResizable, useHubTableTooltip
```

### Relaciones entre componentes

`HubTable` pinta la fila de cabecera (orden, filtros de menú, tiradores), la fila de filtros, los registros (con
`renderRow`, `renderCell` y `renderExpandingRow`), los estados y el `HubPaginator`.

### Arquitectura de flujo de datos

Búsqueda, filtros, orden y página son props. Cada uno puede ser controlado (`page` con `onPageChange`) o quedar en el
componente (`defaultPage`). Con un array, la tabla busca, filtra, ordena y pagina en memoria.

## 🚀 Instalación

```bash
npm install react-hub-ui-paginable react-hub-ui-utils
```

`ng-hub-ui-ds` es un peer opcional con las variables de diseño.

## ⚙️ Uso

### Configuración básica de tabla

```tsx
import { useState } from 'react';
import { HubTable, type PaginableTableHeader, type PaginableTableOrdination } from 'react-hub-ui-paginable';

const headers: PaginableTableHeader[] = [
	{ property: 'name', title: 'Nombre', sortable: true, filter: { type: 'text', placeholder: 'Buscar...' } },
	{ property: 'email', title: 'Correo', align: 'center' },
	{ property: 'status', title: 'Estado', filter: { type: 'dropdown', options: ['Activo', 'Inactivo'] } }
];

export function Users({ users, total }: { users: User[]; total: number }) {
	const [page, setPage] = useState<number | null>(1);
	const [filters, setFilters] = useState<Record<string, {}> | null>({});
	const [ordination, setOrdination] = useState<PaginableTableOrdination>();

	return (
		<HubTable<User>
			headers={headers}
			data={users}
			page={page}
			onPageChange={setPage}
			totalItems={total}
			selectable
			multiple
			filters={filters}
			onFiltersChange={setFilters}
			ordination={ordination}
			onOrdinationChange={setOrdination}
			debounce={300}
		/>
	);
}
```

### Uso del componente de lista

```tsx
<HubPaginableList
	items={items}
	selectable
	bindLabel="name"
	bindChildren="children"
	options={{ collapsed: false, searchable: true }}
	clickFn={onItemClick}
	renderItem={({ data, depth }) => <span style={{ marginLeft: depth * 20 }}>{data.name}</span>}
/>
```

### Uso del componente lista como cards

```tsx
<HubPaginableList
	items={products}
	bindLabel="name"
	bindChildren="children"
	options={{ display: 'cards', searchable: true, collapsed: true }}
/>
```

### Paginador independiente

```tsx
<HubPaginator page={page} onPageChange={setPage} numberOfPages={totalPages} />
```

## 🏗️ Configuración de cabeceras de tabla (`PaginableTableHeader`)

`headers` admite nombres de propiedad u objetos `PaginableTableHeader`.

### Configuración básica de cabeceras

```ts
const headers: PaginableTableHeader[] = [
	{ property: 'name', title: 'Nombre', sortable: true },
	{ property: 'email', title: 'Correo', align: 'center', wrapping: 'nowrap' },
	{ property: 'status', title: 'Estado', align: 'end' }
];
```

### Referencia de propiedades de cabecera

| Propiedad              | Tipo                                                     | Descripción                                     | Por defecto   |
| ---------------------- | -------------------------------------------------------- | ----------------------------------------------- | ------------- |
| `property`             | `string`                                                 | **Obligatoria.** Propiedad del dato.            |               |
| `title`                | `string`, flujo o promesa                                | Título de la columna.                           | `property`    |
| `icon`                 | `string \| Icon`                                         | Icono de la cabecera.                           |               |
| `align`                | `'start' \| 'end' \| 'center'`                           | Alineación.                                     | `'start'`     |
| `sortable`             | `boolean`                                                | Permite ordenar.                                | `false`       |
| `wrapping`             | `'wrap' \| 'nowrap'`                                     | Salto de línea.                                 | `'wrap'`      |
| `sticky`               | `'start' \| 'end'`                                       | Columna fija.                                   |               |
| `buttons`              | `Array<PaginableActionButton \| PaginableTableDropdown>` | Acciones de fila.                               |               |
| `filter`               | filtro de entrada, desplegable o booleano                | Filtro de la columna.                           |               |
| `onlyButtons`          | `boolean`                                                | Columna solo de botones.                        | `false`       |
| `hidden`               | `boolean \| función`                                     | Visibilidad.                                    | `false`       |
| `width`                | `number \| string`                                       | Píxeles o cualquier longitud CSS.               |               |
| `minWidth`, `maxWidth` | `number`                                                 | Límites al redimensionar, en píxeles.           | `48`, ninguno |
| `resizable`            | `boolean`                                                | Sustituye a `resizableColumns` en esta columna. |               |

### Control de visibilidad de columnas (`hidden`)

#### 1. Visibilidad booleana estática

```ts
{ property: 'notes', title: 'Notas internas', hidden: true }
```

#### 2. Visibilidad dinámica basada en funciones

```ts
{ property: 'salary', title: 'Sueldo', hidden: () => role !== 'admin' }
```

#### 3. Visibilidad asíncrona basada en promesas

```ts
{ property: 'secret', hidden: () => permissions.check('view.secret').then((ok) => !ok) }
```

Una columna que responde con una promesa o un flujo sigue visible hasta que diga lo contrario. La función se consulta
una vez por definición; para volver a consultarla hay que crear la definición de nuevo.

#### 4. Visibilidad reactiva basada en flujos

```ts
{ property: 'live', hidden: () => showLive$ }
```

Sirve cualquier objeto con `subscribe`.

#### 5. Lógica de visibilidad compleja

```ts
{ property: 'description', hidden: () => isMobile || isLoading || !preferences.optionalColumns }
```

#### Ejemplo de uso

```tsx
const headers = useMemo<PaginableTableHeader[]>(
	() => [
		{ property: 'name', title: 'Nombre' },
		{ property: 'email', title: 'Correo', hidden: !showAdvanced }
	],
	[showAdvanced]
);

<button type="button" onClick={() => setShowAdvanced(!showAdvanced)}>Mostrar columnas</button>
<HubTable headers={headers} data={users} />;
```

### Gestión dinámica de columnas

```tsx
const headers = useMemo(
	() =>
		available
			.filter((column) => column.required || selected.has(column.key))
			.map((column) => ({ property: column.key, title: column.label })),
	[selected]
);
```

### Buenas prácticas para visibilidad de columnas

1. Memoriza `headers`.
2. Ofrece un control para elegir columnas.
3. Guarda la preferencia si debe sobrevivir a una recarga.
4. Oculta en pantallas pequeñas las columnas que no sean esenciales.
5. Usa `hidden` para permisos y mantén la comprobación real en el servidor.

## 🔧 Columnas redimensionables

`resizableColumns` (o `defaults.resizableColumns` en el proveedor) pone un tirador al final de cada columna de datos. Las
de solo botones y la de selección no lo tienen; `resizable` en una cabecera lo quita o lo pone.

```tsx
const [headers, setHeaders] = useState<Array<PaginableTableHeader | string>>(initial);

<HubTable headers={headers} onHeadersChange={setHeaders} data={rows} resizableColumns onColumnResize={save} />;
```

- **El ancho vive en la definición de la columna.** Al terminar se escribe en píxeles en las cabeceras. Con `headers`
  controlado solo permanece si `onHeadersChange` lo guarda; con `defaultHeaders` se encarga la tabla. `onColumnResize`
  se llama una vez por gesto terminado y por cada paso de teclado, nunca durante el arrastre.
- **Para cambiar un ancho** se da un `width` nuevo en un array nuevo.
- **Teclado:** el tirador es un `role="separator"` enfocable. Izquierda y derecha mueven 10 px (con Mayús, 50 px), Inicio
  y Fin van a `minWidth` y `maxWidth`. En RTL las flechas se invierten.
- Cualquier ancho en cualquier columna pasa la tabla a `table-layout: fixed`.

`useHubResizable` añade un tirador a una celda de cabecera propia.

## 📱 Layouts

Una tabla pinta sus registros como **tabla**, **lista** de tarjetas o **cuadrícula**. `list`, `grid` y `actionsMenu`
deciden cuándo, midiendo **el ancho de la propia tabla**.

| Valor                               | Significado                                                                              |
| ----------------------------------- | ---------------------------------------------------------------------------------------- |
| `false` (por defecto)               | Nunca.                                                                                   |
| `true`                              | Siempre, también en el servidor.                                                         |
| `'sm'` `'md'` `'lg'` `'xl'` `'xxl'` | Mientras la tabla mida menos de 576, 768, 992, 1200 o 1400 px.                           |
| Longitud CSS (`'36rem'`)            | Mientras mida menos. Un valor no válido queda desactivado y avisa una vez en desarrollo. |

```tsx
<HubTable headers={headers} data={rows} grid="lg" list="sm" />
```

- **Qué layout gana.** El disparador activo más estrecho; en empate, la lista.
- **Tarjetas automáticas.** Cada columna se apila como `título: valor`. Las acciones y la casilla de selección se
  mantienen.
- **Una fila de controles sobre las tarjetas**: búsqueda, tu `toolbar`, un botón que despliega los filtros y un selector
  de orden. Debajo, seleccionar todo y las acciones en lote.
- <a id="layouts-toolbar"></a>**Tus botones.** `toolbar` es un nodo que solo se pinta con tarjetas.

    ```tsx
    <HubTable
    	list="sm"
    	toolbar={
    		<button type="button" onClick={openFilters}>
    			Filtros
    		</button>
    	}
    />
    ```

- **Tu tarjeta.** `renderCard` sustituye a las líneas por columna. Selección, acciones y clic siguen siendo de la tabla.

    ```tsx
    <HubTable grid="lg" list="sm" renderCard={({ data }) => <strong>{data.name}</strong>} />
    ```

- Un `ResizeObserver` mide el ancho y la tabla pone `hub-table--cards`, `hub-table--list` y `hub-table--grid`.
- **Accesibilidad:** el marcado sigue siendo una tabla, con roles ARIA explícitos mientras hay tarjetas.
- Un valor vacío se pinta como una raya. Un `0`, un `false` o un icono cuentan como valor.
- **No se convierten** las filas pintadas con `renderRow`.
- **Estilos:** las tarjetas leen las variables `--hub-table-list-*` y la cuadrícula añade `--hub-table-grid-min-width` y
  `--hub-table-grid-gap`.

## 🎪 Componentes adicionales

### Componente de iconos (`HubPaginableIcon`)

Pinta el descriptor `Icon` de la configuración de la tabla: una cadena de clases, o `{ type, value, variant }` para
FontAwesome, Material y Bootstrap.

```tsx
<HubPaginableIcon config={{ type: 'font-awesome', value: 'user' }} />
<HubPaginableIcon config={{ type: 'material', value: 'person', variant: 'outlined' }} />
<HubPaginableIcon config={{ type: 'bootstrap', value: 'person-fill' }} />
```

### Menús de fila (`PaginableTableDropdown`)

Un menú de fila es configuración en `header.buttons` o `batchActions`.

```ts
{
	property: 'actions',
	buttons: [{ title: 'Más', buttons: [{ title: 'Archivar', handler: archive }] }]
}
```

`HubPaginableTableDropdown` pinta uno por separado y `HubDropdown` es un botón que abre un menú sobre la página. Con un
adaptador de acciones, la tabla pinta los menús con él.

#### Aspecto (`variant` / `color`)

`variant`: `'default' | 'solid' | 'soft' | 'outline' | 'ghost'`. `color`: un rol semántico (`primary`, `success`,
`danger`...) o cualquier cadena. `default` no lleva color.

### Componente de rango (`HubPaginableTableRangeInput`)

Dos campos para un rango de números o fechas.

```tsx
<HubPaginableTableRangeInput type="date" label="Alta" value={range} onValueChange={setRange} />
```

### Filtros de menú (automáticos en `mode: 'menu'`)

Una columna con `filter.mode: 'menu'` tiene un botón en la cabecera que abre un panel de reglas.

### Botones de acción

```ts
{
	icon: 'fa-edit',
	title: 'Editar',
	handler: (row) => edit(row.data),
	hidden: (row) => !row.data.canEdit,
	disabled: (row) => row.data.locked
}
```

Campos: `title`, `label`, `icon`, `handler`, `hidden`, `disabled`, `variant`, `color`, `classlist`, `tooltip`,
`holdToConfirm` y `holdLabel`. Los dos últimos necesitan un adaptador de acciones. `disabled` solo se aplica a las
acciones de fila; una acción en lote se rechaza cuando no hay selección.

#### Botones de acción con traducciones reactivas

`title`, `label`, `tooltip` y `holdLabel` admiten una promesa o un flujo.

```ts
{ title: translate('edit'), handler: edit }
```

`useHubTableTooltip` y `HubTableTooltipProvider` deciden quién pinta las etiquetas de los controles de fila. Sin
proveedor son atributos `title` nativos.

### Filtros de columna

#### Filtro de texto

```ts
filter: { type: 'text', placeholder: 'Nombre...' }
```

#### Filtro desplegable

```ts
filter: { type: 'dropdown', options: categories$, bindLabel: 'name', bindValue: 'id' }
```

`options` es un array, una promesa o un flujo.

#### Filtro booleano

```ts
filter: { type: 'boolean', trueLabel: 'Verificado', falseLabel: 'Sin verificar' }
```

#### Filtro de rango de fechas

```ts
filter: {
	type: 'date-range';
}
```

#### Filtro de rango numérico

```ts
filter: {
	type: 'number-range';
}
```

### Modos de filtro

`mode: 'row'` (por defecto) pinta el campo bajo la cabecera. `mode: 'menu'`, en un panel. `key` cambia el nombre de la
entrada en `filters`.

### Forma del valor en filtros de menú

```ts
{ operator: 'and', rules: [{ matchMode: 'contains', value: 'ada' }] }
```

Los operadores y modos se exportan como `MenuFilterOperators`, `StringMatchModes`, `NumberMatchModes`,
`DateMatchModes`, `BooleanMatchModes` y `NullMatchModes`.

### Tipos de filtro disponibles

`MenuFilterInputType` los enumera: `text`, `number`, `date`, `boolean`, `dropdown`, `date-range` y `number-range`.

## 🪄 Referencia de API

### Componente de tabla (`HubTable`)

#### Props

Los valores controlados tienen su gemelo `default…` para el uso no controlado.

| Prop                                                       | Tipo                                                        | Por defecto         |
| ---------------------------------------------------------- | ----------------------------------------------------------- | ------------------- |
| `headers` / `defaultHeaders`                               | `Array<PaginableTableHeader \| string>`                     | `[]`                |
| `data`                                                     | `T[] \| PaginationState`                                    |                     |
| `resource`                                                 | `{ value(), isLoading(), error() }`, prevalece sobre `data` |                     |
| `page` / `defaultPage`                                     | `number \| null`                                            | `null`              |
| `perPage` / `defaultPerPage`                               | `number \| null`                                            | `10`                |
| `totalItems` / `defaultTotalItems`                         | `number \| null`                                            | `null`              |
| `perPageOptions`                                           | `number[]`                                                  | `[10, 20, 50, 100]` |
| `paginate`                                                 | `boolean`                                                   | `true`              |
| `paginationPosition`                                       | `'top' \| 'bottom' \| 'both'`                               | `'bottom'`          |
| `paginationInfo`                                           | `boolean`                                                   | `true`              |
| `searchable`                                               | `boolean`                                                   | `true`              |
| `searchTerm` / `defaultSearchTerm`                         | `string`                                                    | `''`                |
| `searchFn`                                                 | `(item, term) => boolean`                                   |                     |
| `debounce`                                                 | `number` (ms)                                               | `0`                 |
| `filters` / `defaultFilters`                               | `Record<string, unknown> \| null`                           | `{}`                |
| `ordination` / `defaultOrdination`                         | `{ property, direction }`                                   |                     |
| `selectable`                                               | `SelectionTypes \| boolean \| null`                         | `null`              |
| `multiple`, `selectWhileSelecting`                         | `boolean`                                                   | `false`             |
| `value` / `defaultValue`                                   | un valor o una lista                                        |                     |
| `bindValue`                                                | `string`                                                    |                     |
| `compareFn`                                                | `(a, b) => boolean`                                         |                     |
| `name`, `disabled`                                         | nombre de formulario; desactiva seleccionar todo            |                     |
| `batchActions`                                             | acciones sobre la selección                                 | `[]`                |
| `clickFn`                                                  | `(event) => void`                                           |                     |
| `rowClass`                                                 | `string \| (item) => string`                                |                     |
| `loading` / `defaultLoading`, `error` / `defaultError`     | estados                                                     |                     |
| `loadingComponent`, `errorComponent`, `noResultsComponent` | componentes de los estados                                  |                     |
| `resizableColumns`                                         | `boolean`                                                   | `false`             |
| `stickyActions`, `stickyHeader`, `flush`, `flushFields`    | `boolean`                                                   | `false`             |
| `responsive`                                               | punto de ruptura                                            |                     |
| `list`, `grid`, `actionsMenu`                              | `boolean \| punto de ruptura \| longitud CSS`               | `false`             |
| `toolbar`                                                  | `ReactNode`                                                 |                     |
| `options`                                                  | `{ striped, hoverableRows, variant, rtl, scrollable }`      | `{}`                |

#### Eventos

`onHeadersChange`, `onColumnResize`, `onPageChange`, `onPerPageChange`, `onTotalItemsChange`, `onSearchTermChange`,
`onFiltersChange`, `onOrdinationChange`, `onValueChange`, `onLoadingChange` y `onErrorChange`.

#### Ref

`ref` da `element`, `clearSearch`, `clearFilters`, `sort`, `toggle`, `toggleAll`, `toggleExpandedRow`, `markSelected`,
`emitValue`, `transformIntoRow`, `ariaSortFor`, `columnName`, `batchActionLabel`, `actionAccent`, `initializeFilterFG` y
`_getRowClass`.

```tsx
const table = useRef<HubTableHandle<User>>(null);
<HubTable ref={table} data={users} />;
table.current?.clearFilters();
```

### Componente de lista (`HubPaginableList`)

#### Props

| Prop                                                                                                  | Tipo                         |
| ----------------------------------------------------------------------------------------------------- | ---------------------------- |
| `items`, `resource`                                                                                   | registros o petición         |
| `bindValue`, `bindLabel`, `bindChildren`                                                              | nombres de propiedad         |
| `selectable`, `value` / `defaultValue`, `name`, `disabled`                                            | selección                    |
| `searchTerm` / `defaultSearchTerm`, `searchFn`                                                        | búsqueda                     |
| `paginate`, `page`, `perPage`, `perPageOptions`, `totalItems` (y `default…`)                          | paginación                   |
| `sortable`, `dragGroup`, `sortDisabled`, `canDropInto`, `keyboardSortable`, `connected`               | arrastrar y soltar, conector |
| `options`, `batchActions`, `clickFn`, `rowClass`, `flush`                                             | aspecto y acciones           |
| `loading`, `error` y sus `default…`, `loadingComponent`, `errorComponent`, `noResultsComponent`       | estados                      |
| `renderItem`, `renderNoResults`, `renderLoading`, `renderError`, `renderPlaceholder`, `renderPreview` | contenido                    |

`useHubListDragHandle` da la clase de un tirador de arrastre.

#### Eventos

`onValueChange`, `onSearchTermChange`, `onPageChange`, `onPerPageChange`, `onTotalItemsChange`, `onLoadingChange`,
`onErrorChange` y `onSorted`.

### Componente paginador (`HubPaginator`)

#### Props

| Prop                                   | Tipo                                                             |
| -------------------------------------- | ---------------------------------------------------------------- |
| `page` / `defaultPage`, `onPageChange` | página actual                                                    |
| `numberOfPages`                        | `number \| null`; sin él solo se ofrecen anterior y siguiente    |
| `rtl`                                  | `boolean`                                                        |
| `placement`                            | `'top' \| 'bottom' \| null`, nombra la navegación cuando hay dos |

## 🎠 Plantillas

React recibe funciones como props, por propiedad de la columna cuando la columna importa.

### 🔠 renderHeader

```tsx
renderHeader={{ name: ({ header }) => <strong>{header.title as string}</strong> }}
```

### 📄 renderCell

```tsx
renderCell={{ name: ({ item, property }) => <a href={`/users/${item.id}`}>{property}</a> }}
```

El contexto es `{ header, item, row, property }`.

### 🃏 renderCard

```tsx
renderCard={({ data, index }) => <span>{index}: {data.name}</span>}
```

### 🚫 renderNoResults

```tsx
renderNoResults={({ filters }) => <p>Sin resultados</p>}
```

### ⏳ renderLoading

```tsx
renderLoading={() => <Spinner />}
```

### ❌ renderError

```tsx
renderError={({ error }) => <p>{String(error)}</p>}
```

### 📂 renderRow

```tsx
renderRow={({ row, index }) => <tr><td>{index}: {row.data.name}</td></tr>}
```

`renderExpandingRow={({ row, colspan }) => ...}` pinta elementos `tr` bajo un registro desplegado y añade la columna que
lo despliega.

El contenido de un estado también puede ser un componente, por tabla (`loadingComponent`) o para toda la aplicación
(`states` en la configuración del proveedor). `HubPaginableStateOutlet` elige entre la prop de pintado y esos
componentes.

## 🧩 Estilos

El catálogo de variables está en la
[referencia de variables CSS](https://github.com/hub-env/hub-ui/blob/main/projects/paginable/docs/css-variables-reference.md).
El paginador de una tabla o lista lee las variables `--hub-paginator-*`.

### 🔗 Cómo incluir los estilos en tu aplicación

```ts
import 'react-hub-ui-paginable/styles.css';
```

Los mixins SCSS se importan desde `react-hub-ui-paginable/styles`.

### 🎛 Ejemplo rápido de personalización

```scss
.hub-table {
	--hub-table-border-radius: 0.5rem;
	--hub-table-hover-bg: rgba(13, 110, 253, 0.08);
}

.hub-paginator {
	--hub-paginator-link-active-bg: #0d6efd;
}
```

### 🖼 Los glifos también son variables

Las flechas de orden, los desplegadores, las puntas de flecha, la lupa y las del paginador son SVG en línea guardados en
variables CSS y pintados como máscaras. Las familias son `--hub-table-icon-*`, `--hub-list-icon-*`,
`--hub-paginator-icon-*`, `--hub-filter-icon-*` y `--hub-table-dropdown-icon-*`.

```scss
hub-list {
	--hub-list-icon-color: #6c757d;
}
```

### 🔗 Lista conectada (`connected`)

`connected` dibuja una línea entre elementos consecutivos. Se ajusta con `--hub-list-connector-color`, `-width`,
`-style` y `-offset`.

### Dónde se pone un token

En el elemento, en un contenedor o en `:root`. La biblioteca no declara valores propios.

```scss
:root {
	--hub-table-border-radius: 0.5rem;
}
```

### 🧩 Mixins SCSS

```scss
@use 'react-hub-ui-paginable/styles/mixins/table-theme' as *;
@use 'react-hub-ui-paginable/styles/mixins/list-theme' as *;
```

#### `hub-table-theme(…)`

Parámetros: `$accent`, `$bg`, `$color`, `$border-color`, `$hover-bg`, `$hover-color`, `$selected-bg`,
`$selected-color`, `$striped-bg`, `$striped-color`, `$border-width`, `$border-radius`, `$cell-padding-x`,
`$cell-padding-y` y los del pie (`$footer-gap`, `$footer-justify`, `$footer-align`, `$footer-wrap`,
`$footer-padding-block`, `$footer-padding-inline`, `$footer-spacing`). Todos son opcionales.

```scss
.invoices-table {
	@include hub-table-theme($accent: var(--hub-sys-color-success), $border-radius: 0.5rem);
}
```

#### `hub-list-theme(…)`

Parámetros de color, borde, densidad, tarjetas y pie, todos opcionales.

```scss
.team-list {
	@include hub-list-theme($accent: var(--hub-sys-color-success), $gap: 0.5rem);
}
```

### Estilado dinámico de filas (`rowClass`)

Una cadena se aplica a todas las filas; una función recibe el registro.

#### Ejemplo en tabla: destacar usuarios inactivos

```tsx
<HubTable data={users} rowClass={(user) => (user.status === 'inactive' ? 'row-inactive' : '')} />
```

```scss
.hub-table__body-row.row-inactive {
	opacity: 0.7;
}
```

#### El enum `RowClass`

La biblioteca ya trae los estilos de sus valores.

```ts
import { RowClass } from 'react-hub-ui-paginable';

const rowClass = (user: User) => (user.active ? RowClass.SUCCESS : RowClass.DANGER);
```

#### Ejemplo en lista: distinguir carpetas de ficheros

```tsx
<HubPaginableList items={files} bindLabel="name" rowClass={(file) => `item-${file.type}`} />
```

## ⚡ Consejos de rendimiento

### Debounce en búsqueda y filtros

```tsx
<HubTable debounce={300} />
```

### Datos estables

Memoriza `headers` y `data`. Un conjunto nuevo de registros vuelve a plegar las filas.

### Optimización para datasets grandes

Pagina, filtra y busca en el servidor: pasa `totalItems` o un `PaginationState` y carga con `onPageChange`,
`onFiltersChange` y `onSearchTermChange`.

### Gestión de memoria

Los componentes cortan sus suscripciones al desmontarse. Corta las que abra tu código.

## 🔧 Solución de problemas

### Problemas comunes

- **No salen datos:** revisa `data` y que las cabeceras nombren propiedades existentes.
- **No ordena:** pon `sortable: true` y revisa `property`.
- **Los textos propios salen vacíos:** rodea la aplicación con `HubPaginableProvider`.
- **Un ancho vuelve atrás:** guarda `onHeadersChange` o usa `defaultHeaders`.
- **Sin estilos:** importa `react-hub-ui-paginable/styles.css`.

### Problemas con imports

El paquete solo se distribuye como módulos ES.

### Configuración de TypeScript

Usa `"moduleResolution": "bundler"` o `"node16"`.

## Cristal

La capa de cristal de `ng-hub-ui-ds` (`[data-hub-glass]` o `data-theme="glass"` en un antecesor) vuelve translúcidos
los dos paneles desplegables. Las superficies de la tabla y la lista no cambian.

## ♿ Accesibilidad

- Teclado con Tab, flechas, Intro y Espacio.
- Etiquetas ARIA traducidas en los controles propios.
- Para nombrar la tabla, rodéala con una región etiquetada.
- Los controles de un adaptador de formularios reciben nombre accesible aunque el adaptador ignore la etiqueta.

## 🧪 Guía de testing

### Testing unitario de componentes

```tsx
import { render, screen } from '@testing-library/react';

it('muestra los registros', () => {
	render(<HubTable headers={['name']} data={[{ name: 'Ada' }]} />);
	expect(screen.getByText('Ada')).toBeInTheDocument();
});
```

La búsqueda y los filtros se publican con un temporizador tras `debounce`; usa temporizadores falsos.

## 📚 Guía de migración

La versión `19` es la primera para React. Los cambios incompatibles llegan en versiones menores y se anotan en
[BREAKING_CHANGES.md](./BREAKING_CHANGES.md).

## ❓ FAQ

### Uso general

**¿Funciona sin proveedor?** Sí, pero los textos propios necesitan `HubPaginableProvider`.

### Filtrado

**¿Se puede filtrar en el servidor?** Sí, con `onFiltersChange`.

### Estilos y personalización

**¿Cómo cambio los colores?** Con variables CSS o con los mixins.

### Rendimiento

**¿Hay scroll virtual?** No. Usa la paginación.

### Integración

**¿Sirve con renderizado en servidor?** Sí. No se lee `window` ni `document` al pintar.

### Solución de problemas

Ver [Solución de problemas](#-solución-de-problemas).

## 🔍 Filtros personalizados (`renderFilter`)

La función recibe `{ header, value, onValueChange }`. La tabla publica el valor tras `debounce`. La usan los filtros
`mode: 'row'`; los de menú usan el panel propio.

```tsx
<HubTable
	headers={[{ property: 'adult', filter: { type: 'boolean' } }]}
	renderFilter={{
		adult: ({ value, onValueChange }) => (
			<select
				className="hub-table__filter-control hub-table__filter-control--select"
				value={String(value ?? '')}
				onChange={(event) => onValueChange(event.target.value === '' ? null : event.target.value === 'true')}
			>
				<option value="">Todos</option>
				<option value="true">Sí</option>
				<option value="false">No</option>
			</select>
		)
	}}
/>
```

## 🧠 Paginación y gestión de datos

#### 1. En cliente (automático): pásale un array

Con `paginate` activo y sin `totalItems`, la tabla busca, filtra, ordena y pagina en memoria.

```tsx
<HubTable data={allRows} headers={headers} defaultPage={1} defaultPerPage={20} />
```

`paginate={false}` pinta el array entero.

#### 2. Forma agrupada (`PaginationState<T>`): en servidor

```tsx
<HubTable data={{ page, perPage, totalItems, data: rows }} onPageChange={setPage} />
```

#### 3. Forma separada (props individuales): en servidor

```tsx
<HubTable data={pageRows} page={page} perPage={perPage} totalItems={totalItems} />
```

`totalItems` activa el modo servidor.

### Ejemplo de paginación avanzada

```tsx
const [page, setPage] = useState<number | null>(1);
const [state, setState] = useState({ rows: [] as User[], total: 0, loading: false });

useEffect(() => {
	setState((current) => ({ ...current, loading: true }));
	api.users({ page }).then(({ data, total }) => setState({ rows: data, total, loading: false }));
}, [page]);

<HubTable data={state.rows} totalItems={state.total} page={page} onPageChange={setPage} loading={state.loading} />;
```

## 🧬 Interfaz `PaginationState<T>`

```ts
export interface PaginationState<T = any> {
	page: number | null;
	perPage: number | null;
	totalItems: number | null;
	data: ReadonlyArray<T> | null;
}
```

## 🌍 Internacionalización y traducciones

`HubPaginableProvider` incluye inglés, español, catalán, euskera, gallego, asturiano, aragonés, alemán, chino, árabe y
ruso. El idioma se elige con `config={{ language: 'es' }}`. Los diccionarios también se exportan (`enLocale`,
`esLocale`...).

### Proveedor global de traducciones

Los textos se leen con las utilidades de traducción de `react-hub-ui-utils`, así que todas las bibliotecas de Hub usan
la misma fuente (`HubTranslationProvider` o `HubTranslationAdapterProvider`).

### Uso con una biblioteca de traducciones

Pasa sus diccionarios a `HubTranslationProvider`, o crea un almacén con `createHubTranslation` y llama a
`setTranslations` cuando cambie el idioma:

```tsx
const store = createHubTranslation({ dictionaries: { en } });
i18n.on('languageChanged', () => store.setTranslations(i18n.getResourceBundle(i18n.language, 'translation')));

<HubTranslationProvider store={store}>
	<App />
</HubTranslationProvider>;
```

### Claves de traducción personalizadas

Las claves cuelgan de `HUBUI.PAGINABLE`, con la misma clave sin prefijo como alternativa. El `enLocale` exportado es la
lista de claves (`SEARCH`, `FILTERS`, `ROWS_PER_PAGE`, `SHOWING_X_OF_Y_ROWS`, `NO_RESULTS_FOUND`...).

### Actualización manual de traducciones

```ts
store.setTranslations({ HUBUI: { PAGINABLE: { SEARCH: 'Buscar...' } } });
```

## 📊 Changelog

Ver [CHANGELOG.md](./CHANGELOG.md) y [BREAKING_CHANGES.md](./BREAKING_CHANGES.md).

## 🤝 Contribuir

```bash
git clone https://github.com/hub-env/hub-ui.git
cd hub-ui
```

Se puede abrir una incidencia o una pull request en https://github.com/hub-env/hub-ui.

## ☕ Soporte

Si la biblioteca te resulta útil, puedes [invitarme a un café](https://buymeacoffee.com/carlosmorcillo).

## 🏆 Colaboradores

- **[Carlos Morcillo Fernández](https://www.carlosmorcillo.com)**, creador y responsable ([@carlos-morcillo](https://github.com/carlos-morcillo)).

## 💼 Soporte comercial

Mantengo estas librerías yo mismo: soy [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), arquitecto frontend autónomo. Si tu equipo depende de Hub UI y necesita más de lo que se resuelve en un hilo de incidencias, hago auditorías de arquitectura, sistemas de diseño, migraciones y mentoría de equipos. Los proyectos que además piden diseño y un equipo completo van por [Frog Hub](https://froghub.es). Aquí están [los servicios](https://www.carlosmorcillo.com/servicios/) y aquí puedes [contarme tu proyecto](https://www.carlosmorcillo.com/contacto/).

## 📄 Licencia

MIT. Ver [LICENSE](./LICENSE).
