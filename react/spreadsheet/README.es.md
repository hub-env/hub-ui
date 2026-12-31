# react-hub-ui-spreadsheet

**Español** | [English](./README.md)

[![npm version](https://img.shields.io/npm/v/react-hub-ui-spreadsheet.svg)](https://www.npmjs.com/package/react-hub-ui-spreadsheet)
[![license](https://img.shields.io/npm/l/react-hub-ui-spreadsheet.svg)](LICENSE)

Una hoja de celdas editable para React 18 y 19: se escribe dentro, se recorre con el teclado y se pega en ella desde Excel. Selección rectangular, portapapeles en los dos sentidos, paneles congelados y un estado de guardado por celda, con un único componente `<HubSpreadsheet>`. Las primitivas de rejilla están en `react-hub-ui-utils`.

## Documentación y ejemplos en vivo

Este paquete forma parte de [Hub UI](https://hubui.dev/es/?framework=react), una colección de bibliotecas de componentes para Angular y React.

- Documentación: https://hubui.dev/es/spreadsheet/overview/?framework=react
- Ejemplos en vivo: https://hubui.dev/es/spreadsheet/examples/?framework=react
- Hub UI: https://hubui.dev/es/?framework=react
- Hub UI en GitHub (incidencias, hoja de ruta y contribuciones): https://github.com/hub-env/hub-ui

## 🧩 Familia de librerías `react-hub-ui`

Esta biblioteca forma parte del ecosistema **react-hub-ui**:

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
- [**react-hub-ui-spreadsheet**](https://www.npmjs.com/package/react-hub-ui-spreadsheet) ← Estás aquí
- [**react-hub-ui-stepper**](https://www.npmjs.com/package/react-hub-ui-stepper)
- [**react-hub-ui-toast**](https://www.npmjs.com/package/react-hub-ui-toast)
- [**react-hub-ui-utils**](https://www.npmjs.com/package/react-hub-ui-utils)

## 📑 Índice

- [📦 Descripción](#-descripción)
- [✨ Características](#-características)
- [⚙️ Instalación](#️-instalación)
- [🚀 Inicio rápido](#-inicio-rápido)
- [📊 Columnas](#-columnas)
- [⌨️ Teclado](#️-teclado)
- [📋 El portapapeles](#-el-portapapeles)
- [❄️ Paneles congelados](#️-paneles-congelados)
- [💾 Estado de guardado](#-estado-de-guardado)
- [➕ Añadir y quitar filas y columnas](#-añadir-y-quitar-filas-y-columnas)
- [📖 Referencia de la API](#-referencia-de-la-api)
- [Archivos](#archivos)
- [Texto que una celda no puede guardar](#texto-que-una-celda-no-puede-guardar)
- [En un formulario](#en-un-formulario)
- [🎨 Estilos](#-estilos)
- [♿ Accesibilidad](#-accesibilidad)
- [🤝 Contribuir](#-contribuir)
- [📄 Soporte y licencia](#-soporte-y-licencia)

## 📦 Descripción

`<HubSpreadsheet>` dibuja las filas y columnas que ya tienes, y te cuenta qué ha hecho el lector con ellas. Nunca escribe en tus datos. Tú describes cada columna —qué enseña, si se puede escribir en ella— y atiendes `onCommit`, `onPasted` y `onCleared` como te convenga: escribiendo en un almacén, mandándolo a un servidor o ignorándolo.

Esa separación es deliberada. Es lo que permite que el mismo componente sirva para una factura, una tarifa y un parte de horas sin saber nada de facturas, tarifas ni horas.

## ✨ Características

- **Dos identidades por columna.** Un alias estable al que apunta todo lo que se guarda, y una cabecera visible que puedes reescribir cuando quieras sin romper ni una referencia.
- **El teclado de edición de Excel**, hasta en los detalles: escribir sustituye, `F2` conserva, `Intro` confirma y baja, `Tab` confirma y avanza, `Escape` revierte.
- **Selección rectangular** con mayúsculas y flechas, con mayúsculas y clic, o arrastrando, y **varios bloques a la vez** con `Ctrl` pulsado. `Supr` vacía todos; copiar funciona cuando los bloques se alinean y se rechaza cuando no, igual que lo rechaza una hoja de cálculo.
- **Un portapapeles que de verdad va y viene con Excel.** Escribe los dos formatos, lee los dos, y recupera el número crudo del HTML, así que una cifra copiada donde se escribe `1.234,56` llega como `1234.56`.
- **Paneles congelados**, contados desde el borde como los congela Excel.
- **Cinco estados de guardado por celda**, dibujados como una barra y no como una insignia.
- **Celdas que abren algo**, dichas por la columna que las dibuja e informadas por `onOpened` — con el puntero y con `Intro`. El detalle propio de una fila se abre **en su sitio**, con la prop `expansion`.
- **Columnas y filas plegables**, por nivel de esquema — el agrupado de Excel: una tirada en un nivel se pliega con un solo botón, y qué grupos están plegados es tuyo.
- **Salida estructurada por alias**: `{ price: 12, units: 3 }`, no una rejilla de coordenadas.
- **Semántica de rejilla real** —`role="grid"`, índices de fila y columna, `aria-selected`, una parada de tabulación que viaja— para que un lector de pantalla pueda recorrerla.
- **A prueba de métodos de escritura.** El `Intro` que confirma un carácter chino, japonés o coreano no confirma la celda.
- **74 variables CSS** que heredan de `--hub-table-*` antes de caer en el sistema de diseño.
- **Salida a un `.xlsx` de verdad y vuelta**, con los números como números y las fechas como fechas — y a CSV, con el separador que espera el idioma de quien lo abre. El zip y el XML se escriben aquí, así que exportar no trae ninguna dependencia.
- **Una sola dependencia de la familia.** Las primitivas de rejilla están en `react-hub-ui-utils`.

## ⚙️ Instalación

```bash
npm install react-hub-ui-spreadsheet react-hub-ui-utils
```

`ng-hub-ui-ds` es opcional. Sin él, cada variable cae en un valor fijo y la hoja se dibuja igual.

## 🚀 Inicio rápido

```tsx
import { useState } from 'react';
import { HubSpreadsheet, type HubSpreadsheetColumn, type HubSpreadsheetCommit } from 'react-hub-ui-spreadsheet';
import 'react-hub-ui-spreadsheet/styles.css';

interface Line {
	id: string;
	product: string;
	units: number | null;
	price: number | null;
}

const rowKey = (row: Line) => row.id;

const columns: HubSpreadsheetColumn<Line>[] = [
	{ key: 'product', header: 'Product', cell: (row) => ({ value: row.product, editable: true }) },
	{ key: 'units', header: 'Units', kind: 'number', align: 'end', cell: (row) => ({ value: row.units, editable: true }) },
	{
		key: 'price',
		header: 'Unit price',
		kind: 'currency',
		align: 'end',
		cell: (row) => ({ value: row.price, editable: true })
	},
	{
		key: 'total',
		header: 'Total',
		kind: 'currency',
		align: 'end',
		cell: (row) => ({ value: (row.units ?? 0) * (row.price ?? 0), muted: true })
	}
];

export function Order() {
	const [lines, setLines] = useState<Line[]>([
		{ id: 'a', product: 'M6 bolt', units: 1200, price: 0.12 },
		{ id: 'b', product: 'M6 washer', units: 3400, price: 0.04 }
	]);

	const onCommit = (change: HubSpreadsheetCommit<Line>) =>
		setLines((held) =>
			held.map((line) => (line.id === change.row.id ? { ...line, [change.column.key]: change.value } : line))
		);

	return <HubSpreadsheet rows={lines} columns={columns} rowKey={rowKey} frozenColumns={1} onCommit={onCommit} />;
}
```

La columna `total` no lleva `editable`, así que no se puede escribir en ella. Si pegas un bloque encima, esos valores se cuentan como `skipped` en vez de escribirse.

## 📊 Columnas

Una columna dice cómo se llama y cómo sacar una celda de una fila:

```typescript
{
	key: 'price',              // stable; what stored state and formulas point at
	header: 'Unit price',      // visible; rename freely
	kind: 'currency',          // 'text' | 'number' | 'currency'
	align: 'end',
	minWidth: '8rem',
	cell: (row) => ({ value: row.price, editable: true })
}
```

**Por qué dos nombres.** Si el nombre visible es la clave, renombrar una columna obliga a reescribir todas las referencias a ella: el error que cometió Excel, y la razón de que allí una columna renombrada rompa fórmulas por todo el libro. Manteniéndolos separados, renombrar es solo renombrar.

**Una cabecera en el idioma de quien lee.** Con `translate: true`, `header` es una clave de traducción y la hoja escribe el texto que tu `HubTranslationProvider` tiene para ella: en el título, en el panel del filtro y en los nombres que lee un lector de pantalla. Si cambia el idioma, cambia sola. Una clave sin texto se muestra tal cual. Las funciones de CSV y XLSX no saben de idiomas: escriben el `header` que se les da, así que hay que pasarles las columnas con el texto ya puesto.

Una columna puede llevar un **append**: un segundo valor, más discreto, dibujado tras el principal y elegido de una lista corta, de modo que una cantidad y su unidad («2 h») o un descuento y su tipo («10 %» / «10 €») se lean y viajen como una sola columna:

```typescript
{
	key: 'quantity',
	header: 'Cant.',
	kind: 'number',
	cell: (row) => ({ value: row.quantity, editable: true }),
	append: {
		key: 'unit',                     // lo que recibe el dueño en commit / pasted / filled
		label: 'Unidad',                 // nombre accesible del valor añadido y de su lista
		options: [{ value: 'h', label: 'h' }, { value: 'u', label: 'uds.' }],
		cell: (row) => ({ value: row.unit, editable: true })
	}
}
```

- **Mostrar.** La etiqueta sigue al valor (el valor guardado si ninguna opción coincide). Vacío y editable, solo se ve el `label` como pista al pasar el puntero o al estar activa la celda. De solo lectura, se ve la etiqueta sin control.
- **Cambiar.** Pulsar el valor añadido abre la lista; en una columna number, currency o text, `Alt` + `Abajo` la abre desde el teclado (el append no añade parada de tabulador). Elegir llama a `onCommit` con `column.key` igual a `append.key`, así que quien ya hace `switch` sobre `commit.column.key` no necesita código nuevo. `Escape` la cierra sin cambios.
- **Portapapeles y relleno.** Copiar escribe `2 h` (solo el valor si el append está vacío). Pegar lee un token final que coincida con la etiqueta o el valor de una opción, sin distinguir mayúsculas y con o sin espacio (`10%`, `10 %`, `2 h`), y emite dos commits, el segundo con `append.key`. La cifra se lee tal como la muestra el texto: un `10%` copiado de Excel es 10, no el 0,1 que Excel envía por debajo. Un valor suelto conserva el append; un número seguido de un token que no está en la lista cuenta en `rejected`. Rellenar repite el valor añadido. Cada parte respeta su propio `editable`.
- **Vaciar y exportar.** `Supr` y cortar vacían solo el valor principal: el append nunca va entre las celdas de `onCleared`. CSV y XLSX exportan solo el valor principal.

Una columna también puede **insinuar qué falta en una celda vacía**: `placeholder` se muestra mientras el puntero descansa sobre una celda que no tiene nada, nunca en lugar de un valor. Y **cada celda puede llevar el suyo**, para la fila en la que la pista de la columna no diría la verdad:

```typescript
cell: (row) => ({ value: row.due, editable: true, placeholder: row.id === 'c' ? 'tras el cableado' : null });
```

Si se omite o es `null`, se usa el de la columna.

El `title` de una celda sale en el tooltip de la hoja, al pasar el ratón y al llegar con el teclado: un atributo `title` nativo nunca se ve con el teclado. Un mensaje de `errors` ocupa su lugar mientras lo haya.

Una columna de sí/no puede llevar **una casilla en la cabecera** que marca todas las filas a la vez: `checkAll: true`. Va detrás del nombre de la columna y sale a medias mientras las filas no coinciden. Al pulsarla las marca todas si alguna está sin marcar y las desmarca si ya lo estaban todas, y llega como un solo `onFilled`, así que se deshace de una vez.

Leer la hoja como datos planos con los alias por clave:

```ts
import { spreadsheetRecords } from 'react-hub-ui-spreadsheet';

spreadsheetRecords(lines, columns);
// [{ product: 'M6 bolt', units: 1200, price: 0.12, total: 144 }, …]
```

Una celda puede además **abrir algo** —un detalle en otro sitio, un panel, otra página—. La celda la
dibuja `renderCell`, así que la entrada se dibuja ahí también; lo único que hay que decir en voz alta es que la celda abre, con `cellAction`,
que es lo que le guarda el `Intro` a la celda:

```tsx
<HubSpreadsheet
	rows={products}
	columns={columns}
	rowKey={rowKey}
	renderCell={{
		name: ({ value, open }) => <a onClick={open}>{String(value)}</a>
	}}
	cellAction={{ name: 'Abrir el producto' }}
	onOpened={onOpened}
/>
```

`open()` se le entrega a tu dibujo y avisa de la intención por `onOpened`; la hoja no abre nada por
su cuenta. Una celda editable conserva `Intro` para editar y se abre con `Alt+Intro` (`Option+Intro`
en Mac), y el portapapeles sigue llevando el valor, no el dibujo.

`cellAction` también puede ser **una función de la fila**, para una columna donde solo
abren algunas celdas — un producto cuya fila plegada abre sus variantes mientras la suya solo se lee:

```tsx
<HubSpreadsheet
	rows={products}
	columns={columns}
	rowKey={rowKey}
	renderCell={{
		name: ({ row, open }) => (opensItsVariants(row) ? <a onClick={open}>{row.name}</a> : row.name)
	}}
	cellAction={{ name: opensItsVariants }}
/>
```

Entonces `Intro` abre las filas para las que la función responde, y deja las demás a la hoja.

Para una celda que abre el detalle propio de la fila, dibuja el detalle con `expansion` y deja que `expandedRow` nombre la fila abierta:

```tsx
const [openRow, setOpenRow] = useState<string | null>(null);

<HubSpreadsheet
	rows={rows}
	columns={columns}
	rowKey={rowKey}
	expandedRow={openRow}
	onExpandedRowChange={setOpenRow}
	expansion={({ row, close }) => (
		// lo que la fila guarda detrás de sus cifras, dibujado bajo la fila misma
		<button type="button" onClick={close}>
			Cerrar
		</button>
	)}
	onOpened={onOpened}
/>;
```

`expandedRow` es bidireccional y nombra la fila por su clave; `expansion` recibe la fila, su índice, su clave y una forma de cerrarla. Solo hay una fila abierta a la vez.

## ⌨️ Teclado

| Tecla                            | Qué hace                                                                                            |
| -------------------------------- | --------------------------------------------------------------------------------------------------- |
| Flechas                          | Mover una celda                                                                                     |
| Mayús + flechas                  | Extender la selección                                                                               |
| `Tab` / `Mayús+Tab`              | Moverse de lado, cayendo en la fila siguiente en el borde                                           |
| `Inicio` / `Fin`                 | Primera y última celda de la fila                                                                   |
| `Ctrl+Inicio` / `Ctrl+Fin`       | Primera y última celda de la hoja                                                                   |
| `Re Pág` / `Av Pág`              | Moverse `pageSize` filas                                                                            |
| Cualquier carácter imprimible    | Sustituir la celda y empezar a editar                                                               |
| `F2`, `Intro`                    | Editar conservando el valor                                                                         |
| `Alt` + `Abajo`                  | Abrir una celda que lleva una lista o una fecha, o el append de una columna number, currency o text |
| `Alt` + `Intro`                  | Abrir aquello a lo que apunta una celda en la que también se escribe (`cellAction`)                 |
| `Alt+Mayús` + `Arriba` / `Abajo` | Mover la fila un puesto, con `reorderableRows`, y decir adónde fue                                  |
| `Intro` / `Tab` al editar        | Confirmar y bajar / avanzar                                                                         |
| `Escape` / `Tab` en tu editor    | Cerrarlo como estaba / confirmar lo que guarda y avanzar                                            |
| `Escape`                         | Revertir la edición, y después deshacer la selección                                                |
| `Supr` / `Retroceso`             | Vaciar una celda abriendo su editor, o todas las editables de una selección                         |
| `Ctrl+C` / `X` / `V`             | Copiar, cortar, pegar                                                                               |
| `Ctrl+D` (`Cmd+D` en un Mac)     | Rellenar hacia abajo, con `fillHandle`: la primera fila de la selección en las de debajo            |
| `Ctrl+A`                         | Seleccionar la hoja                                                                                 |
| `Ctrl+Espacio` / `Mayús+Espacio` | Seleccionar la columna / la fila                                                                    |

## 📋 El portapapeles

Al copiar se escriben dos formatos: texto separado por tabuladores, y HTML con cada número en crudo. Al pegar se leen los dos y gana el crudo, que es lo que hace que una cifra sobreviva a un viaje entre idiomas: `1.234,56` copiado en España llega como `1234.56` y no como texto.

`decimalMark` dice con qué carácter escribe los decimales este lector; es `','` por defecto y solo importa cuando el origen no dio un valor crudo.

```tsx
<HubSpreadsheet decimalMark="." … />
```

Cada pegado cuenta lo que ha pasado:

```ts
const onPasted = (paste: HubSpreadsheetPaste<Line>) => {
	for (const change of paste.cells) {
		/* write it */
	}

	// paste.skipped  — fell outside the sheet or on a read-only cell
	// paste.rejected — did not read as a number in a figure column
	// paste.range    — the rectangle it covered
};
```

Un bloque más largo que la hoja pide las filas que le faltan, si `structure` deja añadir filas: la hoja llama a `onInsertRequested` con `at` al final y `count` igual a las filas que faltan, y el bloque entero llega en `onPasted` en cuanto están dibujadas. Atiende `count`, no una sola fila. Si quien usa la hoja no añade ninguna, se pega lo que cabe y el resto va en `skipped`.

## ❄️ Paneles congelados

```tsx
<HubSpreadsheet
	frozenColumns={1}
	frozenRows={2}
	style={{ '--hub-spreadsheet-max-block-size': '60vh' } as CSSProperties}
	…
/>
```

Contados desde el borde inicial, como congela paneles Excel. Ponle una altura, o la hoja no se desplaza nunca y una cabecera congelada no tiene contra qué quedarse quieta.

## 💾 Estado de guardado

Le pasas un mapa con la clave de la fila y el alias de la columna unidos por un tabulador:

```ts
const [states, setStates] = useState<Record<string, HubSpreadsheetCellState>>({
	'a\tprice': 'saving',
	'b\tunits': 'error'
});
```

`pending`, `saving`, `saved`, `error` y `conflict` pintan una barra en el margen inicial de la celda. `saving` marca además `aria-busy`. `conflict` va a rayas en vez de solo en rojo, para distinguirlo de `error` sin depender del color.

## ➕ Añadir y quitar filas y columnas

La hoja pregunta; tú decides. No se ofrece nada hasta que lo permitas:

```tsx
<HubSpreadsheet
	structure={{ insertRows: true, deleteRows: (row, index) => index > 0 }}
	retiredColumnKeys={retired}
	onInsertRequested={onInsert}
	onDeleteRequested={onDelete}
	…
/>
```

Una petición de insertar columna trae un `key` que nunca ha pertenecido a otra columna de esta hoja: pásale por `retiredColumnKeys` todos los alias que hayas usado alguna vez, incluidos los borrados. Reutilizar un alias muerto hace que todo lo que apuntaba a la columna vieja apunte en silencio a la nueva, y el error aparece mucho después en forma de números equivocados.

Antes de aceptar un borrado, mira qué dejaría huérfano:

```ts
import { danglingColumnKeys } from 'react-hub-ui-spreadsheet';

danglingColumnKeys(Object.keys(savedState), columns); // ['discount']
```

Una fila añadida desde un botón propio puede llevarse al lector con ella. `focusCell` pone el cursor en una celda por clave de fila y alias, y espera a la fila si todavía no ha llegado a la hoja; sin alias cae en la primera celda de la fila en la que se puede escribir, y la siguiente tecla la abre:

```tsx
const sheet = useRef<HubSpreadsheetHandle>(null);

const addLine = () => {
	const id = crypto.randomUUID();

	setLines((held) => [...held, { id, product: '', units: null }]);
	sheet.current?.focusCell(id);
};

<HubSpreadsheet ref={sheet} … />;
```

`editCell` hace lo mismo y además abre el editor de la celda conservando su valor, para una línea que se escribe nada más añadirla, como una nota:

```ts
sheet.current?.editCell(id, 'description');
```

## 📖 Referencia de la API

### Props

| Prop                 | Tipo                                                           | Por defecto      | Descripción                                                                                                                                                                       |
| -------------------- | -------------------------------------------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rows`               | `readonly TRow[]`                                              | —                | **Obligatoria.** Las filas. Nunca se escriben.                                                                                                                                    |
| `columns`            | `readonly HubSpreadsheetColumn<TRow>[]`                        | —                | **Obligatoria.** Qué muestra y qué permite cada columna.                                                                                                                          |
| `rowKey`             | `(row: TRow) => string`                                        | —                | **Obligatoria.** Un nombre estable por fila.                                                                                                                                      |
| `states`             | `Record<string, HubSpreadsheetCellState>`                      | `{}`             | Estado de guardado por celda, con clave `` `${rowKey}\t${columnKey}` ``.                                                                                                          |
| `errors`             | `Record<string, string>`                                       | `{}`             | Un mensaje de validación por celda, con la misma clave. Rodea la celda y sale en un tooltip al pasar el ratón o llegar con el teclado.                                            |
| `invalidDrafts`      | `Record<string, string>`                                       | `{}`             | Texto que ha quedado en una celda y que la columna no puede guardar, con la misma clave. Se controla con `onInvalidDraftsChange` o se arranca con `defaultInvalidDrafts`.         |
| `decimalMark`        | `',' \| '.'`                                                   | `','`            | Con qué carácter escribe los decimales este lector.                                                                                                                               |
| `emptyText`          | `string`                                                       | `''`             | Qué dice una hoja vacía.                                                                                                                                                          |
| `pageSize`           | `number`                                                       | `10`             | Filas que recorren `Re Pág` y `Av Pág`.                                                                                                                                           |
| `readonly`           | `boolean`                                                      | `false`          | Desactiva todos los editores, digan lo que digan las celdas.                                                                                                                      |
| `formulas`           | `boolean`                                                      | `false`          | Lee como fórmula la celda que empieza por `=`. Ver abajo.                                                                                                                         |
| `editOn`             | `'click' \| 'double-click'`                                    | `'double-click'` | Qué abre el editor con el puntero. Escribir lo abre en ambos casos.                                                                                                               |
| `expansion`          | `(context: HubSpreadsheetExpansionContext<TRow>) => ReactNode` | `null`           | Dibuja lo que guarda una fila, bajo la fila, mientras está abierta. Ver arriba.                                                                                                   |
| `expandedRow`        | `string \| null`                                               | `null`           | Qué fila está abierta, por su clave. Se controla con `onExpandedRowChange` o se arranca con `defaultExpandedRow`.                                                                 |
| `direction`          | `'auto' \| 'ltr' \| 'rtl'`                                     | `'auto'`         | Hacia dónde corre la hoja. `auto` sigue a la página; las otras dos la fuerzan.                                                                                                    |
| `frozenColumns`      | `number`                                                       | `0`              | Cuántas columnas quedan fijadas al margen inicial.                                                                                                                                |
| `frozenRows`         | `number`                                                       | `0`              | Cuántas filas quedan fijadas bajo la cabecera.                                                                                                                                    |
| `virtual`            | `boolean`                                                      | `false`          | Dibuja solo las filas a la vista. Le da altura a la hoja; ver abajo.                                                                                                              |
| `rowHeight`          | `number`                                                       | `0`              | Cuánto mide una fila al virtualizar. Cero mide la primera dibujada.                                                                                                               |
| `spans`              | `readonly HubGridSpan[]`                                       | `[]`             | Bloques combinados, declarados por su ancla.                                                                                                                                      |
| `structure`          | `HubSpreadsheetStructureOptions<TRow>`                         | `{}`             | Qué cambios de estructura se ofrecen. Todo se rechaza por defecto.                                                                                                                |
| `retiredColumnKeys`  | `readonly string[]`                                            | `[]`             | Alias de columnas borradas, para que uno nuevo no los reutilice.                                                                                                                  |
| `contextMenu`        | `boolean`                                                      | `false`          | Ofrece los cambios de estructura con el botón derecho.                                                                                                                            |
| `mergeable`          | `boolean`                                                      | `false`          | Ofrece combinar celdas y separarlas en ese mismo menú.                                                                                                                            |
| `disjointSelection`  | `boolean`                                                      | `true`           | Si con `Ctrl` pulsado un clic añade otro bloque en lugar de empezar de nuevo.                                                                                                     |
| `fillHandle`         | `boolean`                                                      | `false`          | Dibuja el tirador en la esquina de la selección y atiende `Ctrl+D` (`Cmd+D`) para rellenar hacia abajo.                                                                           |
| `canUndo`            | `boolean`                                                      | `false`          | Si `Ctrl+Z` tiene algo que pedir. El histórico es del anfitrión.                                                                                                                  |
| `canRedo`            | `boolean`                                                      | `false`          | Lo mismo para `Ctrl+Mayús+Z` y `Ctrl+Y`.                                                                                                                                          |
| `resizableColumns`   | `boolean`                                                      | `false`          | Permite arrastrar el borde final de una cabecera.                                                                                                                                 |
| `reorderableColumns` | `boolean`                                                      | `false`          | Permite arrastrar una cabecera para mover su columna. Al pasar por encima de una columna aparece además un asa sobre su cabecera.                                                 |
| `reorderableRows`    | `boolean`                                                      | `false`          | Permite arrastrar una fila para moverla, desde un asa que aparece en su borde inicial al pasar por encima.                                                                        |
| `rowHandleLabel`     | `string`                                                       | `''`             | El nombre accesible del asa de las filas. Lo pone el anfitrión: la hoja no lleva diccionario.                                                                                     |
| `columnWidths`       | `Record<string, number>`                                       | `{}`             | De doble vía. Anchos por alias, así uno sobrevive a que muevan su columna. Se controla con `onColumnWidthsChange` o se arranca con `defaultColumnWidths`.                         |
| `minColumnWidth`     | `number`                                                       | `48`             | El suelo por debajo del cual no baja un arrastre, en píxeles.                                                                                                                     |
| `filters`            | `HubSpreadsheetFilters`                                        | `{}`             | De doble vía. Los filtros vigentes, por clave de columna; solo se leen las columnas `filterable`. Ver abajo. Se controla con `onFiltersChange` o se arranca con `defaultFilters`. |
| `groupBy`            | `string \| null`                                               | `null`           | Clave de una columna por la que agrupar las filas. Ver abajo.                                                                                                                     |
| `renderCell`         | `Record<string, (context) => ReactNode>`                       | —                | Dibuja las celdas de una columna, por alias. El portapapeles sigue llevando el valor.                                                                                             |
| `cellAction`         | `Record<string, string \| ((row) => boolean)>`                 | —                | Las columnas de `renderCell` cuyas celdas abren algo: el nombre accesible de la entrada o una función por fila.                                                                   |
| `renderHeader`       | `Record<string, (context) => ReactNode>`                       | —                | Dibuja el título de la cabecera de una columna.                                                                                                                                   |
| `renderEditor`       | `Record<string, (context) => ReactNode>`                       | —                | Dibuja el editor de una columna en lugar del propio.                                                                                                                              |

Las demás props y atributos (`className`, `id`, `style`, `aria-*`) van al elemento raíz.

### Eventos

| Evento                    | Qué recibe                      | Cuándo                                                                                                                     |
| ------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `onCommit`                | `HubSpreadsheetCommit<TRow>`    | Una celda toma un valor nuevo, distinto del anterior.                                                                      |
| `onPasted`                | `HubSpreadsheetPaste<TRow>`     | Se pega un bloque.                                                                                                         |
| `onFilled`                | `HubSpreadsheetPaste<TRow>`     | Se suelta el tirador de relleno.                                                                                           |
| `onCleared`               | `HubSpreadsheetCellRef<TRow>[]` | Se pulsa `Supr` o `Retroceso` sobre varias celdas. Una sola celda abre su editor.                                          |
| `onOpened`                | `HubSpreadsheetCellRef<TRow>`   | El dibujo de una celda avisó de que el lector pidió abrirla —con el puntero, o con `Intro` donde no hay campo que editar—. |
| `onSelectionChange`       | `HubGridRange \| null`          | Cambia el rectángulo seleccionado.                                                                                         |
| `onSelectionRangesChange` | `readonly HubGridRange[]`       | Cambia la selección entera. Un solo elemento salvo que se hayan cogido bloques con `Ctrl`.                                 |
| `onInsertRequested`       | `HubSpreadsheetInsertRequest`   | El lector pide añadir filas o columnas.                                                                                    |
| `onDeleteRequested`       | `HubSpreadsheetDeleteRequest`   | El lector pide quitar filas o columnas.                                                                                    |
| `onUndoRequested`         | `void`                          | `Ctrl+Z`. La hoja no deshace nada por su cuenta.                                                                           |
| `onRedoRequested`         | `void`                          | `Ctrl+Mayús+Z` o `Ctrl+Y`.                                                                                                 |
| `onColumnMoved`           | `{ from, to, key, keys }`       | Se suelta una cabecera. `keys` llega ya reordenado.                                                                        |
| `onRowMoved`              | `{ from, to, key, keys }`       | Se suelta una fila. `keys` llega ya reordenado.                                                                            |
| `onInvalidDraftsChange`   | `Record<string, string>`        | El lector sale de una celda con texto que no vale, o corrige, abandona o sobrescribe uno.                                  |
| `onMergeRequested`        | `HubSpreadsheetMergeRequest`    | El lector pide combinar una selección. Incluye lo que absorbe.                                                             |
| `onUnmergeRequested`      | `readonly HubGridCoords[]`      | El lector pide separar los bloques que toca su selección.                                                                  |

### Métodos

Disponibles en el `ref` de la hoja (`HubSpreadsheetHandle`), junto a `element`, el elemento raíz.

| Método                       | Qué hace                                                                                                             |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `focusCell(rowKey, column?)` | Pone el cursor y el teclado en una celda, y espera a una fila que todavía está en camino; ver el apartado de arriba. |
| `editCell(rowKey, column?)`  | Abre el editor de una celda desde el código conservando su valor, como `F2`; espera a la fila igual que `focusCell`. |

### Ayudantes

| Función                              | Qué te da                                                                                           |
| ------------------------------------ | --------------------------------------------------------------------------------------------------- |
| `spreadsheetRecords(rows, columns)`  | Todas las filas como datos planos, con los alias por clave.                                         |
| `spreadsheetRecord(row, columns)`    | Una fila, igual.                                                                                    |
| `duplicateColumnKeys(columns)`       | Alias declarados más de una vez, que se pisarían en silencio.                                       |
| `nextColumnKey(taken, prefix?)`      | Un alias que no se ha usado nunca.                                                                  |
| `danglingColumnKeys(refs, columns)`  | Referencias que ya no apuntan a ninguna columna.                                                    |
| `parseDecimal(text, mark)`           | Un número, `null` si está vacío, `undefined` si no se puede leer.                                   |
| `parseClipboardTable(payload)`       | Un bloque pegado, con los números crudos donde el origen los declaró.                               |
| `serialiseClipboardTable(rows)`      | Los dos formatos de portapapeles de un bloque.                                                      |
| `isStructureAllowed(perm, subj, i)`  | Si un permiso deja pasar a un sujeto; una función que revienta cuenta como negativa.                |
| `resolveInsertIndex(ref, side, len)` | Dónde cae una inserción, recortada a la colección.                                                  |
| `HubSpreadsheetControlsProvider`     | Registra un adaptador de controles para que todas las columnas de lista se abran con él. Ver abajo. |
| `mergeRequestFor(spans, range)`      | El bloque en que se convertiría una selección, y lo que absorbe; null si es una celda.              |
| `applySpanMerge(spans, request)`     | La lista de bloques tras esa combinación, sin los que absorbe.                                      |
| `applySpanUnmerge(spans, anchors)`   | La lista tras separar esos bloques.                                                                 |
| `spansWithin(spans, range)`          | Los bloques que toca un rectángulo.                                                                 |
| `sheetToXlsx(rows, cols, o?)`        | La hoja como un `.xlsx` de verdad, en bytes.                                                        |
| `downloadXlsx(name, bytes)`          | Le da ese libro al lector para que lo guarde.                                                       |
| `xlsxToTable(bytes, o?)`             | La primera hoja de un libro como texto, deshechas las cadenas compartidas y las fechas.             |
| `xlsxToRecords(bytes, cols, o?)`     | Lo mismo, con los alias de columna por clave.                                                       |
| `sheetToCsv(rows, cols, o?)`         | La hoja como CSV, con el separador que toca según la marca decimal.                                 |
| `downloadText(name, text)`           | Le da ese archivo al lector, con la marca que lo hace UTF-8.                                        |
| `csvToTable(text, o?)`               | Un CSV como texto, olfateando su separador en lugar de suponerlo.                                   |
| `csvToRecords(text, cols, o?)`       | Lo mismo, con los alias de columna por clave.                                                       |
| `sheetValues(rows, cols, o?)`        | Lo que tiene cada celda, con las fórmulas ya resueltas.                                             |

## Filtrar filas

Una columna marcada `filterable` lleva un botón de filtro en la cabecera. Lo que ofrece depende del
tipo: una lista de valores en una columna `select` o de sí/no (más la celda vacía), un rango desde/hasta
en una `number` o `currency`, y «contiene» en las demás. Los filtros vigentes son la entrada de doble
vía `filters`, datos planos por clave de columna, para que el anfitrión los guarde, los restaure o los
fije.

```tsx
<HubSpreadsheet rows={rows} columns={columns} rowKey={key} filters={filters} onFiltersChange={setFilters} />
```

```ts
const columns: HubSpreadsheetColumn<Line>[] = [
	{ key: 'name', header: 'Name', filterable: true, cell: (row) => ({ value: row.name, editable: true }) },
	{ key: 'amount', header: 'Amount', kind: 'number', filterable: true, cell: (row) => ({ value: row.amount }) }
];
const [filters, setFilters] = useState<HubSpreadsheetFilters>({ name: { contains: 'box' }, amount: { min: 10, max: 50 } });
```

Un filtro es una vista. `rows` se queda entera y en su orden, y cada evento, coordenada, inserción,
borrado y referencia de fórmula sigue nombrando la fila por su posición en `rows`, nunca por la que
ocupa en pantalla. El teclado, la selección, copiar, pegar, rellenar, `Ctrl+D`, vaciar y la casilla de
la cabecera trabajan sobre las filas visibles: un pegado cae en las filas visibles una tras otra y no
escribe nunca en una oculta. Mientras el filtro oculta filas dentro de la selección, el menú no ofrece
borrarlas ni combinarlas, y las filas no se pueden mover. Un filtro sobre una columna que no es
`filterable` se ignora.

Las filas no desaparecen entre las manos. Una fila en la que la hoja acaba de escribir, la que llega
después de que la hoja la pida (insertar desde el menú, un pegado más largo que la hoja) y la que se
nombra en `focusCell` o `editCell` siguen a la vista hasta que cambian los filtros, como en Excel; la
fila que el anfitrión añade por su cuenta se filtra como cualquier otra. El botón y su panel toman los
textos del diccionario de la hoja (claves `FILTER_*`, en sus ocho idiomas). Se exportan
`filteredOutRows`, `cellMatchesFilter`, `withFilter` y `toggleFilterValue` para quien filtre fuera con la
misma regla.

### Agrupar filas

`groupBy` recibe la clave de una columna y pone una franja sobre cada tramo de filas vecinas que tienen
el mismo valor en ella: el valor, cuántas filas tiene el tramo y, bajo cada columna `number` o
`currency`, su suma. Desactivado por defecto.

```tsx
<HubSpreadsheet rows={rows} columns={columns} rowKey={key} groupBy="project" />
```

Agrupar es una vista, como filtrar, y no mueve ninguna fila: un grupo es un tramo de vecinas, y ordenar
`rows` por la columna corresponde al anfitrión. La franja es un encabezado sin nada donde pueda caer el
cursor, así que cada coordenada, selección, copia y evento sigue nombrando la fila por su posición en
`rows`. Un filtro y un pliegue dejan sus filas fuera del recuento y de las sumas, un grupo que empieza
en una fila congelada no lleva franja, y la hoja se dibuja entera mientras se agrupa, de modo que
`virtual` no se aplica. Un valor vacío se titula con la palabra «(Vacías)» del filtro. La franja se tematiza
con `--hub-spreadsheet-band-bg`, `--hub-spreadsheet-band-color` y `--hub-spreadsheet-band-font-weight`.

Una fila añadida desde el menú, o por un pegado que pasa del final, mientras un filtro conserva un solo
valor de una columna o el cursor está en una fila agrupada, informa de los valores que la mantienen donde
se añade: la petición lleva `seed`, datos planos por clave de columna (`{ status: 'open', project: 'Atlas' }`),
para que el anfitrión los escriba en la fila que crea. Se omite cuando no hay nada que trasladar.

## Fórmulas

`formulas` lee como fórmula la celda cuyo valor empieza por `=`. Una columna puede nombrarse por el
alias con el que se declaró, que es para lo que estaban los alias:

```ts
{ id: 'a', units: 400, price: 0.12, total: '=[units] * [price]' }
```

Reordena las columnas, reescribe una cabecera, y todas las fórmulas siguen diciendo lo mismo. Excel
eligió lo otro, y allí renombrar una columna reescribe todas las fórmulas del libro.

Las coordenadas también valen, al lado de los alias: `=ROUND(SUM(E1:E4), 2)`. Una coordenada dice
_dónde_ estaba una columna y no cuál es, así que cuando la hoja cambia de forma las fórmulas tienen
que cambiar con ella: `rewriteRowFormulas()` mueve todas las coordenadas de las filas después de
mover una columna o de insertar o borrar filas y columnas, y una referencia a algo borrado pasa a
ser `#REF!` en lugar de leer en silencio a su vecina. La llama el anfitrión en su propio manejador,
porque las filas son suyas.

| Se escribe                  | Significa                                                   |
| --------------------------- | ----------------------------------------------------------- |
| `[units]`                   | El valor de esta fila en la columna `units`.                |
| `B3`, `SUM(A1:B4)`          | Una coordenada y un rango, como se escriben en una hoja.    |
| `[total:]`                  | El valor de **las demás** filas en `total` — ver la nota.   |
| `+ - * / ^`                 | Aritmética; `&` junta texto.                                |
| `= <> < <= > >=`            | Comparación: números como números, palabras como palabras.  |
| `IF(condición, sí, no)`     | Solo se calcula la rama que se toma.                        |
| `SUM AVERAGE MIN MAX COUNT` | Sobre valores y columnas enteras, dejando fuera los huecos. |
| `SUMPRODUCT(a, b)`          | Multiplica rangos del mismo tamaño celda a celda y suma.    |
| `Price`, `Costs`            | Un valor con nombre del input `names` — ver abajo.          |
| `ROUND ABS LEN CONCAT`      | Lo de siempre.                                              |
| `AND OR NOT TRUE FALSE`     | Sí y no.                                                    |

**Valores con nombre.** El input `names` asocia una palabra a un literal o a una celda o rango, y la
fórmula se lee como lo que significa:

```tsx
<HubSpreadsheet formulas names={{ Vat: 0.21, Costs: 'B2:B9' }} … />
```

`=ROUND(SUM(Costs) * Vat, 2)` es la suma de `B2:B9` por 0,21. Un texto que escribe una celda o un
rango es una referencia; cualquier otro valor es un literal. Los nombres no distinguen mayúsculas,
empiezan por letra o guion bajo, solo llevan letras, dígitos y guiones bajos, y no pueden ser una
función ni una dirección de celda. Uno inválido se ignora y se avisa en la consola de desarrollo; uno
que la fórmula usa y nadie definió enseña `#NAME?`. Si un nombre apunta a una celda, mantenerla al
día cuando se mueven filas o columnas le toca al anfitrión: `rewriteRowFormulas()` solo reescribe las
fórmulas que recibe.

**Una columna entera deja fuera la celda que pregunta.** `=SUM([total:])` escrito en la fila de
totales es lo que escribe todo el mundo, y al pie de la letra es una suma que necesita su propio
resultado. Leer _otra_ columna no cambia: una fila de totales que suma los precios los suma todos.

Cualquier otro círculo se detecta y se muestra, no se persigue. Una celda que no se puede resolver
enseña lo que enseñaría una hoja de cálculo —`#DIV/0!`, `#NAME?`, `#VALUE!`, `#CYCLE!`,
`#SYNTAX!`— y queda marcada. La celda muestra el resultado; el editor, la fórmula, para corregirla
en vez de reescribirla; y el portapapeles lleva la fórmula, que es lo que la celda tiene.

**La hoja dice qué cabe en una fórmula.** Al escribir `=` aparecen las funciones y las columnas, se
van filtrando según escribes y se eligen con las flechas e `Intro`; dentro de corchetes solo se
ofrecen columnas. A la vez, cada cabecera muestra el alias con el que una fórmula llama a esa
columna, y basta pulsarlo para escribirlo. Sin eso, escribir una fórmula exige saber un nombre que
la hoja nunca enseñó.

**Una fórmula también se puede fijar en la columna**, declarada en código y no guardada en los
datos:

```ts
{ key: 'vat', header: 'IVA 21%', kind: 'currency', formula: '=ROUND([total] * 0.21, 2)', cell: () => ({ value: null }) }
```

La misma fórmula en todas las filas, y esas celdas no se pueden editar: sustituir una perdería la
fórmula solo en esa fila, y eso no se nota hasta que los totales dejan de cuadrar.

El motor es de la casa: `parseFormula`, `evaluateFormula` y `evaluateSheet` se exportan para quien
quiera resolver una hoja sin dibujarla.

## Una hoja larga

`virtual` dibuja lo que cubre la ventana en los dos ejes y reserva el tamaño del resto, así que
diez mil filas por cincuenta columnas cuestan un par de cientos de celdas en lugar de medio millón.

```tsx
<HubSpreadsheet rows={rows} columns={columns} rowKey={rowKey} virtual />
```

Hay tres cosas que conviene saber antes de activarlo.

- **Las filas fuera de la vista no están en el documento.** La búsqueda del navegador y la
  impresión solo alcanzan lo dibujado. Para una hoja pensada para imprimirse, mejor dejarlo
  apagado.
- **Las filas tienen que medir lo mismo.** Se mide la primera dibujada, que es lo correcto cuando
  son iguales. Declara `rowHeight` si la hoja se construye oculta: una fila que nunca se ha
  maquetado mide cero, y una ventana calculada desde cero es la hoja entera.
- **Las columnas se acotan con sus anchos medidos.** El primer dibujado las pinta todas, porque si
  no no hay nada que medir; un ancho que no se pueda medir hace que se pinten todas siempre.
- **La hoja pasa a ser lo que hace scroll.** Si se deja crecer, mide lo que su contenido, hace
  scroll la página y no hay nada que virtualizar; por eso activarlo le pone una altura de `24rem`.
  Con `--hub-spreadsheet-max-block-size` pones la tuya.

Las filas congeladas siguen en el documento esté donde esté el lector, y un bloque combinado que
entra en la ventana se trae su ancla: un bloque se dibuja desde su ancla, y una que quede fuera
significa que no se dibuja nada.

## Un editor más rico dentro de la celda

Una columna de lista se abre con un `<select>` nativo: no hay que instalar nada y es lo que un
móvil ya sabe hacer. Hay dos maneras de poner otra cosa.

**Celdas propias, en reposo.** `renderCell` dibuja lo que muestra una columna mientras no
se edita: una insignia, un avatar, una fila de acciones. El portapapeles sigue llevando el valor y
no el dibujo, y la celda conserva sus propios controles: una columna de sí/no, su casilla, con la
tu dibujo al lado; una de lista o de fecha, la flecha que la abre.

```tsx
<HubSpreadsheet
	renderCell={{
		state: ({ value }) => <span className="badge">{labelOf(value)}</span>
	}}
	…
/>
```

**Una cabecera propia.** `renderHeader` sustituye lo que la cabecera de una columna dibuja
como título y subtítulo; el `<th>`, su ancho, la inmovilización, la posición fija y la casilla de
marcar todo siguen siendo de la hoja. Recibe la columna (`column`), su `index`, su
`key` y el `header` en texto. Un botón, un enlace o un campo dentro funciona como en cualquier otro
sitio: pulsarlo nunca empieza a arrastrar la columna. `headerHidden` solo silencia el título de la
hoja, así que lo tuyo siempre se muestra.

```tsx
<HubSpreadsheet
	renderHeader={{
		price: ({ column }) => (
			<>
				{column.header}{' '}
				<button type="button" onClick={editPrice}>Editar</button>
			</>
		)
	}}
	…
/>
```

**Una columna, un editor.** `renderEditor` nombra la columna por su alias y recibe
el valor, el par `commit` / `cancel` y `seed`: el carácter con el que el lector abrió
la celda, que es lo que va en el buscador de un selector.

```tsx
<HubSpreadsheet
	rows={rows}
	columns={columns}
	rowKey={rowKey}
	renderEditor={{
		assignee: ({ value, seed, commit }) => <PeoplePicker value={value} initialSearch={seed ?? ''} onPick={commit} />
	}}
/>
```

La hoja cierra tu editor igual que cierra el suyo. `Escape` lo cierra como estaba, después de que una
lista abierta dentro (`aria-expanded="true"`) se haya quedado con ese Escape. `Tab` confirma y
avanza, y si el foco sale de él confirma sin moverse, salvo que entre en la ventana emergente que uno
de sus controles nombra con `aria-controls` o `aria-owns`: así una lista colgada de
`<body>`, lo mantiene abierto. Las demás teclas son del editor: la cuadrícula no se mueve ni escribe
con ellas, tampoco con `Intro`, así que el Intro que elige una respuesta ya no abre además la celda
de abajo. Un selector confirma cuando el lector elige; un editor con algo que confirmar le pasa cada
valor a `draft`, y `Tab` o salir confirman el último:

```tsx
renderEditor={{
	note: ({ value, draft }) => (
		<input defaultValue={String(value ?? '')} onChange={(event) => draft(event.target.value)} />
	)
}}
```

Lo mismo vale para lo que el anfitrión dibuja en una fila abierta con `expansion`: sus teclas son
suyas.

**Todas las columnas de lista, un proveedor.** Se registra un adaptador y suben todas, sin escribir
ningún `renderEditor`:

```tsx
import { hubFormControlAdapter } from 'react-hub-ui-forms';
import { HubSpreadsheetControlsProvider } from 'react-hub-ui-spreadsheet';

<HubSpreadsheetControlsProvider adapter={hubFormControlAdapter}>
	<App />
</HubSpreadsheetControlsProvider>;
```

El adaptador lo declara esta biblioteca y se cumple por forma, así que aquí no se importa nada del
paquete que lo proporciona: el mismo trato que hace `react-hub-ui-paginable` con los controles de su
tabla. Vale cualquier objeto con un `create(container, config, outlet)` que devuelva `{ setValue, destroy }`.
Pinta con `outlet.open(contenido, container)` y tu control leerá los contextos de la hoja.
Si no se registra ninguno, se queda la lista nativa. Y una columna en `renderEditor`
sigue mandando: una regla para todas pierde contra una escrita para esa.

## Archivos

Salir a un libro de Excel, o a CSV, y volver a entrar.

```ts
import { sheetToXlsx, downloadXlsx, sheetToCsv, downloadText, xlsxToRecords, csvToRecords } from 'react-hub-ui-spreadsheet';

downloadXlsx('lineas-pedido.xlsx', sheetToXlsx(rows, columns, { sheetName: 'Líneas' }));
downloadText('lineas-pedido.csv', sheetToCsv(rows, columns, { decimalMark: ',' }));
```

El `.xlsx` conserva lo que un CSV pierde: un número es un número y una fecha es una fecha, sea lo
que sea lo que la máquina que lo abre crea que es la marca decimal. El CSV es para quien quiera
leerlo en algo más viejo, y elige su separador a partir de esa marca: donde la coma es la marca
decimal, un archivo escrito con comas se abre como una sola columna de texto, así que escribe punto
y coma.

Los dos escriben **lo que muestra la celda**: una columna de lista exporta la etiqueta que alguien
eligió, y una fórmula exporta el número al que llegó, porque una columna de `=[units] * [price]` no
le sirve de nada a quien abre el archivo. `values: 'stored'` es lo contrario, para el archivo que
tiene que volver.

Al entrar, los dos lectores devuelven las filas del archivo con los alias de columna por clave:

```ts
const bytes = new Uint8Array(await file.arrayBuffer());

// A workbook is a zip, and a zip starts with PK. Read rather than taken from the file's name.
const records =
	bytes[0] === 0x50 && bytes[1] === 0x4b
		? await xlsxToRecords(bytes, columns)
		: csvToRecords(new TextDecoder().decode(bytes), columns);
```

Las cabeceras se emparejan con las columnas primero por cabecera y después por alias, sin distinguir
mayúsculas ni espacios alrededor, así que un archivo al que le han cambiado el orden de las columnas
sigue cayendo donde toca, y una cabecera que no reconoce nada se deja en paz en lugar de escribirse
en la columna que viniera detrás. Lo que vuelve es texto: `parseForColumn(text, column, decimalMark)`
lo convierte en valor, o devuelve `undefined` si es algo que la columna no puede tener.

**Ninguno de los dos caminos trae dependencias.** El zip se escribe aquí, con las entradas guardadas
sin comprimir —algo que el formato siempre ha permitido y que acepta cualquier lector—, a cambio de
un archivo unas cuantas veces más grande que el de Excel. Para leer se usa el descompresor que ya
trae la plataforma (`DecompressionStream`, en todos los navegadores desde 2023), porque un libro de
verdad viene comprimido. Lo que no hay: varias hojas, anchos de columna y editar un libro que ya
existe.

## Texto que una celda no puede guardar

`Intro` o `Tab` sobre `7x` en una columna de cifras dejan el editor abierto y marcado. Salir de la
celda —pulsar en otro sitio, o un botón Guardar fuera de la hoja— cierra el editor pero conserva el
texto: la celda lo muestra rodeado como no válido, con un tooltip que dice que no se guardó, e
`invalidDrafts` lo guarda con la clave de su fila y su columna.

```tsx
<HubSpreadsheet invalidDrafts={unsaved} onInvalidDraftsChange={setUnsaved} … />
<button type="button" disabled={hasUnsaved} onClick={save}>
	Guardar
</button>
```

```ts
const [unsaved, setUnsaved] = useState<Record<string, string>>({});
const hasUnsaved = Object.keys(unsaved).length > 0;
```

Al abrir la celda vuelve el texto para corregirlo. `Escape` ahí lo abandona, y un pegado, un relleno
o un borrado sobre la celda lo quitan. También se va si la celda sale de la hoja, porque su fila o su
columna se borra, se filtra o queda en otra página. Tus datos nunca cambian solos: el valor anterior sigue donde
estaba hasta que el lector confirme uno nuevo.

## En un formulario

La hoja nunca escribe en las filas, así que dentro de un formulario las filas viven en tu estado, o en la biblioteca de formularios que uses, y se actualizan desde `onCommit`, `onPasted`, `onFilled` y `onCleared`. `readonly` la deja en solo lectura.

## 🎨 Estilos

El componente trae sus propios estilos. No hay que importar nada.

Se tematiza poniendo variables en cualquier ancestro:

```scss
:root {
	--hub-spreadsheet-cursor-color: #6f42c1;
	--hub-spreadsheet-max-block-size: 60vh;
}
```

Cada valor pasa por `--hub-table-*` antes que por `--hub-sys-*`, así que un proyecto que ya haya tematizado sus tablas con `react-hub-ui-paginable` recibe sus hojas pintadas a juego sin tocar nada.

O en un solo include, que es lo mismo dicho en Sass:

```scss
@use 'react-hub-ui-spreadsheet/styles/index' as sheet;

.invoice-lines {
	@include sheet.hub-spreadsheet-theme(
		$cursor-color: #6f42c1,
		$cell-padding-y: 0.125rem,
		$cell-line-height: 1.2,
		$max-block-size: 60vh
	);
}
```

Todos los parámetros son opcionales y solo se emite lo que se pasa, así que el resto siguen cayendo
por la cadena. Úsalo para lo que un tema de tabla no cubra ya, no para repetirlo.

Catálogo completo: [`docs/css-variables-reference.md`](https://github.com/hub-env/hub-ui/blob/main/projects/spreadsheet/docs/css-variables-reference.md).

## Cristal

El cristal lo activa la capa de cristal de `ng-hub-ui-ds`: pon `[data-hub-glass]`, o `data-theme="glass"`, en un ancestro. El menú contextual de acciones de fila y la lista de sugerencias de fórmulas se vuelven translúcidos, con el brillo y el filo de luz, y desenfocan lo que hay detrás. Nada más de la hoja cambia. Sin la capa no cambia nada: cada valor vuelve al opaco que tenía antes. La luz del puntero necesita `HubGlassLightProvider` de `react-hub-ui-utils`.

## ♿ Accesibilidad

La hoja es un `role="grid"` de verdad: las celdas llevan `aria-colindex` y sus filas `aria-rowindex`, `aria-selected` sigue al rango, `aria-readonly` marca lo que no se puede escribir, `aria-invalid` marca un editor o una celda con algo ilegible dentro, y `aria-busy` marca una celda guardándose. El foco viaja: una sola celda está en el orden de tabulación y las flechas hacen el resto. Una región viva educada lee en voz alta lo que de otro modo solo se ve, como el puesto al que se movió una fila con el teclado.

Una cosa que conviene saber de cómo está hecho. Los navegadores solo mandan el evento de pegar a elementos editables, así que el atajo de pegar cede el foco a un campo escondido durante el evento y la celda lo recupera enseguida. Eso es lo que mantiene el portapapeles funcionando en Firefox y en Safari, y no solo en Chrome.

## 🤝 Contribuir

```bash
git clone https://github.com/hub-env/hub-ui.git
cd hub-ui/libraries
npm install
node react/build.mjs spreadsheet
npx vitest run -c react/vitest.config.mjs react/spreadsheet
```

Los commits siguen [Conventional Commits](https://www.conventionalcommits.org/). Las incidencias, la hoja de ruta y las discusiones están en [hub-env/hub-ui](https://github.com/hub-env/hub-ui).

## 📄 Soporte y licencia

- Incidencias: https://github.com/hub-env/hub-ui/issues
- Documentación: https://hubui.dev/es/spreadsheet/overview/

MIT © Carlos Morcillo Fernández. Ver [LICENSE](./LICENSE).
