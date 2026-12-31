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
formularios. Con el adaptador de `react-hub-ui-forms` pasan a ser `HubInput` y `HubSelect`, sin cambiar nada más:

```tsx
import { HubPaginableFormControlsProvider } from 'react-hub-ui-paginable';
import { hubFormControlAdapter } from 'react-hub-ui-forms';

<HubPaginableFormControlsProvider adapter={hubFormControlAdapter}>
	<App />
</HubPaginableFormControlsProvider>;
```

Para limitarlo a una tabla se rodea solo esa tabla, y al quitarlo vuelven los controles nativos. El adaptador viaja en
el contexto `HUB_PAGINABLE_FORM_CONTROLS`. `useHubPaginableControl` pinta un control tuyo con el adaptador en uso.

## Sinergia con las acciones de fila (opcional, agnóstica)

La tabla pinta los botones y menús de cada fila. Ese menú propio coloca su panel a mano, así que no se da la vuelta
cuando no cabe. El adaptador de `react-hub-ui-buttons` los pinta con sus componentes, que colocan el menú, lo cierran al
pulsar fuera o con Escape y siguen el desplazamiento:

```tsx
import { HubPaginableActionsProvider } from 'react-hub-ui-paginable';
import { hubActionsAdapter } from 'react-hub-ui-buttons';

<HubPaginableActionsProvider adapter={hubActionsAdapter}>
	<App />
</HubPaginableActionsProvider>;
```

La declaración de las acciones no cambia: `variant`, `color`, `icon`, `hidden`, `disabled` y `tooltip` siguen siendo la
API. El adaptador las recibe resueltas para la fila: las ocultas no llegan, las condiciones son booleanos y los textos
que llegan más tarde son planos. Para limitarlo a una tabla se rodea solo esa tabla; el adaptador viaja en el contexto
`HUB_PAGINABLE_ACTIONS`.

En una tabla estrecha se le pide además plegar las acciones de una fila tras un solo disparador (`collapsed` en la
descripción, con su nombre en `moreLabel`) y las acciones en lote tras otro. Se activa con `actionsMenu`, desactivado
por defecto y con los mismos valores que `list`, medidos sobre la caja de la tabla. Una fila con una sola acción la
mantiene a la vista.

`useHubPaginableActions` pinta una lista de acciones con el adaptador. Sin adaptador, la tabla conserva su marcado
propio.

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

