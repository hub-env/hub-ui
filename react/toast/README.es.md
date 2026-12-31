# react-hub-ui-toast

**Español** | [English](./README.md)

[![NPM Version](https://img.shields.io/npm/v/react-hub-ui-toast.svg)](https://www.npmjs.com/package/react-hub-ui-toast)
[![React](https://img.shields.io/badge/React-18%2B-blue.svg)](https://react.dev)
[![License](https://img.shields.io/npm/l/react-hub-ui-toast.svg)](LICENSE)

Notificaciones toast para React: se llaman desde un componente o desde cualquier función, avisan de su ciclo de vida y se tematizan con variables CSS.

## Documentación y ejemplos en vivo

Este paquete forma parte de [Hub UI](https://hubui.dev/es/?framework=react), una colección de bibliotecas de componentes para React.

- Documentación: https://hubui.dev/es/toast/overview/?framework=react
- Ejemplos en vivo: https://hubui.dev/es/toast/examples/?framework=react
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
- [react-hub-ui-toast](https://www.npmjs.com/package/react-hub-ui-toast) ← Estás aquí
- [react-hub-ui-utils](https://www.npmjs.com/package/react-hub-ui-utils)

## Inicio rápido

### 1. Instalar

```bash
npm install react-hub-ui-toast react-hub-ui-utils
```

Las variables compartidas son opcionales. Con ellas los toasts usan la misma paleta y el mismo modo oscuro que el resto de Hub UI:

```bash
npm install ng-hub-ui-ds
```

```css
@import 'ng-hub-ui-ds/styles/tokens/hub-tokens.css';
```

### 2. Añadir el proveedor

Es opcional. Fija los valores por defecto de todos los toasts. La hoja de estilos se importa una vez.

```tsx
import { HubToastProvider } from 'react-hub-ui-toast';
import 'react-hub-ui-toast/styles.css';

root.render(
	<HubToastProvider progressBar timeOut={4000}>
		<App />
	</HubToastProvider>
);
```

### 3. Llamarlo

```tsx
import { useHubToast } from 'react-hub-ui-toast';

export function SaveButton() {
	const toast = useHubToast();

	return <button onClick={() => toast.success('Record saved.', 'Success')}>Save</button>;
}
```

Fuera de un componente, `createHubToast()` da los mismos métodos sobre la misma pila:

```ts
import { createHubToast } from 'react-hub-ui-toast';

export const toast = createHubToast({ timeOut: 8000 });

toast.error('The connection was lost.');
```

Con `HubOutletProvider` de `react-hub-ui-utils` alrededor de la aplicación, los toasts se pintan dentro de tu árbol. Sin él también se abren.

## Descripción

Se llama a `success()`, `error()`, `warning()` o `info()`. El contenedor de una esquina se añade a `document.body` la primera vez que una notificación lo pide, así que cada posición tiene su pila. Cada llamada devuelve un `HubToastRef` con `onShown`, `onHidden`, `onTap`, `manualClose()` y `resetTimeout()`.

## Características

- **Un contenedor por posición**, montado cuando el primer toast pide esa esquina. Una notificación de una esquina no mueve las de otra.
- **`HubToastRef`**: suscripciones al ciclo de vida, `manualClose()`, `resetTimeout()` y `dropped`, que dice si la notificación llegó a mostrarse.
- **Opciones por llamada** sobre las de `HubToastProvider`.
- **Seis posiciones.**
- **Barra de progreso y botón de cierre.**
- **Variables CSS**: cada color, radio, sombra y medida es un `--hub-toast-*`.
- **Tipos semánticos**: `success`, `error`, `warning` e `info` tienen su método; la hoja cubre también `primary`, `secondary`, `neutral`, `light` y `dark` con `show()`. `error` usa los colores de `danger`.
- **Tipos propios**: cualquier texto que se pase a `show()`.
- **Límites**: `maxOpened` limita la pila entera, `autoDismiss` quita el toast más antiguo y `preventDuplicates` descarta las repeticiones.

## Configuración

### `HubToastProvider`

Todas las props son opcionales y se suman a los valores de serie.

| Opción                 | Tipo                                        | Por defecto         | Descripción                                                                                                                            |
| ---------------------- | ------------------------------------------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `timeOut`              | `number`                                    | `5000`              | Tiempo antes del auto-dismiss (ms). `0` = persistente.                                                                                 |
| `extendedTimeOut`      | `number`                                    | `2500`              | Tiempo (ms) que queda cuando el cursor sale del toast.                                                                                 |
| `closeButton`          | `boolean`                                   | `true`              | Mostrar botón × de cierre.                                                                                                             |
| `closeButtonAriaLabel` | `string`                                    | `'Close'`           | Nombre accesible del botón de cierre. Tradúcelo en aplicaciones que no estén en inglés.                                                |
| `progressBar`          | `boolean`                                   | `false`             | Mostrar barra de progreso de countdown.                                                                                                |
| `tapToDismiss`         | `boolean`                                   | `true`              | Cerrar al hacer click.                                                                                                                 |
| `disableTimeOut`       | `boolean \| 'timeOut' \| 'extendedTimeOut'` | `false`             | Desactivar el temporizador de auto-dismiss.                                                                                            |
| `newestOnTop`          | `boolean`                                   | `true`              | Los toasts más nuevos aparecen arriba del stack. En cualquier caso, un toast recién abierto se pinta por encima de los que ya estaban. |
| `positionClass`        | `HubToastPosition \| string`                | `'toast-top-right'` | Esquina en la que se muestra este toast. Cada posición tiene su propio contenedor.                                                     |
| `maxOpened`            | `number`                                    | `0`                 | Máximo de toasts simultáneos, **contando todas las posiciones**, no por esquina (`0` = ilimitado).                                     |
| `autoDismiss`          | `boolean`                                   | `false`             | Eliminar el toast más antiguo en pantalla al alcanzar `maxOpened`; como el límite es global, puede ser uno de otra esquina.            |
| `preventDuplicates`    | `boolean`                                   | `false`             | Ignorar nuevos toasts con un mensaje ya visible.                                                                                       |

Un toast con `disableTimeOut` (`true` o `'timeOut'`) o con `timeOut: 0` se queda hasta que alguien lo cierra, también después de pasar el cursor por encima. Para que empiece a contar cuando el cursor salga, hay que indicar `extendedTimeOut` en la misma llamada.

## Referencia de API

### Exportaciones públicas

| Exportación                                                                                        | Clase         | Para qué                                                                                                                 |
| -------------------------------------------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `useHubToast()`                                                                                    | hook          | Los toasts, con las opciones del proveedor más cercano.                                                                  |
| `createHubToast(config?)`                                                                          | función       | Lo mismo fuera de los componentes.                                                                                       |
| `HubToastProvider`                                                                                 | componente    | Fija las opciones por defecto.                                                                                           |
| `useHubToastConfig()`, `createHubToastConfig(config?)`                                             | hook, función | Calculan las opciones de un toast.                                                                                       |
| `HUB_TOAST_CONFIG`                                                                                 | contexto      | Lo que rellena el proveedor.                                                                                             |
| `HUB_TOAST_DEFAULT_CONFIG`                                                                         | objeto        | Los valores de serie.                                                                                                    |
| `HubToast`                                                                                         | componente    | Un toast. Props: `data` y `onClosed(toastId)`.                                                                           |
| `HubToastContainer`                                                                                | componente    | La pila de una posición, indicada con `position` (por defecto `'toast-top-right'`). La biblioteca los pone en la página. |
| `HubToastApi`, `HubToastRef`, `HubToastConfig`, `HubToastType`, `HubToastData`, `HubToastPosition` | tipos         | Los tipos públicos.                                                                                                      |

### `useHubToast()`

| Miembro   | Firma                                             | Descripción                                                                      |
| --------- | ------------------------------------------------- | -------------------------------------------------------------------------------- |
| `success` | `(message, title?, config?) → HubToastRef`        | Toast de éxito.                                                                  |
| `error`   | `(message, title?, config?) → HubToastRef`        | Toast de error.                                                                  |
| `warning` | `(message, title?, config?) → HubToastRef`        | Toast de aviso.                                                                  |
| `info`    | `(message, title?, config?) → HubToastRef`        | Toast informativo.                                                               |
| `show`    | `(message, title?, config?, type?) → HubToastRef` | Toast de cualquier tipo.                                                         |
| `remove`  | `(toastId) → void`                                | Quita un toast.                                                                  |
| `clear`   | `() → void`                                       | Quita todos.                                                                     |
| `toasts`  | `HubToastData[]`                                  | Los toasts abiertos. El componente que lo lee se vuelve a pintar cuando cambian. |

### `HubToastRef`

```ts
interface HubToastRef {
	readonly toastId: number; // -1 when the notification was dropped
	readonly dropped: boolean; // true when it was never shown
	readonly onShown: HubStream<void>; // fires once when the toast appears
	readonly onHidden: HubStream<void>; // fires once when the toast is removed
	readonly onTap: HubStream<void>; // fires each time the toast body is clicked
	manualClose(): void; // removes the toast now
	resetTimeout(): void; // restarts the auto-dismiss timer from zero
}
```

`subscribe(next, complete)` devuelve un objeto con `unsubscribe()`. Los tres terminan cuando el toast se cierra, así que no queda nada suscrito.

#### Cuando la notificación se descarta

Con la pila en `maxOpened` y `autoDismiss` desactivado no se abre ningún toast. El objeto devuelto lo dice con `dropped`:

```ts
const ref = toast.info('Sync finished', '', { maxOpened: 3 });

if (ref.dropped) {
	// The stack was full. Nothing is on screen; log it, or queue it for later.
}

await new Promise<void>((done) => ref.onHidden.subscribe(() => done())); // resolves at once on a dropped handle
```

Un objeto descartado no hace nada: `toastId` es `-1`, `onHidden` avisa y termina al momento, `onShown` y `onTap` terminan sin avisar y sus métodos no tienen efecto.

### Ejemplo de ciclo de vida

```ts
const ref = toast.success('Upload complete', 'Done', { timeOut: 0 });

ref.onTap.subscribe(() => navigate('/uploads'));
ref.onHidden.subscribe(() => console.log('toast dismissed'));

// close it later
ref.manualClose();
```

### Posiciones

| Clase                 | Lugar                             |
| --------------------- | --------------------------------- |
| `toast-top-right`     | Arriba a la derecha (por defecto) |
| `toast-top-left`      | Arriba a la izquierda             |
| `toast-top-center`    | Arriba en el centro               |
| `toast-bottom-right`  | Abajo a la derecha                |
| `toast-bottom-left`   | Abajo a la izquierda              |
| `toast-bottom-center` | Abajo en el centro                |

```ts
toast.info('Message', '', { positionClass: 'toast-bottom-center' });
```

Cada posición tiene su `hub-toast-container`, que se monta la primera vez que hace falta y se conserva. Dentro de un contenedor, el toast recién abierto se pinta por encima de los anteriores, sea cual sea el orden de `newestOnTop`. `maxOpened` cuenta todas las posiciones, así que con `autoDismiss` puede quitarse un toast de abajo a la izquierda para que entre otro arriba a la derecha.

```css
hub-toast-container.toast-bottom-center {
	--hub-toast-container-offset: 2rem;
}
```

## Glass

Con la capa de cristal de `ng-hub-ui-ds` activada (un antecesor con `data-hub-glass` o `data-theme="glass"`), el toast toma un fondo translúcido, un brillo, un desenfoque del fondo y un borde claro. Sin la capa no cambia nada. `HubGlassLightProvider` de `react-hub-ui-utils` hace que el brillo siga al puntero.

## 🎨 Estilos

Todos los detalles visuales se controlan mediante CSS custom properties `--hub-toast-*`.

### Elemento toast

| Variable                          | Por defecto                                                     | Descripción                                                      |
| --------------------------------- | --------------------------------------------------------------- | ---------------------------------------------------------------- |
| `--hub-toast-bg`                  | `var(--hub-sys-surface-page, #fff)`                             | Color de fondo.                                                  |
| `--hub-toast-color`               | `var(--hub-sys-text-body, #212529)`                             | Color del texto.                                                 |
| `--hub-toast-border`              | `var(--hub-sys-border-color-default, #dee2e6)`                  | Color del borde.                                                 |
| `--hub-toast-accent`              | `var(--hub-sys-border-color-default, #dee2e6)`                  | Color de acento — controla todo el borde y la barra de progreso. |
| `--hub-toast-min-width`           | `18rem`                                                         | Ancho mínimo.                                                    |
| `--hub-toast-max-width`           | `26rem`                                                         | Ancho máximo.                                                    |
| `--hub-toast-padding-x`           | `var(--hub-ref-space-3, 1rem)`                                  | Padding horizontal.                                              |
| `--hub-toast-padding-y`           | `var(--hub-ref-space-3, 1rem)`                                  | Padding vertical.                                                |
| `--hub-toast-border-radius`       | `var(--hub-ref-radius-md, 0.375rem)`                            | Radio de borde.                                                  |
| `--hub-toast-border-width`        | `var(--hub-ref-border-width, 1px)`                              | Grosor del borde.                                                |
| `--hub-toast-shadow`              | `var(--hub-sys-shadow-md, 0 0.5rem 1rem rgba(0, 0, 0, 0.15))`   | Box shadow.                                                      |
| `--hub-toast-gap`                 | `var(--hub-ref-space-1, 0.25rem)`                               | Espacio entre título y mensaje.                                  |
| `--hub-toast-font-size`           | `var(--hub-ref-font-size-base, 1rem)`                           | Tamaño de fuente del mensaje.                                    |
| `--hub-toast-title-font-size`     | `var(--hub-ref-font-size-base, 1rem)`                           | Tamaño de fuente del título.                                     |
| `--hub-toast-title-font-weight`   | `var(--hub-ref-font-weight-semibold, 600)`                      | Peso de fuente del título.                                       |
| `--hub-toast-progress-height`     | `0.25rem`                                                       | Altura de la barra de progreso.                                  |
| `--hub-toast-progress-bg`         | `color-mix(in oklch, var(--hub-toast-accent) 30%, transparent)` | Color de la barra de progreso.                                   |
| `--hub-toast-close-opacity`       | `0.5`                                                           | Opacidad del botón de cierre.                                    |
| `--hub-toast-close-opacity-hover` | `1`                                                             | Opacidad del botón de cierre al hacer hover.                     |

### Roles de acento

Se derivan del único slot `--hub-toast-accent`: si cambias la base del acento — con un
`data-type`, con el mixin `hub-toast-theme()` o a mano — los tres roles se recalculan en
tiempo de ejecución.

| Variable                      | Por defecto                                                                              | Descripción                                                                                                                     |
| ----------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `--hub-toast-accent-subtle`   | `color-mix(in oklch, var(--hub-toast-accent) 12%, var(--hub-sys-surface-page, #ffffff))` | Superficie tintada que un toast con `data-type` usa como fondo.                                                                 |
| `--hub-toast-accent-emphasis` | `color-mix(in oklch, var(--hub-toast-accent) 80%, var(--hub-sys-color-ink, #212529))`    | Color del texto de un toast con `data-type`.                                                                                    |
| `--hub-toast-accent-on`       | `oklch(from var(--hub-toast-accent) clamp(0, (0.62 - l) * 1000, 1) 0 h)`                 | Color de contraste para lo que se dibuja SOBRE el acento; el salto a blanco o negro lo decide la luminosidad del propio acento. |

### Contenedor

| Variable                       | Por defecto                         | Descripción                         |
| ------------------------------ | ----------------------------------- | ----------------------------------- |
| `--hub-toast-container-gap`    | `var(--hub-ref-space-2, 0.5rem)`    | Espacio entre toasts apilados.      |
| `--hub-toast-container-offset` | `var(--hub-ref-space-3, 1rem)`      | Distancia a los bordes de pantalla. |
| `--hub-toast-container-zindex` | `var(--hub-sys-zindex-toast, 1090)` | Orden de apilamiento.               |

### Ejemplo de tematización

```css
:root {
	--hub-toast-border-radius: 0.5rem;
	--hub-toast-container-offset: 1.5rem;
}
```

### Tematización con el mixin `hub-toast-theme()`

En proyectos Sass, el mixin `hub-toast-theme()` permite re-skinnear un toast en una sola llamada. Todos los parámetros son opcionales y por defecto valen `null`, así que solo los que pases se emiten como overrides `--hub-toast-*` — el resto conservan sus valores por defecto. Está basado en tokens y no depende de Bootstrap. Las tintas semánticas por `data-type` se siguen aplicando automáticamente; usa el mixin para re-skinnear el shell compartido o para personalizar un tipo de toast propio en su propio selector.

```scss
@use 'react-hub-ui-toast/styles/index' as *;

// Personaliza el shell compartido:
hub-toast {
	@include hub-toast-theme($border-radius: 0.75rem, $border-width: 2px, $shadow: 0 0.5rem 1.5rem rgba(0, 0, 0, 0.18));
}

// O un tipo semántico personalizado (data-type="brand"):
hub-toast[data-type='brand'] {
	@include hub-toast-theme($accent: #6f42c1, $bg: #f5f0fb, $color: #4a2c82);
}
```

### Tipos de toast personalizados

Cualquier texto vale como `type` de `show()`; con `--hub-toast-accent` sobre el elemento toma color:

```ts
toast.show('Sync queued.', 'Offline', { timeOut: 0 }, 'offline');
```

```css
hub-toast[data-type='offline'] {
	--hub-toast-accent: #6c757d;
}
```

## Dependencias entre pares

```json
{
	"react": ">=18.0.0",
	"react-dom": ">=18.0.0",
	"react-hub-ui-utils": ">=19.0.0",
	"ng-hub-ui-ds": ">=22.14.1"
}
```

`react-hub-ui-utils` convierte un `type` propio en color. `ng-hub-ui-ds` es opcional: sin él cada variable tiene un valor de serie.

## Changelog

Ver [CHANGELOG.md](./CHANGELOG.md).

## Soporte comercial

Mantengo estas librerías yo mismo: soy [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), arquitecto frontend autónomo, y trabajo con equipos que construyen y mantienen aplicaciones frontend.

Si tu equipo depende de Hub-UI y necesita más de lo que se resuelve en un hilo de incidencias, eso es a lo que me dedico: auditorías de arquitectura, sistemas de diseño, migraciones de Angular y mentoría de equipos. Cuando el proyecto pide además diseño y un equipo completo, lo llevo por [Frog Hub](https://froghub.es), mi estudio de desarrollo.

Aquí están [los servicios](https://www.carlosmorcillo.com/servicios/) y aquí puedes [contarme tu proyecto](https://www.carlosmorcillo.com/contacto/).

## Licencia

Este proyecto está licenciado bajo la licencia MIT.
