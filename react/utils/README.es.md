# react-hub-ui-utils

[![NPM Version](https://img.shields.io/npm/v/react-hub-ui-utils.svg)](https://www.npmjs.com/package/react-hub-ui-utils)
[![React](https://img.shields.io/badge/React-18%2B-61dafb.svg)](https://react.dev)
[![License](https://img.shields.io/npm/l/react-hub-ui-utils.svg)](LICENSE)

> Biblioteca de utilidades común para React, soporte fundamental del ecosistema Hub UI.

**Español** | [English](./README.md)

## 📝 Descripción

`react-hub-ui-utils` es la biblioteca base de los paquetes de Hub UI para React. Reúne funciones de apoyo, type guards, hooks, un sistema de overlay y popup, ayudas de focus-trap y accesibilidad, compensación de la barra de scroll, un motor de transiciones y un sistema ligero de internacionalización (i18n). No tiene componentes visuales: las demás bibliotecas `react-hub-ui` la usan para su comportamiento compartido de bajo nivel. Admite tree-shaking, así que tu bundle solo lleva lo que importes.

## 📑 Tabla de Contenidos

- [Descripción](#-descripción)
- [Documentación y ejemplos en vivo](#-documentación-y-ejemplos-en-vivo)
- [Familia de bibliotecas `react-hub-ui`](#-familia-de-bibliotecas-react-hub-ui)
- [Inspiración](#-inspiración)
- [Características](#-características)
- [Instalación](#-instalación)
- [Uso Rápido](#-uso-rápido)
- [Internacionalización (i18n)](#-internacionalización-i18n)
- [API de Utilidades](#-api-de-utilidades)
- [Componentes de Apoyo](#-componentes-de-apoyo)
- [Compatibilidad](#-compatibilidad)
- [Desarrollo](#-desarrollo)
- [Testing](#-testing)
- [Changelog](#-changelog)
- [Soporte e incidencias](#-soporte-e-incidencias)
- [Apoya el proyecto](#-apoya-el-proyecto)
- [Contribuciones](#-contribuciones)
- [Licencia](#-licencia)

## 📚 Documentación y ejemplos en vivo

Este paquete forma parte de [Hub UI](https://hubui.dev/en/).

- Documentación: https://hubui.dev/en/utils/overview/?framework=react
- Ejemplos en vivo: https://hubui.dev/en/utils/examples/?framework=react
- Hub UI: https://hubui.dev/en/

## 🧩 Familia de bibliotecas `react-hub-ui`

Esta biblioteca forma parte de la familia **react-hub-ui**:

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
- [**react-hub-ui-spreadsheet**](https://www.npmjs.com/package/react-hub-ui-spreadsheet)
- [**react-hub-ui-stepper**](https://www.npmjs.com/package/react-hub-ui-stepper)
- [**react-hub-ui-toast**](https://www.npmjs.com/package/react-hub-ui-toast)
- [**react-hub-ui-utils**](https://www.npmjs.com/package/react-hub-ui-utils) ← Estás aquí

## 💡 Inspiración

Las bibliotecas de Hub UI necesitaban las mismas funciones de apoyo, escritas una sola vez. El diseño toma ideas de las utilidades internas de bibliotecas como Angular Bootstrap y Material Design.

## ✨ Características

### 🔧 Gestión de Focus y Accesibilidad

Gestión del foco, focus trapping y navegación por teclado.

```tsx
import { useEffect, useRef, type ReactNode } from 'react';
import { getFocusableBoundaryElements, hubFocusTrap } from 'react-hub-ui-utils';

export function Dialog({ children }: { children: ReactNode }) {
	const ref = useRef<HTMLDivElement>(null);

	useEffect(() => {
		// Primer y último elemento enfocable del contenedor
		const [first] = getFocusableBoundaryElements(ref.current!);
		first?.focus();

		// La función que devuelve quita la trampa
		return hubFocusTrap(ref.current!);
	}, []);

	return (
		<div ref={ref} role="dialog">
			{children}
		</div>
	);
}
```

La trampa no hace nada hasta que algo de dentro del elemento tiene el foco.

### 🪟 Overlay

Overlays y paneles flotantes con posicionamiento flexible. `useHubOverlay()` da `create()` y `position()` en cualquier componente; `createHubOverlay()` lo hace fuera de React.

```tsx
import { useRef } from 'react';
import { useHubOverlay } from 'react-hub-ui-utils';

export function Example() {
	const overlay = useHubOverlay();
	const button = useRef<HTMLButtonElement>(null);

	const open = () => {
		const overlayRef = overlay.create({
			hasBackdrop: true,
			backdropClass: 'custom-backdrop',
			positionStrategy: overlay
				.position()
				.flexibleConnectedTo(button.current!)
				.withPositions([{ originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' }])
		});

		// Pinta el contenido y devuelve el elemento contenedor
		overlayRef.attach(<div className="my-panel">Panel</div>);
		overlayRef.onBackdropClick(() => overlayRef.dispose());
	};

	return (
		<button ref={button} type="button" onClick={open}>
			Abrir
		</button>
	);
}
```

Importa la hoja de estilos una vez. Lleva los estilos del overlay y los del tooltip:

```ts
import 'react-hub-ui-utils/styles.css';
```

En una aplicación con Sass puedes cargar solo esta parte, con `@use 'react-hub-ui-utils/styles/overlay';`.

**Apilado (z-index).** `OverlayRef` toma su z-index de los tokens del sistema de diseño: `var(--hub-overlay-zindex, 1000)` para el contenedor y `var(--hub-overlay-backdrop-zindex, 999)` para el fondo. Para reordenar un overlay, por ejemplo un desplegable sobre un modal, cambia la variable en CSS. Para una sola instancia, indica la capa:

```ts
overlay.create({ zIndex: 1100 }); // number | string, manda sobre el token
```

### 🎯 Popup Service

`PopupService<Props>` abre y cierra un componente ventana cada vez y ejecuta la transición de su clase `show`. La ventana recibe el contenido como `children` y debe pasar su `ref` a su elemento raíz.

```tsx
import { forwardRef, type ReactNode, type Ref } from 'react';
import { PopupService } from 'react-hub-ui-utils';

const PopupWindow = forwardRef<HTMLElement, { children?: ReactNode }>(({ children }, ref) => (
	<div ref={ref as Ref<HTMLDivElement>} className="my-popup">
		{children}
	</div>
));

const popup = new PopupService(PopupWindow);

const { windowRef, transition$ } = popup.open('Guardado', undefined, true);
transition$.subscribe(() => console.log('Abierta', windowRef.element));

popup.close(true);
```

### 📜 Gestión de la barra de scroll

Oculta la barra de scroll de la página y rellena su hueco, para que nada salte hacia un lado.

```tsx
import { useHubScrollBar } from 'react-hub-ui-utils';

export function OpenButton() {
	const scrollBar = useHubScrollBar();

	const openModal = () => {
		const revert = scrollBar.hide();
		// Llama a revert() cuando se cierre el modal
	};

	return (
		<button type="button" onClick={openModal}>
			Abrir
		</button>
	);
}
```

Fuera de un componente, usa `createHubScrollBar()`.

### ⚡ Sistema de Transiciones

Espera a que termine una transición CSS, para poder quitar después lo que se está desvaneciendo.

```ts
import { hubRunTransition } from 'react-hub-ui-utils';

hubRunTransition(
	element,
	(element, animation, context) => {
		element.classList.add('transitioning');

		// Se ejecuta al terminar la transición
		return () => element.classList.remove('transitioning');
	},
	{ animation: true, runningTransition: 'continue', context: { customData: 'value' } }
).subscribe(() => console.log('Transición terminada'));
```

### 🌐 Internacionalización (i18n)

Un sistema de traducción pequeño basado en contexto. Entrega tus diccionarios a `HubTranslationProvider` y traduce claves con `useHubTranslation()`.

```tsx
import { HubTranslationProvider, useHubTranslation } from 'react-hub-ui-utils';

function Greeting() {
	const { translate } = useHubTranslation();

	return <p>{translate('greeting', { name: 'Carlos' })}</p>;
}

export function App() {
	return (
		<HubTranslationProvider
			language="es"
			fallbackLanguage="en"
			dictionaries={{
				en: { greeting: 'Hello {{name}}!' },
				es: { greeting: '¡Hola, {{name}}!' }
			}}
		>
			<Greeting />
		</HubTranslationProvider>
	);
}
```

Consulta [Internacionalización (i18n)](#-internacionalización-i18n) para la API completa.

### 🧰 Funciones y hooks para valores

Ayudas para leer, comprobar y transformar valores al pintar.

```tsx
import { hubGet, hubIsString, ucfirst, useHubUnwrapAsync } from 'react-hub-ui-utils';

export function Profile({ user, title, source }: { user: unknown; title: string; source: Promise<string> }) {
	const value = useHubUnwrapAsync(source);

	return (
		<>
			<p>{hubGet(user, 'address.city', 'Desconocida')}</p>
			<h1>{ucfirst(title)}</h1>
			{hubIsString(value) && <span>{value}</span>}
		</>
	);
}
```

- **`hubGet(value, path, defaultValue)`**: acceso seguro a propiedades anidadas, con valor por defecto
- **`hubIsString(value)`**: si el valor es una cadena
- **`hubIsObject(value)`**: si `typeof` dice que es un objeto (los arrays y `null` cuentan)
- **`hubIsObservable(value)`**: si es un Observable de rxjs o un flujo de estos paquetes
- **`ucfirst(value)`**: pone en mayúscula la primera letra
- **`useHubUnwrapAsync(source)`**: el último valor de una promesa o de algo con `subscribe`; un valor normal se devuelve tal cual, y es `null` hasta que llega el primero

### 🛠️ Funciones de Utilidad Generales

```ts
import {
	toInteger,
	toString,
	getValueInRange,
	isString,
	isNumber,
	isInteger,
	isDefined,
	isPromise,
	padNumber,
	regExpEscape,
	closest,
	reflow,
	removeAccents,
	getActiveElement
} from 'react-hub-ui-utils';

// Conversiones seguras
const numValue = toInteger('42'); // 42
const strValue = toString(null); // ''

// Validaciones de tipo
if (isString(value)) {
	/* ... */
}
if (isPromise(result)) {
	/* ... */
}

// DOM
const parent = closest(element, '.container');
reflow(element); // Fuerza un reflow del navegador

// Cadenas
const clean = removeAccents('niño'); // "nino"
const escaped = regExpEscape('hello?'); // "hello\\?"

// Foco
const activeEl = getActiveElement(); // Incluye el shadow DOM
```

### 🎯 Soporte completo de TypeScript

Tipado estricto con interfaces y tipos definidos.

```ts
// Tipos de transición
type TransitionStartFn<T> = (element: HTMLElement, animation: boolean, context: T) => TransitionEndFn | void;

interface TransitionOptions<T> {
	animation: boolean;
	runningTransition: 'continue' | 'stop';
	context?: T;
}

// Tipo del que restaura la barra de scroll
type ScrollbarReverter = () => void;
```

### ⚡ Tree-shaking

Importa solo lo que necesites.

```ts
import { toInteger, isString, createHubScrollBar, hubRunTransition, hubGet } from 'react-hub-ui-utils';
```

### 🏷️ Tooltip

`useHubTooltip` añade un tooltip tematizable a cualquier elemento. La etiqueta se añade a `<body>`, así que ningún contenedor la recorta, y aparece al pasar el ratón y al recibir el foco.

```tsx
import { useHubTooltip } from 'react-hub-ui-utils';

export function SaveButton() {
	const tooltip = useHubTooltip('Guardar cambios', { placement: 'top' });

	return (
		<button type="button" {...tooltip}>
			Guardar
		</button>
	);
}
```

Importa una vez la hoja de estilos en tu aplicación:

```ts
import 'react-hub-ui-utils/styles.css';
```

Con Sass, `@use 'react-hub-ui-utils/styles/tooltip';` carga solo el tooltip.

Argumentos: el texto y las opciones `placement` (`top` | `bottom` | `left` | `right`, por defecto `top`), `delay` (ms del fundido, `150`), `showDelay` (ms que debe durar el ratón encima antes de abrirse, `0`; con el foco del teclado se abre al momento) y `offset` (px, `8`). Para unir el `ref` devuelto con otras props, usa `hubMergeProps`.

**La posición es una preferencia.** Un tooltip que se saldría de la ventana se abre en el lado contrario, en los cuatro bordes. El que está centrado sobre un elemento pegado al borde lateral se desliza hacia dentro en lugar de voltearse. Solo se mueve cuando no cabe, y el ajuste se repite mientras la etiqueta está abierta, al redimensionar y al hacer scroll. En RTL el volteo sigue la dirección del texto, y `placement: 'left'` sigue siendo el borde izquierdo del elemento. La clase de la burbuja (`hub-tooltip--top`, `--bottom`, `--left`, `--right`) indica el lado en el que ha quedado.

Para mostrar la etiqueta **solo mientras el elemento está truncado**, usa `useHubOverflowTooltip`. Sigue el truncado según cambia y obtiene su tooltip de `HUB_TOOLTIP_ADAPTER`:

```tsx
const tooltip = useHubOverflowTooltip(item.label);

return (
	<span className="label" {...tooltip}>
		{item.label}
	</span>
);
```

El elemento sobre el que se pasa el ratón y el que se mide pueden ser distintos. Cuando es una caja hija la que recorta el texto, apunta `measure` a ella con un selector CSS, que se resuelve dentro del elemento:

```tsx
const tooltip = useHubOverflowTooltip(item.label, { measure: '.chip__title' });

return (
	<div className="chip" {...tooltip}>
		<span className="chip__icon" />
		<span className="chip__title">{item.label}</span>
	</div>
);
```

Sin `measure`, o si no coincide con nada, se mide el propio elemento.

Se tematiza desde cualquier ámbito con las variables `--hub-tooltip-*`:

```css
.my-scope {
	--hub-tooltip-bg: var(--hub-sys-color-primary);
	--hub-tooltip-color: #fff;
	--hub-tooltip-border-radius: 999px;
	--hub-tooltip-opacity: 1;
}
```

Tokens disponibles: `--hub-tooltip-bg`, `--hub-tooltip-color`, `--hub-tooltip-opacity`, `--hub-tooltip-padding-x`, `--hub-tooltip-padding-y`, `--hub-tooltip-border-radius`, `--hub-tooltip-font-size`, `--hub-tooltip-font-weight`, `--hub-tooltip-line-height`, `--hub-tooltip-max-width`, `--hub-tooltip-zindex`, `--hub-tooltip-transition-duration`, `--hub-tooltip-shadow`, `--hub-tooltip-font-family`, `--hub-tooltip-white-space`, `--hub-tooltip-text-align`.

`--hub-tooltip-white-space` y `--hub-tooltip-text-align` se ponen en el elemento que tiene el tooltip: la burbuja vive en `<body>`, fuera de los estilos de tu componente.

#### Adaptador de tooltip para otras bibliotecas (`hubTooltipAdapter`)

El mismo tooltip se ofrece como adaptador, para que otras bibliotecas puedan usarlo sin depender de este paquete:

```tsx
import { hubTooltipAdapter } from 'react-hub-ui-utils';
import { HubBadgeTooltipProvider } from 'react-hub-ui-badges';
import { HubBreadcrumbTooltipProvider } from 'react-hub-ui-breadcrumbs';

<HubBadgeTooltipProvider adapter={hubTooltipAdapter}>
	<HubBreadcrumbTooltipProvider adapter={hubTooltipAdapter}>
		<App />
	</HubBreadcrumbTooltipProvider>
</HubBadgeTooltipProvider>;
```

Dentro de este paquete, `useHubOverflowTooltip` lee `HUB_TOOLTIP_ADAPTER`, que por defecto es `hubTooltipAdapter`. Se sustituye en toda la aplicación o en un subárbol con `HubTooltipProvider`:

```tsx
import { HubTooltipProvider, type HubTooltipAdapter } from 'react-hub-ui-utils';

const myTooltip: HubTooltipAdapter = {
	attach(host, text, options) {
		/* … devuelve un HubTooltipHandle con update(text) y destroy() */
		return { update: () => {}, destroy: () => {} };
	}
};

<HubTooltipProvider adapter={myTooltip}>
	<App />
</HubTooltipProvider>;
```

También están disponibles el motor `HubTooltipController`, `hubTooltipTextOf(element)` y los tipos `HubTooltipAdapter`, `HubTooltipHandle`, `HubTooltipOptions` y `HubTooltipPlacement`.

### 🔢 Primitivas de rejilla

La aritmética de una hoja de celdas, sin DOM y sin framework: dónde va el cursor en un borde, qué rectángulo describen dos esquinas, qué celda tapa un bloque combinado y qué filas y columnas merece la pena pintar. `react-hub-ui-spreadsheet` está construida sobre ellas.

```ts
import {
	resolveGridIntent,
	moveGridFocus,
	gridRangeBetween,
	buildSpanMap,
	anchorOf,
	gridWindow,
	growWindowToSpans
} from 'react-hub-ui-utils';

// Una tecla leída como intención. En un manejador de React, pasa event.nativeEvent.
const intent = resolveGridIntent(event.nativeEvent, { pageSize: 20 });

// El cursor al final de una fila
const next = moveGridFocus(cursor, { row: 0, col: 1 }, bounds, { horizontal: 'continuous' });

// Una selección guardada como dos esquinas
const range = gridRangeBetween(anchor, cursor);

// Bloques combinados: el cursor cae en el bloque y nunca dentro
const spans = buildSpanMap([{ row: 4, col: 0, rowSpan: 3, colSpan: 2 }]);
const landing = anchorOf(spans, cursor);

// Solo lo que cubre la vista, ampliado hasta pintar entero cada bloque que toca
const visible = growWindowToSpans(
	gridWindow({ offset: scrollTop, viewport: height, sizes: 32, count: rows.length, pinned: 1 }),
	blocks,
	'row',
	32,
	{ count: rows.length, pinned: 1 }
);
```

También se exportan `resolveGridEdge`, `isWithinGridRange`, `gridRangeCells`, `gridRangeSize`, `clampGridRange`, `spanAt`, `isCovered`, `coversRange`, `gridCellTabIndex` y los tipos `HubGridCoords`, `HubGridBounds`, `HubGridRange`, `HubGridSpan`, `HubGridSpanMap`, `HubGridWrap`, `HubGridEdge`, `HubGridIntent`, `HubGridWindow` y `HubGridTrackSizes`.

Para una selección de varios rectángulos: `isWithinGridSelection`, `addGridRange`, `gridSelectionCells`, `gridSelectionSize`, `gridSelectionBounds`, `clampGridSelection` y `gridSelectionTable`. La última dice si una selección disjunta se puede copiar: se puede cuando los rectángulos se alinean, y devuelve `null` cuando no hay tabla que escribir.

## 🚀 Instalación

```bash
npm install react-hub-ui-utils
# o
yarn add react-hub-ui-utils
```

Requiere `react` y `react-dom` 18 o posterior. `ng-hub-ui-ds` es opcional.

## 📖 Uso Rápido

```tsx
import { useEffect, useRef } from 'react';
import { getFocusableBoundaryElements, hubGet, toInteger, ucfirst, useHubScrollBar } from 'react-hub-ui-utils';

export function Example({ user }: { user: { name?: string } }) {
	const container = useRef<HTMLDivElement>(null);
	const scrollBar = useHubScrollBar();

	useEffect(() => {
		const [first, last] = getFocusableBoundaryElements(container.current!);
		const value = toInteger('42');
	}, []);

	const openOverlay = () => {
		const revert = scrollBar.hide();
		// Llama a revert() cuando se cierre el overlay
	};

	return (
		<div ref={container}>
			<h1>{ucfirst('bienvenida')}</h1>
			<p>{hubGet(user, 'name', 'Sin nombre')}</p>
			<button type="button" onClick={openOverlay}>
				Abrir
			</button>
		</div>
	);
}
```

## Glass

Bajo la capa glass de `ng-hub-ui-ds` (un ancestro con `data-hub-glass` o `data-theme="glass"`), el contenedor del overlay lee la opacidad, el brillo, el desenfoque y el borde de la capa. Sin ella, el contenedor conserva su fondo opaco. Un panel que ya se viste de cristal, como el panel desplegable de `react-hub-ui-buttons`, no se duplica: el contenedor quita su fondo, desenfoque y sombra.

`HubGlassLightProvider` hace que el brillo de cada `.hub-glass-surface` siga al puntero. Escribe `--hub-glass-light-x` y `--hub-glass-light-y` en píxeles en cada superficie de cristal bajo el puntero y las quita cuando el puntero sale. Intensidad, tamaño y color se quedan en CSS (`--hub-sys-glass-light-*`). No hace nada en el servidor ni para quien prefiere movimiento reducido.

```tsx
import { HubGlassLightProvider } from 'react-hub-ui-utils';

<HubGlassLightProvider>
	<App />
</HubGlassLightProvider>;
```

## 🌐 Internacionalización (i18n)

Registra tus diccionarios con un proveedor y resuelve claves en tus componentes. Cuando cambian los textos activos, los componentes que usan `useHubTranslation()` se vuelven a pintar.

### `HubTranslationProvider`

| Prop               | Tipo                                  | Por defecto | Descripción                                                               |
| ------------------ | ------------------------------------- | ----------- | ------------------------------------------------------------------------- |
| `dictionaries`     | `Record<string, Record<string, any>>` |             | Textos por idioma                                                         |
| `language`         | `string`                              |             | Idioma en uso; si se omite, el de respaldo                                |
| `fallbackLanguage` | `string`                              | `'en'`      | Idioma que completa lo que le falte al que está en uso                    |
| `store`            | `HubTranslationStore`                 |             | Almacén creado con `createHubTranslation()`; el resto de props se ignoran |

La configuración también se expone en el contexto `HUB_TRANSLATION_CONFIG`.

### `HubTranslationAdapterProvider`

Se usa cuando la aplicación ya tiene sus traducciones, por ejemplo con i18next u otro almacén. `source` es algo con `subscribe` que emite diccionarios completos, lo mismo con un `namespace` y `overrides`, o una función que crea cualquiera de los dos. Se lee una vez, y todas las bibliotecas de Hub UI reciben los cambios de idioma.

```tsx
import i18next from 'i18next';
import { HubTranslationAdapterProvider, type HubTranslationSource } from 'react-hub-ui-utils';

const source: HubTranslationSource = {
	subscribe(next) {
		const emit = () => next(i18next.getResourceBundle(i18next.language, 'translation'));
		emit();
		i18next.on('languageChanged', emit);

		return { unsubscribe: () => i18next.off('languageChanged', emit) };
	}
};

<HubTranslationAdapterProvider source={source}>
	<App />
</HubTranslationAdapterProvider>;
```

Se exportan los tipos del adaptador: `HubTranslationSource`, `HubTranslationOverrides`, `HubTranslationAdapterConfig`, `HubTranslationAdapterFactory`, y el contexto `HUB_TRANSLATION_SOURCE`.

### `HUB_TRANSLATION_PREFIX`

Contexto que limita las búsquedas de una biblioteca a un espacio de nombres `HUBUI.<BIBLIOTECA>.*`. `translate` busca primero la clave con prefijo y después la clave sola, así que un diccionario plano sigue funcionando.

```tsx
<HUB_TRANSLATION_PREFIX.Provider value="HUBUI.TABLE">{children}</HUB_TRANSLATION_PREFIX.Provider>
```

### `useHubTranslation()`

```ts
const {
	defaultTranslations, // diccionarios tal como se configuraron
	translations, // textos en uso
	translationObserver, // emite cuando cambian los textos
	initialize, // vuelve a los textos del idioma configurado
	getTranslation, // (key) lee un texto, con rutas con puntos
	setTranslations, // (translations) sustituye los textos sobre los de respaldo
	translate // (key, params?) traduce y rellena los huecos
} = useHubTranslation();
```

```ts
translate('greeting');
translate('greeting', { name: 'Carlos' });
translate('greeting', "{name: 'Carlos'}"); // parámetros escritos como texto
```

Los huecos usan la sintaxis `{{name}}`. Una clave sin traducción da una cadena vacía. `hubTranslate(labels, key, params, prefix)` hace lo mismo con los textos que le pases, y `createHubTranslation(config)` crea un almacén para cambiar los textos desde fuera de React.

### Utilidades de apoyo

- `getValue(target, key)`: lee un valor anidado por una clave con puntos
- `interpolateString(expr, params)`: sustituye los huecos `{{token}}` de una cadena
- `equals(o1, o2)`: comparación profunda

## 📊 API de Utilidades

### Funciones de Conversión

- `toInteger(value: any): number`: convierte a entero
- `toString(value: any): string`: convierte a cadena, con null y undefined
- `getValueInRange(value: number, max: number, min?: number): number`: limita un valor a un rango
- `padNumber(value: number): string`: añade un cero delante

### Funciones de Validación

- `isString(value): value is string`
- `isNumber(value): value is number`
- `isInteger(value): value is number`
- `isDefined(value): boolean`: ni null ni undefined
- `isPromise<T>(v): v is Promise<T>`

### Funciones de Cadenas

- `regExpEscape(text)`: escapa los caracteres especiales de una RegExp
- `removeAccents(str)`: quita los acentos
- `interpolateString(expr?, params?, templateMatcher?)`: sustituye los huecos `{{ token }}`
- `generateUniqueId(length)`: id alfanumérico aleatorio, para un nodo del DOM que lo necesite

### Funciones de Objetos

- `equals(o1, o2)`: igualdad profunda
- `getValue(target, key)`: lee un valor anidado por una clave con puntos
- `isObject(item)`: si es un objeto que no es un array
- `mergeDeep(target, source)`: fusión recursiva

### Hooks

- `useHubDebouncedValue(value, delay?)`: el valor cuando deja de cambiar
- `useHubControlled(controlled, initial, onChange)`: un valor que puede controlar quien usa el componente o quedar dentro
- `useHubEvent(handler)`: una función que nunca cambia y llama al último manejador
- `useHubHandle(ref, handle)`: da a una `ref` un objeto que dura lo que el componente, con métodos que usan su último pintado
- `useHubId(prefix?)`: un id igual en servidor y navegador que sirve en un selector CSS
- `useHubLayoutEffect`: `useLayoutEffect` en el navegador, nada en el servidor
- `useHubUnwrapAsync(source)`: el último valor de una promesa o de algo suscribible

### Ayudas para pintar

- `hubClassNames(...names)`: une nombres de clase, o `undefined` si no aplica ninguno
- `hubMergeRefs(...refs)` / `hubMergeProps(...sets)`: unen los refs o las props de varios hooks para un elemento
- `HubHost`: pinta un elemento raíz con un nombre de etiqueta propio (`as`), como `hub-badge`
- `HubLinkProvider` / `useHubLink()`: hacen que los enlaces internos naveguen con tu router
- `HubOutletProvider` / `useHubOutlet()` / `hubOutlet()`: dónde se pinta lo que se abre desde código (diálogos, toasts, menús), para que lea tus contextos
- `HubOutletScope` / `useHubOutletScope()`: para un componente que deja que un adaptador pinte sus controles. Pasa el outlet al adaptador y lo que pinte leerá los contextos del componente
- `HubEmitter`, `hubStreamOf`, `isHubSubscribable` y los tipos `HubStream`, `HubSubscribable`, `HubSubscription`

### Funciones de DOM

- `closest(element, selector?): HTMLElement | null`
- `reflow(element): DOMRect | null`: fuerza un reflow del navegador
- `getActiveElement(root?): Element | null`: incluye el shadow DOM

### Resolución de acentos

- `resolveHubAccent(value): string | null`: una palabra suelta pasa a `var(--hub-sys-color-<nombre>, <nombre>)`, un `#hex` / `rgb()` / `oklch()` / `var()` literal se deja igual, y un valor vacío da `null`

### Funciones de color

- `parseColor(value): HubRgb | null`: lee hex (3/4/6/8), `rgb()`, `hsl()`, `oklch()`, `oklab()`, los 148 colores CSS con nombre y `transparent`, en sintaxis moderna y antigua. Sin DOM, así que funciona en servidor. Devuelve `null` en lo que no puede resolver, `var()` y `currentColor` incluidos
- `toRgb(color): HubRgb | null`
- `toHex(color): string | null`: `#rrggbb`, o `#rrggbbaa` si es translúcido
- `isValidColor(value): boolean`
- `HUB_NAMED_COLORS`: los 148 colores CSS con nombre

### Funciones de contraste

- `relativeLuminance(color): number | null`: luminancia relativa WCAG 2, de 0 a 1
- `contrastRatio(a, b): number | null`: ratio de contraste WCAG 2, de 1 a 21
- `contrastAPCA(text, background): number | null`: contraste APCA, sensible a la polaridad
- `compositeOver(foreground, background): HubColor`: mezcla translúcido sobre opaco
- `readableOn(background, metric?): string`: negro o blanco, el que se lea mejor. El valor por defecto, `'lightness'`, es la misma decisión que toma `--hub-sys-color-*-on` en CSS; también hay `'apca'` y `'wcag'`
- `HUB_INK_LIGHTNESS_THRESHOLD`: la luminosidad OKLCh a partir de la cual una superficie lleva tinta oscura

### Funciones OKLCh

- `rgbToOklch(color)` / `oklchToRgb(color)`: conversiones en el espacio en el que mezcla el sistema de diseño
- `maxSrgbChroma(l, h)`: croma máximo dentro de sRGB para un tono y una luminosidad. A L 0,578 el azul llega a 0,232 y el ámbar solo a 0,119, así que una paleta no puede dar el mismo croma a todos los tonos
- `isInSrgbGamut(color)`: si el color sobrevive al paso a sRGB
- `clampToSrgbGamut(color)`: reduce el croma hasta que cabe, sin tocar luminosidad ni tono

### Derivación de paletas

Un color de marca, la paleta entera.

- `harmoniseSemantics(primary, options?): HubSemanticPalette | null`: gira `success`, `warning`, `danger` e `info` hacia el tono de la marca y devuelve valores hex. La luminosidad se queda donde la tenía el ancla, salvo que el tono nuevo se lea peor con su tinta; entonces se aleja de ella lo mínimo para recuperar el ratio. El croma solo se reduce cuando el tono nuevo no lo admite dentro de sRGB
- `tintNeutrals(primary, options?): HubNeutralRamp | null`: inclina igual la rampa de grises (`100` … `900`), conservando la luminosidad de cada paso
- `HUB_MAX_HUE_SHIFT` (15): cuánto puede girar un rol, en grados. Success y danger están a 135,8° en OKLCh y una persona con deuteranopia los separa solo por el tono. Un tono de marca entre ambos tira de los dos hacia dentro, así que la distancia se cierra hasta el doble del límite; a 22,9° llegaría al mínimo de 90°, y con 15° el peor caso queda en 105,8°
- `HUB_MAX_NEUTRAL_CHROMA` (0,015): el croma máximo de un neutro teñido. En la rampa del sistema de diseño `gray-600` mide 0,0165 y `gray-500` 0,0145
- `HUB_SEMANTIC_ANCHORS` / `HUB_NEUTRAL_ANCHORS`: los puntos de partida sin teñir
- Tipos: `HubSemanticRole`, `HubSemanticPalette`, `HubNeutralStep`, `HubNeutralRamp`, `HubHarmoniseOptions`, `HubTintNeutralsOptions`

```ts
import { harmoniseSemantics, tintNeutrals } from 'react-hub-ui-utils';

harmoniseSemantics('#6f42c1');
// { success: '#00866b', warning: '#ffbf71', danger: '#d8336b', info: '#4bc5ff' }

tintNeutrals('#6f42c1'); // grises que tiran a violeta, croma nunca por encima de 0.015
```

Una marca sin tono propio (un gris puro) deja los dos conjuntos como estaban.

### Funciones de foco

- `getFocusableBoundaryElements(element)`: primer y último elemento enfocable
- `hubFocusTrap(element, refocusOnClick?): () => void`: atrapa el foco y devuelve la función que quita la trampa
- `FOCUSABLE_ELEMENTS_SELECTOR`: selector CSS de elementos enfocables

### Arrastrar y soltar

La parte común del arrastrar y soltar nativo de HTML5. Los tiradores, marcadores y vistas previas se quedan en cada biblioteca.

- `hubDragDrop` (un `HubDragDrop`) y `useHubDragDrop()`: un coordinador para toda la página. Un arrastre cruza dos componentes y el `dataTransfer` nativo no se puede leer durante `dragover`, así que el coordinador compartido guarda qué se arrastra y desde dónde. Los propietarios llaman a `register()` / `unregister()`; `begin()`, `setTarget()`, `end()` y los valores `active` / `target` / `isDragging` informan del arrastre. `canDrop()`, `refreshSource()`, `requestCommit()` y `resolveTargetAt()` cubren los arrastres entre propietarios. Nunca cambia tus colecciones
- `moveItemInArray`, `transferArrayItem`, `copyArrayItem`: movimientos de arrays
- `clamp`, `computeTargetIndex`, `toAbsoluteIndex`, `containsNode`: cuentas de índices para listas paginadas y anidadas
- `resolveDropPosition(...)` con `DropRect` y `DragAxis`: `'before'` o `'after'`, en eje vertical, horizontal o de rejilla
- `createNativeDragImage(render, context, container?, outlet?)`: pinta la vista previa del arrastre y devuelve `{ node, destroy }`, o `null`
- `createPointerDragSession(config)`: alternativa con Pointer Events para pantallas táctiles
- Tipos: `DropPosition`, `DragPointerMode`, `DragContainerRef`, `ActiveDrag`, `DragTarget`, `DragRegistration`, `DragImageResult`, `PointerDragSession`, `PointerDragSessionConfig`

### Mensajes de los campos de formulario

- `HUB_FIELD_FEEDBACK`: contexto con el que un contenedor decide dónde muestran su mensaje de validación los campos de dentro: `'bottom'`, bajo el control, o `'tooltip'`, donde el campo se marca en el color de peligro y el mensaje se abre al pasar el ratón. `react-hub-ui-forms` lo respeta
- Tipo: `HubFieldFeedbackPlacement` (`'bottom' | 'tooltip'`)

### Hooks de tooltip

- `useHubTooltip(text, options?)`: tooltip al pasar el ratón y al recibir el foco, que se voltea en los bordes de la ventana. Opciones: `placement`, `delay`, `showDelay`, `offset`
- `useHubOverflowTooltip(text?, options?)`: tooltip solo mientras la etiqueta está truncada. Opciones: `placement`, `measure`, `showDelay`
- `HubTooltipProvider` y `HUB_TOOLTIP_ADAPTER`: sustituyen el tooltip que hay detrás de `useHubOverflowTooltip`

### Overlay

```ts
const overlay = useHubOverlay(); // o createHubOverlay()
overlay.create(config?); // OverlayRef
overlay.position(); // OverlayPosition
```

Miembros de `OverlayRef`:

| Miembro                     | Descripción                                                             |
| --------------------------- | ----------------------------------------------------------------------- |
| `attach(content?)`          | Pinta contenido de React y devuelve el elemento contenedor              |
| `container`                 | Elemento contenedor, o `null` antes de `attach` y después de `dispose`  |
| `getConfig()`               | La configuración                                                        |
| `detach()`                  | Saca el contenido sin destruir                                          |
| `dispose()`                 | Cierra y quita todo                                                     |
| `hasAttached()`             | Si está abierto                                                         |
| `updatePosition()`          | Lo vuelve a colocar                                                     |
| `onBackdropClick(callback)` | Clics en el fondo; manda el último callback                             |
| `onKeydown(callback)`       | Teclas mientras es el overlay de más arriba, así Escape solo cierra uno |

`OverlayConfig`: `hasBackdrop` (`false`), `backdropClass`, `positionStrategy`, `width`, `height`, `panelClass`, `zIndex`, `host`, `topLayer` (`false`).

`OverlayPosition`: `flexibleConnectedTo(element | ref)`, `withPositions(positions)`, `withDirection('ltr' | 'rtl' | null)`, `onPositionChange(callback)` y `origin`.

`HUB_DROPDOWN_POSITIONS` es una lista preparada para un desplegable: debajo del origen, encima cuando no cabe, expresada en términos lógicos para que sirva en las dos direcciones de texto.

```ts
import { HUB_DROPDOWN_POSITIONS } from 'react-hub-ui-utils';

overlay
	.position()
	.flexibleConnectedTo(origin)
	.withPositions([...HUB_DROPDOWN_POSITIONS]);
```

#### Ajuste a la ventana

La aritmética que hay detrás del overlay y del tooltip. Recibe números, no toca el DOM y funciona en servidor.

```ts
import { hubAnchorToViewport, hubToAnchorSide, hubToPhysicalSide, hubViewportOf } from 'react-hub-ui-utils';

const rtl = getComputedStyle(host).direction === 'rtl';

const placed = hubAnchorToViewport({
	anchor: host.getBoundingClientRect(),
	box: { width: panel.offsetWidth, height: panel.offsetHeight },
	viewport: hubViewportOf(panel), // null en servidor: nada se voltea
	side: hubToAnchorSide('bottom', rtl),
	align: 'start', // lógico: se refleja en RTL
	offset: 8,
	margin: 0,
	rtl
});

// placed.x / placed.y son coordenadas de la ventana
panel.dataset['side'] = hubToPhysicalSide(placed.side, rtl);
```

Se respeta el lado pedido salvo que la caja no quepa y el contrario tenga más sitio. También se exportan `hubFitsInViewport`, `hubClampToViewport` y `hubOppositeSide`.

#### ScrollBar

`createHubScrollBar(document?)` y `useHubScrollBar()` dan `hide()`, que devuelve la función que restaura la barra.

#### PopupService

```ts
class PopupService<Props> {
	constructor(window, options?: { container?: HTMLElement; outlet?: HubOutlet });
	open(content?, context?, animation?): { windowRef: { element; setProps(props) }; transition$: HubStream<void> };
	close(animation?): HubStream<void>;
}
```

`content` es un nodo o una función que recibe `context`.

### Utilidades de transición

- `hubRunTransition(element, startFn, options)`: ejecuta una transición y devuelve un `HubStream<void>`
- `hubCompleteTransition(element)`: termina la transición en curso de un elemento

## 🎨 Componentes de Apoyo

Esta biblioteca no tiene componentes visuales. Los demás paquetes de Hub UI usan sus utilidades:

| Utilidad          | Descripción                              | Usada por                      |
| ----------------- | ---------------------------------------- | ------------------------------ |
| Overlay           | Posicionamiento flexible de overlays     | buttons, forms, nav, paginable |
| Focus Trap        | Gestión del foco en modales              | modal                          |
| Scrollbar         | Compensación de la barra de scroll       | modal                          |
| Popup Service     | Anfitrión de popups creados desde código | tu aplicación                  |
| Transiciones      | Animaciones                              | modal, portal                  |
| Ayudas de valores | `hubGet`, `ucfirst`, `hubTranslate`      | paginable                      |

## 🤝 Compatibilidad

- React 18 o posterior
- Navegadores: Chrome 90+, Firefox 88+, Safari 14+, Edge 90+

## 🛠️ Desarrollo

El repositorio contiene todos los paquetes de Hub UI:

```bash
git clone https://github.com/hub-env/hub-ui.git
cd hub-ui
npm install
npm run react:build utils
npx vitest run -c react/vitest.config.mjs react/utils
npm run format:check
```

## 🧪 Testing

```ts
import { describe, expect, it } from 'vitest';
import { createHubScrollBar, hubGet, isString, toInteger } from 'react-hub-ui-utils';

describe('react-hub-ui-utils', () => {
	it('convierte valores con seguridad', () => {
		expect(toInteger('42')).toBe(42);
		expect(toInteger('invalid')).toBe(NaN);
		expect(isString('hello')).toBe(true);
		expect(isString(42)).toBe(false);
	});

	it('restaura la barra de scroll', () => {
		const revert = createHubScrollBar().hide();

		expect(typeof revert).toBe('function');
		revert();
	});

	it('lee propiedades anidadas con seguridad', () => {
		const data = { user: { name: 'John' } };

		expect(hubGet(data, 'user.name')).toBe('John');
		expect(hubGet(data, 'user.age', 0)).toBe(0);
	});
});
```

## 📋 Changelog

Consulta [CHANGELOG.md](./CHANGELOG.md). La versión mayor del paquete es la versión mayor de React para la que está escrito, así que los cambios incompatibles salen en una versión menor y se explican en [BREAKING_CHANGES.md](./BREAKING_CHANGES.md).

### Servicios de traducción externos

Las aplicaciones con su propia biblioteca de traducción pueden conectarla con `HubTranslationAdapterProvider`, o pasar un espacio de nombres a `setTranslations()` cuando cambie el idioma. Bibliotecas como Paginable leen de ahí sus textos; su README dice qué espacio de nombres espera cada una.

## 🐛 Soporte e incidencias

- [Informar de un error](https://github.com/hub-env/hub-ui/issues)
- [Pedir una funcionalidad](https://github.com/hub-env/hub-ui/issues/new?template=feature_request.yml)
- [Repositorio](https://github.com/hub-env/hub-ui)
- **Autor**: [Carlos Morcillo](https://www.carlosmorcillo.com)

## ☕ Apoya el proyecto

Si Hub UI te ha sido útil, puedes apoyar su desarrollo:

[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20A%20Coffee-support-yellow.svg?style=flat-square&logo=buy-me-a-coffee)](https://buymeacoffee.com/carlosmorcillo)
[![Sponsor](https://img.shields.io/badge/Sponsor-GitHub-red.svg?style=flat-square&logo=github)](https://github.com/sponsors/carlos-morcillo)

Tu apoyo ayuda a:

- 🚀 Mantener el proyecto activo
- 🐛 Corregir errores antes
- ✨ Desarrollar nuevas funciones
- 📚 Mejorar la documentación

## 🤝 Contribuciones

Las contribuciones son bienvenidas:

1. 🍴 Haz un fork del repositorio
2. 🌿 Crea una rama para tu funcionalidad (`git checkout -b feature/new-utility`)
3. ✍️ Haz commit de tus cambios (`git commit -am 'feat: add new utility'`)
4. 📤 Sube la rama (`git push origin feature/new-utility`)
5. 🔄 Abre un Pull Request

Consulta la [guía de contribución](https://github.com/hub-env/hub-ui/blob/main/CONTRIBUTING.md).

## 💼 Soporte comercial

Estas bibliotecas las mantiene [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), arquitecto frontend freelance que trabaja con equipos que desarrollan y mantienen aplicaciones React y Angular.

Si tu equipo depende de Hub-UI y necesita más de lo que puede resolver un hilo de incidencias, ese es mi trabajo: auditorías de arquitectura, sistemas de diseño, migraciones de framework y mentoría de equipos. Para proyectos que además necesitan diseño y un equipo completo, los llevo a través de [Frog Hub](https://froghub.es), mi estudio de desarrollo.

Echa un vistazo a [los servicios](https://www.carlosmorcillo.com/servicios/) o [cuéntame tu proyecto](https://www.carlosmorcillo.com/contacto/).

## 📄 Licencia

MIT © Contribuidores de Hub UI

```
MIT License

Copyright (c) 2025 Hub UI Team

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

⭐ **Si te gusta este proyecto, ¡dale una estrella en GitHub!**

[![GitHub stars](https://img.shields.io/github/stars/hub-env/hub-ui.svg?style=social&label=Star)](https://github.com/hub-env/hub-ui)