| Propiedad              | Tipo                                                     | Descripción                                                    | Por defecto   | Ejemplo                                                                  |
| ---------------------- | -------------------------------------------------------- | -------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------ |
| `property`             | `string`                                                 | **Obligatoria.** Propiedad de los datos que enseña la columna. |               | `'name'`, `'user.email'`                                                 |
| `title`                | `string`, promesa o flujo                                | Título de la columna.                                          | `property`    | `'Nombre'`                                                               |
| `icon`                 | `string \| Icon`                                         | Icono de la cabecera.                                          |               | `{ type: 'material', value: 'person' }`                                  |
| `align`                | `'start' \| 'end' \| 'center'`                           | Alineación del texto.                                          | `'start'`     | `'center'`                                                               |
| `sortable`             | `boolean`                                                | Permite ordenar por la columna.                                | `false`       | `true`                                                                   |
| `wrapping`             | `'wrap' \| 'nowrap'`                                     | Ajuste de línea.                                               | `'wrap'`      | `'nowrap'` para identificadores                                          |
| `sticky`               | `'start' \| 'end'`                                       | Columna fija al desplazar la tabla de lado.                    |               | `'end'` para las acciones                                                |
| `buttons`              | `Array<PaginableActionButton \| PaginableTableDropdown>` | Acciones de fila.                                              |               | Ver [Botones de acción](#botones-de-acción)                              |
| `filter`               | `InputFilter \| DropdownFilter \| BooleanFilter`         | Filtro de la columna.                                          |               | Ver [Filtros de columna](#filtros-de-columna)                            |
| `onlyButtons`          | `boolean`                                                | Diseño de una columna que solo tiene botones.                  | `false`       | `true` para las acciones                                                 |
| `hidden`               | `boolean \| function`                                    | Visibilidad de la columna.                                     | `false`       | Ver [Control de visibilidad](#control-de-visibilidad-de-columnas-hidden) |
| `width`                | `number \| string`                                       | Píxeles o cualquier longitud CSS.                              |               | `220`, `'30%'`                                                           |
| `minWidth`, `maxWidth` | `number`                                                 | Límites del redimensionado, en píxeles.                        | `48`, ninguno | `120`                                                                    |
| `resizable`            | `boolean`                                                | Manda sobre `resizableColumns` en esta columna.                |               | `false`                                                                  |

### Control de visibilidad de columnas (`hidden`)

#### 1. Visibilidad booleana estática

```ts
{ property: 'notes', title: 'Notas internas', hidden: true }
```

#### 2. Visibilidad dinámica basada en funciones

Una función que responde con un booleano vale para los roles, el tamaño de la pantalla o cualquier otra condición:

```ts
const headers: PaginableTableHeader[] = [
	{ property: 'name', title: 'Nombre' },
	{ property: 'salary', title: 'Salario', hidden: () => role !== 'admin' },
	{ property: 'phone', title: 'Teléfono', hidden: () => window.innerWidth < 768 }
];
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

```ts
const initial: PaginableTableHeader[] = [
	{ property: 'name', title: 'Nombre', width: 220, minWidth: 120, maxWidth: 400 },
	{ property: 'email', title: 'Email', width: '30%' },
	{ property: 'role', title: 'Rol' } // ocupa lo que queda
];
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

Un menú de fila es configuración: se declara en `header.buttons` o en `batchActions` y lo pinta la tabla.

```ts
{
	property: 'actions',
	buttons: [{ title: 'Más', buttons: [{ title: 'Archivar', handler: archive }] }]
}
```

Tiene esta forma:

```ts
interface PaginableTableDropdown {
	title?: string | Promise<string> | HubSubscribable<string>;
	tooltip?: string | Promise<string> | HubSubscribable<string>;
	icon?: string;
	color?: string;
	buttons: ReadonlyArray<PaginableActionButton>;
	position?: 'left' | 'right' | 'start' | 'end' | null;
	fill?: 'clear' | 'outline' | null;
	hidden?: boolean | ((row: TableRow) => boolean); // el menú no existe en esta fila
	disabled?: boolean | ((row: TableRow) => boolean); // existe y ahora no se puede abrir
}
```

`HubPaginableTableDropdown` pinta uno por su cuenta. Con un adaptador de acciones, la tabla pinta sus menús con el
desplegable de esa biblioteca.

`HubDropdown` es un botón que abre un menú sobre la página. Si el botón solo enseña un icono, se le da nombre con
`toggleLabel`:

```tsx
<HubDropdown
	toggleLabel="Filtrar por ciudad"
	button={<HubPaginableIcon config="fa-solid fa-filter" />}
	content={cities.map((city) => (
		<li key={city}>
			<button type="button" onClick={() => choose(city)}>
				{city}
			</button>
		</li>
	))}
/>
```

#### Aspecto (`variant` / `color`)

`variant` es `'default'`, `'solid'`, `'soft'`, `'outline'` o `'ghost'`. `color` es un rol semántico (`primary`,
`secondary`, `success`, `warning`, `danger`, `info`, `neutral`) o cualquier otro texto. Los tintes vienen con la tabla y
coinciden con los de `HubButton`, así que se ven igual uno al lado del otro:

```ts
buttons: [
	{ icon: 'icon--ph--eye', tooltip: 'Ver', handler: view },
	{ icon: 'icon--ph--pencil', variant: 'soft', color: 'primary', handler: edit },
	{ icon: 'icon--ph--trash', variant: 'soft', color: 'danger', handler: remove },
	{ icon: 'icon--ph--dots-three-vertical', variant: 'ghost', handler: more }
];
```

`default` no admite color: es el botón sencillo con borde. Una variante que no dice color es `neutral`.

### Componente de rango (`HubPaginableTableRangeInput`)

Dos campos para un rango de números o de fechas. `label` va delante de «Desde» y «Hasta» en el nombre accesible de cada
campo; la tabla le pasa el título de la columna.

```tsx
<HubPaginableTableRangeInput type="number" label="Precio" value={range} onValueChange={setRange} />
```

### Filtros de menú (automáticos en `mode: 'menu'`)

Una columna con `filter.mode: 'menu'` tiene en su cabecera un botón que abre un panel con reglas. No hay que pintar
ningún componente: la tabla construye el panel a partir de la columna y de `filters`.

```tsx
import { HubTable, MenuFilterOperators, StringMatchModes, type PaginableTableHeader } from 'react-hub-ui-paginable';

const headers: PaginableTableHeader[] = [{ property: 'name', title: 'Nombre', filter: { type: 'text', mode: 'menu' } }];

<HubTable
	headers={headers}
	data={users}
	defaultFilters={{
		name: {
			operator: MenuFilterOperators.And,
			rules: [{ value: 'john', matchMode: StringMatchModes.Contains }]
		}
	}}
/>;
```

`NullMatchModes.IsNull` y `NullMatchModes.IsNotNull` no necesitan valor.

### Botones de acción

```tsx
const headers: PaginableTableHeader[] = [
	{
		property: 'actions',
		title: 'Acciones',
		onlyButtons: true,
		sticky: 'end',
		buttons: [
			{
				icon: 'fa-edit',
				title: 'Editar',
				color: 'primary',
				handler: (row: TableRowEvent<User>) => editUser(row.data),
				hidden: (row) => !row.data.canEdit,
				disabled: (row) => row.data.status === 'cancelled',
				tooltip: 'Un registro cancelado no se puede editar'
			},
			{
				title: 'Más acciones',
				buttons: [
					{ label: 'Archivar', handler: (row: TableRowEvent<User>) => archiveUser(row.data) },
					{ label: 'Eliminar', handler: (row: TableRowEvent<User>) => deleteUser(row.data) }
				]
			}
		]
	}
];
```

| Campo              | Tipo                                   | Qué hace                                                                                                               |
| ------------------ | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `title`, `label`   | texto, promesa o flujo                 | Texto del botón. `label` manda sobre `title`.                                                                          |
| `tooltip`          | texto, promesa o flujo                 | Texto al pasar el puntero, y nombre accesible de un botón que solo tiene icono.                                        |
| `icon`             | `string \| Icon`                       | Icono del botón.                                                                                                       |
| `handler`          | `(event: TableRowEvent<T>) => void`    | Se ejecuta al pulsar. Una acción en lote recibe la lista de registros seleccionados.                                   |
| `hidden`           | `boolean \| (row) => boolean`          | La acción no existe en esta fila.                                                                                      |
| `disabled`         | `boolean \| (row) => boolean`          | Existe y ahora no se puede usar. Solo en las acciones de fila: una en lote se rechaza cuando no hay nada seleccionado. |
| `variant`, `color` | ver [Aspecto](#aspecto-variant--color) | Apariencia.                                                                                                            |
| `classlist`        | `string \| string[]`                   | Clases propias.                                                                                                        |
| `holdToConfirm`    | `boolean`                              | Hay que mantener pulsado para que se ejecute. Necesita un adaptador de acciones que lo admita.                         |
| `holdLabel`        | texto, promesa o flujo                 | Instrucción que se anuncia con un botón de esa clase.                                                                  |

#### Botones de acción con traducciones reactivas

Las columnas se construyen con los textos de tu biblioteca de traducciones y siguen el idioma:

```tsx
const { translate } = useHubTranslation();

const headers = useMemo<PaginableTableHeader[]>(
	() => [
		{
			property: 'actions',
			title: translate('TABLE.ACTIONS'),
			onlyButtons: true,
			buttons: [
				{
					icon: 'fa-edit',
					label: translate('BUTTONS.EDIT'),
					tooltip: translate('TOOLTIPS.EDIT'),
					handler: (row: TableRowEvent<User>) => edit(row.data)
				}
			]
		}
	],
	[translate]
);
```

`title`, `label`, `tooltip` y `holdLabel` admiten también una promesa o cualquier cosa con `subscribe`, para los textos
que llegan más tarde.

`HubTableTooltipProvider` decide quién pinta las etiquetas de los controles de una fila, y `useHubTableTooltip` se la
pone a un control tuyo. Sin proveedor son atributos `title` nativos.

```tsx
import { HubTableTooltipProvider } from 'react-hub-ui-paginable';
import { hubTooltipAdapter } from 'react-hub-ui-utils';

<HubTableTooltipProvider adapter={hubTooltipAdapter}>
	<App />
</HubTableTooltipProvider>;
```

### Filtros de columna

#### Filtro de texto

```ts
{
	property: 'name',
	title: 'Nombre',
	filter: {
		type: 'text',
		mode: 'row',
		placeholder: 'Buscar por nombre...'
	}
}
```

#### Filtro desplegable

```ts
{
	property: 'category',
	title: 'Categoría',
	filter: {
		type: 'dropdown',
		mode: 'menu',
		options: categories,
		bindLabel: 'name',
		bindValue: 'id',
		placeholder: 'Elige una categoría...'
	}
}
```

`options` es un array, una promesa o un flujo, de valores sueltos o de registros. Con registros, `bindLabel` y
`bindValue` dicen qué propiedades son el texto y el valor.

#### Filtro booleano

```ts
{
	property: 'verified',
	title: 'Verificado',
	filter: {
		type: 'boolean',
		mode: 'row',
		trueLabel: 'Verificado',
		falseLabel: 'Sin verificar'
	}
}
```

#### Filtro de rango de fechas

```ts
{
	property: 'createdAt',
	title: 'Creado',
	filter: {
		type: 'date-range',
		mode: 'menu'
	}
}
```

#### Filtro de rango numérico

```ts
{
	property: 'price',
	title: 'Precio',
	filter: {
		type: 'number-range',
		mode: 'row'
	}
}
```

### Modos de filtro

- **`row`** (por defecto): el campo se pinta bajo la cabecera, en una fila propia.
- **`menu`**: el campo se pinta en un panel que abre un botón de la cabecera.

`key` cambia el nombre de la entrada de la columna en `filters`.

### Forma del valor en filtros de menú

Con `mode: 'menu'`, `filters` guarda un `MenuFilterValue`: un operador y sus reglas. Con `mode: 'row'` guarda el valor
del campo tal cual (texto, número, booleano o fecha).

```ts
interface MenuFilterValue {
	operator: MenuFilterOperators; // 'and' | 'or'
	rules: Array<{ value: string | null; matchMode: MatchModes }>;
}

const filters = {
	name: {
		operator: MenuFilterOperators.And,
		rules: [{ value: 'john', matchMode: StringMatchModes.Contains }]
	}
};
```

Los operadores y los modos de comparación se exportan como `MenuFilterOperators`, `StringMatchModes`,
`NumberMatchModes`, `DateMatchModes`, `BooleanMatchModes` y `NullMatchModes`.

### Tipos de filtro disponibles

| Tipo           | Descripción             | Controles                             |
| -------------- | ----------------------- | ------------------------------------- |
| `text`         | Búsqueda de texto       | Un campo de texto                     |
| `number`       | Número                  | Un campo numérico                     |
| `number-range` | Rango de números        | Dos campos numéricos, mínimo y máximo |
| `date`         | Una fecha               | Campo de fecha                        |
| `date-range`   | Rango de fechas         | Dos campos de fecha, desde y hasta    |
| `boolean`      | Verdadero o falso       | Selector con tus textos               |
| `dropdown`     | Una opción de una lista | Selector                              |

`MenuFilterInputType` los reúne.

## 🪄 Referencia de API

### Componente de tabla (`HubTable`)

#### Props

Los valores controlados tienen su gemelo `default…` para el uso no controlado.

| Prop                                                       | Tipo                                                         | Por defecto         | Descripción                                                                                                                                                                          |
| ---------------------------------------------------------- | ------------------------------------------------------------ | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `headers` / `defaultHeaders`                               | `Array<PaginableTableHeader \| string>`                      | `[]`                | Columnas, como nombres o definiciones.                                                                                                                                               |
| `data`                                                     | `T[] \| PaginationState`                                     |                     | Los registros. Un array se pagina en el navegador; un `PaginationState` es una página del servidor.                                                                                  |
| `resource`                                                 | `HubPaginableResource<T>`                                    | `null`              | Una petición entera, como `{ value(), isLoading(), error() }`: alimenta las filas, el estado de carga y el de error. Manda sobre `data`, y pasar de página no la repite.             |
| `id`                                                       | `string`                                                     | generado            | Identificador de la tabla, del que sale el nombre de sus controles de filas por página.                                                                                              |
| `page` / `defaultPage`                                     | `number \| null`                                             | `null`              | Página que se enseña, desde 1. En el navegador empieza sola en `1`.                                                                                                                  |
| `perPage` / `defaultPerPage`                               | `number \| null`                                             | `10`                | Filas por página.                                                                                                                                                                    |
| `perPageOptions`                                           | `number[]`                                                   | `[10, 20, 50, 100]` | Tamaños que se pueden elegir.                                                                                                                                                        |
| `totalItems` / `defaultTotalItems`                         | `number \| null`                                             | `null`              | Total de registros de todas las páginas. Al darlo, `data` es una sola página y se pinta tal cual.                                                                                    |
| `paginate`                                                 | `boolean`                                                    | `true`              | Pinta la barra de paginación. Con un array y sin `totalItems`, la tabla además busca, filtra, ordena y pagina. `false` pinta el array entero.                                        |
| `paginationPosition`                                       | `'top' \| 'bottom' \| 'both'`                                | `'bottom'`          | Dónde va la barra.                                                                                                                                                                   |
| `paginationInfo`                                           | `boolean`                                                    | `true`              | Dice cuántos registros se ven del total.                                                                                                                                             |
| `searchable`                                               | `boolean`                                                    | `true`              | Enseña el buscador.                                                                                                                                                                  |
| `searchTerm` / `defaultSearchTerm`                         | `string`                                                     | `''`                | Término de búsqueda.                                                                                                                                                                 |
| `searchFn`                                                 | `(item, term) => boolean`                                    |                     | Decide si un registro coincide, en vez de mirar en todas las columnas. Solo en el navegador; el término llega sin espacios a los lados y en minúsculas.                              |
| `debounce`                                                 | `number`                                                     | `0`                 | Milisegundos sin escribir antes de publicar la búsqueda y los filtros.                                                                                                               |
| `filters` / `defaultFilters`                               | `Record<string, {}> \| null`                                 | `{}`                | Valores de los filtros de columna.                                                                                                                                                   |
| `ordination` / `defaultOrdination`                         | `{ property, direction }`                                    |                     | Columna y sentido por los que se ordena.                                                                                                                                             |
| `selectable`                                               | `SelectionTypes \| boolean \| null`                          | `null`              | `'single'` o `true` elige una fila con un botón de opción, `'multiple'` elige varias con casillas, `false` o `null` lo quita.                                                        |
| `multiple`                                                 | `boolean`                                                    | `false`             | Permite elegir varias filas cuando `selectable` está activo.                                                                                                                         |
| `selectWhileSelecting`                                     | `boolean`                                                    | `false`             | Mientras hay algo elegido, pulsar una fila la marca en vez de ejecutar `clickFn`. Es un atajo del puntero: con el teclado, una fila se marca con su casilla.                         |
| `value` / `defaultValue`                                   | `any`                                                        |                     | La selección: un valor, o una lista cuando se pueden elegir varias filas.                                                                                                            |
| `bindValue`                                                | `string`                                                     |                     | Propiedad que hace de valor de un registro en la selección. Sin ella, el propio registro.                                                                                            |
| `compareFn`                                                | `(a, b) => boolean`                                          |                     | Si dos valores de la selección son el mismo registro.                                                                                                                                |
| `name`, `disabled`                                         | `string`, `boolean`                                          |                     | Nombre con el que la selección viaja en un formulario, y si está desactivado todo lo que actúa sobre los registros.                                                                  |
| `batchActions`                                             | `Array<PaginableTableDropdown \| PaginableActionButton>`     | `[]`                | Acciones sobre los registros elegidos.                                                                                                                                               |
| `clickFn`                                                  | `(event: TableRowEvent<T>) => void`                          |                     | Se ejecuta al pulsar una fila, o al activarla con Intro o con la barra espaciadora.                                                                                                  |
| `rowClass`                                                 | `string \| ((item: T) => string)`                            |                     | Clase de las filas. Ver [Estilado dinámico de filas](#estilado-dinámico-de-filas-rowclass).                                                                                          |
| `loading` / `defaultLoading`                               | `boolean`                                                    | `false`             | Enseña el estado de carga.                                                                                                                                                           |
| `error` / `defaultError`                                   | `unknown`                                                    | `null`              | Cualquier valor que cuente como verdadero enseña el estado de error.                                                                                                                 |
| `loadingComponent`, `errorComponent`, `noResultsComponent` | `PaginableStateDefault`                                      | `null`              | Componentes de los tres estados de esta tabla. Mandan sobre los de la aplicación.                                                                                                    |
| `resizableColumns`                                         | `boolean`                                                    | `false`             | Da a cada columna de datos un tirador para cambiar su ancho. Ver [Columnas redimensionables](#-columnas-redimensionables).                                                           |
| `stickyActions`                                            | `boolean`                                                    | `false`             | Deja fija la columna que despliega las filas al desplazar la tabla.                                                                                                                  |
| `stickyHeader`                                             | `boolean`                                                    | `false`             | Deja fija la cabecera mientras se desplaza el cuerpo, dentro de cualquier contenedor con desplazamiento. Su separación es `--hub-table-head-sticky-top`.                             |
| `flush`                                                    | `boolean`                                                    | `false`             | Quita el borde exterior, el radio, la línea de la cabecera y el relleno de las celdas, y deja la línea entre filas. Para una tabla dentro de un diálogo que ya tiene marco.          |
| `flushFields`                                              | `boolean`                                                    | `false`             | Quita el marco a los campos de las celdas. Un campo con error se rodea en rojo y enseña su mensaje en un tooltip, para que la fila no cambie de alto. Necesita `react-hub-ui-forms`. |
| `responsive`                                               | `TableBreakpoint \| null`                                    | `null`              | Punto de ruptura por debajo del cual la tabla se desplaza de lado.                                                                                                                   |
| `list`                                                     | `boolean \| 'sm' \| 'md' \| 'lg' \| 'xl' \| 'xxl' \| string` | `false`             | Cuándo se pintan los registros como una lista de tarjetas. Ver [Layouts](#-layouts).                                                                                                 |
| `grid`                                                     | `boolean \| 'sm' \| 'md' \| 'lg' \| 'xl' \| 'xxl' \| string` | `false`             | Lo mismo para una rejilla de tarjetas. Con los dos activos gana el más estrecho, y en un empate la lista.                                                                            |
| `actionsMenu`                                              | `boolean \| 'sm' \| 'md' \| 'lg' \| 'xl' \| 'xxl' \| string` | `false`             | Lo mismo para plegar las acciones de una fila tras un menú, y las acciones en lote tras otro. Necesita un adaptador de acciones.                                                     |
| `toolbar`                                                  | `ReactNode`                                                  |                     | Contenido de la fila del buscador mientras los registros se pintan como tarjetas.                                                                                                    |
| `options`                                                  | `PaginableTableOptions`                                      | `{}`                | Aspecto y comportamiento: `striped`, `hoverableRows`, `cursor`, `variant`, `rtl` y `scrollable`. Una lista lee además `display`, `searchable` y `collapsed`.                         |
| `render…`                                                  | funciones                                                    |                     | Contenido propio. Ver [Plantillas](#-plantillas).                                                                                                                                    |

#### Eventos

| Prop                 | Tipo                                          | Con qué se llama                                           |
| -------------------- | --------------------------------------------- | ---------------------------------------------------------- |
| `onHeadersChange`    | `(headers) => void`                           | Las columnas después de cambiar un ancho, ya con el nuevo. |
| `onColumnResize`     | `(event: PaginableColumnResizeEvent) => void` | Una vez por cada cambio de ancho terminado.                |
| `onPageChange`       | `(page) => void`                              | Cada página nueva.                                         |
| `onPerPageChange`    | `(perPage) => void`                           | Cada tamaño de página nuevo.                               |
| `onTotalItemsChange` | `(totalItems) => void`                        | El total que declara una página de registros.              |
| `onSearchTermChange` | `(term) => void`                              | El término, cuando se deja de escribir.                    |
| `onFiltersChange`    | `(filters) => void`                           | Los valores de los filtros.                                |
| `onOrdinationChange` | `(ordination) => void`                        | El orden nuevo.                                            |
| `onValueChange`      | `(value) => void`                             | La selección.                                              |
| `onLoadingChange`    | `(loading) => void`                           | El estado de carga de `resource`.                          |
| `onErrorChange`      | `(error) => void`                             | El fallo de `resource`.                                    |

La selección es un valor como el de cualquier otro campo: controlado, sin controlar o enviado en un formulario con
`name`.

```tsx
<HubTable data={users} headers={headers} selectable multiple value={selected} onValueChange={setSelected} />

<form onSubmit={save}>
	<HubTable data={users} headers={headers} selectable multiple bindValue="id" name="users" />
</form>
```

`onColumnResize` recibe un `PaginableColumnResizeEvent`, y `clickFn` un `TableRowEvent`:

```ts
interface PaginableColumnResizeEvent {
	property: string; // columna que cambia
	width: number; // ancho nuevo en píxeles
	previousWidth: number; // ancho antes del gesto
	header: PaginableTableHeader; // la columna con su ancho nuevo
}

type TableRowEvent<T> = TableRow<T> & { event: MouseEvent };

interface TableRow<T> {
	data: T; // el registro
	selected: boolean;
	collapsed: boolean;
}
```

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

| Prop                                                                                                  | Tipo                                                     | Por defecto    | Descripción                                                                                                                                                                                     |
| ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `items`                                                                                               | `T[] \| null`                                            | `[]`           | Los registros, anidados o no.                                                                                                                                                                   |
| `resource`                                                                                            | `HubPaginableResource<T>`                                | `null`         | Una petición entera, con un array o un `PaginationState`. Manda sobre `items`.                                                                                                                  |
| `bindValue`                                                                                           | `string`                                                 |                | Propiedad que hace de valor de un elemento en la selección.                                                                                                                                     |
| `bindLabel`                                                                                           | `string`                                                 | `'label'`      | Propiedad que se enseña como texto del elemento.                                                                                                                                                |
| `bindChildren`                                                                                        | `string`                                                 | `'children'`   | Propiedad con los elementos que lleva dentro.                                                                                                                                                   |
| `selectable`                                                                                          | `SelectionTypes \| boolean \| null`                      | `null`         | Igual que en la tabla.                                                                                                                                                                          |
| `value` / `defaultValue`, `name`, `disabled`                                                          |                                                          |                | La selección, el nombre con el que viaja en un formulario y si está desactivada.                                                                                                                |
| `searchTerm` / `defaultSearchTerm`                                                                    | `string`                                                 | `''`           | Término por el que se filtra la lista mientras `options.searchable` está activo.                                                                                                                |
| `searchFn`                                                                                            | `(item, term) => boolean`                                |                | Cómo coincide un elemento. Por defecto mira en `bindLabel`. Un grupo se queda mientras coincida algo de dentro.                                                                                 |
| `paginate`                                                                                            | `boolean`                                                | `false`        | Pinta el paginador bajo la lista.                                                                                                                                                               |
| `page` / `defaultPage`                                                                                | `number`                                                 | `1`            | Página que se enseña.                                                                                                                                                                           |
| `perPage` / `defaultPerPage`                                                                          | `number`                                                 | `10`           | Elementos por página.                                                                                                                                                                           |
| `perPageOptions`                                                                                      | `number[]`                                               | `[10, 20, 50]` | Tamaños que se pueden elegir.                                                                                                                                                                   |
| `totalItems` / `defaultTotalItems`                                                                    | `number`                                                 | `0`            | Total de todas las páginas. Con `0`, la lista cuenta lo que tiene.                                                                                                                              |
| `loading`, `error` y sus `default…`                                                                   | `boolean`, `unknown`                                     |                | Los estados de carga y de error.                                                                                                                                                                |
| `loadingComponent`, `errorComponent`, `noResultsComponent`                                            | `PaginableStateDefault`                                  | `null`         | Componentes de los tres estados de esta lista.                                                                                                                                                  |
| `sortable`                                                                                            | `boolean`                                                | `false`        | Reordenar arrastrando, con el ratón o con el dedo.                                                                                                                                              |
| `dragGroup`                                                                                           | `string \| null`                                         | `null`         | Las listas del mismo grupo pueden intercambiar elementos. Con `null` solo se reordena dentro de la lista.                                                                                       |
| `sortDisabled`                                                                                        | `(item) => boolean`                                      | `() => false`  | Si un elemento no se puede arrastrar.                                                                                                                                                           |
| `canDropInto`                                                                                         | `(item, parentItem, depth) => boolean`                   | `() => true`   | Si un elemento puede caer en una colección, según el elemento que la contiene (`null` en la raíz) y su profundidad. Una colección que lo rechaza no enseña hueco.                               |
| `keyboardSortable`                                                                                    | `boolean`                                                | `false`        | Reordenar con el teclado: la barra espaciadora o Intro cogen y sueltan, las flechas mueven y Escape cancela.                                                                                    |
| `batchActions`                                                                                        | `Array<PaginableTableDropdown \| PaginableActionButton>` | `[]`           | Acciones sobre los elementos elegidos.                                                                                                                                                          |
| `clickFn`                                                                                             | `(event: ListClickEvent<T>) => void`                     |                | Se ejecuta al pulsar un elemento.                                                                                                                                                               |
| `rowClass`                                                                                            | `string \| ((item: T) => string)`                        |                | Clase de los elementos.                                                                                                                                                                         |
| `connected`                                                                                           | `boolean`                                                | `false`        | Dibuja una línea entre elementos seguidos. Ver [Lista conectada](#-lista-conectada-connected).                                                                                                  |
| `flush`                                                                                               | `boolean`                                                | `false`        | Quita el borde, el radio y el fondo de cada elemento y dibuja una línea entre ellos, que se cambia con `--hub-list-divider-width` y `--hub-list-divider-color`. Vale también para las tarjetas. |
| `options`                                                                                             | `PaginableTableOptions`                                  | `{}`           | Aspecto y comportamiento. `display` es `'list'` o `'cards'`, y solo afecta al primer nivel.                                                                                                     |
| `renderItem`, `renderNoResults`, `renderLoading`, `renderError`, `renderPlaceholder`, `renderPreview` | funciones                                                |                | Contenido del elemento, de los tres estados, del hueco donde caerá lo arrastrado y de la imagen que sigue al puntero.                                                                           |

`useHubListDragHandle` da la clase de un tirador de arrastre.

Para pintar sin marcos todas las listas de una parte de la página desde una hoja de estilos se incluye el mixin
`hub-list-flush`. Es el mismo que usa el componente, así que las dos formas se ven igual.

```scss
@use 'react-hub-ui-paginable/styles/mixins/list-theme' as *;

.booking-dialog hub-list {
	@include hub-list-flush($divider-color: var(--hub-sys-color-border-subtle));
}
```

#### Eventos

| Prop                 | Tipo                                | Con qué se llama                                                                                      |
| -------------------- | ----------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `onSorted`           | `(event: ListSortEvent<T>) => void` | Un reordenado terminado o un paso de una lista a otra. Solo la llama la lista que recibe el elemento. |
| `onValueChange`      | `(value) => void`                   | La selección.                                                                                         |
| `onSearchTermChange` | `(term) => void`                    | El término de búsqueda.                                                                               |
| `onPageChange`       | `(page) => void`                    | Cada página nueva.                                                                                    |
| `onPerPageChange`    | `(perPage) => void`                 | Cada tamaño de página nuevo.                                                                          |
| `onTotalItemsChange` | `(totalItems) => void`              | El total nuevo.                                                                                       |
| `onLoadingChange`    | `(loading) => void`                 | El estado de carga de `resource`.                                                                     |
| `onErrorChange`      | `(error) => void`                   | El fallo de `resource`.                                                                               |

`clickFn` recibe un `ListClickEvent`:

```ts
interface ListClickEvent<T> {
	item: T; // el elemento, tal como se pasó
	value: any; // su texto, la propiedad de `bindLabel`
	children: T[]; // los elementos que lleva dentro
	depth?: number;
	index?: number;
	selected: boolean;
	collapsed: boolean;
	mouseEvent: MouseEvent;
}
```

`onSorted` recibe un `ListSortEvent` con `item`, `previousIndex`, `currentIndex`, `items` (el orden que queda),
`isTransfer`, `group`, `previousGroup`, `previousItems` (solo si viene de otra lista), `depth` y `parentItem`.

### Componente paginador (`HubPaginator`)

#### Props

| Prop                   | Tipo                        | Por defecto | Descripción                                                                                                                                   |
| ---------------------- | --------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `page` / `defaultPage` | `number`                    | `1`         | Página que se enseña. `onPageChange` recibe cada una nueva.                                                                                   |
| `numberOfPages`        | `number \| null`            | `null`      | Cuántas páginas hay. Sin él desaparece el control de la última y siempre se puede seguir.                                                     |
| `rtl`                  | `boolean`                   | `false`     | Da la vuelta a las acciones para leer de derecha a izquierda. Los iconos conservan su sentido.                                                |
| `placement`            | `'top' \| 'bottom' \| null` | `null`      | Dónde está cuando hay dos para los mismos registros. Va en el nombre accesible de la navegación, para que un lector de pantalla los distinga. |

## 🎠 Plantillas

React recibe funciones como props, por propiedad de la columna cuando la columna importa.

### 🔠 renderHeader

Sustituye el contenido de una cabecera. El contexto es `{ header, property }`.

```tsx
renderHeader={{
	name: () => <strong>Nombre completo</strong>,
	birthday: ({ header }) => (
		<>
			<HubPaginableIcon config="fa-solid fa-cake-candles" /> {header.title as string}
		</>
	)
}}
```

### 📄 renderCell

Sustituye el contenido de una celda. El contexto lleva `item` (el registro), `row` (la `TableRow`, con su selección y su
plegado), `header` (la columna) y `property` (el valor de la columna en el registro).

```tsx
renderCell={{
	name: ({ item, property }) => <a href={`/users/${item.id}`}>{property}</a>,
	age: ({ property }) => <span className={property >= 18 ? 'is-adult' : undefined}>{property} años</span>,
	adult: ({ property }) => <HubPaginableIcon config={{ type: 'material', value: property ? 'check' : 'close' }} />
}}
```

### 🃏 renderCard

Pinta cada registro mientras la tabla es una lista o una rejilla (ver [Layouts](#-layouts)). Sin ella, las tarjetas
enseñan las líneas automáticas `título: valor`.

```tsx
renderCard={({ data, index }) => <span>{index + 1}. {data.name}</span>}
```

### 🚫 renderNoResults

Lo que se enseña cuando no hay registros. El contexto es `{ filters, colspan }`.

```tsx
renderNoResults={({ filters }) => (
	<p>{Object.keys(filters ?? {}).length ? 'Nada coincide con estos filtros.' : 'Aquí todavía no hay nada.'}</p>
)}
```

### ⏳ renderLoading

Lo que se enseña mientras `loading` está activo.

```tsx
renderLoading={() => (
	<div role="status">
		<Spinner /> Cargando los datos...
	</div>
)}
```

### ❌ renderError

Lo que se enseña mientras `error` tiene algo. El contexto es `{ error, colspan }`.

```tsx
renderError={({ error }) => <p role="alert">No se han podido cargar los datos: {String(error)}</p>}
```

### 📂 renderRow

Pinta una fila entera, como elementos `tr`. El contexto es `{ row, index }`, donde `row` es la `TableRow`: `selected`,
`collapsed` y el registro en `data`.

```tsx
renderRow={({ row, index }) => (
	<tr>
		<td>{index + 1}</td>
		<td>{row.data.name}</td>
	</tr>
)}
```

Sustituye a la fila propia de la tabla, que es la que pinta el contenido desplegado.

`renderExpandingRow={({ row, colspan }) => ...}` pinta elementos `tr` bajo un registro desplegado y añade la columna que
los despliega:

```tsx
renderExpandingRow={({ row, colspan }) => (
	<tr>
		<td colSpan={colspan}>{row.data.notes}</td>
	</tr>
)}
```

El contenido de los estados puede ser también un componente, para una tabla (`loadingComponent`) o para toda la
aplicación, con `states` en el proveedor. Un `PaginableStateDefault` es un componente, una función que lo importa o
cualquiera de los dos con las props que recibe:

```tsx
<HubPaginableProvider
	config={{
		states: {
			loading: MySpinner,
			error: () => import('./my-error').then((module) => module.MyError),
			noResults: { component: MyEmptyState, inputs: ({ filters }) => ({ filtered: !!filters }) }
		}
	}}
>
	<App />
</HubPaginableProvider>
```

Una función que importa un componente se distingue de un componente por su nombre, que no puede empezar por mayúscula.
Una compilación minificada cambia el nombre de las funciones, así que escribe la carga donde se usa, como arriba; un
componente al que le haya cambiado el nombre se sigue pintando como componente.
`HubPaginableStateOutlet` elige entre la render prop y esos componentes.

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
	--hub-table-cell-vertical-align: middle;
	--hub-table-hover-bg: rgba(13, 110, 253, 0.08);
}

.hub-list {
	--hub-list-item-border-radius: 0.5rem;
	--hub-list-item-hover-bg: rgba(13, 110, 253, 0.08);
}

.hub-paginator {
	--hub-paginator-link-active-bg: #0d6efd;
	--hub-paginator-link-active-color: #fff;
}
```

### 🖼 Los glifos también son variables

Las flechas de orden, los desplegadores, los galones, la lupa y las flechas del paginador son SVG en variables CSS,
pintados como máscaras, así que su tinta es un color que se puede cambiar. Para sustituir uno se le da otro valor a su
variable. La variable es del componente que pinta el glifo: cambiar el galón de la lista deja el de la tabla como
estaba.

```scss
hub-list {
	--hub-list-icon-chevron-down: url('data:image/svg+xml,…');
	--hub-list-icon-color: #6c757d;
}
```

Las familias son `--hub-table-icon-*`, `--hub-list-icon-*`, `--hub-paginator-icon-*`, `--hub-filter-icon-*` y
`--hub-table-dropdown-icon-*`.

### 🔗 Lista conectada (`connected`)

`connected` dibuja una línea vertical entre elementos seguidos, como una línea de tiempo. Solo vale para la vista de
lista; las tarjetas no la llevan. Se cambia con `--hub-list-connector-color`, `-width`, `-style` y `-offset`.

```tsx
<HubPaginableList items={steps} bindLabel="title" connected />
```

### Dónde se pone un token

En cualquier sitio que llegue al componente: el elemento, un contenedor o `:root` para toda la aplicación. La librería
no declara valores por defecto. Cada uno viaja como alternativa del `var()` que lo lee, así que lo que declares gana sin
`!important`.

```scss
:root {
	--hub-table-border-radius: 0.5rem;
	--hub-table-bottom-bar-padding-inline: 1rem;
}
```

### 🧩 Mixins SCSS

```scss
@use 'react-hub-ui-paginable/styles/mixins/table-theme' as *;
@use 'react-hub-ui-paginable/styles/mixins/list-theme' as *;
```

#### `hub-table-theme(…)`

- **Color:** `$accent`, `$bg`, `$color`, `$border-color`, `$hover-bg`, `$hover-color`, `$selected-bg`,
  `$selected-color`, `$striped-bg`, `$striped-color`.
- **Borde:** `$border-width`, `$border-radius`.
- **Densidad:** `$cell-padding-x`, `$cell-padding-y`.
- **Barra inferior:** `$footer-gap`, `$footer-justify`, `$footer-align`, `$footer-wrap`, `$footer-padding-block`,
  `$footer-padding-inline`, `$footer-spacing`.

```scss
.invoices-table {
	@include hub-table-theme(
		$accent: var(--hub-sys-color-success),
		$border-radius: 0.5rem,
		$cell-padding-y: 0.375rem,
		$footer-justify: end
	);
}
```

#### `hub-list-theme(…)`

- **Color:** `$accent`, `$bg`, `$item-bg`, `$item-color`, `$item-border-color`, `$hover-bg`, `$selected-bg`,
  `$selected-color`.
- **Borde:** `$border-radius`, `$item-border-radius`.
- **Densidad:** `$item-padding-x`, `$item-padding-y`, `$gap`.
- **Tarjetas:** `$cards-bg`, `$cards-border-color`, `$cards-border-radius`, `$cards-padding-x`, `$cards-padding-y`,
  `$cards-min-column-width`, `$cards-gap`.
- **Barra inferior:** `$footer-gap`, `$footer-justify`, `$footer-align`, `$footer-wrap`.

```scss
.team-list {
	@include hub-list-theme(
		$accent: var(--hub-sys-color-success),
		$item-border-radius: 0.75rem,
		$gap: 0.5rem,
		$cards-min-column-width: 16rem
	);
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

La librería da estilo a sus valores, así que no hay que escribir CSS:

```tsx
import { HubTable, RowClass } from 'react-hub-ui-paginable';

const classes: Record<User['status'], RowClass> = {
	active: RowClass.SUCCESS,
	inactive: RowClass.DANGER,
	pending: RowClass.WARNING
};

<HubTable headers={headers} data={users} rowClass={(user) => classes[user.status]} />;
```

#### Ejemplo en lista: distinguir carpetas de ficheros

```tsx
<HubPaginableList items={files} bindLabel="name" rowClass={(file) => `list-item-${file.type}`} />
```

```scss
.hub-list__item.list-item-folder .hub-list__label {
	font-weight: bold;
}
```

## ⚡ Consejos de rendimiento

### Debounce en búsqueda y filtros

```tsx
<HubTable debounce={300} />
```

### Datos estables

Memoriza `headers` y `data`. Un conjunto nuevo de registros vuelve a plegar las filas.

### Optimización para datasets grandes

Pagina, filtra y busca en el servidor, y usa `debounce` para que cada tecla no sea una petición:

```tsx
const [page, setPage] = useState<number | null>(1);
const [filters, setFilters] = useState<Record<string, {}> | null>({});
const [search, setSearch] = useState('');
const [state, setState] = useState({ rows: [] as User[], total: 0, loading: true });

useEffect(() => {
	const request = new AbortController();
	setState((current) => ({ ...current, loading: true }));
	getUsers({ page, filters, search }, request.signal).then(({ data, total }) =>
		setState({ rows: data, total, loading: false })
	);
	return () => request.abort();
}, [page, filters, search]);
```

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

- **Teclado:** el tabulador, las flechas, Intro y la barra espaciadora llegan a todos los controles y los usan.
- **Lectores de pantalla:** el buscador, el botón de borrar, el orden y la paginación llevan etiquetas ARIA traducidas.
- **Foco:** visible y en el orden de la página.
- **El nombre de la tabla:** no hay una prop para eso. La tabla se mete en una región con nombre, o se pone delante un
  título al que apunte la región.

Los controles que crea un adaptador de formularios también tienen nombre. La tabla pide un `<label>` de verdad que no se
vea, con `label` y `labelType: 'visually-hidden'` en el `HubPaginableControlConfig`. Un elemento `label` sobrevive a una
traducción de la página y responde al control por voz. Un adaptador que no le haga caso no deja el control sin nombre:
la tabla mira lo que ha recibido y pone ella misma `ariaLabel`.

`create` recibe también un `outlet`. Un adaptador que pinta con React usa `outlet.open(contenido, container)` y sus
controles leen los contextos de la tabla.

```ts
const myAdapter: HubPaginableFormControlsAdapter = {
	create(container, config: HubPaginableControlConfig) {
		const field = createMyField(container, {
			label: config.label,
			labelHidden: config.labelType === 'visually-hidden',
			value: config.value,
			onChange: config.onValueChange
		});
		return { setValue: (value) => field.update(value), destroy: () => field.remove() };
	}
};
```

## 🧪 Guía de testing

### Testing unitario de componentes

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HubPaginableProvider, HubTable } from 'react-hub-ui-paginable';

const show = (table: React.ReactElement) => render(<HubPaginableProvider>{table}</HubPaginableProvider>);

it('shows the records', () => {
	show(<HubTable headers={['name']} data={[{ name: 'Ada' }]} />);
	expect(screen.getByText('Ada')).toBeInTheDocument();
});

it('selects a row', async () => {
	const onValueChange = vi.fn();
	show(<HubTable headers={['name']} data={[{ name: 'Ada' }]} selectable multiple onValueChange={onValueChange} />);
	await userEvent.click(screen.getByRole('checkbox', { name: 'Select row' }));
	expect(onValueChange).toHaveBeenCalledWith([{ name: 'Ada' }]);
});
```

#### Probar la búsqueda

La búsqueda y los filtros se publican después de `debounce`, con un temporizador. Se espera al resultado o se adelantan
los temporizadores simulados.

```tsx
it('searches', async () => {
	show(<HubTable headers={['name']} data={[{ name: 'Ada' }, { name: 'Alan' }]} />);
	await userEvent.type(screen.getByRole('textbox', { name: 'Search' }), 'ada');
	await waitFor(() => expect(screen.queryByText('Alan')).not.toBeInTheDocument());
});
```

#### Probar la paginación

Los nombres accesibles salen del diccionario en uso. En inglés, el botón es «Next».

```tsx
it('goes to the next page', async () => {
	const onPageChange = vi.fn();
	show(<HubTable headers={['name']} data={rows} totalItems={100} defaultPage={1} onPageChange={onPageChange} />);
	await userEvent.click(screen.getByRole('button', { name: 'Next' }));
	expect(onPageChange).toHaveBeenCalledWith(2);
});
```

#### Probar el contenido propio

```tsx
it('draws its own cell', () => {
	show(
		<HubTable
			headers={['name']}
			data={[{ name: 'Ada' }]}
			renderCell={{ name: ({ property }) => <strong>{property}</strong> }}
		/>
	);
	expect(screen.getByText('Ada').tagName).toBe('STRONG');
});
```

## 📚 Guía de migración

La versión `19` es la primera para React. Los cambios incompatibles llegan en versiones menores y se anotan en
[BREAKING_CHANGES.md](./BREAKING_CHANGES.md).

## ❓ FAQ

### Uso general

**¿Puedo usar la tabla sin proveedor?** Sí, pero los textos propios necesitan `HubPaginableProvider`.

**¿Cómo quito el buscador?** Con `searchable={false}`. Está activo por defecto.

**¿Puedo paginar en el navegador y en el servidor?** Sí, y no hay ningún interruptor para eso. Un array se pagina en el
navegador. Con `totalItems`, o con un `PaginationState` en `data`, la tabla pinta la página que recibe.

**¿Cómo añado botones a las filas?** Con `buttons` en una columna. Ver [Botones de acción](#botones-de-acción).

### Filtrado

**¿Cómo escribo un filtro propio?** Con `renderFilter`. Ver [Filtros personalizados](#-filtros-personalizados-renderfilter).

**¿Puedo filtrar por un rango de fechas?** Sí:

```ts
{ property: 'createdAt', title: 'Creado', filter: { type: 'date-range', mode: 'menu' } }
```

**¿Funcionan los filtros en el servidor?** Sí: escucha `onFiltersChange`.

### Estilos y personalización

**¿Cómo cambio los colores?** Con variables CSS o con los mixins:

```scss
.hub-table {
	--hub-table-bg: #f8f9fa;
	--hub-table-color: #212529;
	--hub-table-border-color: #dee2e6;
}
```

**¿Se puede cambiar el ancho de las columnas?** Sí, con `resizableColumns`. Ver
[Columnas redimensionables](#-columnas-redimensionables).

### Rendimiento

**¿Qué hago con muchos registros?** Paginar en el servidor y poner un `debounce`. No hay desplazamiento virtual.

**La tabla va lenta con muchas columnas. ¿Qué puedo hacer?** Enseñar solo las que se elijan:

```tsx
const visible = useMemo(() => headers.filter(({ property }) => chosen.includes(property)), [headers, chosen]);
```

### Integración

**¿Funciona con un almacén de estado?** Sí. Se leen de él los valores y se escriben en los avisos:

```tsx
const users = useSelector(selectUsers);
const loading = useSelector(selectUsersLoading);

<HubTable headers={headers} data={users} loading={loading} onPageChange={(page) => dispatch(loadUsers({ page }))} />;
```

**¿Puedo usar la selección en un formulario?** Sí: `name` la envía con un formulario nativo, y `value` con
`onValueChange` la une a cualquier biblioteca de formularios.

**¿Funciona con renderizado en servidor?** Sí. No se lee `window` ni `document` mientras se pinta.

### Solución de problemas

**¿Por qué no se pinta mi celda?** La clave de `renderCell` tiene que ser la `property` de la columna, y la columna tiene
que estar visible.

**¿Por qué la búsqueda no encuentra nada?** Mira en las columnas de `headers`. Para lo demás se le da una `searchFn`. Con
`totalItems` la búsqueda es cosa del servidor: escucha `onSearchTermChange`.

Hay más en [Solución de problemas](#-solución-de-problemas).

## 🔍 Filtros personalizados (`renderFilter`)

Cada función pinta el filtro de una columna, por su `property`. Recibe `{ header, value, onValueChange }`, y la tabla
publica el valor después de `debounce`. La usan los filtros con `mode: 'row'`; los de `mode: 'menu'` usan el panel
propio.

```tsx
<HubTable
	headers={[
		{ property: 'birthday', filter: { type: 'date' } },
		{ property: 'age', filter: { type: 'number-range' } },
		{ property: 'adult', filter: { type: 'boolean' } }
	]}
	data={people}
	renderFilter={{
		birthday: ({ value, onValueChange }) => (
			<input
				type="date"
				className="hub-table__filter-control"
				value={value ?? ''}
				onChange={(event) => onValueChange(event.target.value || null)}
			/>
		),
		age: ({ value, onValueChange }) => {
			const [from, to] = (value as [string, string] | null) ?? ['', ''];
			return (
				<>
					<input
						type="number"
						className="hub-table__filter-control"
						placeholder="Min."
						value={from ?? ''}
						onChange={(event) => onValueChange([event.target.value, to])}
					/>
					<input
						type="number"
						className="hub-table__filter-control"
						placeholder="Máx."
						value={to ?? ''}
						onChange={(event) => onValueChange([from, event.target.value])}
					/>
				</>
			);
		},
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

Con `paginate` activo y sin `totalItems`, la tabla busca, filtra, ordena y pagina en memoria, y cuenta el total ella
misma.

```tsx
<HubTable data={allRows} headers={headers} defaultPage={1} defaultPerPage={20} />
```

Así funcionan el buscador, las cabeceras que ordenan y todos los filtros de columna, los de `row` y los de `menu`. Cuando
cambia el resultado, la página vuelve a una que exista. `paginate={false}` pinta el array entero.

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

Las claves están en `HUBUI.PAGINABLE`, y después se prueba la misma clave sin ese prefijo:

```json
{
	"HUBUI": {
		"PAGINABLE": {
			"SEARCH": "buscar",
			"SEARCH_PLACEHOLDER": "Buscar...",
			"LOADING": "cargando",
			"ROWS_PER_PAGE": "filas por página",
			"SHOWING_X_OF_Y_ROWS": "Mostrando {{ amount }} de {{ total }} filas",
			"NO_RESULTS_FOUND": "No se han encontrado resultados",
			"FIRST": "primera",
			"PREVIOUS": "anterior",
			"NEXT": "siguiente",
			"LAST": "última"
		}
	}
}
```

Esas son algunas. `enLocale`, que se exporta, las tiene todas.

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
