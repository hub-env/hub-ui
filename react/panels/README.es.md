# react-hub-ui-panels

**Español** | [English](./README.md)

Un contenedor de **paneles de contenido** para React que se muestra como **tabs**,
**pills**, **accordion** o **cards** desde una sola API, con paneles enrutados, valor de
formulario, navegación por teclado y temas mediante variables CSS.

## Documentación y ejemplos en vivo

Este paquete forma parte de [Hub UI](https://hubui.dev/es/?framework=react), una colección de bibliotecas de componentes para React.

- Documentación: https://hubui.dev/es/panels/overview/?framework=react
- Ejemplos en vivo: https://hubui.dev/es/panels/examples/?framework=react
- Hub UI: https://hubui.dev/es/?framework=react
- Hub UI en GitHub (incidencias, roadmap y cómo contribuir): https://github.com/hub-env/hub-ui

---

## 🧩 Familia de librerías `react-hub-ui`

Esta librería forma parte del ecosistema **Hub UI**:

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
- [react-hub-ui-nav](https://www.npmjs.com/package/react-hub-ui-nav)
- [react-hub-ui-paginable](https://www.npmjs.com/package/react-hub-ui-paginable)
- [react-hub-ui-panels](https://www.npmjs.com/package/react-hub-ui-panels) ← _estás aquí_
- [react-hub-ui-portal](https://www.npmjs.com/package/react-hub-ui-portal)
- [react-hub-ui-signature](https://www.npmjs.com/package/react-hub-ui-signature)
- [react-hub-ui-skeleton](https://www.npmjs.com/package/react-hub-ui-skeleton)
- [react-hub-ui-sortable](https://www.npmjs.com/package/react-hub-ui-sortable)
- [react-hub-ui-spreadsheet](https://www.npmjs.com/package/react-hub-ui-spreadsheet)
- [react-hub-ui-stepper](https://www.npmjs.com/package/react-hub-ui-stepper)
- [react-hub-ui-toast](https://www.npmjs.com/package/react-hub-ui-toast)
- [react-hub-ui-utils](https://www.npmjs.com/package/react-hub-ui-utils)

---

## 🚀 Inicio rápido

### 1. Instalar

```bash
npm install react-hub-ui-panels react-hub-ui-utils
```

> **Tematización (recomendado):** instala una vez los tokens compartidos para que panels y
> el resto de Hub UI lean la misma paleta y el modo oscuro:
>
> ```bash
> npm install ng-hub-ui-ds
> ```
>
> ```css
> @import 'ng-hub-ui-ds/styles/tokens/hub-tokens.css';
> ```
>
> Es una peer dependency **opcional**: panels trae valores de reserva y funciona sin ella.

### 2. Importar los estilos

```ts
import 'react-hub-ui-panels/styles.css';
```

### 3. Usar

```tsx
import { HubPanel, HubPanels } from 'react-hub-ui-panels';
import 'react-hub-ui-panels/styles.css';

export function Settings() {
	return (
		<HubPanels>
			<HubPanel heading="Resumen">Contenido del primer panel</HubPanel>
			<HubPanel heading="Detalles">Contenido del segundo panel</HubPanel>
			<HubPanel heading="Ajustes">Contenido del tercer panel</HubPanel>
		</HubPanels>
	);
}
```

---

## 📦 Descripción

`react-hub-ui-panels` reúne en un componente **tabs**, **pills**, **accordion** y un diseño
**card** sin barra. Escribe elementos `HubPanel` dentro de `HubPanels` y elige un `type`; el
teclado, ARIA, el plegado animado, los paneles enrutados y el valor de formulario funcionan
igual en todas las vistas. Un `HubPanel` también se puede usar suelto, fuera de cualquier
contenedor, y se pinta como una card.

## 🎯 Características

- **Cuatro vistas**: `tabs`, `pills`, `accordion` y `card`, con una sola prop `type`.
- **Barra enlazada a un valor**: `HubTabNav` es una barra controlada y sin contenido. Avisa del `value` elegido de un array `items` y la vista la pintas tú.
- **Panel lateral no modal**: `HubSidePanel` se acopla a un borde de un `HubSidePanelContainer` y estrecha el contenido (`side`) o flota sobre su borde (`over`), sin fondo, bloqueo de desplazamiento ni trampa de foco.
- **Card y panel suelto**: `type="card"` pinta cada panel como una card visible; un único `HubPanel` funciona también solo.
- **Cabecera y pie**: las props `header` y `footer` pintan sus franjas en todas las vistas.
- **Formularios**: `value`, `defaultValue`, `onValueChange`, `name` y `disabled`, simple o `multiple`, con `bindValue` y `compareWith`.
- **Rutas**: un panel con `routerLink` muestra tu outlet y sigue la URL.
- **Color de la barra**: `variant` cambia la barra entera desde un solo color.
- **Teclado y accesibilidad**: tabindex móvil, flechas, Inicio, Fin y Supr, roles `tablist`/`tab`/`tabpanel` y `aria-expanded`/`aria-controls` en el accordion.
- **Disposición**: barras `vertical`, `justified` y `scrollable`.
- **Opciones del accordion**: `multiple`, `flush` y `togglePosition`, con plegado basado en grid.
- **Acciones de fila**: `headingActions` pone controles de verdad junto al botón de la cabecera.
- **Cabeceras a medida**: `heading` admite cualquier nodo.
- **Paneles eliminables**: los paneles `removable` se cierran con el botón ✕ o con Supr.
- **Temas**: cada token es una variable CSS `--hub-panels-*`; el accordion lee además `--hub-accordion-*`.

---

## 📦 Instalación

```bash
npm install react-hub-ui-panels react-hub-ui-utils
```

### Peer dependencies

```json
{
	"react": ">=18.0.0",
	"react-dom": ">=18.0.0",
	"react-hub-ui-utils": ">=19.0.0",
	"ng-hub-ui-ds": ">=22.14.1"
}
```

`react-hub-ui-utils` es obligatorio. `ng-hub-ui-ds` es opcional.

---

## ⚙️ Uso

### Tabs (por defecto)

```tsx
import { HubPanel, HubPanels } from 'react-hub-ui-panels';
import 'react-hub-ui-panels/styles.css';

export function Settings() {
	return (
		<HubPanels>
			<HubPanel heading="Resumen">Contenido del primer panel</HubPanel>
			<HubPanel heading="Detalles">Contenido del segundo panel</HubPanel>
			<HubPanel heading="Ajustes">Contenido del tercer panel</HubPanel>
		</HubPanels>
	);
}
```

Con un solo panel, `tabs` y `pills` no pintan la barra y el panel pierde el rol `tabpanel`.
Un panel `removable` la conserva, porque su botón de cierre está en ella.

### Pills

```tsx
<HubPanels type="pills">…</HubPanels>
```

### Accordion

```tsx
<HubPanels type="accordion" multiple flush>
	<HubPanel heading="Envío">…</HubPanel>
	<HubPanel heading="Devoluciones">…</HubPanel>
</HubPanels>
```

#### Acciones de fila: `headingActions`

`heading` se pinta **dentro** del botón de la cabecera, así que no puede contener controles.
`header` está en la zona plegable y desaparece al cerrar la fila. `headingActions` se pinta
**al lado** del botón, sigue disponible con la fila plegada y nunca despliega el panel.

```tsx
<HubPanels type="accordion" multiple>
	<HubPanel
		heading="Dirección de envío"
		headingActions={
			<>
				<button type="button" onClick={edit}>
					Editar
				</button>
				<button type="button" onClick={remove}>
					Borrar
				</button>
			</>
		}
	>
		…
	</HubPanel>
</HubPanels>
```

#### Lado del indicador: `togglePosition`

`'end'` (por defecto) pone el indicador detrás del título y `'start'` delante. El DOM no
cambia y los desplazamientos son lógicos, así que con `dir="rtl"` se invierte solo.

```tsx
<HubPanels type="accordion" togglePosition="start">
	…
</HubPanels>
```

El valor por defecto se cambia para una parte de la aplicación o para toda:

```tsx
<HubPanelsConfigProvider config={{ togglePosition: 'start' }}>
	<App />
</HubPanelsConfigProvider>
```

#### Nivel de título: `headingLevel`

Cada fila del accordion es un título, `h2` si no dices otra cosa. Pon en `headingLevel` el
nivel siguiente al del título bajo el que está. Cambia lo que anuncia un lector de pantalla,
no el aspecto.

```tsx
<h3>Preguntas frecuentes</h3>
<HubPanels type="accordion" headingLevel={4}>…</HubPanels>
```

`HubPanelsConfigProvider` lo fija para todo lo que envuelve.

### Cards

`type="card"` quita la barra: todos los paneles se ven y se pintan como cards. Pasa las
props `header` y `footer`, dando al elemento las props de `useHubPanelHeader()` o
`useHubPanelFooter()`.

```tsx
import { HubPanel, HubPanels, useHubPanelFooter, useHubPanelHeader } from 'react-hub-ui-panels';

export function Cards() {
	const header = useHubPanelHeader();
	const footer = useHubPanelFooter();

	return (
		<HubPanels type="card">
			<HubPanel header={<div {...header}>Project summary</div>} footer={<div {...footer}>Updated 2 hours ago</div>}>
				Every panel is always visible and styled as a card.
			</HubPanel>
			<HubPanel header={<div {...header}>Team</div>}>
				The same header and footer slots work in tabs, pills and accordion.
			</HubPanel>
		</HubPanels>
	);
}
```

Un `HubPanel` suelto no necesita contenedor:

```tsx
<HubPanel
	header={<div {...header}>Standalone card</div>}
	footer={
		<div {...footer}>
			<button type="button">Action</button>
		</div>
	}
>
	Dropped on its own, a panel renders as a card.
</HubPanel>
```

#### Ranuras de la card: `variant`, `flush`, `fill`

- **`variant`** tiñe la card entera y sus franjas desde un solo color (`primary` … `neutral` o cualquier otro). `--hub-panels-card-border-style` cambia el tipo de borde.
- **`flush`** quita el relleno del cuerpo, para tablas, listas o imágenes.
- **`fill`** hace que la card ocupe la altura de su padre y desplace su cuerpo. `--hub-panels-body-gap` separa los bloques apilados.

> `<HubPanel flush>` quita el relleno del cuerpo de la card. `<HubPanels flush>` quita los
> bordes exteriores y el radio del accordion. No se afectan entre sí.

```tsx
<HubPanel variant="success" header={<div {...header}>Success</div>}>
	Tinted card.
</HubPanel>

<HubPanel flush header={<div {...header}>Flush</div>}>
	<div>Runs edge-to-edge to the card sides.</div>
</HubPanel>

<div style={{ height: 240, display: 'flex' }}>
	<HubPanel fill style={{ flex: 1 }}>…long, scrolling content…</HubPanel>
</div>
```

### Avisos

Un `HubPanel` suelto se convierte en aviso con `appearance="alert"` y un `variant`. Cada
variante usa los tokens `--hub-sys-color-<variant>-*`, así que sigue el tema y el modo oscuro.

```tsx
<HubPanel appearance="alert" variant="success">Your changes were saved.</HubPanel>
<HubPanel appearance="alert" variant="danger">Something went wrong.</HubPanel>
<HubPanel appearance="alert" variant="warning">Your trial ends in 3 days.</HubPanel>
<HubPanel appearance="alert" variant="info">A new version is available.</HubPanel>

{/* Sin variant, el aviso es neutro */}
<HubPanel appearance="alert">A neutral notice.</HubPanel>

{/* Los avisos admiten las mismas ranuras de cabecera y pie que las cards */}
<HubPanel
	appearance="alert"
	variant="danger"
	header={<div {...header}>Payment failed</div>}
	footer={<div {...footer}><button type="button">Update billing</button></div>}
>
	Update your billing details to keep your subscription active.
</HubPanel>
```

> `variant` admite `primary | success | danger | warning | info` o cualquier otro texto: el
> aviso lee `--hub-sys-color-<variant>` de tu aplicación. En tabs, pills y accordion el
> aspecto de aviso se ignora.

### Color de la barra (`variant`)

```tsx
<HubPanels variant="success">…</HubPanels>
<HubPanels type="pills" variant="danger">…</HubPanels>
<HubPanels type="accordion" variant="info">…</HubPanels>
```

`variant` fija el color de la pestaña activa y la señalada, de la pill activa y de la
cabecera abierta del accordion. Admite los mismos valores que el aviso y por defecto es
`primary`.

### Vertical / Justificada / Con desplazamiento

```tsx
<HubPanels vertical>…</HubPanels>
<HubPanels justified>…</HubPanels>
<div style={{ maxWidth: 360 }}>
	<HubPanels scrollable>… many panels …</HubPanels>
</div>
```

### Formularios

```tsx
const [theme, setTheme] = useState<unknown>('dark');

<HubPanels value={theme} onValueChange={setTheme}>
	<HubPanel heading="Light" value="light">
		…
	</HubPanel>
	<HubPanel heading="Dark" value="dark">
		…
	</HubPanel>
</HubPanels>;
```

Con `multiple`, el valor es un array. Usa `bindValue="meta.key"` para convertir el objeto
`value` de cada panel en un dato simple y `compareWith` para comparar a tu manera. Con
`name`, la selección se envía con el `<form>` en campos ocultos.

### Selección múltiple

`multiple` permite varios paneles abiertos a la vez. En tabs y pills los abiertos se ponen
uno al lado del otro (o apilados, con `vertical`), cada uno con un ancho mínimo de
`--hub-panels-pane-min-width`. En el accordion se despliegan todos los elegidos.

```tsx
<HubPanels multiple defaultValue={['summary', 'stats']}>
	<HubPanel heading="Summary" value="summary">
		…
	</HubPanel>
	<HubPanel heading="Stats" value="stats">
		…
	</HubPanel>
	<HubPanel heading="Activity" value="activity">
		…
	</HubPanel>
</HubPanels>
```

### Paneles enrutados

```tsx
// `Outlet` es el de React Router
<HubPanels outlet={<Outlet />}>
	<HubPanel heading="Profile" routerLink="/account/profile" />
	<HubPanel heading="Billing" routerLink="/account/billing" />
</HubPanels>
```

La biblioteca no depende de ningún router. Compara cada `routerLink` con la dirección (la
ruta del hash si la aplicación la usa) y, al pulsar, llama a `history.pushState` y lanza
`popstate`, que es lo que escuchan los routers. Mientras el panel activo sea una ruta se
muestra `outlet` en lugar de los paneles. Solo funcionan en tabs y pills.

### Cabeceras a medida

```tsx
<HubPanel
	heading={
		<>
			<i className="fa-solid fa-gear" /> Settings <span>3</span>
		</>
	}
>
	Panel content
</HubPanel>
```

---

## 🪄 Referencia de la API

### Props de `HubPanels`

| Prop             | Tipo                                           | Por defecto | Descripción                                                       |
| ---------------- | ---------------------------------------------- | ----------- | ----------------------------------------------------------------- |
| `type`           | `'tabs' \| 'pills' \| 'accordion' \| 'card'`   | `'tabs'`    | Vista del contenedor.                                             |
| `vertical`       | `boolean`                                      | `false`     | Pone la barra al lado del contenido (tabs / pills).               |
| `justified`      | `boolean`                                      | `false`     | Reparte el ancho entre las cabeceras.                             |
| `scrollable`     | `boolean`                                      | `false`     | Añade botones cuando la barra no cabe.                            |
| `isKeysAllowed`  | `boolean`                                      | `true`      | Activa el teclado.                                                |
| `multiple`       | `boolean`                                      | `false`     | Permite varios paneles abiertos.                                  |
| `flush`          | `boolean`                                      | `false`     | Accordion: sin bordes exteriores ni radio.                        |
| `togglePosition` | `HubPanelsTogglePosition` (`'start' \| 'end'`) | `'end'`     | Accordion: lado del indicador.                                    |
| `headingLevel`   | `HubPanelsHeadingLevel` (1 a 6)                | `undefined` | Accordion: nivel de título anunciado. Sin él, las filas son `h2`. |
| `variant`        | `HubPanelVariant \| string`                    | `undefined` | Color de la barra y las cabeceras.                                |
| `bindValue`      | `string`                                       | `undefined` | Ruta con puntos que se aplica al valor de cada panel.             |
| `compareWith`    | `(a, b) => boolean`                            | `===`       | Comparación de valores.                                           |
| `value`          | `unknown`                                      | `undefined` | Valor del panel activo, o un array con `multiple`.                |
| `defaultValue`   | `unknown`                                      | `undefined` | Valor inicial cuando no hay `value`.                              |
| `name`           | `string`                                       | `undefined` | Nombre de los campos ocultos que se envían con un formulario.     |
| `disabled`       | `boolean`                                      | `false`     | Desactiva todas las cabeceras.                                    |
| `outlet`         | `ReactNode`                                    | `undefined` | Se muestra mientras el panel activo es una ruta.                  |

### Eventos de `HubPanels`

| Prop            | Dato               | Descripción                                     |
| --------------- | ------------------ | ----------------------------------------------- |
| `onPanelChange` | `PanelChangeEvent` | Se ha abierto otro panel (`{ current, prev }`). |
| `onValueChange` | `unknown`          | La persona ha cambiado la selección.            |

### Props de `HubPanel`

| Prop             | Tipo                                       | Por defecto      | Descripción                                                |
| ---------------- | ------------------------------------------ | ---------------- | ---------------------------------------------------------- |
| `heading`        | `ReactNode`                                | `undefined`      | Texto de la pestaña o cabecera del accordion.              |
| `headingActions` | `ReactNode`                                | `undefined`      | Controles junto al botón de la cabecera del accordion.     |
| `header`         | `ReactNode`                                | `undefined`      | Franja superior del panel.                                 |
| `footer`         | `ReactNode`                                | `undefined`      | Franja inferior del panel.                                 |
| `as`             | `string`                                   | `'hub-panel'`    | Etiqueta del elemento raíz.                                |
| `appearance`     | `HubPanelAppearance` (`'card' \| 'alert'`) | `'card'`         | Solo en cards: card o aviso.                               |
| `variant`        | `HubPanelVariant \| string`                | `undefined`      | Color de la card o del aviso.                              |
| `flush`          | `boolean`                                  | `false`          | Solo card: sin relleno en el cuerpo.                       |
| `fill`           | `boolean`                                  | `false`          | Solo card: ocupa la altura del padre y desplaza el cuerpo. |
| `standalone`     | `boolean`                                  | `false`          | Card corriente aunque esté dentro de `HubPanels`.          |
| `id`             | `string`                                   | automático       | Identificador que enlaza las etiquetas ARIA.               |
| `value`          | `unknown`                                  | `id`             | Valor que aporta al campo de formulario.                   |
| `active`         | `boolean`                                  | `undefined`      | Estado activo o desplegado.                                |
| `defaultActive`  | `boolean`                                  | `false`          | Estado inicial cuando no hay `active`.                     |
| `disabled`       | `boolean`                                  | `false`          | Impide activarlo.                                          |
| `removable`      | `boolean`                                  | `false`          | Muestra ✕ y activa la tecla Supr.                          |
| `removeLabel`    | `string`                                   | `'Remove panel'` | Nombre accesible del botón ✕.                              |
| `routerLink`     | `string \| string[]`                       | `undefined`      | Convierte el panel en una ruta.                            |
| `queryParams`    | `Record<string, unknown>`                  | `undefined`      | Parámetros de `routerLink`.                                |
| `pathMatch`      | `'route' \| 'full'`                        | `'route'`        | Cómo se compara la URL.                                    |
| `customClass`    | `string`                                   | `undefined`      | Clases añadidas a la pestaña y al panel.                   |

### Eventos de `HubPanel`

| Prop              | Dato             | Descripción                          |
| ----------------- | ---------------- | ------------------------------------ |
| `onActiveChange`  | `boolean`        | El panel quiere cambiar `active`.    |
| `onSelectPanel`   | `HubPanelHandle` | El panel pasa a estar activo.        |
| `onDeselectPanel` | `HubPanelHandle` | El panel deja de estar activo.       |
| `onRemoved`       | `HubPanelHandle` | La persona lo ha quitado (✕ o Supr). |

### `HubTabNav`: barra enlazada a un valor

```tsx
const [selected, setSelected] = useState<unknown>('all');

<HubTabNav items={tabs} active={selected} onActiveChange={setSelected} appearance="pills" />;
```

| Prop             | Tipo                | Por defecto | Descripción                                        |
| ---------------- | ------------------- | ----------- | -------------------------------------------------- |
| `items`          | `HubTabNavItem[]`   | `[]`        | Las pestañas (`{ value, label, disabled?, id? }`). |
| `active`         | `unknown`           | `undefined` | Valor elegido.                                     |
| `defaultActive`  | `unknown`           | `undefined` | Elección inicial cuando no hay `active`.           |
| `onActiveChange` | `(value) => void`   | —           | La persona elige otra pestaña.                     |
| `appearance`     | `'tabs' \| 'pills'` | `'tabs'`    | Pestañas subrayadas o pills.                       |
| `justified`      | `boolean`           | `false`     | Reparte el ancho entre las pestañas.               |
| `vertical`       | `boolean`           | `false`     | Apila la barra.                                    |

### `HubSidePanel`: panel lateral no modal

Un panel de apoyo acoplado a un borde de un `HubSidePanelContainer`: un asistente, un
inspector, un detalle. No tiene fondo, bloqueo de desplazamiento, trampa de foco ni
`aria-modal`, así que la página sigue disponible mientras está abierto.

```tsx
const assistant = useRef<HubSidePanelHandle>(null);
const [open, setOpen] = useState(false);

<HubSidePanelContainer className="app-shell">
	<main>…the page…</main>

	<HubSidePanel
		ref={assistant}
		open={open}
		onOpenChange={setOpen}
		ariaLabel="Assistant"
		autoFocus
		header={
			<header>
				Assistant
				<button type="button" onClick={() => assistant.current?.close()}>
					Close
				</button>
			</header>
		}
		footer={<textarea data-autofocus />}
	>
		<ChatThread />
	</HubSidePanel>
</HubSidePanelContainer>;
```

```css
.app-shell {
	height: 100dvh; /* el contenido se desplaza dentro del contenedor */
}
```

- **Dos modos.** `mode="side"` (por defecto) acopla el panel y estrecha el contenido. `mode="over"` lo hace flotar sobre el borde.
- **Pantallas estrechas.** Por debajo de `breakpoint` (`768` por defecto, medido en el contenedor) un panel `side` se muestra como `over`. Con `breakpoint={0}` sigue acoplado. `effectiveMode` dice cuál se ve.
- **Borde lógico.** `position` es `'end'` (por defecto) o `'start'`, así que con `dir="rtl"` un panel `end` pasa a la izquierda.
- **El contenido se conserva.** Al cerrar sigue montado: el panel queda `inert` y oculto, y vuelve como estaba. Si quieres desmontarlo, píntalo solo mientras esté abierto.
- **Foco.** Al abrir no se mueve salvo con `autoFocus`. Marca el elemento con `data-autofocus` (React no escribe el atributo `autofocus`); si no, va al primero que admita foco o al propio panel. Al cerrar con el foco dentro, vuelve a donde estaba. Escape dentro del panel lo cierra (`closeOnEscape`).
- **Disposición.** Da altura al contenedor y, en una fila flex, `flex: 1` o un ancho. Los paneles escritos directamente en el contenedor quedan junto al contenido en el mismo orden. Uno que pinta un componente tuyo se lleva allí al montarse, así que en el servidor aparece dentro del contenido.
- **Ranuras.** `header` y `footer`; lo demás va en el cuerpo desplazable. Una ranura vacía no pinta nada.
- **Temas.** Los tokens `--hub-side-panel-*` se leen donde se usan, así que se pueden poner en el panel, el contenedor o cualquier antecesor.

`HubSidePanelContainer` recibe `children`. Su `ref` da `inlineSize`, el ancho medido en px
(`null` antes de la primera medida y en el servidor).

| Prop                    | Tipo                                               | Por defecto       | Descripción                                               |
| ----------------------- | -------------------------------------------------- | ----------------- | --------------------------------------------------------- |
| `mode`                  | `HubSidePanelMode` (`'side' \| 'over'`)            | `'side'`          | Acoplado o flotante.                                      |
| `position`              | `HubSidePanelPosition` (`'start' \| 'end'`)        | `'end'`           | Borde del contenedor.                                     |
| `open`                  | `boolean`                                          | `undefined`       | Si el panel está abierto.                                 |
| `defaultOpen`           | `boolean`                                          | `false`           | Estado inicial cuando no hay `open`.                      |
| `onOpenChange`          | `(open: boolean) => void`                          | —                 | El panel se abre o se cierra.                             |
| `onEffectiveModeChange` | `(mode: HubSidePanelMode) => void`                 | —                 | Cambia el modo que se ve; también se llama al montar.     |
| `closeOnEscape`         | `boolean`                                          | `true`            | Escape dentro del panel lo cierra.                        |
| `breakpoint`            | `number`                                           | `768`             | Ancho (px) por debajo del cual `side` se muestra `over`.  |
| `autoFocus`             | `boolean`                                          | `false`           | Lleva el foco al panel al abrir.                          |
| `role`                  | `HubSidePanelRole` (`'complementary' \| 'region'`) | `'complementary'` | Rol de la región; `'region'` para uno dentro de `<main>`. |
| `ariaLabel`             | `string`                                           | —                 | Nombre accesible.                                         |
| `ariaLabelledBy`        | `string`                                           | —                 | Id del elemento que le da nombre.                         |
| `header`                | `ReactNode`                                        | —                 | Franja superior.                                          |
| `footer`                | `ReactNode`                                        | —                 | Franja inferior.                                          |

| Miembro del `ref` | Firma                       | Descripción                                        |
| ----------------- | --------------------------- | -------------------------------------------------- |
| `toggle`          | `(force?: boolean) => void` | Abre o cierra; `true` / `false` fuerzan un estado. |
| `close`           | `() => void`                | Cierra y devuelve el foco si estaba dentro.        |
| `effectiveMode`   | `HubSidePanelMode`          | El modo que se ve tras aplicar el ancho mínimo.    |

### Hooks de cabecera y pie

- `useHubPanelHeader()` da las props del elemento que pases en `header`.
- `useHubPanelFooter()` da las props del elemento que pases en `footer`.

### Métodos del `ref` de `HubPanels`

| Método                  | Firma                                                                               | Descripción                                             |
| ----------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `selectPanel`           | `(panel: HubPanelHandle) => void`                                                   | Activa un panel como lo haría un clic.                  |
| `togglePanel`           | `(panel: HubPanelHandle) => void`                                                   | Abre o cierra una fila del accordion, según `multiple`. |
| `removePanel`           | `(panel: HubPanelHandle, options?: { reselect?: boolean; emit?: boolean }) => void` | Quita un panel del grupo.                               |
| `removePanelAndRefocus` | `(panel: HubPanelHandle) => void`                                                   | Quita un panel y enfoca la siguiente o la anterior.     |
| `setActivePanel`        | `() => void`                                                                        | Activa el panel de la dirección actual.                 |

### Configuración

Envuelve la aplicación, o una parte, en `HubPanelsConfigProvider` para cambiar los valores
por defecto: `type`, `isKeysAllowed`, `togglePosition`, `headingLevel`, `ariaLabel`,
`scrollBackwardAriaLabel` y `scrollForwardAriaLabel`.

```tsx
<HubPanelsConfigProvider config={{ type: 'pills' }}>
	<App />
</HubPanelsConfigProvider>
```

---

## Glass

Con la capa glass de `ng-hub-ui-ds` activa (un ancestro con `data-hub-glass` o `data-theme="glass"`), la vista de tarjeta toma un fondo translúcido, un destello y un borde de luz (sin desenfoque, porque la tarjeta va dentro del flujo de la página), y sus bandas de cabecera y pie dejan ver el tinte de la tarjeta. Las vistas de alerta, pestañas y acordeón no cambian. El panel lateral pasa a glass, con desenfoque del fondo, solo en modo `over`. Sin la capa no cambia nada. La capa viene de `ng-hub-ui-ds`; `HubGlassLightProvider`, de `react-hub-ui-utils`, hace que el destello siga al puntero.

## 🎨 Estilos

Todo se tematiza con variables CSS `--hub-panels-*`. Consulta
[`docs/css-variables-reference.md`](https://github.com/hub-env/hub-ui/blob/main/projects/panels/docs/css-variables-reference.md) para la lista completa.

```css
hub-panels {
	--hub-panels-tab-color-active: #198754;
	--hub-panels-pill-bg-active: #198754;
}
```

La vista `card` y las bandas de cabecera/pie tienen sus propios tokens
(`--hub-panels-card-*`, `--hub-panels-card-gap`, `--hub-panels-panel-header-*`).
Como un `HubPanel` suelto no tiene un ancestro `.hub-panels`, tematiza el
propio panel al estilizar cards independientes:

```css
hub-panel {
	--hub-panels-card-border-radius: 0.75rem;
	--hub-panels-panel-header-bg: #eef2ff;
}
```

La vista accordion también lee el contrato `--hub-accordion-*`, por lo que los temas
escritos con esas variables siguen funcionando.

### Mixin `hub-panels-theme`

Para los ajustes más habituales hay un mixin SCSS de una sola llamada, así un tema es un
`@include` en vez de una lista de custom properties. Todos los parámetros son opcionales y
solo se emiten los que pasas.

```scss
@use 'react-hub-ui-panels/styles/index' as panels;

.settings {
	@include panels.hub-panels-theme($accent: var(--hub-sys-color-brand), $border-radius: 0.75rem);
}
```

`$accent` alimenta `--hub-panels-accent`, del que el componente deriva en tiempo de
ejecución los roles `-emphasis` / `-subtle` / `-on`. Cualquier token que el mixin no exponga
se sigue ajustando como custom property `--hub-panels-*`.

---

## ♿ Accesibilidad

- `tabs` / `pills`: `role="tablist"`, `role="tab"`, `role="tabpanel"`, tabindex móvil y `aria-selected`.
- `accordion`: un botón de disclosure por panel con `aria-expanded` / `aria-controls` y una región colapsada inerte.
- Teclado: Flecha, Home y End mueven el foco; Delete elimina un panel `removable`; Enter/Espacio alternan las cabeceras de accordion.
- Panel lateral: un landmark `complementary` (o `region`) con nombre, nunca un diálogo — sin `aria-modal` ni trampa de foco. Un panel cerrado es `inert`; el foco entra al abrir solo con `autoFocus`, y vuelve a donde estaba cuando el panel se cierra con el foco dentro.

---

## 📊 Changelog

Consulta [CHANGELOG.md](./CHANGELOG.md).

---

## 💼 Soporte comercial

Mantengo estas librerías yo mismo: soy [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), arquitecto frontend autónomo, y trabajo con equipos que construyen y mantienen aplicaciones web.

Si tu equipo depende de Hub-UI y necesita más de lo que se resuelve en un hilo de incidencias, eso es a lo que me dedico: auditorías de arquitectura, sistemas de diseño, migraciones de framework y mentoría de equipos. Cuando el proyecto pide además diseño y un equipo completo, lo llevo por [Frog Hub](https://froghub.es), mi estudio de desarrollo.

Aquí están [los servicios](https://www.carlosmorcillo.com/servicios/) y aquí puedes [contarme tu proyecto](https://www.carlosmorcillo.com/contacto/).

## 📄 Licencia

MIT © [Carlos Morcillo Fernández](https://www.carlosmorcillo.com)
