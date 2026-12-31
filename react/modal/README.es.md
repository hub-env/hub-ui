# react-hub-ui-modal

**Español** | [English](./README.md)

[![NPM Version](https://img.shields.io/npm/v/react-hub-ui-modal.svg)](https://www.npmjs.com/package/react-hub-ui-modal)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![React](https://img.shields.io/badge/React-18%2B-blue.svg)](https://react.dev)

> Biblioteca de modales para React con ranuras de contenido, posición configurable y temas mediante variables CSS. No necesita Bootstrap ni otro framework de interfaz.

---

## Documentación y ejemplos en vivo

Este paquete forma parte de [Hub UI](https://hubui.dev/es/?framework=react), una colección de bibliotecas de componentes para React.

- Documentación: https://hubui.dev/es/modal/overview/?framework=react
- Ejemplos en vivo: https://hubui.dev/es/modal/examples/?framework=react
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
- [react-hub-ui-modal](https://www.npmjs.com/package/react-hub-ui-modal) ← _estás aquí_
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

---

## 📋 Tabla de contenidos

- [Características](#características)
- [Instalación](#instalación)
- [Inicio rápido](#inicio-rápido)
- [Ejemplos](#ejemplos)
- [Referencia de API](#referencia-de-api)
- [Glass](#glass)
- [Estilos](#estilos)
- [Renderizado en servidor](#renderizado-en-servidor)
- [Contribuciones](#contribuciones)
- [Soporte y Licencia](#soporte-y-licencia)

---

## Características

- **Sin framework de interfaz debajo**: los peers son React y `react-hub-ui-utils`, que tiene las utilidades de foco y transiciones de la familia.
- **Tres tipos de contenido**: un modal se abre con un nodo, un componente o una cadena.
- **Ranuras de contenido**: los selectores CSS mandan partes del contenido a la cabecera, al cuerpo y al pie. Los nodos de la cabecera comparten una caja que las variables CSS pueden convertir en columna, para un título con su subtítulo debajo.
- **Posición**: el modal se ancla a cualquier borde de la ventana (`start`, `end`, `top`, `bottom`) o queda centrado.
- **Apilado**: puede haber varios modales abiertos; el foco y `aria-hidden` siguen al de arriba.
- **Guarda de descarte**: `beforeDismiss` puede impedir un descarte.
- **Teclado y backdrop**: la tecla `Escape`, el backdrop estático y el clic fuera se configuran.
- **Variables CSS**: el aspecto se cambia sin sobrescribir clases internas.
- **Clases BEM**: todas las clases estructurales llevan el prefijo `hub-modal__*`.
- **Ciclo de vida**: `shown`, `hidden`, `closed` y `dismissed` admiten suscripción.
- **Valores por defecto**: `HubModalConfigProvider` los fija para la aplicación.

---

## Instalación

```bash
npm install react-hub-ui-modal react-hub-ui-utils
```

La hoja de estilos se importa una vez:

```ts
import 'react-hub-ui-modal/styles.css';
```

`react` y `react-dom` (`>=18.0.0`) y `react-hub-ui-utils` (`>=19.0.0`) son dependencias peer.

> **Temas (opcional).** Cada valor `--hub-modal-*` cae sobre un token compartido `--hub-sys-*` o
> `--hub-ref-*`, así que con los tokens de diseño el diálogo lee la misma paleta y los mismos colores
> de modo oscuro que el resto de la familia:
>
> ```bash
> npm install ng-hub-ui-ds
> ```
>
> Es un peer **opcional**: todos los tokens que lee la biblioteca llevan su valor de reserva.

---

## Inicio rápido

`useHubModal()` da el servicio y `open()` muestra el modal. El contenido puede ser una función, que recibe `close` y `dismiss`:

```tsx
import { useHubModal } from 'react-hub-ui-modal';
import 'react-hub-ui-modal/styles.css';

export function App() {
	const modal = useHubModal();

	const open = () =>
		modal
			.open(
				({ close }) => (
					<>
						<div className="my-header">
							<h5>¡Hola!</h5>
						</div>
						<p>El contenido del modal va aquí.</p>
						<div className="my-footer">
							<button onClick={() => close('done')}>Cerrar</button>
						</div>
					</>
				),
				{ headerSelector: '.my-header', footerSelector: '.my-footer' }
			)
			.result.catch(() => {});

	return <button onClick={open}>Abrir modal</button>;
}
```

El modal se pinta fuera del componente que lo abre. Con `HubOutletProvider`, de `react-hub-ui-utils`, puesto dentro de los demás proveedores, el contenido de los modales lee los contextos de la aplicación:

```tsx
import { HubOutletProvider } from 'react-hub-ui-utils';

<ThemeProvider>
	<HubOutletProvider>
		<App />
	</HubOutletProvider>
</ThemeProvider>;
```

Fuera de un componente, `createHubModal()` da el mismo servicio. Los modales de ambos comparten una sola pila.

---

## Ejemplos

### Abrir con un elemento

El contenido puede ser cualquier nodo. Sus disparadores se enlazan con `closeSelector` y `dismissSelector`:

```tsx
modal.open(
	<>
		<p>Este modal es un elemento.</p>
		<button data-dismiss="modal">Cancelar</button>
		<button data-close="modal">Aceptar</button>
	</>
);
```

---

### Abrir con un componente

El componente que hace de contenido recibe `activeModal`, `close` y `dismiss` como props. Lo que entrega a su `ref` es `componentInstance`.

Un contenido que se suspende, como un componente `lazy`, se espera dentro del modal: el diálogo se muestra cuando está y el resto de la página sigue como estaba.

```tsx
import { useHubModal, type HubModalContext } from 'react-hub-ui-modal';

function ConfirmDialog({ activeModal }: HubModalContext) {
	return (
		<>
			<div className="my-header">
				<h5>Confirmar la acción</h5>
			</div>
			<p>¿Seguro que quieres continuar?</p>
			<div className="my-footer">
				<button onClick={() => activeModal.dismiss('no')}>Cancelar</button>
				<button onClick={() => activeModal.close(true)}>Confirmar</button>
			</div>
		</>
	);
}

export function Host() {
	const modal = useHubModal();

	const openConfirm = () =>
		modal
			.open(ConfirmDialog, { headerSelector: '.my-header', footerSelector: '.my-footer' })
			.result.then((confirmed) => {
				if (confirmed) {
					/* borrar */
				}
			})
			.catch(() => {});

	return <button onClick={openConfirm}>Borrar</button>;
}
```

---

### Abrir con una cadena

```tsx
modal.open('Un modal con texto.');
```

---

### Posición

`HubModalPlacement` ancla el modal a cualquier borde de la ventana.

```tsx
import { HubModalPlacement } from 'react-hub-ui-modal';

// Panel a la derecha
modal.open(Panel, { placement: HubModalPlacement.End });

// Hoja inferior
modal.open(Panel, { placement: HubModalPlacement.Bottom });

// Cajón a la izquierda, centrado en vertical
modal.open(Panel, { placement: HubModalPlacement.Start, centered: true });
```

| Valor                      | Efecto                               |
| -------------------------- | ------------------------------------ |
| `HubModalPlacement.Center` | Centrado en la ventana (por defecto) |
| `HubModalPlacement.Start`  | Cajón anclado a la izquierda         |
| `HubModalPlacement.End`    | Cajón anclado a la derecha           |
| `HubModalPlacement.Top`    | Hoja superior                        |
| `HubModalPlacement.Bottom` | Hoja inferior                        |

#### Offcanvas: un cajón que toca su borde

`placement` hace entrar desde un borde un diálogo _flotante_, con sus márgenes, sus cuatro esquinas
redondeadas y la altura de su contenido. Sirve para un diálogo que entra de lado y no para un cajón.

`offcanvas: true` lo convierte en cajón:

```tsx
// Sin placement se abre desde el borde final.
modal.open(Panel, { offcanvas: true });

// O se nombra el borde.
modal.open(Panel, { offcanvas: true, placement: HubModalPlacement.Start });
```

Queda pegado a su borde, con las esquinas rectas en ese lado, ocupa todo el alto (o el ancho, desde
arriba o abajo) y el cuerpo se desplaza, con la cabecera y el pie fijos. Con `placement` solo sigue
siendo un diálogo flotante.

Su ancho no sale de la escala de tamaños: `size: 'lg'` son 800px, que en una ventana estrecha tapa el
documento que el cajón acompaña. Lo llevan tres tokens:

| Token                                 | Por defecto        | Efecto                                                                                    |
| ------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------- |
| `--hub-modal-offcanvas-width`         | `min(28rem, 100%)` | Ancho de un cajón lateral                                                                 |
| `--hub-modal-offcanvas-height`        | `min(60vh, 100%)`  | Alto de una hoja superior o inferior                                                      |
| `--hub-modal-offcanvas-border-radius` | `0`                | Redondeo del contenido; `0 1rem 1rem 0` redondea el lado libre de un cajón a la izquierda |

---

### Tamaño y pantalla completa

```tsx
modal.open(Panel, { size: 'sm' }); // 'sm' | 'lg' | 'xl'
modal.open(Panel, { fullscreen: true });
modal.open(Panel, { fullscreen: 'md' }); // solo por debajo del punto de corte 'md'
```

---

### Contenido desplazable

```tsx
modal.open(LongContent, { scrollable: true });
```

---

### Backdrop estático

```tsx
modal.open(Panel, { backdrop: 'static' });

// Sin tecla Escape
modal.open(Panel, { backdrop: 'static', keyboard: false });
```

---

### Guarda de cierre (`beforeDismiss`)

`beforeDismiss` impide o retrasa un descarte, por ejemplo para preguntar antes.

```tsx
modal.open(FormContent, {
	beforeDismiss: () => (formIsDirty.current ? confirm('Hay cambios sin guardar. ¿Cerrar?') : true)
});

// Guarda asíncrona con una promesa
modal.open(Panel, { beforeDismiss: () => askToDiscard() });
```

---

### El modal activo dentro del contenido

El contenido recibe `activeModal` como prop, y cualquier componente de debajo lo pide con `useHubActiveModal()`.

```tsx
import { useHubActiveModal } from 'react-hub-ui-modal';

function Actions() {
	const activeModal = useHubActiveModal()!;

	return (
		<>
			<button onClick={() => activeModal.close({ saved: true })}>Guardar</button>
			<button onClick={() => activeModal.dismiss('user_cancelled')}>Cancelar</button>
		</>
	);
}
```

---

### Datos tipados

Lo que se pasa en `data` al abrir se lee en el contenido desde `activeModal.data` o desde el contexto `HUB_MODAL_DATA`:

```tsx
import { useContext } from 'react';
import { HUB_MODAL_DATA, type HubModalContext } from 'react-hub-ui-modal';

interface EditUserData {
	userId: string;
}

modal.open(EditUser, { data: { userId: '42' } });

function EditUser({ activeModal }: HubModalContext<EditUserData>) {
	const data = useContext(HUB_MODAL_DATA) as EditUserData;
	// data.userId y activeModal.data.userId son el mismo valor
	return <p>{data.userId}</p>;
}
```

---

### Selectores de cierre y descarte

Los elementos del contenido que cumplen estos selectores descartan o cierran el modal al pulsarlos. Solo se enlazan los que hay al abrirlo.

```tsx
modal.open(Panel, {
	dismissSelector: '[data-dismiss="modal"]',
	closeSelector: '[data-close="modal"]'
});
```

```tsx
<button data-dismiss="modal">Cancelar</button>
<button data-close="modal">Aceptar</button>
```

---

### Modales apilados

Desde un modal se puede abrir otro. El foco se queda en el de arriba.

```tsx
function Parent() {
	const modal = useHubModal();
	return <button onClick={() => modal.open(Child)}>Abrir otro</button>;
}
```

---

### dismissAll y hasOpenModals

```tsx
const modal = useHubModal();

modal.dismissAll('route_change');
const anyOpen = modal.hasOpenModals();
```

`activeInstances` avisa de cada cambio de la pila:

```tsx
useEffect(() => {
	const subscription = modal.activeInstances.subscribe((refs) => console.log(`${refs.length} modales abiertos`));
	return () => subscription.unsubscribe();
}, [modal]);
```

---

## Referencia de API

### Servicio de modales

Lo devuelven `useHubModal()` y `createHubModal()`.

| Miembro           | Firma                                                 | Descripción                                 |
| ----------------- | ----------------------------------------------------- | ------------------------------------------- |
| `open`            | `open<C, R, D>(content, options?): HubModalRef<C, R>` | Abre un modal con ese contenido y opciones. |
| `dismissAll`      | `dismissAll(reason?): void`                           | Descarta todos los modales abiertos.        |
| `hasOpenModals`   | `hasOpenModals(): boolean`                            | `true` si hay algún modal abierto.          |
| `activeInstances` | `HubStream<HubModalRef[]>`                            | Avisa de cada cambio de los abiertos.       |

`C` es lo que el contenido entrega a su `ref`, `R` tipa el resultado y `D` los datos.

#### Resultados tipados

```tsx
const ref = modal.open<HTMLFormElement, boolean>(ConfirmDialog);

ref.componentInstance; // HTMLFormElement | void
ref.result.then((confirmed) => {
	// confirmed: boolean
});
```

---

### HubModalRef

La referencia al modal abierto que devuelve `open()`.

| Miembro             | Tipo              | Descripción                                                       |
| ------------------- | ----------------- | ----------------------------------------------------------------- |
| `result`            | `Promise<R>`      | Se resuelve con `close()` y se rechaza con `dismiss()`.           |
| `componentInstance` | `C \| void`       | Lo que el componente de contenido entrega a su `ref`, ya pintado. |
| `close(result?: R)` | `void`            | Cierra el modal y resuelve `result`.                              |
| `dismiss(reason?)`  | `void`            | Descarta el modal y rechaza `result`.                             |
| `update(options)`   | `void`            | Cambia opciones del modal abierto.                                |
| `closed`            | `HubStream<R>`    | Entrega el valor pasado a `close()`.                              |
| `dismissed`         | `HubStream<any>`  | Entrega el motivo del descarte.                                   |
| `shown`             | `HubStream<void>` | Avisa al terminar la animación de apertura.                       |
| `hidden`            | `HubStream<void>` | Avisa al terminar la animación de cierre, ya fuera del DOM.       |

---

### HubActiveModal

El modal visto desde su contenido, con los tipos `HubActiveModal<D, R>`.

| Miembro             | Descripción                           |
| ------------------- | ------------------------------------- |
| `data`              | Los `data` de las opciones, o `null`. |
| `close(result?: R)` | Cierra el modal.                      |
| `dismiss(reason?)`  | Descarta el modal.                    |
| `update(options)`   | Cambia opciones del modal abierto.    |

---

### HubModalOptions

| Opción              | Tipo                                                                  | Por defecto              | Descripción                                                                                                                                                                                                           |
| ------------------- | --------------------------------------------------------------------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `animation`         | `boolean`                                                             | `true`                   | Transiciones de fundido.                                                                                                                                                                                              |
| `ariaLabelledBy`    | `string`                                                              | —                        | ID del elemento que da nombre al modal.                                                                                                                                                                               |
| `ariaDescribedBy`   | `string`                                                              | —                        | ID del elemento que describe el modal.                                                                                                                                                                                |
| `closeAriaLabel`    | `string`                                                              | `'Close'`                | Nombre accesible del botón de cierre de la cabecera, que no tiene texto.                                                                                                                                              |
| `closeButton`       | `boolean`                                                             | `true`                   | Si la cabecera lleva botón de cierre. Con `false` no está en la página. `backdrop: 'static'` y `keyboard: false` son las otras dos salidas.                                                                           |
| `backdrop`          | `boolean \| 'static'`                                                 | `true`                   | `false` quita el backdrop; con `'static'` el clic no cierra.                                                                                                                                                          |
| `beforeDismiss`     | `() => boolean \| Promise<boolean>`                                   | —                        | Se consulta antes de descartar. `false` lo cancela.                                                                                                                                                                   |
| `centered`          | `boolean`                                                             | `false`                  | Centra el diálogo en el otro eje en las posiciones laterales.                                                                                                                                                         |
| `placement`         | `HubModalPlacement`                                                   | `Center`                 | Dónde queda el modal.                                                                                                                                                                                                 |
| `offcanvas`         | `boolean`                                                             | `false`                  | Abre el diálogo como cajón contra el borde de `placement`, con el ancho de `--hub-modal-offcanvas-width`.                                                                                                             |
| `closeOnBack`       | `boolean`                                                             | `true`                   | El botón Atrás del navegador descarta el modal de arriba con `ModalDismissReasons.ESC`, así que `beforeDismiss` sigue preguntando. Cada modal añade una entrada al historial con la misma URL y la quita al cerrarse. |
| `closeOnNavigation` | `boolean`                                                             | `true`                   | Descarta el modal con `ModalDismissReasons.NAVIGATION` cuando cambia la ruta, la cadena de consulta o la ruta de un enrutador por hash (`#/orders`). Un cambio de ancla no cuenta.                                    |
| `container`         | `string \| HTMLElement`                                               | `body`                   | Elemento, o su selector, donde se añade el modal.                                                                                                                                                                     |
| `fullscreen`        | `boolean \| 'sm' \| 'md' \| 'lg' \| 'xl' \| 'xxl' \| string`          | `false`                  | Pantalla completa siempre o por debajo de un punto de corte.                                                                                                                                                          |
| `keyboard`          | `boolean`                                                             | `true`                   | Si `Escape` descarta el modal.                                                                                                                                                                                        |
| `scrollable`        | `boolean`                                                             | `false`                  | El cuerpo se desplaza dentro del diálogo.                                                                                                                                                                             |
| `size`              | `'sm' \| 'lg' \| 'xl' \| string`                                      | —                        | Ancho del diálogo.                                                                                                                                                                                                    |
| `variant`           | `'primary' \| 'success' \| 'danger' \| 'warning' \| 'info' \| string` | —                        | Acento para un diálogo con significado. Ver [Estilos](#variantes-semánticas).                                                                                                                                         |
| `windowClass`       | `string`                                                              | —                        | Clase añadida al elemento `hub-modal`.                                                                                                                                                                                |
| `modalDialogClass`  | `string`                                                              | —                        | Clase añadida a `hub-modal__dialog`.                                                                                                                                                                                  |
| `backdropClass`     | `string`                                                              | —                        | Clase añadida a `hub-modal__backdrop`.                                                                                                                                                                                |
| `headerSelector`    | `string`                                                              | —                        | Contenido que va a la cabecera, junto al botón de cierre.                                                                                                                                                             |
| `footerSelector`    | `string`                                                              | —                        | Contenido que va al pie. Lo que un componente de Hub UI pinta por su cuenta, como los botones de un stepper, se queda dentro de él.                                                                                   |
| `bodySelector`      | `string`                                                              | —                        | Contenido que va primero en el cuerpo; lo que nadie reclama va detrás.                                                                                                                                                |
| `dismissSelector`   | `string`                                                              | `[data-dismiss="modal"]` | Elementos que descartan al pulsarlos.                                                                                                                                                                                 |
| `closeSelector`     | `string`                                                              | `[data-close="modal"]`   | Elementos que cierran al pulsarlos.                                                                                                                                                                                   |
| `data`              | `D`                                                                   | —                        | Datos para el contenido, en `activeModal.data` o `HUB_MODAL_DATA`.                                                                                                                                                    |

Foco inicial: va al elemento con el atributo `hubautofocus` (`{...{ hubautofocus: '' }}` en JSX) o, si no lo hay, al primer elemento enfocable que no sea el botón de cierre. El `autoFocus` de React también sirve.

---

### HubModalUpdatableOptions

Las opciones que `HubModalRef.update()` puede cambiar en un modal abierto:

`ariaLabelledBy`, `ariaDescribedBy`, `centered`, `placement`, `offcanvas`, `fullscreen`, `backdropClass`, `size`, `variant`, `windowClass`, `modalDialogClass`.

---

### HubModalPlacement

| Valor                      | Clase CSS                     | Descripción                           |
| -------------------------- | ----------------------------- | ------------------------------------- |
| `HubModalPlacement.Center` | _(ninguna)_                   | Centrado en la ventana (por defecto). |
| `HubModalPlacement.Start`  | `hub-modal--placement-start`  | Borde izquierdo.                      |
| `HubModalPlacement.End`    | `hub-modal--placement-end`    | Borde derecho.                        |
| `HubModalPlacement.Top`    | `hub-modal--placement-top`    | Borde superior.                       |
| `HubModalPlacement.Bottom` | `hub-modal--placement-bottom` | Borde inferior.                       |

---

### ModalDismissReasons

```tsx
import { ModalDismissReasons } from 'react-hub-ui-modal';

ref.dismissed.subscribe((reason) => {
	if (reason === ModalDismissReasons.ESC) {
		/* tecla Escape */
	}
	if (reason === ModalDismissReasons.BACKDROP_CLICK) {
		/* backdrop */
	}
	if (reason === ModalDismissReasons.NAVIGATION) {
		/* la dirección cambió bajo el diálogo */
	}
});
```

---

### Valores por defecto de la aplicación

`HubModalConfigProvider` fija las opciones por defecto de los modales que abren los componentes que tiene dentro. `useHubModalConfig()` da el objeto en uso, un `HubModalConfig`, y `createHubModalConfig()` crea uno para `createHubModal(config)`.

```tsx
import { HubModalConfigProvider } from 'react-hub-ui-modal';

<HubModalConfigProvider keyboard={false} backdrop="static" closeAriaLabel="Cerrar">
	<App />
</HubModalConfigProvider>;
```

---

## Glass

Con la capa glass de `ng-hub-ui-ds` activa (un ancestro con `data-hub-glass` o `data-theme="glass"`), el diálogo toma un fondo translúcido, un destello, un desenfoque del fondo y un borde de luz, y el pie deja ver el tinte del diálogo en lugar de añadir el suyo. Sin la capa no cambia nada. La capa viene de `ng-hub-ui-ds`; `HubGlassLightProvider` de `react-hub-ui-utils` hace que el destello siga al puntero.

## Estilos

Se importa `react-hub-ui-modal/styles.css` una vez. Dónde declara sus valores por defecto decide cómo se sobrescriben:

> **Dónde se declaran los valores por defecto.** Cada default `--hub-modal-*` se
> declara en `:where(.hub-modal)` — el propio elemento del diálogo, alcanzado mediante un
> envoltorio de especificidad cero. De ahí salen dos cosas. Lo que escribas sobre ese elemento
> gana, sea cual sea el orden de las hojas, porque `:where()` no aporta especificidad y la hoja de la
> librería no puede ganarte por orden. Y cada token derivado
> de otro — el padding de la cabecera desde `--hub-modal-padding-x`, el fondo del pie desde
> `--hub-modal-bg`, los roles de acento desde `--hub-modal-accent` — se resuelve contra el valor
> que ganó **en ese elemento**, de modo que rebasar un token padre arrastra a toda su familia.
>
> Así que asigna sobre un selector que case con el diálogo: `.hub-modal`, `hub-modal-window` o la
> clase que pases como `windowClass`. Asignar en `:root`, `html` o `body` **no** funciona: el
> default de la librería está más cerca del diálogo y gana. Las excepciones son los seis tokens que
> necesitan el backdrop y el orden de apilado (`--hub-modal-zindex`, `--hub-modal-backdrop-zindex`,
> `--hub-modal-backdrop-bg`, `--hub-modal-backdrop-opacity`, `--hub-modal-backdrop-opacity-hidden`,
> `--hub-modal-backdrop-transition`): `.hub-modal__backdrop` es hermano del diálogo, no
> descendiente, así que esos siguen en `:root` y ahí se tematizan.

Referencia completa de tokens: [docs/css-variables-reference.md](https://github.com/hub-env/hub-ui/blob/main/projects/modal/docs/css-variables-reference.md)

### Variables CSS más utilizadas

| Variable                       | Default             | Descripción               |
| ------------------------------ | ------------------- | ------------------------- |
| `--hub-modal-max-width`        | `500px`             | Ancho máximo del diálogo. |
| `--hub-modal-border-radius`    | `0.5rem`            | Radio de esquinas.        |
| `--hub-modal-bg`               | surface del sistema | Color de fondo.           |
| `--hub-modal-backdrop-opacity` | `0.5`               | Opacidad del backdrop.    |
| `--hub-modal-transition`       | `0.2s ease-in-out`  | Velocidad de animación.   |

### Personalización

```scss
/* Los tokens del diálogo van en el diálogo. `hub-modal-window` y `.hub-modal` lo alcanzan. */
hub-modal-window {
	--hub-modal-max-width: 720px;
	--hub-modal-border-radius: 1rem;
}

/* Los del telón de fondo no: es hermano del diálogo, no descendiente, así que nunca ve
   un valor declarado aquí. Van en `:root` o en la clase que pases como `backdropClass`. */
:root {
	--hub-modal-backdrop-opacity: 0.7;
}
```

### Disposición de la cabecera

Lo que proyecta `headerSelector` va a parar a `.hub-modal__heading`, una caja flex que se coloca
antes del botón de cierre y ocupa el espacio que este deja libre. Cuatro variables la disponen, y
como cualquier otro token del diálogo se asignan en el diálogo: `.hub-modal`, `hub-modal-window` o
tu `windowClass`.

| Variable                          | Default                       | Descripción                                                                                                                |
| --------------------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `--hub-modal-heading-direction`   | `row`                         | Dirección de los nodos proyectados. `column` los apila.                                                                    |
| `--hub-modal-heading-align-items` | `center`                      | Su alineación en el eje transversal. Una caja en `column` suele pedir `stretch`, para que cada línea arranque en el borde. |
| `--hub-modal-heading-gap`         | `var(--hub-modal-header-gap)` | Espacio entre ellos. Sigue al gap de la cabecera mientras no le des valor.                                                 |
| `--hub-modal-header-align-items`  | `center`                      | Cómo se alinean la caja y el botón de cierre. `flex-start` fija el botón arriba.                                           |

Los valores por defecto dan una sola fila centrada, que es lo que pide un título solo o un título con
una insignia al lado. Para un título con un subtítulo debajo, apila la caja y fija arriba el botón de
cierre:

```scss
/* Hoja global: el diálogo se añade al body del documento, fuera de tu componente. */
.titled-dialog {
	--hub-modal-heading-direction: column;
	--hub-modal-heading-align-items: stretch;
	--hub-modal-heading-gap: 0.25rem;
	--hub-modal-header-align-items: flex-start;
}

.dialog-subtitle {
	margin: 0;
}
```

```tsx
<div data-modal-header>
	<h5 className="hub-modal__title">Editar cliente</h5>
	<p className="dialog-subtitle">Los cambios se guardan al pulsar Guardar.</p>
</div>
```

```typescript
modal.open(EditCustomer, { windowClass: 'titled-dialog', headerSelector: '[data-modal-header]' });
```

### Variantes semánticas

Usa `variant` para dar a un diálogo un acento semántico (una confirmación destructiva, un aviso de éxito…). Una variante recolorea todo el diálogo: un fondo tintado con el acento, bordes tintados (exterior + reglas de cabecera/pie) y un título con el color del acento. La barra de acento superior viene incluida, pero con grosor cero: ponle un valor a `--hub-modal-accent-bar-width` para encenderla.

```typescript
modal.open(ConfirmDialog, { variant: 'danger' });
```

Se compilan nueve variantes — `primary` · `secondary` · `success` · `danger` · `warning` · `info` · `neutral` · `light` · `dark` —, una por cada acento canónico del design-system, y cada una lee `--hub-sys-color-<variant>` de la aplicación host. El tipo de la opción admite además cualquier otra cadena, y la ventana aplica la clase `hub-modal--<variant>` correspondiente; darle significado a esa clase es una regla que escribes tú, y la siguiente sección es esa regla. La variante es actualizable mediante `HubModalRef.update()` / `HubActiveModal.update()`, y puede aplicarse directamente con `windowClass: 'hub-modal--<variant>'`.

Estos tokens controlan el sistema de acento. Una variante rebasa solo `--hub-modal-accent`; todos los roles de abajo se derivan de él **en el elemento del diálogo**, así que la familia entera lo sigue:

| Variable                       | Default                                                        | Descripción                                                                                                                                                                                                                                     |
| ------------------------------ | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--hub-modal-accent`           | `var(--hub-sys-color-primary, #0d6efd)`                        | Acento base. Una variante lo rebasa desde `--hub-sys-color-<v>`. Pinta el título de la variante y su barra superior (opcional), y el anillo de foco del botón de cierre.                                                                        |
| `--hub-modal-accent-emphasis`  | `oklch(from accent clamp(emphasis-min, l, emphasis-max) c h)`  | El acento dentro de la ventana de énfasis del tema, para que se lea como texto sobre la página y sobre el tinte del acento, en temas claros y oscuros. Lo usan los títulos de las variantes.                                                    |
| `--hub-modal-accent-subtle`    | `color-mix(in oklch, accent 12%, var(--hub-sys-surface-page))` | Superficie tintada con el acento. Bajo una variante pasa a ser `--hub-modal-bg`, y el pie la sigue.                                                                                                                                             |
| `--hub-modal-accent-on`        | `oklch(from accent clamp(0, (0.62 - l) * 1000, 1) 0 h)`        | Color de contraste para una superficie rellena con el acento: negro sobre un acento claro, blanco sobre uno oscuro. Expuesto, sin uso interno.                                                                                                  |
| `--hub-modal-accent-border`    | `color-mix(in oklch, accent 35%, var(--hub-sys-surface-page))` | Color de borde tintado con el acento (exterior + reglas de cabecera/pie).                                                                                                                                                                       |
| `--hub-modal-accent-bar-width` | `0`                                                            | Grosor de la barra de acento superior. Sale a `0`, así que la barra está apagada hasta que el host la fije. Se asigna en el diálogo: `.hub-modal` para todos, o un `windowClass` para algunos. En `:root` no, porque pierde frente al elemento. |
| `--hub-modal-title-color`      | `var(--hub-modal-color)`                                       | Color del título; una variante lo reapunta a `--hub-modal-accent-emphasis`. Se lee en un encabezado con clase `modal-title` o `hub-modal__title` — la biblioteca viste las dos, porque el encabezado lo escribes tú.                            |

#### Un acento propio, en una sola regla

El conjunto de variantes es abierto. Un acento `brand` que la aplicación host haya añadido a su design-system — cualquiera fuera de los nueve — no exige recompilar esta librería ni bifurcarla: dale su acento a la clase y apunta los tokens de superficie del diálogo a los roles derivados.

```scss
.hub-modal--brand {
	--hub-modal-accent: var(--hub-sys-color-brand);
	--hub-modal-bg: var(--hub-modal-accent-subtle);
	--hub-modal-border-color: var(--hub-modal-accent-border);
	--hub-modal-title-color: var(--hub-modal-accent-emphasis);
}
```

```typescript
modal.open(ConfirmDialog, { variant: 'brand' });
// o, sin la opción: { windowClass: 'hub-modal--brand' }
```

`--hub-modal-accent-subtle` y `--hub-modal-accent-border` se declaran en el diálogo, así que se vuelven a mezclar a partir del acento que gane ahí — la primera línea de arriba es lo que las mueve. Es exactamente lo que hacen las nueve variantes compiladas: no hay un camino privado que ellas usen y tú no.

Lo único que ellas tienen y esta regla no es la regla de la barra superior, que la dibuja un selector en lugar de llevarla un token (y sigue invisible hasta que se fija `--hub-modal-accent-bar-width`). Añádela si quieres que tu acento también la tenga:

```scss
.hub-modal--brand .hub-modal__content {
	border-top: var(--hub-modal-accent-bar-width) solid var(--hub-modal-accent);
}
```

### Mixin de tema Sass

Para una tematización completa en una sola llamada, usa el mixin `hub-modal-theme()`. Cada parámetro es opcional y por defecto vale `null`, por lo que solo se emiten los que pases como overrides `--hub-modal-*`; el resto mantiene sus valores por defecto. Aplícalo a la clase que pases como `windowClass` (o a `.hub-modal` para tematizar todos los diálogos).

```scss
@use 'react-hub-ui-modal/styles/mixins/modal-theme' as *;

.branded-dialog {
	@include hub-modal-theme(
		$accent: var(--hub-sys-color-success),
		$bg: #f6fff9,
		$border-color: #b7e4c7,
		$border-radius: 0.75rem,
		$box-shadow: 0 1.5rem 4rem rgba(0, 0, 0, 0.2)
	);
}

// modal.open(MyDialog, { windowClass: 'branded-dialog' });
```

Cubre acento, superficies, color, título, bordes/radio/sombra, padding y gaps de cabecera/cuerpo/pie y el backdrop — basado en tokens, sin dependencia de Bootstrap.

`$accent` arrastra ahora a toda la familia del acento: el mixin lo emite en el elemento del diálogo, que es donde `--hub-modal-accent-subtle` / `-emphasis` / `-on` / `-border` se vuelven a mezclar a partir de él. Pásalos únicamente para romper la derivación a propósito: un tinte que no sea un porcentaje del acento. Lo que el acento pinta lo sigue decidiendo la variante: la superficie tintada, el título con el acento y la barra superior opcional salen de una clase `hub-modal--<variant>` o de una regla propia, como arriba.

### Integración con Bootstrap (opcional)

```scss
hub-modal-window {
	--hub-modal-bg: var(--bs-body-bg);
	--hub-modal-color: var(--bs-body-color);
	--hub-modal-border-color: var(--bs-border-color);
}
```

### Referencia de clases BEM

| Clase                            | Elemento                         |
| -------------------------------- | -------------------------------- |
| `.hub-modal`                     | Host de la ventana modal         |
| `.hub-modal__backdrop`           | Capa de backdrop                 |
| `.hub-modal__dialog`             | Contenedor del diálogo           |
| `.hub-modal__content`            | Envoltorio del contenido         |
| `.hub-modal__header`             | Región de cabecera               |
| `.hub-modal__heading`            | Contenido proyectado en cabecera |
| `.hub-modal__body`               | Región de cuerpo                 |
| `.hub-modal__footer`             | Región de pie                    |
| `.hub-modal__close`              | Botón de cierre de la librería   |
| `.hub-modal--placement-{valor}`  | Modificador de placement         |
| `.hub-modal__dialog--centered`   | Centrado vertical                |
| `.hub-modal__dialog--scrollable` | Cuerpo desplazable               |
| `.hub-modal__dialog--fullscreen` | Modificador de pantalla completa |

---

## Renderizado en servidor

Nada toca `document` mientras un componente se pinta. `open()` sí, así que se llama en el navegador: desde un manejador de eventos o un efecto.

---

## Contribuciones

El repositorio tiene todos los paquetes de Hub UI:

```bash
git clone https://github.com/hub-env/hub-ui.git
cd hub-ui
npm install
npm run build modal
npm test modal
```

Los commits siguen [Conventional Commits](https://www.conventionalcommits.org/):

```
feat(modal): add new placement option
fix(modal): correct backdrop z-index
docs(modal): update CSS variable table
```

---

## Soporte comercial

Estas bibliotecas las mantiene [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), arquitecto frontend freelance que trabaja con equipos que crean y mantienen aplicaciones web.

Si tu equipo depende de Hub UI y necesita más de lo que resuelve una incidencia, me dedico a eso: auditorías de arquitectura, sistemas de diseño, migraciones y acompañamiento de equipos. Los proyectos que además piden diseño y un equipo completo los llevo con [Frog Hub](https://froghub.es), mi estudio de desarrollo.

Puedes ver [los servicios](https://www.carlosmorcillo.com/es/services/) o [contarme tu proyecto](https://www.carlosmorcillo.com/es/contact/).

## Soporte y Licencia

Si la biblioteca te ahorra tiempo, puedes apoyar su desarrollo:

☕ [Invítame a un café](https://www.buymeacoffee.com/carlosmorcillo)

**Licencia MIT** — © [Carlos Morcillo Fernández](https://www.carlosmorcillo.com)
