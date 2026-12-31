# react-hub-ui-portal

**Español** | [English](./README.md)

Una librería de portales para React que renderiza componentes u otro contenido en cualquier contenedor del DOM. Forma parte de Hub UI. Es headless y estructural: gestiona el renderizado, el foco, la pila de portales y el ciclo de vida, y deja la geometría y el aspecto a tus componentes y a tu CSS.

## Documentación y ejemplos en vivo

Este paquete forma parte de [Hub UI](https://hubui.dev/en/?framework=react).

- Documentación: https://hubui.dev/en/portal/overview/?framework=react
- Ejemplos en vivo: https://hubui.dev/en/portal/examples/?framework=react
- Hub UI: https://hubui.dev/en/?framework=react
- Hub UI en GitHub (incidencias, roadmap y cómo contribuir): https://github.com/hub-env/hub-ui

## 🧩 Familia de librerías `react-hub-ui`

Esta librería forma parte de los paquetes de Hub UI para React:

- [**react-hub-ui-action-sheet**](https://www.npmjs.com/package/react-hub-ui-action-sheet)
- [**react-hub-ui-avatar**](https://www.npmjs.com/package/react-hub-ui-avatar)
- [**react-hub-ui-badges**](https://www.npmjs.com/package/react-hub-ui-badges)
- [**react-hub-ui-board**](https://www.npmjs.com/package/react-hub-ui-board)
- [**react-hub-ui-breadcrumbs**](https://www.npmjs.com/package/react-hub-ui-breadcrumbs)
- [**react-hub-ui-buttons**](https://www.npmjs.com/package/react-hub-ui-buttons)
- [**react-hub-ui-calendar**](https://www.npmjs.com/package/react-hub-ui-calendar)
- [**ng-hub-ui-ds**](https://www.npmjs.com/package/ng-hub-ui-ds)
- [**react-hub-ui-forms**](https://www.npmjs.com/package/react-hub-ui-forms)
- [**react-hub-ui-history**](https://www.npmjs.com/package/react-hub-ui-history)
- [**react-hub-ui-milestones**](https://www.npmjs.com/package/react-hub-ui-milestones)
- [**react-hub-ui-modal**](https://www.npmjs.com/package/react-hub-ui-modal)
- [**react-hub-ui-nav**](https://www.npmjs.com/package/react-hub-ui-nav)
- [**react-hub-ui-paginable**](https://www.npmjs.com/package/react-hub-ui-paginable)
- [**react-hub-ui-panels**](https://www.npmjs.com/package/react-hub-ui-panels)
- [**react-hub-ui-portal**](https://www.npmjs.com/package/react-hub-ui-portal) ← Estás aquí
- [**react-hub-ui-skeleton**](https://www.npmjs.com/package/react-hub-ui-skeleton)
- [**react-hub-ui-sortable**](https://www.npmjs.com/package/react-hub-ui-sortable)
- [**react-hub-ui-spreadsheet**](https://www.npmjs.com/package/react-hub-ui-spreadsheet)
- [**react-hub-ui-stepper**](https://www.npmjs.com/package/react-hub-ui-stepper)
- [**react-hub-ui-utils**](https://www.npmjs.com/package/react-hub-ui-utils)

## 📋 Tabla de contenidos

- [🚀 Inicio rápido](#-inicio-rápido)
- [✨ Inspiración](#-inspiración)
- [📦 Descripción general](#-descripción-general)
- [🎯 Características principales](#-características-principales)
- [🚀 Instalación](#-instalación)
- [⚙️ Uso básico](#️-uso-básico)
- [📂 Gestión de contenedores](#-gestión-de-contenedores)
- [🪟 Estrategias de apertura de portales](#-estrategias-de-apertura-de-portales)
- [🔗 Trabajar con datos del componente](#-trabajar-con-datos-del-componente)
- [⚙️ Opciones de configuración](#️-opciones-de-configuración)
- [🪄 Referencia del portal](#-referencia-del-portal)
- [🌐 Configuración global](#-configuración-global)
- [🧱 Gestión de la pila de portales](#-gestión-de-la-pila-de-portales)
- [🪄 Referencia de la API](#-referencia-de-la-api)
- [🧩 Estilos](#-estilos)
- [♿ Accesibilidad](#-accesibilidad)
- [🖥️ Renderizado en servidor](#️-renderizado-en-servidor)
- [📊 Registro de cambios](#-registro-de-cambios)
- [🤝 Contribución](#-contribución)
- [☕ Apoyar el proyecto](#-apoyar-el-proyecto)
- [📄 Licencia](#-licencia)

---

## 🚀 Inicio rápido

Un portal en pantalla en pocos minutos.

### 1. Instalación

```bash
npm install react-hub-ui-portal react-hub-ui-utils
```

### 2. Usa el hook

```tsx
import { useHubPortal } from 'react-hub-ui-portal';
import 'react-hub-ui-portal/styles.css';

export function App() {
	const portal = useHubPortal();

	return (
		<>
			<button onClick={() => portal.open(MyContent, { container: '#portalHost' })}>Abrir portal</button>
			<div id="portalHost" />
		</>
	);
}
```

### 3. Cerrar desde el contenido

```tsx
import type { HubPortalContext } from 'react-hub-ui-portal';

export function MyContent({ close }: HubPortalContext) {
	return (
		<>
			<div className="portal-body">¡Hola desde un portal!</div>
			<button onClick={() => close('done')}>Cerrar</button>
		</>
	);
}
```

El contenido del portal puede cerrarse o descartarse, y quien lo abrió recibe el resultado.

---

## ✨ Inspiración

La API sigue la del servicio de modales de `ng-bootstrap`, convertida en un portal que no está atado a un diálogo. Conserva el flujo `open()` / `dismiss()` / `result` y permite renderizar contenido en cualquier contenedor: paneles apilados, capas en línea, cajones laterales o pasos de un asistente.

## 📦 Descripción general

`react-hub-ui-portal` crea ventanas de portal que renderizan un componente, cualquier nodo de React o una cadena. Pueden vivir en cualquier contenedor del DOM, no solo sobre la página.

La librería gestiona el renderizado, el foco, la pila de portales y las promesas y suscripciones del ciclo de vida. El aspecto es tuyo.

## 🎯 Características principales

- Renderizado de componentes, nodos y cadenas
- Cualquier contenedor, por selector CSS o `HTMLElement`
- Transiciones de apertura y cierre
- Atributos ARIA
- Gestión del foco
- Huecos de cabecera y pie elegidos por selector
- Disparadores de descarte y cierre elegidos por selector
- `result`, `closed`, `dismissed`, `shown` y `hidden`
- Una pila para portales en capas o exclusivos

## 🚀 Instalación

```bash
npm install react-hub-ui-portal react-hub-ui-utils
```

> **Dependencias:** `react` y `react-dom` 18 o posterior, y `react-hub-ui-utils` 19 o posterior.

Importa la hoja de estilos una vez. Solo tiene las reglas que necesita `scrollable`.

```ts
import 'react-hub-ui-portal/styles.css';
```

## ⚙️ Uso básico

`useHubPortal()` da el servicio de portales. Fuera de los componentes, `createHubPortal()` hace lo mismo.

### Contenido como componente

Un componente recibe `activePortal`, `close` y `dismiss` como props.

```tsx
import { useHubActivePortal, type HubPortalContext } from 'react-hub-ui-portal';

export function PortalContent({ close, dismiss }: HubPortalContext) {
	return (
		<>
			<div className="portal-header">
				<h4>Título del portal</h4>
				<button type="button" data-dismiss="portal">
					Cerrar
				</button>
			</div>
			<div className="portal-body">Tu contenido aquí</div>
			<div className="portal-footer">
				<button onClick={() => close('Closed')}>Aceptar</button>
				<button onClick={() => dismiss('Dismissed')}>Cancelar</button>
			</div>
		</>
	);
}

// Cualquier componente dentro del portal puede acceder a él.
function SaveButton() {
	const activePortal = useHubActivePortal();
	return <button onClick={() => activePortal?.close('saved')}>Guardar</button>;
}
```

### Funciones, nodos y cadenas

Una función recibe el mismo objeto como argumento.

```tsx
portal.open(({ close }) => (
	<>
		<div className="portal-body">Contenido en línea</div>
		<button onClick={() => close()}>Cerrar</button>
	</>
));

// También vale un nodo de React o una cadena.
portal.open(<p className="portal-body">Un párrafo</p>);
portal.open('Texto simple');
```

### Leer tus contextos

Los portales los pinta el `HubOutletProvider` más cercano de `react-hub-ui-utils`. Ponlo dentro de tus proveedores para que el contenido pueda leerlos. Sin él, los portales se abren en un árbol aparte.

```tsx
import { HubOutletProvider } from 'react-hub-ui-utils';

root.render(
	<ThemeProvider>
		<HubOutletProvider>
			<App />
		</HubOutletProvider>
	</ThemeProvider>
);
```

> **Nota:** el contenedor por defecto es `body`. Indicar uno permite decidir dónde va la ventana. La ventana está en la página cuando `open()` termina; React pinta su contenido justo después.

## 📂 Gestión de contenedores

La opción `container` decide en qué parte del DOM se renderiza el portal.

### Indicar un contenedor

```tsx
// Con un selector CSS
portal.open(Content, { container: '#myContainer' });

// Con toggle
portal.toggle(Content, { container: '#portalHost' });

// Con un elemento
portal.open(Content, { container: hostRef.current! });
```

### Buenas prácticas

1. **Indica el contenedor.** `body` funciona por defecto, pero uno explícito se sigue mejor.
2. **Tenlo preparado.** Debe existir antes de abrir el portal.

```tsx
<div id="portalContainer" className="portal-host" />
```

3. **Dale estilo** según tu maquetación.

```css
.portal-host {
	position: relative;
	min-height: 100px;
}
```

## 🪟 Estrategias de apertura de portales

Hay dos formas de abrir un portal.

### `open()`: apilados

El portal nuevo se pone encima y los abiertos siguen ahí. Sirve cuando hace falta consultar los anteriores o cuando un flujo debe conservar su contexto.

```tsx
portal.open(First);
portal.open(Second);
portal.open(Third);
```

### `toggle()`: de uno en uno

Descarta los portales abiertos y muestra el nuevo cuando han desaparecido. Si alguno se niega con `beforeDismiss`, el nuevo no se muestra.

```tsx
portal.toggle(First);
portal.toggle(Second);
portal.toggle(Third);
```

Si el `beforeDismiss` de un portal abierto se niega, ese portal se queda y `toggle()` no muestra el nuevo: su `result` se rechaza.

### Cuál usar

- Usa `open()` cuando deban verse varios portales a la vez
- Usa `toggle()` para cambiar un contenido por otro
- Varios portales apilados pueden costar de seguir

## 🔗 Trabajar con datos del componente

Los datos se pasan como props:

```tsx
portal.open((context) => <UserDetails {...context} name="John Doe" />);
```

Para llamar a algo de un contenido ya abierto, dale un asidero con `useImperativeHandle`. `componentInstance` guarda lo que el componente entrega a su `ref`. Existe cuando React ha pintado el contenido, así que no está disponible en la línea siguiente a `open()`.

```tsx
import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { useHubPortal, type HubPortalContext, type HubPortalRef } from 'react-hub-ui-portal';

interface UserHandle {
	updateUser(role: string): void;
}

const UserDetails = forwardRef<UserHandle, HubPortalContext>(function UserDetails(_, ref) {
	const [role, setRole] = useState('User');
	useImperativeHandle(ref, () => ({ updateUser: setRole }), []);

	return <div className="portal-body">{role}</div>;
});

export function Parent() {
	const portal = useHubPortal();
	const opened = useRef<HubPortalRef<UserHandle> | null>(null);

	return (
		<>
			<button onClick={() => (opened.current = portal.open(UserDetails))}>Ver datos</button>
			<button onClick={() => opened.current?.componentInstance?.updateUser('Admin')}>Ascender</button>
		</>
	);
}
```

### Tipos

El primer parámetro de tipo es el asidero del contenido y el segundo el valor con el que se cierra el portal.

```tsx
const opened = portal.open<UserHandle, 'saved' | 'discarded'>(UserDetails);

opened.result.then((outcome) => {
	// 'saved' | 'discarded'
});
```

Los dos son `any` por defecto.

## ⚙️ Opciones de configuración

Opciones de `open()` y `toggle()` (`HubPortalOptions`):

```tsx
portal.open(Content, {
	animation: true,
	container: 'body',
	keyboard: true,
	scrollable: true,
	windowClass: 'custom-portal',
	portalDialogClass: 'custom-dialog',
	portalContentClass: 'custom-content',
	headerSelector: '.portal-header',
	footerSelector: '.portal-footer',
	dismissSelector: '[data-dismiss="portal"]',
	closeSelector: '[data-close="portal"]',
	beforeDismiss: () => true,
	ariaLabelledBy: 'title-id',
	ariaDescribedBy: 'desc-id'
});
```

## 🪄 Referencia del portal

`open()` y `toggle()` devuelven un `HubPortalRef`. Cada suscripción devuelve un objeto con `unsubscribe()`.

```tsx
const opened = portal.open(Content);

opened.close('result');
opened.dismiss('reason');
opened.update({ ariaLabelledBy: 'new-title-id', portalContentClass: 'updated-content' });

opened.result.then(
	(result) => console.log('Closed with:', result),
	(reason) => console.log('Dismissed with:', reason)
);

const subscription = opened.closed.subscribe((result) => console.log(result));
opened.dismissed.subscribe((reason) => console.log(reason));
opened.hidden.subscribe(() => console.log('hidden'));
opened.shown.subscribe(() => console.log('shown'));
subscription.unsubscribe();
```

## 🌐 Configuración global

`HubPortalConfigProvider` fija los valores por defecto de los portales abiertos bajo él. `useHubPortalConfig()` da el objeto que se aplica donde estés; sin proveedor es el de la aplicación.

```tsx
import { HubPortalConfigProvider } from 'react-hub-ui-portal';

<HubPortalConfigProvider keyboard={false} scrollable>
	<App />
</HubPortalConfigProvider>;
```

## 🧱 Gestión de la pila de portales

Métodos para manejar varios portales:

```tsx
if (portal.hasOpenPortals()) {
	portal.dismissAll('reason');
}

portal.toggle(NewContent);

const subscription = portal.activeInstances.subscribe((portals) => console.log(portals.length));
```

## 🪄 Referencia de la API

### `useHubPortal()` y `createHubPortal()`

| Miembro           | Firma                                                                  | Descripción                                                |
| ----------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------- |
| `open`            | `<C, R>(content: HubPortalContent<C>, options?) => HubPortalRef<C, R>` | Abre un portal con un componente, un nodo o una cadena.    |
| `toggle`          | `<C, R>(content: HubPortalContent<C>, options?) => HubPortalRef<C, R>` | Sustituye los portales abiertos por este.                  |
| `activeInstances` | `HubStream<HubPortalRef[]>`                                            | Da los portales abiertos cada vez que uno se abre o se va. |
| `dismissAll`      | `(reason?: any) => void`                                               | Descarta todos los portales con este motivo.               |
| `hasOpenPortals`  | `() => boolean`                                                        | Si hay algún portal abierto.                               |

### `HubActivePortal`

La prop `activePortal` del contenido, que también da `useHubActivePortal()`.

| Miembro   | Firma                                          | Descripción                                         |
| --------- | ---------------------------------------------- | --------------------------------------------------- |
| `update`  | `(options: HubPortalUpdatableOptions) => void` | Actualiza opciones del portal abierto.              |
| `close`   | `(result?: any) => void`                       | Cierra el portal y resuelve `HubPortalRef.result`.  |
| `dismiss` | `(reason?: any) => void`                       | Descarta el portal y rechaza `HubPortalRef.result`. |

### `HubPortalRef<C = any, R = any>`

`C` es lo que el contenido entrega a su `ref` y `R` el valor con el que se cierra el portal.

| Miembro             | Tipo                                           | Descripción                                            |
| ------------------- | ---------------------------------------------- | ------------------------------------------------------ |
| `result`            | `Promise<R>`                                   | Se resuelve al cerrar y se rechaza al descartar.       |
| `componentInstance` | `C \| void`                                    | El `ref` del componente de contenido, una vez pintado. |
| `closed`            | `HubStream<R>`                                 | Da el valor pasado a `close()`.                        |
| `dismissed`         | `HubStream<any>`                               | Da el motivo pasado a `dismiss()`.                     |
| `shown`             | `HubStream<void>`                              | La ventana ha terminado de aparecer.                   |
| `hidden`            | `HubStream<void>`                              | La ventana ha terminado de cerrarse y ha salido.       |
| `close`             | `(result?: R) => void`                         | Cierra el portal con un resultado opcional.            |
| `dismiss`           | `(reason?: any) => void`                       | Descarta el portal con un motivo opcional.             |
| `update`            | `(options: HubPortalUpdatableOptions) => void` | Actualiza opciones del portal abierto.                 |

### Interfaces y tipos

- **`HubPortalOptions`**: opciones de `open()` y `toggle()` (consulta [Opciones de configuración](#️-opciones-de-configuración)).
- **`HubPortalUpdatableOptions`**: lo que se puede cambiar en un portal abierto: `ariaLabelledBy`, `ariaDescribedBy`, `windowClass`, `portalDialogClass`, `portalContentClass`.
- **`HubPortalContent`** y **`HubPortalContext`**: lo que puede mostrar un portal y lo que recibe ese contenido.

### Otras exportaciones

- **`useHubPortalConfig`**, **`createHubPortalConfig`** y **`HubPortalConfigProvider`**: opciones por defecto, guardadas en un `HubPortalConfig`.
- **`useHubPortalStack`** y **`createHubPortalStack`**: la pila de bajo nivel (`HubPortalStack`) que usa `HubPortal`. No añade los valores por defecto.
- **`PortalDismissReasons`**: motivos integrados. La librería da `ESC` cuando `Escape` descarta una ventana. `BACKDROP_CLICK` está para quien dibuje su propio fondo, porque esta librería no dibuja ninguno.

## 🧩 Estilos

`react-hub-ui-portal` es headless: no trae un diseño con tema ni variables CSS. Las únicas reglas incluidas son las que necesita `scrollable`, que fijan la caja de contenido y dejan que el cuerpo se desplace dentro. El aspecto se controla con tus componentes de contenido y con estas tres opciones:

```tsx
portal.open(Content, {
	windowClass: 'app-portal',
	portalDialogClass: 'app-portal__dialog',
	portalContentClass: 'app-portal__content'
});
```

```css
.app-portal__dialog {
	max-width: 480px;
	margin: 2rem auto;
}

.app-portal__content {
	background: #fff;
	border-radius: 0.5rem;
	box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
}
```

Mientras haya un portal abierto, la librería marca el `<body>` con `hub-portal-open`, para que puedas bloquear la página de detrás. De momento también escribe `portal-open`, sin prefijo.

```css
body.hub-portal-open {
	overflow: hidden;
}
```

## ♿ Accesibilidad

- Atributos ARIA (`ariaLabelledBy`, `ariaDescribedBy`)
- `Escape` descarta el portal (opción `keyboard`)
- El foco entra en la ventana, se queda dentro y vuelve al cerrar
- Lo que queda fuera de la ventana se oculta a los lectores de pantalla

## 🖥️ Renderizado en servidor

**No comprobado.** Un portal solo existe tras un gesto. `open()` usa `document`, así que no lo llames mientras se renderiza en el servidor.

## 📊 Registro de cambios

Los cambios se escriben en [CHANGELOG.md](./CHANGELOG.md), siguiendo [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Los cambios que rompen se explican en [BREAKING_CHANGES.md](./BREAKING_CHANGES.md).

## 🤝 Contribución

El repositorio reúne todos los paquetes de Hub UI.

```bash
git clone https://github.com/hub-env/hub-ui.git
cd hub-ui
npm install
```

Sigue [Conventional Commits](https://www.conventionalcommits.org/), añade pruebas para el comportamiento nuevo y actualiza la documentación. Al abrir una incidencia, indica la versión de React y el navegador.

## ☕ Apoyar el proyecto

Si este proyecto te sirve, puedes invitarme a un café:

[!["Buy Me A Coffee"](https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png)](https://www.buymeacoffee.com/carlosmorcillo)

## 💼 Soporte comercial

Mantengo estas librerías yo mismo: soy [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), arquitecto frontend autónomo. Si tu equipo necesita más de lo que se resuelve en un hilo de incidencias, a eso me dedico: auditorías de arquitectura, sistemas de diseño, migraciones y mentoría. Cuando el proyecto pide además diseño y un equipo completo, lo llevo por [Frog Hub](https://froghub.es), mi estudio de desarrollo.

Aquí están [los servicios](https://www.carlosmorcillo.com/servicios/) y aquí puedes [contarme tu proyecto](https://www.carlosmorcillo.com/contacto/).

## 📄 Licencia

Este proyecto tiene licencia MIT. Consulta [LICENSE](LICENSE).

---

Hecho con ❤️ por [Carlos Morcillo Fernández](https://www.carlosmorcillo.com)
