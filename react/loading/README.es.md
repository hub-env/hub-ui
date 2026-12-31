# react-hub-ui-loading

**Español** | [English](./README.md)

[![NPM Version](https://img.shields.io/npm/v/react-hub-ui-loading.svg)](https://www.npmjs.com/package/react-hub-ui-loading)
[![React](https://img.shields.io/badge/React-18%2B-blue.svg)](https://react.dev)
[![License](https://img.shields.io/npm/l/react-hub-ui-loading.svg)](LICENSE)

Indicadores de carga para React: en el flujo, sobre un contenedor o a pantalla completa, y una barra de progreso para los cambios de página.

## Documentación y ejemplos en vivo

Este paquete forma parte de [Hub UI](https://hubui.dev/es/?framework=react), una colección de bibliotecas de componentes para React.

- Documentación: https://hubui.dev/es/loading/overview/?framework=react
- Ejemplos en vivo: https://hubui.dev/es/loading/examples/?framework=react
- Hub UI: https://hubui.dev/es/?framework=react
- Hub UI en GitHub (incidencias, hoja de ruta y contribución): https://github.com/hub-env/hub-ui

## Familia de librerías `react-hub-ui`

Esta librería forma parte del ecosistema **Hub UI**:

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
- [react-hub-ui-icons](https://www.npmjs.com/package/react-hub-ui-icons)
- [react-hub-ui-loading](https://www.npmjs.com/package/react-hub-ui-loading) ← Estás aquí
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
- [Inicio rápido](#inicio-rápido)
- [Modos](#modos)
- [Variantes](#variantes)
- [Imagen y marca](#imagen-y-marca)
- [API programática](#api-programática)
- [Barra de progreso de página](#barra-de-progreso-de-página)
- [Referencia de la API](#referencia-de-la-api)
- [Estilos / Variables CSS](#-estilos--variables-css)
- [Accesibilidad](#-accesibilidad)
- [Renderizado en servidor](#renderizado-en-servidor)
- [Dependencias entre pares](#dependencias-entre-pares)

## Descripción

`react-hub-ui-loading` es un bloque con un indicador de actividad, una imagen o logotipo opcional y un mensaje opcional. Se pinta en el flujo, sobre su contenedor o sobre la ventana.

### Cuándo usar cada biblioteca

| Paquete                                                                        | Cuándo                                                                       |
| ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| **`react-hub-ui-loading`**                                                     | No se sabe cuánto falta y la forma del resultado todavía no importa.         |
| [`react-hub-ui-skeleton`](https://www.npmjs.com/package/react-hub-ui-skeleton) | Se conoce la forma de lo que viene y la maquetación debe guardar su sitio.   |
| [`react-hub-ui-metrics`](https://www.npmjs.com/package/react-hub-ui-metrics)   | Se conoce la cifra: una barra, un medidor o un anillo que informan un valor. |

## Características

- Tres modos: `inline`, `overlay` y `fullscreen`.
- Cinco variantes dibujadas solo con CSS.
- Una imagen de marca en lugar del indicador.
- Un hook para el trabajo que no es de ningún componente, con contador de referencias.
- Una barra de progreso para los cambios de página, movida por tu router y tus peticiones.
- Valores por defecto para toda la aplicación con proveedores.
- Variables CSS y mixins de Sass.

## Inicio rápido

### 1. Instalar

```bash
npm install react-hub-ui-loading react-hub-ui-utils
npm install ng-hub-ui-ds # optional
```

### 2. Pintarlo

```tsx
import { HubLoading } from 'react-hub-ui-loading';
import 'react-hub-ui-loading/styles.css';

export function Report() {
	return <HubLoading message="Loading the report…" />;
}
```

## Modos

### `inline` (por defecto)

Ocupa su sitio en el flujo, como cualquier bloque.

```tsx
<HubLoading variant="dots" message="Loading orders…" />
```

### `overlay`

Cubre el antecesor posicionado más cercano, que necesita `position: relative`.

```tsx
<div style={{ position: 'relative' }}>
	<OrdersTable />
	{busy && <HubLoading mode="overlay" />}
</div>
```

### `fullscreen`

Fijo a la ventana. Se pinta en `<body>` (`appendTo`) para que ningún antecesor con una transformación o un contexto de apilamiento lo recorte. Al moverlo se monta de nuevo y su contenido empieza de cero.

```tsx
<HubLoading mode="fullscreen" message="Signing you in…" />;

{
	/* Stays where you write it */
}
<HubLoading mode="fullscreen" appendTo={null} />;
```

### Backdrop

`overlay` y `fullscreen` pintan un velo translúcido. `inline` nunca.

```tsx
<HubLoading mode="overlay" backdrop={false} />
```

## Variantes

`spinner` (por defecto), `dots`, `bars`, `pulse` y `ring`. Con `prefers-reduced-motion` se desvanecen en lugar de moverse.

```tsx
<HubLoading variant="bars" />
```

## Imagen y marca

`image` sustituye el indicador por una URL o un data URI; `imageAnimation` es `none`, `spin` o `pulse`.

```tsx
<HubLoading image="/assets/logo.svg" imageAnimation="pulse" />
```

## API programática

`useHubLoading()` sirve para el trabajo que no es de ningún componente. Pone un indicador a pantalla completa en `document.body` la primera vez que hace falta. `createHubLoading()` da lo mismo fuera de los componentes, sobre el mismo contador.

```tsx
import { useHubLoading } from 'react-hub-ui-loading';

export function ExportButton() {
	const loading = useHubLoading();

	const run = async () => {
		loading.show({ message: 'Building the report…' });
		try {
			await buildReport();
		} finally {
			loading.hide();
		}
	};

	return <button onClick={run}>Export</button>;
}
```

### Contador de referencias

```ts
loading.show(); // counter 1: the overlay appears
loading.show(); // counter 2: the same overlay
loading.hide(); // counter 1: it stays
loading.hide(); // counter 0: it goes
```

Dos tareas pueden llamar a `show()` y `hide()` sin que la primera en terminar le quite la capa a la otra. `hideAll()` pone el contador a cero, para un gestor global de errores. El contador no baja de cero.

### Actualizar una capa abierta

```ts
loading.show({ variant: 'ring', message: 'Connecting…' });
loading.update({ message: 'Downloading…' });
loading.update({ message: 'Almost there…' });
loading.hide();
```

Las opciones se acumulan. Una clave ausente (o `undefined`) conserva el valor y `null` lo borra. Se olvidan cuando el contador llega a cero. `isLoading` es un booleano y el componente que lo lee se vuelve a pintar cuando cambia.

### Valores por defecto con `HubLoadingProvider`

Llega a los componentes y al hook. Una prop o una opción de la llamada sigue ganando.

```tsx
import { HubLoadingProvider } from 'react-hub-ui-loading';

<HubLoadingProvider variant="ring" color="brand" ariaLabel="Loading, please wait">
	<App />
</HubLoadingProvider>;
```

## Barra de progreso de página

`HubLoadingBar` es la franja fina bajo la barra de navegación que dice que la página está en camino.

### Las tres decisiones que la hacen creíble

- **Cuenta quién la pide.** Termina cuando acaba el último.
- **Espera antes de pintarse.** El trabajo que acaba dentro de `delay` (100 ms) no la enseña.
- **Su avance no llega al final.** Se detiene en `max` (99). Solo `complete()` enseña el 100%.

### Colocación

```tsx
{
	/* On the bottom edge of a navbar, which has to be positioned */
}
<nav style={{ position: 'relative' }}>
	<HubLoadingBar mode="overlay" placement="bottom" />
</nav>;

{
	/* Under a fixed navbar */
}
<HubLoadingBar mode="fixed" style={{ '--hub-loading-bar-offset': '56px' } as React.CSSProperties} />;

{
	/* In the flow, with its own row */
}
<HubLoadingBar />;
```

### Conectarla a la página

La biblioteca no depende de ningún router ni cliente HTTP. Se le dice cuándo hay una navegación en curso y se envuelve la función que hace las peticiones.

```tsx
import { useCallback } from 'react';
import { useNavigation } from 'react-router';
import {
	HubLoadingBar,
	HubLoadingBarProvider,
	HubLoadingBarRouterProvider,
	hubLoadingBarInterceptor,
	withoutHubLoadingBar
} from 'react-hub-ui-loading';

/* One reference per request, released on success, error and abort. */
export const api = hubLoadingBarInterceptor(fetch);

export function Shell() {
	const navigation = useNavigation();

	return (
		<HubLoadingBarProvider color="primary" delay={120}>
			{/* One reference per navigation */}
			<HubLoadingBarRouterProvider navigating={navigation.state !== 'idle'}>
				<HubLoadingBar mode="fixed" />
				<Pages />
			</HubLoadingBarRouterProvider>
		</HubLoadingBarProvider>
	);
}

/* A request nobody asked for stays out of the count */
api('/api/heartbeat', withoutHubLoadingBar());
```

Para routers que avisan con eventos:

```tsx
const subscribe = useCallback((started: () => void, settled: () => void) => {
	const stop = [router.on('start', started), router.on('end', settled)];
	return () => stop.forEach((off) => off());
}, []);

<HubLoadingBarRouterProvider subscribe={subscribe}>…</HubLoadingBarRouterProvider>;
```

### Gobernarla a mano

```tsx
const bar = useHubLoadingBar();

const importFile = async () => {
	bar.start();
	try {
		await upload();
	} finally {
		bar.complete(); // every start() needs exactly one complete()
	}
};
```

Cuando el porcentaje es real, se pasa:

```tsx
<HubLoadingBar progress={uploaded} color="success" />;

{
	/* null hides it; without the prop it follows the service again */
}
<HubLoadingBar progress={null} />;

{
	/* Sweep when there is no percentage to show */
}
<HubLoadingBar indeterminate progress={100} />;
```

## Referencia de la API

### `HubLoading`

| Prop             | Tipo                                                 | Por defecto | Descripción                                                                                                                                                                                                                                                            |
| ---------------- | ---------------------------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mode`           | `'inline' \| 'overlay' \| 'fullscreen'`              | `'inline'`  | Dónde se pinta el bloque. `overlay` se posiciona en absoluto sobre el contenedor (que necesita `position: relative`); `fullscreen` queda fijado al viewport.                                                                                                           |
| `variant`        | `'spinner' \| 'dots' \| 'bars' \| 'pulse' \| 'ring'` | `'spinner'` | Qué indicador CSS dibujar. Se ignora cuando `image` está definido.                                                                                                                                                                                                     |
| `image`          | `string \| null`                                     | `null`      | URL o data URI que se renderiza en lugar del indicador integrado.                                                                                                                                                                                                      |
| `imageAnimation` | `'none' \| 'spin' \| 'pulse'`                        | `'none'`    | Animación aplicada a `image`.                                                                                                                                                                                                                                          |
| `message`        | `string \| null`                                     | `null`      | Texto renderizado bajo el indicador.                                                                                                                                                                                                                                   |
| `size`           | `'sm' \| 'md' \| 'lg'`                               | `'md'`      | Escala del indicador; mapea sobre `--hub-loading-size`, que siempre lo sobrescribe.                                                                                                                                                                                    |
| `color`          | `string \| null`                                     | `null`      | Color de acento: nombre semántico, hex, `rgb()`, `oklch()` o `var(...)`. Se resuelve con `resolveHubAccent()`.                                                                                                                                                         |
| `backdrop`       | `boolean`                                            | `true`      | Capa translúcida detrás del indicador. Solo aplica a `overlay` y `fullscreen`.                                                                                                                                                                                         |
| `ariaLabel`      | `string`                                             | `'Loading'` | Nombre accesible de la región de estado.                                                                                                                                                                                                                               |
| `appendTo`       | `string \| null`                                     | `'body'`    | Selector CSS del elemento al que se reubica un indicador `fullscreen`, para que no lo atrape la contención ni el contexto de apilado de un ancestro. `null` lo deja donde está declarado; un selector que no encuentra nada, igual. Se ignora en `inline` y `overlay`. |

`appendTo` es un selector CSS, `body` por defecto; con `null`, o sin coincidencias, el elemento se queda donde está. `children` va bajo el mensaje y el resto de props y la `ref` van al elemento.

### `useHubLoading()`

| Miembro     | Firma                                   | Descripción                                                                                                                                                                           |
| ----------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `show`      | `(options?: HubLoadingOptions) => void` | Incrementa el contador y crea la superposición si aún no está montada.                                                                                                                |
| `hide`      | `() => void`                            | Decrementa el contador; destruye la superposición cuando llega a cero.                                                                                                                |
| `hideAll`   | `() => void`                            | Fuerza el contador a cero y destruye la superposición.                                                                                                                                |
| `update`    | `(options: HubLoadingOptions) => void`  | Aplica nuevas opciones a la superposición visible.                                                                                                                                    |
| `isLoading` | `boolean`                               | `true` mientras al menos una llamada mantenga su referencia — el contador, no el montaje. En renderizado en servidor sigue siendo veraz aunque no haya ninguna superposición montada. |

### `HubLoadingProvider`

Acepta como prop cualquier clave de `HubLoadingConfig`. `HUB_LOADING_CONFIG` es el contexto que rellena y `HUB_LOADING_DEFAULT_CONFIG` los valores de serie.

### `HubLoadingOptions`

| Opción           | Tipo                                                 | Descripción                               |
| ---------------- | ---------------------------------------------------- | ----------------------------------------- |
| `variant`        | `'spinner' \| 'dots' \| 'bars' \| 'pulse' \| 'ring'` | Indicador a dibujar.                      |
| `image`          | `string \| null`                                     | Imagen o logo que sustituye al indicador. |
| `imageAnimation` | `'none' \| 'spin' \| 'pulse'`                        | Animación aplicada a `image`.             |
| `message`        | `string \| null`                                     | Texto bajo el indicador.                  |
| `size`           | `'sm' \| 'md' \| 'lg'`                               | Escala del indicador.                     |
| `color`          | `string \| null`                                     | Color de acento.                          |
| `backdrop`       | `boolean`                                            | Capa translúcida detrás del indicador.    |
| `ariaLabel`      | `string`                                             | Nombre accesible de la región de estado.  |

### `HubLoadingBar`

| Prop            | Tipo                               | Por defecto | Descripción                                                                                                                                                                                                                     |
| --------------- | ---------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mode`          | `'inline' \| 'overlay' \| 'fixed'` | `'inline'`  | Dónde se sitúa la franja. `inline` reserva su propia fila en el flujo; `overlay` se posiciona en absoluto contra el ancestro posicionado más cercano; `fixed` la fija al viewport a la distancia de `--hub-loading-bar-offset`. |
| `placement`     | `'top' \| 'bottom'`                | `'top'`     | Borde al que se anclan los modos `overlay` y `fixed`. `inline` lo ignora.                                                                                                                                                       |
| `progress`      | `number \| null \| undefined`      | `undefined` | Tres significados. Sin enlazar: sigue a `useHubLoadingBar()`. Un número (0–100): gobierna la barra directamente y se publica como `aria-valuenow`. `null`: la oculta.                                                           |
| `indeterminate` | `boolean`                          | `false`     | Desplaza un fragmento en lugar de llenarse.                                                                                                                                                                                     |
| `glow`          | `boolean`                          | `true`      | Resplandor suave tras el borde de avance.                                                                                                                                                                                       |
| `color`         | `string \| null`                   | `null`      | Acento del relleno: nombre semántico, hex, `oklch()` o `var(...)`. Se resuelve con `resolveHubAccent()`.                                                                                                                        |
| `ariaLabel`     | `string`                           | `'Loading'` | Nombre accesible de la barra de progreso.                                                                                                                                                                                       |

### `useHubLoadingBar()`

| Miembro       | Firma                       | Descripción                                                                                                                    |
| ------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `start`       | `() => void`                | Registra una petición. La primera inicia un ciclo, tras el periodo de gracia y no de inmediato.                                |
| `complete`    | `() => void`                | Retira una petición. A cero, la barra llega al 100 % y se desvanece, o desaparece sin haberse visto si nunca llegó a pintarse. |
| `completeAll` | `() => void`                | Descarta todas las peticiones pendientes y cierra la barra de golpe.                                                           |
| `set`         | `(value: number) => void`   | Lleva la barra a un valor exacto y la muestra sin esperar el periodo de gracia. Se limita a 0–100, no a `max`.                 |
| `inc`         | `(amount?: number) => void` | Avanza la barra y la muestra. Sin cantidad decide la curva de avance configurada. Se limita a `max`.                           |
| `reset`       | `() => void`                | Cancela todo: sin animación de cierre, sin peticiones pendientes, sin nada en pantalla.                                        |
| `progress`    | `number`                    | Relleno actual, de 0 a 100.                                                                                                    |
| `isActive`    | `boolean`                   | Si queda alguien esperando; cierto incluso durante el periodo de gracia.                                                       |
| `isVisible`   | `boolean`                   | Si la barra está realmente pintada: falso durante el periodo de gracia, aún cierto durante la cola de cierre.                  |

`createHubLoadingBar()` da lo mismo fuera de los componentes. El componente que usa el hook se vuelve a pintar cuando cambian `isActive` o `isVisible`, y sigue `progress` solo si lo lee.

### `HubLoadingBarProvider`

Acepta como prop cualquier clave de `HubLoadingBarConfig`. La página tiene una barra, así que se pone una vez, alrededor de la aplicación. Con `isolated`, lo que queda dentro tiene una barra propia, con su propia cuenta de llamadas y los valores del proveedor más cercano:

```tsx
<HubLoadingBarProvider isolated>
	<ImportPanel />
</HubLoadingBarProvider>
```

`HUB_LOADING_BAR_CONFIG` es el contexto que rellena y `HUB_LOADING_BAR_DEFAULT_CONFIG` los valores de fábrica, que se quedan en cada clave que no digas.

### `HubLoadingBarConfig`

| Clave           | Tipo                           | Por defecto            | Descripción                                                                                                                                                                                                     |
| --------------- | ------------------------------ | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `min`           | `number`                       | `8`                    | Valor al que salta la barra al aparecer. Nunca cero: una barra vacía se lee como una barra que no funciona.                                                                                                     |
| `max`           | `number`                       | `99`                   | Techo que el avance automático no puede cruzar, para que no prometa un final que no conoce.                                                                                                                     |
| `trickleSpeed`  | `number`                       | `250`                  | Milisegundos entre pasos del avance automático.                                                                                                                                                                 |
| `trickle`       | `boolean`                      | `true`                 | Si la barra avanza por su cuenta mientras espera.                                                                                                                                                               |
| `trickleFn`     | `(progress: number) => number` | `hubLoadingBarTrickle` | Función de paso. La exportada por defecto devuelve 10 / 4 / 2 / 0,5 según se llena.                                                                                                                             |
| `delay`         | `number`                       | `100`                  | Periodo de gracia antes de pintar nada. El trabajo que acaba dentro no muestra barra. Con `0` la barra se revela de forma síncrona, así que el trabajo que se resuelve dentro de su propia tarea también se ve. |
| `completeDelay` | `number`                       | `300`                  | Cuánto permanece la barra completada al 100 % antes de desvanecerse. Conviene que sea al menos `--hub-loading-bar-speed`.                                                                                       |
| `color`         | `string \| null`               | `null`                 | Acento por defecto.                                                                                                                                                                                             |
| `glow`          | `boolean`                      | `true`                 | Resplandor por defecto.                                                                                                                                                                                         |
| `ariaLabel`     | `string`                       | `'Loading'`            | Nombre accesible por defecto.                                                                                                                                                                                   |

### `HubLoadingBarRouterProvider`

| Prop         | Tipo                                | Descripción                                                            |
| ------------ | ----------------------------------- | ---------------------------------------------------------------------- |
| `navigating` | `boolean`                           | Si hay una navegación en curso.                                        |
| `subscribe`  | `(started, settled) => unsubscribe` | Para routers que avisan con eventos. Debe ser la misma entre pintados. |

### `hubLoadingBarInterceptor` y `withoutHubLoadingBar()`

`hubLoadingBarInterceptor(fetch, bar?)` devuelve una función con la forma de `fetch` que mantiene la barra mientras la petición está pendiente. Termina cuando llega la respuesta, falla o se aborta; la lectura del cuerpo no se cuenta. `withoutHubLoadingBar(init?)` devuelve unas opciones que no mueven la barra, y `HUB_LOADING_BAR_SKIP` es la clave que ponen.

### Tipos exportados

`HubLoadingMode`, `HubLoadingVariant`, `HubLoadingSize`, `HubLoadingImageAnimation`, `HubLoadingOptions`, `HubLoadingConfig`, `HubLoadingBarMode`, `HubLoadingBarPlacement`, `HubLoadingBarTrickle`, `HubLoadingBarConfig`, `HubLoadingProps`, `HubLoadingBarProps`, `HubLoadingApi`, `HubLoadingBarApi`.

## 🎨 Estilos / Variables CSS

El componente declara los valores por defecto de sus tokens en su propio elemento anfitrión, con
especificidad cero (`:where(.hub-loading)`), así que cualquier regla del consumidor gana — y cada uno sube por la escalera
de la familia: primero la capa semántica `--hub-sys-*`, después la primitiva `--hub-ref-*` y por
último un literal. Por eso el bloque ya encaja con tu tema, y con su modo oscuro, antes de
sobrescribir nada. Los valores sin equivalente honesto en el design system (el diámetro de un
indicador, el periodo de un ciclo, un radio de desenfoque) llevan un literal en lugar de tomar
prestado un token `sys` que significa otra cosa.

Las reglas están en `react-hub-ui-loading/styles.css` y cuelgan de la clase `hub-loading`,
así que una regla tuya contra `.hub-loading` lo alcanza, y una propiedad personalizada declarada
ahí se hereda hasta el último elemento de dentro. La superposición que `useHubLoading()` monta en
`document.body` es el mismo componente `HubLoading` y toma la misma hoja.

| Variable                      | Por defecto                                                              | Descripción                                                                                                                                                         |
| ----------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--hub-loading-accent`        | `var(--hub-sys-color-primary, #0d6efd)`                                  | Color del indicador. Es donde escribe la prop `color`.                                                                                                              |
| `--hub-loading-size`          | `2.5rem`                                                                 | Tamaño de la caja del indicador. Es donde mapea la prop `size`.                                                                                                     |
| `--hub-loading-thickness`     | `calc(var(--hub-ref-border-width, 1px) * 3)`                             | Grosor del trazo de los indicadores `spinner` y `ring`.                                                                                                             |
| `--hub-loading-speed`         | `0.9s`                                                                   | Duración de un ciclo de animación, para los indicadores y para las animaciones de imagen.                                                                           |
| `--hub-loading-gap`           | `var(--hub-sys-gap-2, var(--hub-ref-space-2, 0.5rem))`                   | Espacio entre indicador, mensaje y contenido proyectado.                                                                                                            |
| `--hub-loading-text-color`    | `var(--hub-sys-text-body, var(--hub-ref-color-gray-900, #212529))`       | Color del mensaje.                                                                                                                                                  |
| `--hub-loading-font-size`     | `var(--hub-ref-font-size-sm, 0.875rem)`                                  | Tamaño de fuente del mensaje.                                                                                                                                       |
| `--hub-loading-backdrop-bg`   | `color-mix(in srgb, var(--hub-sys-surface-page, #fff) 72%, transparent)` | Fondo del backdrop en `overlay` / `fullscreen`. Sigue la superficie de página del propio tema, así que el velo es blanco en temas claros y oscuro en temas oscuros. |
| `--hub-loading-backdrop-blur` | `2px`                                                                    | Radio de desenfoque del backdrop.                                                                                                                                   |
| `--hub-loading-z-index`       | `var(--hub-sys-zindex-modal, 1055)`                                      | Orden de apilado de la capa `fullscreen`.                                                                                                                           |
| `--hub-loading-image-size`    | `var(--hub-loading-size)`                                                | Tamaño con el que se renderiza el recurso de `image` — sigue al tamaño del indicador mientras no digas lo contrario.                                                |

```css
hub-loading {
	--hub-loading-accent: var(--hub-sys-color-brand);
	--hub-loading-size: 3rem;
	--hub-loading-speed: 1.2s;
	--hub-loading-backdrop-blur: 4px;
}
```

### El mixin Sass `hub-loading-theme()`

Para proyectos con Sass, `hub-loading-theme()` re-viste el bloque en un solo include. Todos los
parámetros son opcionales y valen `null` por defecto, así que solo se emiten los que pasas como
overrides `--hub-loading-*` — el resto conserva los valores del componente. Está basado en tokens
y es autocontenido (sin dependencia de Bootstrap).

```scss
@use 'react-hub-ui-loading/styles/index' as hub;

.app-shell {
	@include hub.hub-loading-theme(
		$accent: var(--hub-sys-color-brand),
		$size: 3.5rem,
		$speed: 1.2s,
		$backdrop-bg: rgba(15, 23, 42, 0.72),
		$backdrop-blur: 4px
	);
}
```

Parámetros disponibles: `$accent`, `$size`, `$thickness`, `$speed`, `$gap`, `$text-color`,
`$font-size`, `$backdrop-bg`, `$backdrop-blur`, `$z-index`, `$image-size`.

### Las variables de la barra de carga

Declaradas en el elemento anfitrión de la barra (`:where(.hub-loading-bar)`), con el mismo contrato de especificidad cero. Las
dos duraciones son literales en lugar de `--hub-sys-transition-*`: el relleno tiene que
llegar más o menos cuando cae el siguiente paso del avance, así que está acoplado a
`trickleSpeed`, y tomar prestada la escala de transiciones de la aplicación dejaría la barra
un paso por detrás del número que dibuja en un tema lento.

| Variable                                | Por defecto                             | Descripción                                                                                                      |
| --------------------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `--hub-loading-bar-accent`              | `var(--hub-sys-color-primary, #0d6efd)` | Color del relleno. Es donde escribe la prop `color`.                                                             |
| `--hub-loading-bar-height`              | `3px`                                   | Grosor de la franja.                                                                                             |
| `--hub-loading-bar-track-bg`            | `transparent`                           | Pista sin rellenar. Transparente para que una barra en reposo no dibuje una línea permanente bajo la navegación. |
| `--hub-loading-bar-radius`              | `0`                                     | Radio de las esquinas de la franja y su relleno.                                                                 |
| `--hub-loading-bar-speed`               | `200ms`                                 | Cuánto tarda el relleno en alcanzar un valor nuevo.                                                              |
| `--hub-loading-bar-fade`                | `300ms`                                 | Aparición y desaparición de toda la franja.                                                                      |
| `--hub-loading-bar-easing`              | `linear`                                | Curva del relleno. Lineal se lee como avance constante y no como un adorno.                                      |
| `--hub-loading-bar-glow-color`          | `var(--hub-loading-bar-accent)`         | Color del resplandor del borde de avance.                                                                        |
| `--hub-loading-bar-glow-blur`           | `10px`                                  | Radio de desenfoque de ese resplandor.                                                                           |
| `--hub-loading-bar-glow-spread`         | `1px`                                   | Radio de expansión de ese resplandor.                                                                            |
| `--hub-loading-bar-indeterminate-speed` | `1.6s`                                  | Periodo de un recorrido `indeterminate`. Se calma con `prefers-reduced-motion`.                                  |
| `--hub-loading-bar-offset`              | `0px`                                   | Distancia al borde al que se anclan los modos `overlay` y `fixed`: cuánto cuelga la barra bajo la navegación.    |
| `--hub-loading-bar-z-index`             | `var(--hub-sys-zindex-sticky, 1020)`    | Orden de apilado de los modos posicionados. Nivel de chrome, deliberadamente por debajo de diálogos y toasts.    |

```css
hub-loading-bar {
	--hub-loading-bar-accent: var(--hub-sys-color-brand);
	--hub-loading-bar-height: 2px;
	--hub-loading-bar-offset: 56px;
}
```

`hub-loading-bar-theme()` es el mixin Sass equivalente, con el mismo contrato de parámetros
opcionales que `hub-loading-theme()`.

### Clases BEM

La estructura interna es estable y direccionable, para los casos a los que un token no llega:

| Clase                                                 | Elemento                                                                                                 |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `.hub-loading`                                        | Bloque anfitrión.                                                                                        |
| `.hub-loading--inline` · `--overlay` · `--fullscreen` | Modificadores de modo.                                                                                   |
| `.hub-loading--sm` · `--md` · `--lg`                  | Modificadores de tamaño; cada uno reajusta los tokens de tamaño, grosor y tipografía.                    |
| `.hub-loading--backdrop`                              | Presente solo cuando se pinta el velo (nunca en modo `inline`).                                          |
| `.hub-loading__indicator`                             | El indicador puramente CSS, con un modificador `--spinner` / `--dots` / `--bars` / `--pulse` / `--ring`. |
| `.hub-loading__dot` · `.hub-loading__bar`             | Las piezas individuales de los indicadores `dots` y `bars`.                                              |
| `.hub-loading__image`                                 | El recurso de `image`, con `--spin` / `--pulse` cuando está animado.                                     |
| `.hub-loading__message`                               | El texto del mensaje.                                                                                    |

La barra tiene su propio juego, y conviene conocerlo: casi todo lo que hay ahí es estado al
que puedes engancharte desde CSS, no estructura en la que tengas que meterte:

| Clase                                                | Elemento                                                                                                                                                   |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.hub-loading-bar`                                   | Bloque anfitrión.                                                                                                                                          |
| `.hub-loading-bar--inline` · `--overlay` · `--fixed` | Modificadores de modo.                                                                                                                                     |
| `.hub-loading-bar--top` · `--bottom`                 | Modificadores de colocación; solo los emiten los dos modos posicionados, así que nunca alcanzan a una barra en flujo.                                      |
| `.hub-loading-bar--visible`                          | Presente solo mientras la barra está pintada. La transición del relleno está acotada a él, de modo que el rebobinado entre ciclos no se anima hacia atrás. |
| `.hub-loading-bar--indeterminate`                    | El recorrido está en marcha en lugar de un relleno.                                                                                                        |
| `.hub-loading-bar--glow`                             | El resplandor del borde de avance está activo — es el valor por defecto, salvo que `glow={false}` o un `HubLoadingBarProvider` reajustado lo apaguen.      |
| `.hub-loading-bar__indicator`                        | El relleno en sí; su `::after` pinta el resplandor.                                                                                                        |

### De derecha a izquierda

Con `[dir='rtl']` el recorrido `indeterminate` se invierte, de forma que viaja con el texto
y no contra él. No hay nada que activar: la hoja de estilos lee la dirección de la propia
barra o de cualquier ancestro que lleve el atributo, que es donde una aplicación RTL ya la
marca. El relleno determinado no necesita esa regla — se maqueta con propiedades lógicas y
se refleja solo.

## ♿ Accesibilidad

- El bloque es una **región de estado**: `role="status"`, `aria-live="polite"` y
  `aria-busy="true"`. Una región viva «polite» se anuncia en la siguiente pausa natural, así que
  iniciar una carga nunca interrumpe lo que la persona está leyendo.
- `ariaLabel` (por defecto `'Loading'`) da nombre a esa región. Ponle algo específico cuando la
  página pueda tener varias — «Cargando facturas» es mejor que un segundo «Cargando» genérico.
- Como `message` vive dentro de la región viva, cambiarlo — incluso mediante
  `useHubLoading().update()` — se anuncia, y eso es lo que hace legible una tarea por fases
  sin necesidad de verla.
- El indicador y la `image` son decorativos (`aria-hidden`, `alt` vacío), así que nada se anuncia
  dos veces. Lo que carga el significado es `ariaLabel` y el `message`.
- Renderiza el bloque solo mientras el trabajo esté realmente en curso. Una región con
  `aria-busy="true"` montada de forma permanente le dice a la tecnología de apoyo que la
  aplicación está cargando para siempre.
- Con `prefers-reduced-motion: reduce` la animación se **calma, no se congela** — un loader
  congelado se lee como una interfaz colgada. El ciclo se ralentiza a `2.4s` y toda rotación o
  escalado se sustituye por un simple fundido, de modo que nada gira ni da saltos.

### La barra de carga

- La barra es un `role="progressbar"` con `aria-valuemin` / `aria-valuemax` estáticos,
  nombrado por `ariaLabel`, y `aria-hidden` mientras no está pintada.
- **`aria-valuenow` se retiene salvo que el valor sea real.** Mientras el servicio avanza
  solo, el número en pantalla está inventado —nadie conoce el porcentaje real de una carga
  de página— y una barra de progreso sin `aria-valuenow` es exactamente como ARIA escribe
  «indeterminada». Anunciar un «43 %» falso sería peor que no anunciar nada. El valor
  aparece únicamente cuando alguien ha enlazado uno, y vuelve a retenerse con
  `indeterminate`.
- Con `prefers-reduced-motion: reduce` el recorrido `indeterminate` se ralentiza bastante.
  El relleno determinado se deja intacto a propósito: no es decoración, es el valor que se
  está informando, y congelarlo dejaría una barra que no dice nada.

## Renderizado en servidor

`HubLoading` se pinta en su sitio en el servidor y pasa a `<body>` en el navegador. `show()` no pinta nada en el servidor y la barra no arranca temporizadores.

## Dependencias entre pares

```json
{
	"react": ">=18.0.0",
	"react-dom": ">=18.0.0",
	"react-hub-ui-utils": ">=19.0.0",
	"ng-hub-ui-ds": ">=22.14.1"
}
```

## Changelog

Ver [CHANGELOG.md](./CHANGELOG.md).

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
