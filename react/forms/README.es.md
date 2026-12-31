# react-hub-ui-forms

**Español** | [English](./README.md)

[![NPM Version](https://img.shields.io/npm/v/react-hub-ui-forms.svg)](https://www.npmjs.com/package/react-hub-ui-forms)
[![React](https://img.shields.io/badge/React-18%2B-61dafb.svg)](https://react.dev)
[![License](https://img.shields.io/npm/l/react-hub-ui-forms.svg)](LICENSE)

**Campos de formulario accesibles para React** (input, textarea, slider, select, datepicker y más) con **errores de validación que se muestran solos** en campos, grupos y formularios enteros. Se tematizan por completo con variables CSS `--hub-*`, sin Bootstrap.

## Documentación y ejemplos

Este paquete forma parte de [Hub UI](https://hubui.dev/en/).

- Documentación: https://hubui.dev/en/forms/overview/?framework=react
- Ejemplos en vivo: https://hubui.dev/en/forms/examples/?framework=react
- Hub UI: https://hubui.dev/en/
- Hub UI en GitHub (incidencias, hoja de ruta y contribución): https://github.com/hub-env/hub-ui

## 🧩 Familia de librerías `react-hub-ui`

Esta librería forma parte de la familia **react-hub-ui**:

- [**react-hub-ui-action-sheet**](https://www.npmjs.com/package/react-hub-ui-action-sheet)
- [**react-hub-ui-avatar**](https://www.npmjs.com/package/react-hub-ui-avatar)
- [**react-hub-ui-badges**](https://www.npmjs.com/package/react-hub-ui-badges)
- [**react-hub-ui-board**](https://www.npmjs.com/package/react-hub-ui-board)
- [**react-hub-ui-breadcrumbs**](https://www.npmjs.com/package/react-hub-ui-breadcrumbs)
- [**react-hub-ui-buttons**](https://www.npmjs.com/package/react-hub-ui-buttons)
- [**react-hub-ui-calendar**](https://www.npmjs.com/package/react-hub-ui-calendar)
- [**react-hub-ui-forms**](https://www.npmjs.com/package/react-hub-ui-forms) ← Estás aquí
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

## 🚀 Primeros pasos

### 1. Instalar

```bash
npm install react-hub-ui-forms react-hub-ui-utils
```

`react-hub-ui-utils` es una peer dependency: la lista del select y el datepicker abren sus paneles con su overlay, y el tooltip del texto de ayuda es el suyo. `ng-hub-ui-ds` trae los tokens de diseño que leen los campos. Es opcional, porque cada token se lee con un valor de respaldo, pero sin él los campos usan sus valores por defecto y no tu paleta:

```bash
npm install ng-hub-ui-ds
```

### 2. Importar

Importa una vez la hoja de estilos y después solo los campos que uses:

```tsx
import 'react-hub-ui-forms/styles.css';
import { HubForm, HubInput, HubSelect } from 'react-hub-ui-forms';
```

### 3. Usar

```tsx
const countries = [
	{ code: 'es', name: 'España' },
	{ code: 'pt', name: 'Portugal' }
];

export function SignUp() {
	return (
		<HubForm
			onSubmit={(event) => {
				const form = event.currentTarget;
				if (form.checkValidity()) console.log(Object.fromEntries(new FormData(form)));
			}}
		>
			<HubInput name="email" type="email" label="Correo" required />
			<HubSelect name="country" label="País" items={countries} bindLabel="name" bindValue="code" />
			<button type="submit">Guardar</button>
		</HubForm>
	);
}
```

El campo obligatorio `email` muestra su error al enviar. `HubForm` marca todos los campos como tocados y después llama a tu `onSubmit`, **también cuando algo está mal**, así que compruébalo antes de enviar.

---

## 📦 Descripción

`react-hub-ui-forms` da a un conjunto de campos accesibles un mismo contrato: `value` / `defaultValue` / `onValueChange`, un `name` para el `<form>` nativo y errores que aparecen **solos** en el campo, el grupo y el formulario. El select es un fork mantenido de [ng-select](https://github.com/ng-select/ng-select) (ver [Créditos](#-créditos)). El datepicker está hecho sobre `Date` nativo y el overlay de `react-hub-ui-utils`. Todo se tematiza con variables CSS `--hub-*`, con modo oscuro en tiempo de ejecución y sin depender de Bootstrap.

## 🎯 Características

- **Campos**:
    - `HubInput`: texto, número, correo, contraseña, color (campo hex o, con una paleta, rejilla de muestras), switch, checkbox y contador, con addons, máscaras, afijos dentro del campo, botón `clearable`, estado mixto `indeterminate` y `onSearch` con espera
    - `HubOtpInput`, `HubTextarea` (con `autoresize`, o `useHubAutoresize` para el tuyo), `HubSlider` (uno o dos tiradores)
    - `HubSegmented`: selección simple y múltiple, horizontal y vertical
    - `HubSelect`: grupos, búsqueda en cliente (`searchable`) y en servidor (`typeahead`), etiquetas nuevas (`addTag`), render props, addons de grupo y contenido adosado
    - `HubDatepicker`: fecha y rango con cualquier precisión, del año al segundo, mínimo y máximo, teclado
    - `HubTimepicker`: una hora del día como `HH:MM`
    - `HubFileInput`: arrastrar y soltar, pegar, límites de tipo y tamaño, vistas previas, progreso de subida y `appearance="compact"` en una fila
- **Errores automáticos**: cada campo pinta sus errores debajo; `HubFieldset`, `HubForm` y `HubLegend` muestran igual los de grupo y formulario.
- **Zona de soltar**: `useHubFileDrop` convierte un contenedor, o la página entera, en destino de archivos.
- **Configurable**: `HubFormsProvider` fija mensajes, idioma y textos del datepicker, textos de archivos y más.
- **Validadores y ayudas**: `hubAreEqual` y los validadores de archivos (`hubAcceptedFiles`, `hubMaxFileSize`, `hubMinFileSize`, `hubMaxTotalSize`, `hubMaxFiles`, `hubMinFiles`).
- **Temas**: cada color, borde, radio y espaciado es una propiedad `--hub-*`, con mixins de SCSS.
- **Derecha a izquierda**: todos los campos se reflejan con `dir="rtl"`, incluidos el relleno del slider, el switch y el indicador del segmentado.
- **Adaptador para otras librerías**: con `hubFormControlAdapter` otras librerías pintan estos campos cuando los necesitan.

---

## 🔌 Adaptador para otras librerías (`hubFormControlAdapter`)

Otras librerías de Hub UI pueden usar estos controles **sin depender** de `react-hub-ui-forms`. Ofrecen un proveedor y tú le entregas `hubFormControlAdapter` una vez. Para la tabla de `react-hub-ui-paginable`:

```tsx
import { HubPaginableFormControlsProvider } from 'react-hub-ui-paginable';
import { hubFormControlAdapter } from 'react-hub-ui-forms';

<HubPaginableFormControlsProvider adapter={hubFormControlAdapter}>
	<App />
</HubPaginableFormControlsProvider>;
```

`hubFormControlAdapter.create(container, config, outlet)` devuelve `{ setValue, destroy }`. El `outlet` es opcional: es el de `HubOutletScope`, de `react-hub-ui-utils`, y con él el control lee los contextos del componente que lo pide.

---

## 📦 Instalación

```bash
npm install react-hub-ui-forms react-hub-ui-utils ng-hub-ui-ds
```

### Peer dependencies

```json
{
	"ng-hub-ui-ds": ">=22.14.1",
	"react": ">=18",
	"react-dom": ">=18",
	"react-hub-ui-utils": ">=19.0.0"
}
```

`ng-hub-ui-ds` es opcional.

---

## ⚙️ Uso

### Valores, errores y formularios

Un campo se controla con `value` y `onValueChange`, o guarda su propio valor a partir de `defaultValue`. Con `name` forma parte del `<form>` nativo, y un `reset` del formulario recupera el `defaultValue` y quita el estado de tocado.

Los errores salen de uno de dos sitios:

- Sin `errors` ni `invalid`, el campo pregunta al navegador por la validez de su control nativo (`required`, `type="email"`, `min`…). `HubSelect`, `HubSegmented`, `HubOtpInput` y `HubTimepicker` no tienen un control en el que el navegador compruebe `required`, así que ellos mismos dan el error `required` mientras están vacíos.
- Con `errors` (`{ required: true }`, o `null`) o `invalid`, decides tú. Los mensajes esperan a que el campo esté tocado; `touched`, `defaultTouched` y `onTouchedChange` controlan eso.

```tsx
const [country, setCountry] = useState<string | null>(null);

<HubSelect
	label="País"
	items={countries}
	bindLabel="name"
	bindValue="code"
	value={country}
	onValueChange={setCountry}
	required
	errors={country ? null : { required: true }}
/>;
```

### Texto de ayuda

Todos los campos admiten `formText`, y `formTextType` dice dónde va.

```tsx
{
	/* una frase: debajo del campo */
}
<HubInput label="Nombre" formText="Como aparece en la tarjeta." />;

{
	/* más de una: detrás de una interrogación al final de la fila de la etiqueta */
}
<HubInput
	label="IBAN"
	formTextType="tooltip"
	formText="La cuenta donde se ingresa la devolución. Tiene que ser del titular de la tarjeta: el banco rechaza una transferencia a terceros."
/>;
```

La regla práctica es **una frase debajo, más de una en el tooltip**. Un párrafo bajo cada campo convierte el formulario en un documento y empuja el campo siguiente fuera de la pantalla.

La interrogación va al final de la fila de la etiqueta, así que en una columna de campos quedan alineadas. Es un `<button>` junto a la etiqueta y nunca dentro, porque activar una etiqueta enfoca su control. Su nombre accesible es el propio texto de ayuda.

`formTextType="tooltip"` necesita la hoja de estilos del tooltip, que este paquete no incluye:

```scss
@use 'react-hub-ui-utils/styles/tooltip';
```

El tooltip solo admite texto. Si `formText` es otro contenido, se queda debajo del campo.

### Input

```tsx
<HubInput name="email" type="email" label="Correo" required />
<HubInput name="amount" type="number" label="Importe" />
<HubInput name="darkMode" type="switch" label="Modo oscuro" />
```

El tipo del valor depende de `type`: `boolean` en `checkbox` y `switch`, `number | null` en `number` y `counter`, `string` en el resto.

#### Campos de color

`type="color"` es un campo de texto para el código hex, con el color en un cuadrado al principio. El cuadrado abre el selector del navegador. El texto admite el color con o sin `#`, en tres o seis cifras, y el valor es `#rrggbb` en minúsculas. Un texto no válido no cambia el valor y al salir se recupera el último color válido.

Con una lista de colores, el campo pasa a ser una rejilla de muestras:

```tsx
import { HUB_COLOR_PALETTES, HubInput } from 'react-hub-ui-forms';

<HubInput name="status" type="color" label="Color del estado" swatches={HUB_COLOR_PALETTES.status} />
<HubInput
	name="tag"
	type="color"
	label="Etiqueta"
	swatches={['#ef4444', { value: '#22c55e', label: 'Hecho' }]}
	allowCustomColor={false}
/>
```

- Una muestra es cualquier color CSS que lea `parseColor` de `react-hub-ui-utils`, suelto o como `{ value, label }`. La etiqueta es lo que dice un lector de pantalla. El valor es la cadena tal como se escribió. Una entrada que no es un color se descarta.
- La última casilla abre el selector nativo para un color que no está en la lista. `allowCustomColor={false}` la quita; `customColorLabel` le pone nombre.
- Las casillas se reparten la fila hasta `--hub-input-swatch-min-width` y después saltan a otra. Cuando saltan, el campo pierde su caja; `--hub-input-swatch-wrapped-border-color` y `-wrapped-bg` la recuperan.
- La rejilla es un grupo de radio con el nombre de la etiqueta y una sola parada de Tab; las flechas, Inicio y Fin mueven la selección.
- `HUB_COLOR_PALETTES` tiene cinco listas de colores hex, con cada muestra nombrada en inglés: `tailwind`, `material`, `pastel`, `neutral` y `status`.

Qué campo se pinta:

| `swatches`  | Paleta de la aplicación (`HubFormsProvider`) | Resultado                              |
| ----------- | -------------------------------------------- | -------------------------------------- |
| sin indicar | ninguna (por defecto)                        | campo hex                              |
| sin indicar | una lista                                    | rejilla con la paleta de la aplicación |
| `[]`        | cualquiera                                   | campo hex                              |
| una lista   | cualquiera                                   | rejilla con la lista del campo         |

Una lista sin ningún color válido también deja el campo hex.

#### Icono dentro del campo y búsqueda (cajas de búsqueda)

Pon un icono delante o detrás **dentro** del campo, recibe el término con espera y deja que el campo pinte su botón de borrar:

```tsx
<HubInput
	label="Buscar frameworks"
	clearable
	debounceTime={300}
	onSearch={(term) => search(term)}
	prefixContent={<span aria-hidden="true">🔍</span>}
/>

<HubInput label="Importe" prefixContent={<span>€</span>} />
```

- `prefixContent` y `suffixContent` admiten cualquier nodo; el campo tematiza los iconos con sus tokens `--hub-input-icon-*`. Los lectores de pantalla leen lo que pasas, así que pon `aria-hidden` a un dibujo decorativo.
- `indeterminate` (con `onIndeterminateChange`) pone un `checkbox` en estado mixto, para un «seleccionar todo» sobre una lista marcada en parte. Al pulsarlo se quita el estado y se te avisa. El tipo `switch` lo ignora.
- `clearable` pinta un botón ✕ cuando el campo tiene valor. Vacía el campo y llama a `onSearch('')`. El dibujo es el token `--hub-input-clear-icon`.
- El control reserva relleno en los lados, así que el texto no queda debajo del afijo.
- Los afijos usan propiedades CSS lógicas y se invierten con `dir="rtl"`.
- `onSearch` se llama `debounceTime` ms después de dejar de escribir (`0` = en cada tecla); los términos iguales seguidos se saltan y `onValueChange` sigue siendo inmediato.

#### Campos de contraseña

`type="password"` pinta un campo oculto con un botón para mostrarlo dentro del grupo:

```tsx
<HubInput name="password" type="password" label="Contraseña" autocomplete="new-password" passwordStrength />
```

- `passwordRevealed`, `defaultPasswordRevealed` y `onPasswordRevealedChange` manejan o leen si se ve.
- `passwordToggle` (por defecto `true`): con `false` se quita el botón.
- `hideOnBlur` (por defecto `true`): una contraseña visible se vuelve a ocultar al salir del campo.
- `capsLockWarning` (por defecto `true`): aviso mientras Bloq Mayús está activo.
- `passwordStrength` (por defecto `false`): medidor de fuerza de 4 tramos, puntuado con `scorePasswordStrength`, que se exporta y se puede sustituir.
- `autocomplete`: el atributo nativo para los gestores de contraseñas.
- Una contraseña de solo lectura sigue oculta; el botón puede mostrarla.

Los textos y la puntuación se fijan para toda la aplicación:

```tsx
<HubFormsProvider
	password={{
		showPasswordLabel: 'Mostrar contraseña',
		hidePasswordLabel: 'Ocultar contraseña',
		capsLockWarning: 'Bloq Mayús activado',
		strengthLabels: ['Débil', 'Regular', 'Buena', 'Fuerte'],
		strengthFn: (value) => myScorer(value) // opcional, 0-4
	}}
>
	<App />
</HubFormsProvider>
```

#### Campos en texto plano

`readonly` es un _estado_ de un campo que alguien aún está rellenando, y un tema puede darle una caja con `--hub-input-readonly-bg`, `--hub-input-readonly-border-color`, `-color` y `-cursor`. `plaintext` es para un valor que solo se _muestra_: una ficha abierta para consultar o una cifra que ha fijado el servidor. No tiene caja.

> Con los tokens por defecto `readonly` tampoco dibuja caja: los dos son `transparent`. Aun así difieren en el relleno horizontal (12px frente a 0), el ancho del borde en los lados, el cursor y los controles. Con los dos tokens, `readonly` toma aspecto de caja:
>
> ```css
> .hub-field--readonly {
> 	--hub-input-readonly-bg: var(--hub-sys-surface-sunken);
> 	--hub-input-readonly-border-color: var(--hub-sys-border-subtle);
> }
> ```

El valor en texto plano va un tono por detrás, para no competir con su etiqueta: ver `--hub-input-plaintext-color` y `--hub-input-plaintext-font-weight`. `--hub-input-plaintext-padding-block` no deja relleno arriba y pone todo el vertical abajo, así que el control mide lo mismo que uno editable y una rejilla que mezcle ambos queda alineada.

```tsx
{/* se está rellenando, así que conserva la caja */}
<HubInput name="reference" label="Referencia" readonly />

{/* solo se lee */}
<HubInput name="customer" label="Cliente" plaintext />
<HubTextarea name="notes" label="Notas" rows={3} plaintext />
```

El control sigue siendo un `<input>` o un `<textarea>` real, así que la etiqueta lo sigue señalando y el texto se puede seleccionar. El borde se vuelve transparente sin perder su ancho, para que los valores planos y los editables compartan línea base. `plaintext` implica `readonly`. El botón de borrar, las flechas, el icono del datepicker y el contador del textarea se quitan junto con la caja.

### Select

```tsx
{
	/* objetos */
}
<HubSelect name="country" label="País" items={countries} bindLabel="name" bindValue="code" />;

{
	/* varios valores, con búsqueda en cliente */
}
<HubSelect name="tags" label="Etiquetas" items={tags} multiple />;

{
	/* agrupado */
}
<HubSelect name="city" label="Ciudad" items={cities} bindLabel="name" bindValue="id" groupBy="country" />;

{
	/* opciones escritas como hijos */
}
<HubSelect name="size" label="Talla">
	<HubOption value="s">Pequeña</HubOption>
	<HubOption value="m" disabled>
		Mediana
	</HubOption>
</HubSelect>;
```

Para buscar en el servidor pasa `typeahead`, una función (o un objeto con `next`) que recibe el término, y `null` cuando se vacía la caja, y rellena tú `items` y `loading`.

#### Personalización

Cada parte del panel se puede pintar con una render prop:

```tsx
<HubSelect
	name="assignee"
	label="Responsable"
	items={people}
	bindLabel="name"
	renderLabel={({ item }) => (
		<>
			{item.emoji} {item.name}
		</>
	)}
	renderOption={({ item }) => (
		<>
			<strong>{item.name}</strong>
			<small>{item.role}</small>
		</>
	)}
/>
```

| Prop                   | Pinta                                           | Contexto                               |
| ---------------------- | ----------------------------------------------- | -------------------------------------- |
| `renderOption`         | una opción de la lista                          | `item`, `item$`, `index`, `searchTerm` |
| `renderOptgroup`       | la cabecera de un grupo, con `groupBy`          | `item`, `item$`, `index`, `searchTerm` |
| `renderLabel`          | el valor elegido, selección simple              | `item`, `label`, `clear`               |
| `renderMultiLabel`     | todos los elegidos a la vez, selección múltiple | `items`, `clear`                       |
| `renderHeader`         | un bloque fijo sobre la lista                   | `searchTerm`                           |
| `renderFooter`         | un bloque fijo bajo la lista                    | `searchTerm`                           |
| `renderNotFound`       | el mensaje de «sin resultados»                  | `searchTerm`                           |
| `renderTypeToSearch`   | el aviso de «escribe para buscar»               |                                        |
| `renderLoadingText`    | el mensaje de carga                             | `searchTerm`                           |
| `renderLoadingSpinner` | el indicador de carga del control               |                                        |
| `renderTag`            | la fila de «añadir término», con `addTag`       | `searchTerm`                           |
| `renderClearButton`    | el control de borrar (×)                        |                                        |

#### Etiqueta flotante

```tsx
<HubSelect name="country" label="País" labelType="floating" items={countries} bindLabel="name" bindValue="code" />
```

La etiqueta va dentro del control y sube con el foco o cuando hay valor, como la de `HubInput` y `HubDatepicker`. Si además hay `placeholder`, solo se ve cuando la etiqueta ya ha subido. Solo flota el formato `dropdown`.

La geometría se comparte con `--hub-field-floating-inset` (cuánto baja el valor), `--hub-field-floating-travel` (cuánto sube la etiqueta) y `--hub-field-floating-scale`.

#### Addons y contenido adosado

`prepend` / `append` son addons de grupo con **texto** (una moneda, una unidad, un protocolo). Están en `HubInput`, `HubSelect`, `HubTextarea`, `HubDatepicker` y `HubTimepicker`.

```tsx
<HubInput name="amount" label="Importe" prepend="€" append=".00" />
<HubTextarea name="notes" label="Notas" append="Markdown" />
```

Para un **icono o un botón** usa `prependContent` / `appendContent`. Se pueden combinar: las cadenas van primero, así que el contenido queda en el extremo de su lado.

```tsx
<HubInput
	name="query"
	label="Buscar"
	appendContent={
		<button type="button" aria-label="Lanzar la búsqueda" onClick={search}>
			🔍
		</button>
	}
/>
```

El contenido también puede ser un **campo**. Un precio y su periodo son una sola afirmación:

```tsx
<HubInput
	name="rate"
	label="Tarifa"
	prepend="€"
	appendContent={
		<HubSelect name="period" items={periods} bindLabel="name" bindValue="id" clearable={false} placeholder="por" />
	}
/>
```

`HubInput`, `HubSelect`, `HubTextarea`, `HubDatepicker` y `HubTimepicker` cierran a ras, y solo si se pasan directamente: envueltos en un `<div>` se tratan como un botón. Lo que pases toma el borde, el radio y la altura del campo.

### Datepicker

```tsx
<HubDatepicker name="date" label="Fecha" />
<HubDatepicker name="range" mode="range" label="Estancia" />
```

`mode` dice cuántos puntos se eligen y `granularity` la precisión de cada uno.

```tsx
{
	/* un periodo de validez: cada extremo con su hora */
}
<HubDatepicker name="window" mode="range" granularity="minute" minuteStep={15} />;

{
	/* las unidades grandes tienen una rejilla de 12 casillas en lugar del calendario */
}
<HubDatepicker name="billingPeriod" granularity="month" />;
```

| `granularity`                | Panel                       | Valor (`valueFormat` por defecto) |
| ---------------------------- | --------------------------- | --------------------------------- |
| `year`                       | Rejilla de una década       | `"2026"`                          |
| `month`                      | Rejilla de 12 meses         | `"2026-09"`                       |
| `day` _(por defecto)_        | Calendario                  | `"2026-09-01"`                    |
| `hour` / `minute` / `second` | Calendario y franja horaria | `"2026-09-01T09:30:00+02:00"`     |

Con `mode="range"` o `"day-time-range"` el valor es `{ start, end }`, y un formulario nativo envía los dos con el mismo nombre.

#### Saltar a un mes o a un año

El mes y el año de la cabecera son un botón. Abre una rejilla de meses, y el año de esa rejilla abre otra de años, por décadas. Al elegir año y mes se vuelve a los días, conservando el día enfocado si el mes lo tiene. Navegar no cambia el valor, los meses y años fuera de `min` y `max` están desactivados, y todas las rejillas admiten las flechas, `RePág` / `AvPág`, `Enter` y `Escape`. El botón toma su nombre de las etiquetas `chooseMonth` y `chooseYear`:

```tsx
<HubDatepicker name="birthDate" labels={{ chooseMonth: 'Elegir mes', chooseYear: 'Elegir año' }} />
```

Un selector `granularity="month"` ofrece la rejilla de años desde su cabecera; uno `year` ya está en el nivel superior.

#### Ancho del panel y nombre del mes

El panel mide lo que la rejilla de días: siete casillas, seis huecos y su relleno. A la cabecera le quedan unos **102px**, así que el mes sale **abreviado por defecto**.

```tsx
<HubDatepicker name="date" monthFormat="long" />
```

Con el ancho por defecto, `long` no cabe en los meses largos: «septiembre de 2026» pide unos 152px. Ensancha antes el panel y declara los dos tokens **globalmente**, porque el calendario se pinta en un overlay en `document.body`, fuera del campo:

```css
:root {
	--hub-daterangepicker-cell-size: 2.5rem; /* siete de estas */
	--hub-datepicker-grid-gap: 0.25rem; /* seis de estos */
}
```

**Zona horaria del valor.** Con `day` o más grueso es una fecha sin zona. Desde `hour` es una marca ISO 8601 completa con la hora local de quien la usa y el desfase de esa fecha: `+02:00` en Madrid en septiembre, `+01:00` en enero. Usa `new Date(value).toISOString()` si necesitas UTC.

`min` y `max` también respetan la hora: un día se desactiva solo cuando no se admite ninguno de sus instantes, así que `min="2026-09-01T14:00"` deja pulsar el 1 de septiembre y los controles de hora rechazan las anteriores.

Tres props controlan los formatos:

```tsx
{
	/* de qué está hecho el valor: 'iso' (por defecto) | 'date' | 'timestamp' | (date) => unknown */
}
<HubDatepicker name="due" valueFormat="date" />;

{
	/* lo que se lee: opciones de Intl | un patrón | (date) => string */
}
<HubDatepicker name="due" displayFormat="dd/MM/yyyy HH:mm" />;

{
	/* cómo se lee un valor que llega; vale también para min y max */
}
<HubDatepicker name="due" parse={parseLegacyDate} />;
```

Las cadenas ISO de cualquier longitud, las instancias de `Date` y los milisegundos se reconocen solos, así que `parse` solo hace falta para otros formatos.

#### Escritura y validación

El input se puede escribir por defecto. Con `typeable={false}`, o `datepicker={{ typeable: false }}` en `HubFormsProvider`, queda de solo lectura (`readonly` y `disabled` mandan). El texto se confirma al salir y con Enter:

- Se lee como el campo lo escribe, con cualquier `granularity` y `displayFormat`. Vale cualquier separador que no sea un dígito, los años de 2 cifras son 20yy y las fechas imposibles como 31/02 se rechazan.
- Un texto vacío da `null`. Un texto que no es una fecha da `null`, se queda a la vista para corregirlo y añade el error `hubDatepickerParse`.
- `single`, `range` y `day-time-range` admiten escritura. Un rango se parte por `rangeSeparator` (también vale un guion o una raya) y necesita los dos extremos, con el final no anterior al principio.
- Una función en `displayFormat` no se puede invertir, así que el texto se lee en el orden del idioma.

```tsx
<HubDatepicker name="due" label="Vencimiento" min={today} max={deadline} />
```

| Clave de error          | Contenido                  | Cuándo                                             |
| :---------------------- | :------------------------- | :------------------------------------------------- |
| `hubDatepickerParse`    | `{ text, format }`         | El texto escrito no es una fecha (`format`: pista) |
| `hubDatepickerMin`      | `{ min, actual, minText }` | Una fecha es anterior a `min`                      |
| `hubDatepickerMax`      | `{ max, actual, maxText }` | Una fecha es posterior a `max`                     |
| `hubDatepickerDisabled` | `{ actual }`               | `disabledDates` rechaza una fecha                  |

`minText` y `maxText` son el límite escrito como el campo muestra las fechas. `onErrorsChange` te entrega estos errores para que tu envío los tenga en cuenta. Sus mensajes salen de `invalidFeedbackTemplateFn`, como los demás.

### Timepicker

Una hora del día, como `HH:MM`, sobre el `<input type="time">` del navegador. Trae el teclado numérico del móvil y la presentación de 12 o 24 horas de quien lo usa, mientras el valor sigue en `HH:MM`.

```tsx
<HubTimepicker name="opensAt" label="Abre a las" />
<HubTimepicker name="closesAt" step={900} min="08:00" max="22:00" />
```

| Prop       | Tipo                | Por defecto | Qué hace                                                                       |
| ---------- | ------------------- | ----------- | ------------------------------------------------------------------------------ |
| `min`      | `string` (`HH:MM`)  |             | Primera hora que admite                                                        |
| `max`      | `string` (`HH:MM`)  |             | Última hora que admite                                                         |
| `step`     | `number` (segundos) | `0`         | Precisión. `900` ofrece cuartos de hora; por debajo de `60` salen los segundos |
| `readonly` | `boolean`           | `false`     | Muestra el valor sin dejar cambiarlo                                           |

Un campo vacío es `null`, no `''`. `label`, `labelType`, `prepend` / `append` y `prependContent` / `appendContent` funcionan como en los demás campos.

### Campo de archivos

Arrastrar y soltar, pegar, límites y vistas previas. El valor es el nativo (un `File`, un `File[]` o `null`), así que entra directo en un `FormData`. Con `name`, los archivos forman parte del formulario nativo.

```tsx
<HubFileInput
	name="attachments"
	label="Adjuntos"
	multiple
	accept="image/*,.pdf"
	maxSize={5 * 1024 * 1024}
	maxFiles={3}
	preview="grid"
	onRejected={notify}
/>
```

`accept`, `maxSize`, `maxFiles` y los demás **filtran**: un archivo que no cumple nunca llega al valor y aparece en `onRejected` con el motivo. Se comprueban en código, porque el `accept` nativo solo filtra el diálogo del sistema. Para marcar además el _campo_ como no válido, con valores puestos desde código, usa los validadores:

```tsx
<HubFileInput multiple value={files} onValueChange={setFiles} errors={hubMaxFiles(3)({ value: files })} />
```

La subida es opcional. El uploader lo escribes en tu aplicación (la librería no trae ningún endpoint) y el campo muestra el progreso, cancelar y reintentar:

```tsx
import { HubFileUploaderProvider, type HubFileUploader } from 'react-hub-ui-forms';

const uploader: HubFileUploader = {
	async upload(file, { signal }) {
		const body = new FormData();
		body.append('file', file);
		const response = await fetch('/api/files', { method: 'POST', body, signal });
		if (!response.ok) throw new Error(response.statusText);
		return response.json();
	}
};

<HubFileUploaderProvider uploader={uploader}>
	<App />
</HubFileUploaderProvider>;
```

Una promesa termina la subida con su valor como respuesta. Para tener barra de progreso, devuelve un objeto con `subscribe` que emita `{ status: 'progress', loaded, total }` (`total: null` si no se sabe), `{ status: 'done', response }` o `{ status: 'error', error }`. Inicia una petición en cada suscripción y abórtala en `unsubscribe`: así funcionan cancelar y reintentar.

El campo sigue siendo válido mientras sube. Comprueba `ref.current.uploading` antes de enviar el formulario. La respuesta de cada subida se guarda en su elemento:

```ts
const uploadedIds = fileInput.current!.files.map((item) => (item.response as { id: string }).id);
```

Se personaliza con los tokens `--hub-file-input-*` (cada icono es una máscara CSS), el mixin `hub-file-input-theme(...)` y tres props: `renderIcon`, `renderPreview` y `dropzoneNotice`. `renderIcon` vale para la lista; las teselas de `grid` e `inline` pintan los iconos de familia de más abajo.

```tsx
<HubFileInput
	name="attachments"
	multiple
	renderIcon={({ $implicit: item }) => <span>{item.file.type === 'application/pdf' ? 'PDF' : 'FILE'}</span>}
/>
```

#### Una fila en lugar de un panel

`appearance="compact"` quita el dibujo y el texto de arrastrar y deja el botón de examinar y los límites, en una fila tan alta como los campos de al lado. Es para un archivo que no es lo principal de la pantalla, como un logotipo entre campos de texto.

```tsx
<HubFileInput name="logo" label="Logotipo" accept="image/*" appearance="compact" />
```

La fila sigue admitiendo que se suelte un archivo. Un campo que tenga que **enseñar** lo que guarda toma su altura de `preview="inline"`, con los tokens `--hub-file-input-inline-*`.

#### Vista previa dentro del campo y archivos guardados

`preview="inline"` pone el archivo dentro del campo. Una tesela lo llena: la imagen cuando el navegador puede pintarla y, si no, el icono de su familia y su nombre. Al pasar el ratón, con el foco o al arrastrar encima aparece «Reemplazar», y un botón en la esquina lo quita. Con `multiple` las teselas forman una rejilla que acaba en una para añadir, y `maxFiles` suma un contador «3 de 5 archivos»; al llegar al límite la de añadir desaparece.

`currentFile` enseña lo que el registro ya tiene:

```tsx
<HubFileInput
	name="logo"
	label="Logotipo"
	accept="image/*"
	preview="inline"
	currentFile={company.logoUrl}
	onCurrentFileRemoved={markForDeletion}
/>

<HubFileInput
	name="contract"
	label="Contrato firmado"
	preview="inline"
	currentFile={{ url: '/api/contracts/42/file', name: 'contract.pdf', type: 'application/pdf' }}
/>
```

- Una URL suelta da el nombre por su último segmento, si tiene extensión, y el tipo si es `data:`. Pasa un `HubCurrentFile` cuando la URL no diga ninguno, y una lista con `multiple`.
- Un archivo guardado solo se muestra: el valor sigue siendo un `File`, un `File[]` o `null`. Cuando se quita o se reemplaza, `onCurrentFileRemoved` lo recibe. Es el momento de borrarlo en el servidor.
- Al pulsar una tesela se abre el archivo: una imagen elegida en un `<dialog>` nativo y el resto en una pestaña nueva. Supr o Retroceso sobre una tesela enfocada la quita.
- `readonly` deja ver y abrir los archivos pero bloquea los cambios. `clearable={false}` impide quitarlos. `imagePreview={false}` pinta todos como icono.

`preview="grid"` pinta las mismas teselas bajo la zona de soltar. Un avatar se consigue con cinco tokens:

```css
.avatar-field {
	--hub-file-input-inline-width: 8rem;
	--hub-file-input-inline-aspect-ratio: 1;
	--hub-file-input-tile-radius: 50%;
	--hub-file-input-tile-fit: cover;
	--hub-file-input-tile-padding: 0;
}
```

Cada icono de familia (`pdf`, `document`, `spreadsheet`, `presentation`, `archive`, `audio`, `video`, `code`, `image`, `generic`) es un token de máscara, y el atributo `data-file-kind` de la tesela limita un color a una familia:

```css
.my-form {
	--hub-file-input-kind-pdf-icon: url('/icons/pdf.svg');
}

.my-form .hub-file-input__tile[data-file-kind='pdf'] {
	--hub-file-input-kind-icon-color: #dc2626;
}
```

Los dibujos incluidos son de [Bootstrap Icons](https://icons.getbootstrap.com) 1.13.1, con licencia MIT.

#### Tu propia zona de soltar

La zona tiene un dibujo, una invitación y la acción de examinar, cada uno tematizable.

- **Medallón del icono**: `--hub-file-input-icon-bg`, `-icon-chip-size` y `-icon-chip-radius`.
- **Examinar como botón**: `--hub-file-input-browse-bg`, `-hover-bg`, `-padding-x`, `-padding-y`, `-radius` y un dibujo delante (`-browse-icon`, `-browse-icon-display`, `-browse-icon-size`).
- **Dos líneas de invitación**: `dropText` y `dropSubtext` (o las etiquetas `dropHere` / `dropSubtext`), apiladas con `--hub-file-input-prompt-direction: column`.
- **Un aviso delante**: `dropzoneNotice` pone contenido entre el dibujo y la invitación.

```tsx
<HubFileInput
	dropText="Suelta aquí tus documentos"
	dropSubtext="o pulsa para buscarlos"
	buttonLabel="Elegir archivos"
	dropzoneNotice={<strong className="missing">Faltan {missingCount} documentos</strong>}
/>
```

### Zona de soltar para un contenedor o la página entera

Un campo de archivos solo admite que se suelte dentro de su caja. En una lista de gastos el gesto es soltar el ticket en cualquier sitio. `useHubFileDrop` vigila un contenedor, o el documento entero con `'window'`.

```tsx
import { useHubFileDrop } from 'react-hub-ui-forms';

export function Expenses() {
	const { props } = useHubFileDrop('window', {
		accept: 'image/*,.pdf',
		maxSize: 2 * 1024 * 1024,
		maxFiles: 4,
		onFilesDropped: attach,
		onRejected: warn
	});

	return <section {...props}>{/* la lista */}</section>;
}
```

- Aplica `accept`, `maxSize`, `minSize` y `maxFiles` y devuelve los rechazos como `HubFileRejection[]`, la misma forma que usa `HubFileInput`.
- Con la ventana como destino también se queda con el arrastre, así el navegador no abre un archivo soltado fuera y no se pierde la página.
- Levanta su propia tarjeta (`HubFileDropOverlay`), con los tokens `--hub-file-drop-*`. `overlay: false` mantiene el comportamiento y te deja el dibujo; `dragActive` y la clase `hub-file-drop--active` indican que hay un arrastre encima.
- La tarjeta lleva `aria-hidden`. Deja en la pantalla un campo de archivos como vía de teclado.

`dropDisabled` apaga la zona, y `dropText` / `dropSubtext` cambian la tarjeta.

### Errores automáticos en todos los niveles

```tsx
import { useState } from 'react';
import { HubFieldset, HubForm, HubInput, hubAreEqual } from 'react-hub-ui-forms';

export function Credentials() {
	const [values, setValues] = useState({ email: '', confirm: '' });
	const mismatch = hubAreEqual('email', 'confirm')({ value: values });

	return (
		<HubForm
			onSubmit={(event) => {
				if (!mismatch && event.currentTarget.checkValidity()) save(values);
			}}
		>
			<HubFieldset legend="Credenciales" group={{ errors: mismatch }}>
				<HubInput
					type="email"
					name="email"
					label="Correo"
					required
					value={values.email}
					onValueChange={(email) => setValues((now) => ({ ...now, email }))}
				/>
				<HubInput
					type="email"
					name="confirm"
					label="Repite el correo"
					required
					value={values.confirm}
					onValueChange={(confirm) => setValues((now) => ({ ...now, confirm }))}
				/>
			</HubFieldset>
			<button type="submit">Crear cuenta</button>
		</HubForm>
	);
}
```

Al enviar, cada campo no válido muestra su error y el fieldset muestra el error `equal`.

Dentro de un contenedor que coloca los campos como celdas, un mensaje bajo el control haría la fila más alta. Ese contenedor entrega el contexto `HUB_FIELD_FEEDBACK` de `react-hub-ui-utils` con `'tooltip'`, y los campos se marcan en el color de peligro y guardan el mensaje para un tooltip al pasar el ratón. El mensaje sigue en la página, oculto a la vista, así que los lectores de pantalla lo anuncian.

#### Llevar a quien rellena hasta los errores

`useHubScrollToError` en el botón de envío desplaza hasta el primer error a la vista y enfoca su control; cada pulsación pasa al siguiente y, tras el último, vuelve a empezar. Por defecto recorre el formulario del botón.

```tsx
import { useHubScrollToError } from 'react-hub-ui-forms';

export function SaveButton() {
	const { props } = useHubScrollToError();

	return (
		<button type="submit" form="customer" {...props}>
			Guardar
		</button>
	);
}
```

Para otro bloque pasa su ref, y más selectores que cuenten como error: `useHubScrollToError(sheet, { selector: '.my-error' })`. Para unir las props devueltas con tu `onClick`, usa `hubMergeProps`.

#### Fieldsets

`HubFieldset` pinta un elemento `hub-fieldset` con un `<fieldset>` dentro. Con `as="fieldset"` el fieldset es el elemento raíz, un elemento menos.

```tsx
<HubFieldset as="fieldset" legend="Credenciales" group={{ errors }}>
	…
</HubFieldset>
```

#### Leyendas

Un texto en `legend` crea un `HubLegend` por ti. Cuando la leyenda necesita marca de obligatorio, un icono o una insignia, pasa el elemento:

```tsx
<HubFieldset
	legend={
		<HubLegend required invalid={Boolean(errors)}>
			Dirección de envío
		</HubLegend>
	}
>
	…
</HubFieldset>
```

`groupName` une un fieldset a un grupo del formulario (`group.groups`), y `errorTrigger` (`'touched'` por defecto, `'submit'` o `'always'`) dice cuándo salen sus errores.

### Estados de validación (el error es automático, el acierto es opcional)

El estado **no válido** es automático: un campo tocado y no válido muestra su estilo y su mensaje. El estado **válido** es **opcional**. Actívalo por campo con `showValid` y, si quieres, añade `validFeedback`:

```tsx
<HubInput name="username" label="Usuario" required showValid validFeedback="¡Correcto!" />
```

Para activarlo en todos los campos, ver [Configuración](#-configuración).

### Referencia de componentes

#### Props comunes de los campos

| Prop                         | Tipo                                                           | Por defecto | Descripción                                     |
| ---------------------------- | -------------------------------------------------------------- | ----------- | ----------------------------------------------- |
| `value` / `defaultValue`     | según el campo                                                 |             | Valor controlado, o el inicial                  |
| `onValueChange`              | `(value) => void`                                              |             | Valor nuevo                                     |
| `name`                       | `string`                                                       |             | Nombre en el formulario                         |
| `label`                      | `string`                                                       |             | Texto de la etiqueta                            |
| `labelType`                  | `'floating' \| 'stacked' \| 'horizontal' \| 'visually-hidden'` | `'stacked'` | Dónde va la etiqueta                            |
| `disabled` / `required`      | `boolean`                                                      | `false`     |                                                 |
| `errors`                     | `Record<string, any> \| null`                                  |             | Errores por clave                               |
| `invalid`                    | `boolean`                                                      |             | Fuerza el estado erróneo                        |
| `touched` / `defaultTouched` | `boolean`                                                      | `false`     | Los errores lo esperan                          |
| `onTouchedChange`            | `(touched) => void`                                            |             |                                                 |
| `formText`                   | `ReactNode`                                                    |             | Ayuda                                           |
| `formTextType`               | `'bottom' \| 'tooltip'`                                        | `'bottom'`  | Dónde va la ayuda                               |
| `showValid`                  | `boolean`                                                      | `false`     | Estado de acierto                               |
| `validFeedback`              | `string`                                                       |             | Mensaje de acierto                              |
| `invalidFeedbackTemplateFn`  | `(key, value) => string`                                       |             | Mensajes; HTML de una lista segura de etiquetas |
| `renderErrors`               | `Record<key, ({ $implicit, value }) => ReactNode>`             |             | Pinta algunos errores a tu manera               |
| `classlist` / `className`    | `string`                                                       |             | Clases del elemento raíz                        |
| `onBlur`                     | `(event) => void`                                              |             |                                                 |

Los demás atributos HTML van al elemento raíz.

#### HubInput

| Prop                                                             | Por defecto                | Descripción                                                                                                                              |
| ---------------------------------------------------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `type`                                                           | `'text'`                   | `text`, `number`, `password`, `email`, `tel`, `url`, `color`, `checkbox`, `switch`, `counter` (`file` está obsoleto: usa `HubFileInput`) |
| `placeholder`, `autocomplete`, `min`, `max`                      |                            |                                                                                                                                          |
| `step`                                                           | `1`                        |                                                                                                                                          |
| `readonly`, `plaintext`                                          | `false`                    |                                                                                                                                          |
| `clearable`                                                      | `false`                    | Botón de borrar                                                                                                                          |
| `indeterminate`, `defaultIndeterminate`, `onIndeterminateChange` |                            | Checkbox mixto                                                                                                                           |
| `mask`, `unmaskValue`                                            | `false` (`unmaskValue`)    | Máscara de entrada                                                                                                                       |
| `debounceTime`, `onSearch`, `onEnter`                            | `0`                        | Búsqueda y Enter                                                                                                                         |
| `swatches`, `allowCustomColor`, `customColorLabel`               | `allowCustomColor`: `true` | Campo de color                                                                                                                           |
| props de contraseña                                              |                            | Ver [Campos de contraseña](#campos-de-contraseña)                                                                                        |
| `prefixContent`, `suffixContent`                                 |                            | Dentro del campo                                                                                                                         |
| `prepend`, `append`, `prependContent`, `appendContent`           |                            | Addons de grupo                                                                                                                          |

#### HubOtpInput

| Prop             | Por defecto | Descripción                         |
| ---------------- | ----------- | ----------------------------------- |
| `length`         | `6`         | Casillas                            |
| `mode`           | `'numeric'` | `numeric`, `alphanumeric` o `alpha` |
| `secret`         | `false`     | Oculta los caracteres               |
| `readonly`       | `false`     |                                     |
| `separatorEvery` | `0`         | Un separador cada tantas casillas   |
| `separator`      | `'-'`       |                                     |
| `cellLabel`      |             | `(position) => string`              |
| `onCompleted`    |             | El código está completo             |

El código entero se puede pegar en cualquier casilla.

#### HubTextarea

`placeholder`, `rows`, `cols`, `maxlength`, `autoresize` (`false`), `counter` (`false`), `readonly`, `plaintext` y los addons de grupo.

#### HubSlider

| Prop         | Por defecto | Descripción                                 |
| ------------ | ----------- | ------------------------------------------- |
| `range`      | `false`     | Dos tiradores; el valor es `[lower, upper]` |
| `min`, `max` | `0`, `100`  |                                             |
| `step`       | `1`         |                                             |
| `showValue`  | `true`      | Burbuja con el valor sobre cada tirador     |

#### HubSegmented

| Prop           | Por defecto | Descripción                                       |
| -------------- | ----------- | ------------------------------------------------- |
| `options`      | `[]`        | `{ value, label, disabled }`                      |
| `renderOption` |             | `({ $implicit, selected, index }) => ReactNode`   |
| `size`         | `'md'`      | `sm`, `md`, `lg`                                  |
| `color`        | `''`        | Acento: un nombre semántico o cualquier color CSS |
| `multiple`     | `false`     | El valor es una lista                             |
| `vertical`     | `false`     |                                                   |
| `readonly`     | `false`     |                                                   |

```tsx
<HubSegmented
	name="view"
	label="Vista"
	options={[
		{ value: 'list', label: 'Lista' },
		{ value: 'grid', label: 'Rejilla' }
	]}
/>
```

#### HubSelect

| Prop                                                  | Por defecto  | Descripción                                                         |
| ----------------------------------------------------- | ------------ | ------------------------------------------------------------------- |
| `items`, `bindLabel`, `bindValue`, `groupBy`          |              | Sin `bindValue` el valor es el objeto entero                        |
| `searchFn`, `compareWith`                             |              | `(term, item)` y `(item, value)`                                    |
| `placeholder`, `notFoundText`, `addTagText`           |              |                                                                     |
| `multiple`                                            | `false`      |                                                                     |
| `searchable`, `clearable`, `closeOnSelect`            | `true`       |                                                                     |
| `clearSearchOnAdd`                                    |              |                                                                     |
| `fixedPlaceholder`, `loading`, `readonly`, `autoOpen` | `false`      |                                                                     |
| `initialSearchTerm`                                   |              |                                                                     |
| `appendTo`                                            | `'body'`     | Dónde va el overlay; `null` lo pone junto al control                |
| `addTag`                                              | `false`      | `true`, o una función que devuelve el objeto o una promesa          |
| `minTermLength`                                       | `0`          |                                                                     |
| `typeahead`                                           |              | Búsqueda en servidor                                                |
| `format`                                              | `'dropdown'` | `buttons`, `checkbox` y `radio` están obsoletos: usa `HubSegmented` |
| `vertical`                                            | `false`      | Para los formatos obsoletos                                         |

Eventos: `onValueChange`, `onChange(items)`, `onFocus`, `onOpen`, `onClose`, `onClear`, `onSearch({ term, items })`, `onAdd`, `onRemove`, `onScroll({ start, end })`, `onScrollToEnd`.

`HubSelectConfigProvider` fija valores por defecto para los select que contiene, como `placeholder`, `notFoundText`, `typeToSearchText`, `addTagText`, `loadingText`, `clearAllText`, `appendTo`, `bindLabel`, `bindValue` u `openOnEnter`.

#### HubDatepicker

| Prop                                                            | Por defecto | Descripción                         |
| --------------------------------------------------------------- | ----------- | ----------------------------------- |
| `mode`                                                          | `'single'`  | `single`, `range`, `day-time-range` |
| `granularity`                                                   | `'day'`     | De `year` a `second`                |
| `valueFormat`                                                   | `'iso'`     |                                     |
| `parse`, `displayFormat`, `timeDisplayFormat`, `rangeSeparator` |             |                                     |
| `locale`                                                        | `'en-US'`   |                                     |
| `firstDayOfWeek`, `weekdayFormat`                               |             |                                     |
| `monthFormat`                                                   | `'short'`   |                                     |
| `minuteStep`, `secondStep`, `hourFormat`                        |             |                                     |
| `min`, `max`, `disabledDates`                                   |             |                                     |
| `placeholder`, `labels`                                         |             |                                     |
| `clearable`, `showToday`, `closeOnSelect`                       | `true`      |                                     |
| `typeable`                                                      | `true`      |                                     |
| `readonly`                                                      | `false`     |                                     |

Eventos: `onValueChange`, `onOpened`, `onClosed`, `onViewChange(date)`, `onCleared`, `onErrorsChange(errors)`.

#### HubFileInput

| Prop                                                               | Por defecto  | Descripción                      |
| ------------------------------------------------------------------ | ------------ | -------------------------------- |
| `multiple`                                                         | `false`      |                                  |
| `accept`                                                           | `'*'`        |                                  |
| `maxSize`, `minSize`, `maxTotalSize`, `maxFiles`                   |              | Bytes y cantidad                 |
| `dragDrop`, `paste`, `clearable`, `imagePreview`, `autoUpload`     | `true`       |                                  |
| `preview`                                                          | `'list'`     | `none`, `list`, `grid`, `inline` |
| `appearance`                                                       | `'dropzone'` | `dropzone`, `compact`            |
| `currentFile`                                                      |              | Archivos guardados               |
| `readonly`, `allowDuplicates`                                      | `false`      |                                  |
| `capture`                                                          |              | `user`, `environment`            |
| `buttonLabel`, `dropText`, `dropSubtext`, `hint`, `dropzoneNotice` |              | Textos                           |
| `renderIcon`, `renderPreview`                                      |              | Tu dibujo                        |

Eventos: `onValueChange`, `onRejected`, `onFileRemoved`, `onCurrentFileRemoved`, `onUploadStateChange(items)`.

#### Contenedores

| Componente    | Props                                                                                                         |
| ------------- | ------------------------------------------------------------------------------------------------------------- |
| `HubForm`     | `group`, `groupName`, `errorTrigger`, `invalidFeedbackTemplateFn`, `renderErrors` y los atributos de `<form>` |
| `HubFieldset` | `as`, `legend`, `classlist` y las props de grupo                                                              |
| `HubLegend`   | `required`, `invalid`                                                                                         |

#### Métodos de la `ref`

| Componente                | Métodos                                                                                        |
| ------------------------- | ---------------------------------------------------------------------------------------------- |
| todos los campos          | `element`, `show()`, `hide()`, `toggle()`                                                      |
| `HubInput`, `HubTextarea` | `setValue(value)`                                                                              |
| `HubOtpInput`             | `focus()`                                                                                      |
| `HubSlider`               | `setValue()`, `setLower()`, `setUpper()`                                                       |
| `HubSegmented`            | `select(option)`                                                                               |
| `HubSelect`               | `setValue()`, `open()`, `close()`, `focus()`, `search(term)`                                   |
| `HubFileInput`            | `files`, `uploading`, `open()`, `remove(id)`, `clear()`, `upload()`, `cancel(id)`, `retry(id)` |
| `HubForm`                 | el elemento `<form>`                                                                           |

#### Tus propios campos

`useHubFieldControl`, `useHubFormControl` y `useHubGroupControl` dan a un campo o contenedor tuyo los mismos errores y estados.

---

## 🛠️ Configuración

Valores por defecto para toda la aplicación:

```tsx
import { HubFormsProvider } from 'react-hub-ui-forms';

<HubFormsProvider
	showValid
	datepicker={{ firstDayOfWeek: 1, displayFormat: { day: '2-digit', month: '2-digit', year: 'numeric' } }}
>
	<App />
</HubFormsProvider>;
```

`showValid` (por defecto `false`) activa el estado de acierto en todos los campos; el de error siempre es automático, y el `showValid` de un campo manda.

`feedbackAnimation` fija cómo aparecen y se van los mensajes. `collapse` (por defecto) abre el hueco que pide el mensaje mientras aparece; `fade` y `slide` solo suavizan el texto; `none` lo muestra y lo quita al momento. Tu propio movimiento es un par de clases que se añaden mientras el mensaje entra y sale. Todos los preajustes se detienen con `prefers-reduced-motion`, y un mensaje en tooltip nunca se anima. Los tiempos salen de `--hub-form-feedback-motion-duration`, `--hub-form-feedback-motion-easing` y `--hub-form-feedback-slide-distance`.

```tsx
<HubFormsProvider feedbackAnimation="slide">…</HubFormsProvider>
<HubFormsProvider feedbackAnimation={{ enter: 'error-in', leave: 'error-out' }}>…</HubFormsProvider>
```

`color` fija una paleta para los campos de color sin `swatches` propias, y los nombres `customColorLabel` (`'Custom color'`) y `pickerLabel` (`'Choose color'`). `fileInput` lleva los textos de archivos, entre ellos `removeFile(name)`, `open(name)`, `replace`, `replaceFile(name)`, `close`, `count(count, max)` y `currentFile`.

```tsx
<HubFormsProvider color={{ swatches: HUB_COLOR_PALETTES.tailwind, customColorLabel: 'Otro color' }}>…</HubFormsProvider>
```

---

## 🎨 Estilos

Todo se tematiza con propiedades `--hub-*`. `react-hub-ui-forms/styles.css` es la hoja de estilos de los campos; la entrada de SCSS da además los mixins:

```scss
@use 'react-hub-ui-forms/styles/index' as hub-forms;
```

```css
hub-input,
hub-select {
	--hub-input-border-color: #cbd5e1;
	--hub-select-option-selected-bg: #e0e7ff;
}
```

Los campos conservan sus nombres de etiqueta (`hub-input`, `hub-select`…), así que estos selectores funcionan.

El estado de acierto tiene cuatro tokens, encadenados a `--hub-sys-color-success`:

```css
hub-input {
	--hub-form-valid-color: #198754;
	--hub-form-valid-border-color: #198754;
	--hub-form-valid-focus-ring-color: rgba(25, 135, 84, 0.25);
	--hub-form-valid-feedback-color: #198754;
}
```

**Campo de color.** `--hub-input-color-size` es el ancho del cuadrado del campo hex. La rejilla lee los tokens `--hub-input-swatch-*`, y `--hub-input-swatch-mark-color` fuerza un color para todas las marcas.

**`HubSlider`.** `--hub-slider-track-fill` admite una `<image>` completa para la parte rellena, y `--hub-slider-value-space` es el hueco de la burbuja, `0` con `showValue={false}`:

```css
.gradient-slider {
	--hub-slider-track-fill: linear-gradient(to right, #22c55e, #eab308, #ef4444);
}
```

**`HubSelect` dentro de un modal.** La lista se pinta en el overlay, que usa la capa superior del navegador, así que un select dentro de un modal queda por encima del diálogo sin tocar ningún z-index. `appendTo` solo elige dónde se coloca el contenedor; la posición se calcula sobre la ventana.

**Glass.** Cuando `ng-hub-ui-ds` activa su capa glass (`[data-hub-glass]` o `data-theme="glass"` en un ancestro), la lista del select y el calendario se vuelven translúcidos, desenfocados y con borde. Los campos siguen opacos por legibilidad.

**Ancho de la lista.** El panel nunca es más estrecho que el control y crece hasta su opción más larga, con el tope de `--hub-select-dropdown-max-width` (por defecto `24rem`) y sin salirse de la pantalla.

**Chips de filtro.** Un select que filtra una lista puede tener aspecto de píldora de filtro. `hub-select-chip-<acento>` admite cualquiera de los nueve acentos de los botones, `primary` por defecto:

```tsx
<HubSelect
	className="hub-select-chip hub-select-chip-success"
	label="Empresa"
	labelType="visually-hidden"
	prepend={['Empresa']}
	items={companies}
	searchable={false}
	placeholder="Todas"
/>
```

Para tu propia clase o color, usa el mixin:

```scss
@use 'react-hub-ui-forms/styles/index' as *;

.filter-chip {
	@include hub-select-chip($accent: var(--hub-sys-color-brand));
}
```

La lista abierta de un chip empieza bajo el nombre del filtro y es al menos tan ancha como la píldora. Sale de `--hub-select-dropdown-anchor`: `control` por defecto, `group` para el campo entero con sus addons.

**`HubDatepicker` dentro de un modal.** `--hub-datepicker-overlay-zindex` (por defecto `calc(var(--hub-sys-zindex-modal, 1055) + 5)`) pinta el calendario sobre el diálogo, con su fondo una capa por debajo, así que pulsar fuera lo cierra:

```css
:root {
	--hub-datepicker-overlay-zindex: 2000;
}
```

**`HubSegmented`.** `color` tiñe el segmento elegido; cualquier token `--hub-segmented-*` se puede fijar, o todos a la vez con el mixin:

```scss
@use 'react-hub-ui-forms/styles/index' as *;

.brand-toggle {
	@include hub-segmented-theme($selected-bg: gold, $selected-color: #111, $radius: 999px);
}
```

Con una sola selección, la píldora se desliza entre opciones (`--hub-segmented-indicator-transition`, por defecto `0.2s ease`, sin movimiento con `prefers-reduced-motion`). Las opciones que no caben saltan de fila; `--hub-segmented-wrap: nowrap` las deja en una línea. `readonly` muestra el valor a plena intensidad y las opciones siguen enfocables; `disabled` atenúa solo las opciones no elegidas (`--hub-segmented-disabled-selected-bg`, `--hub-segmented-disabled-selected-color`).

---

## ♿ Accesibilidad

- Las etiquetas están asociadas a su control; los campos obligatorios se marcan. La rejilla de colores es un grupo de radio y se nombra con `aria-labelledby`.
- **`labelType="visually-hidden"` da nombre a un control sin sitio para una etiqueta visible**, como un buscador de barra o una celda de rejilla. La etiqueta se pinta y queda unida al control, solo recortada de la vista. `HubOtpInput` y `HubSegmented` pintan un grupo, así que ponen el texto en él como `aria-label`.

    ```tsx
    <HubInput name="q" label="Buscar pedidos" labelType="visually-hidden" placeholder="Buscar" />
    ```

- `required` se refleja como `aria-required`, también en el buscador del select, el `radiogroup` del segmentado y cada casilla del OTP.
- Los errores se pintan en una región `role="alert"` unida al campo.
- El select tiene semántica de combobox y listbox; el datepicker se maneja con el teclado.

---

## 📊 Historial de cambios

Ver [CHANGELOG.md](./CHANGELOG.md) y [BREAKING_CHANGES.md](./BREAKING_CHANGES.md).

---

## 🙏 Créditos

`HubSelect` es un **fork mantenido de [ng-select](https://github.com/ng-select/ng-select)**, de quienes contribuyen a ng-select, con los tokens `--hub-*`. Se tomó de la versión **`v24.2.1`** y desde el 2026-11-24 se mantiene como código propio, sin sincronización automática (punto del fork en [`UPSTREAM`](https://github.com/hub-env/hub-ui/blob/main/projects/forms/src/lib/select/UPSTREAM), cambios anteriores en [`PATCHES.md`](https://github.com/hub-env/hub-ui/blob/main/projects/forms/src/lib/select/PATCHES.md)). ng-select se distribuye con [licencia MIT](https://github.com/ng-select/ng-select/blob/master/LICENSE.md), y los avisos de copyright originales se conservan en los ficheros del motor.

El datepicker, los inputs y la capa de validación son propios de Hub UI.

---

## 💼 Soporte comercial

Estas librerías las mantiene [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), arquitecto frontend freelance que trabaja con equipos que desarrollan y mantienen aplicaciones React y Angular.

Si tu equipo depende de Hub-UI y necesita más de lo que puede resolver un hilo de incidencias, ese es mi trabajo: auditorías de arquitectura, sistemas de diseño, migraciones de framework y mentoría de equipos. Para proyectos que además necesitan diseño y un equipo completo, los llevo a través de [Frog Hub](https://froghub.es), mi estudio de desarrollo.

Echa un vistazo a [los servicios](https://www.carlosmorcillo.com/servicios/) o [cuéntame tu proyecto](https://www.carlosmorcillo.com/contacto/).

## 📄 Licencia

MIT © [Carlos Morcillo Fernández](https://www.carlosmorcillo.com)
