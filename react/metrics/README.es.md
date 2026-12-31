# react-hub-ui-metrics

**Español** | [English](./README.md)

[![npm](https://img.shields.io/npm/v/react-hub-ui-metrics.svg)](https://www.npmjs.com/package/react-hub-ui-metrics)
[![license](https://img.shields.io/npm/l/react-hub-ui-metrics.svg)](LICENSE)

Visualizaciones de valores de solo lectura para React: una barra de **progreso**, un **medidor**, un **anillo** circular y una **sparkline** en línea. Colores y medidas son variables CSS `--hub-*` tomadas de los tokens de diseño compartidos.

## Documentación y ejemplos en vivo

Este paquete forma parte de [Hub UI](https://hubui.dev/en/?framework=react), una colección de bibliotecas de componentes para Angular y React.

- Documentación: https://hubui.dev/en/metrics/overview/?framework=react
- Ejemplos en vivo: https://hubui.dev/en/metrics/examples/?framework=react
- Hub UI: https://hubui.dev/en/?framework=react
- Hub UI en GitHub (incidencias, hoja de ruta y cómo contribuir): https://github.com/hub-env/hub-ui

## 🧩 Familia de bibliotecas `react-hub-ui`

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
- [**react-hub-ui-metrics**](https://www.npmjs.com/package/react-hub-ui-metrics) ← Estás aquí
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

## 🚀 Inicio rápido

### 1. Instalación

```bash
npm install react-hub-ui-metrics react-hub-ui-utils
```

`react-hub-ui-utils` es una dependencia peer obligatoria (`>=19.0.0`). Hacen falta además `react` y `react-dom` 18 o posteriores.

> **Temas (recomendado):** instala los tokens de diseño compartidos para que todas las bibliotecas de Hub UI usen la misma paleta y los mismos colores de modo oscuro. Es una peer opcional y los componentes funcionan sin ella.
>
> ```bash
> npm install ng-hub-ui-ds
> ```
>
> ```css
> @import 'ng-hub-ui-ds/styles/tokens/hub-tokens.css';
> ```

### 2. Usa los componentes

```tsx
import { HubMeter, HubProgress, HubRing, HubSparkline } from 'react-hub-ui-metrics';
import 'react-hub-ui-metrics/styles.css';

export function Dashboard() {
	return (
		<>
			<HubProgress value={72} label="Upload" showValue color="info" />
			<HubMeter value={0.82} low={0.3} high={0.7} optimum={0.9} />
			<HubRing value={0.86} thresholds={{ low: 0.4, high: 0.75 }}>
				Score
			</HubRing>
			<HubSparkline values={[120, 132, 128, 150, 171, 165, 190]} showChange label="Visits" />
		</>
	);
}
```

---

## 📦 Descripción

`react-hub-ui-metrics` cubre los valores de solo lectura de un panel: una barra lineal, un medidor graduado, un anillo circular y una tendencia en línea. Comparten los tokens de diseño y cada uno lleva su contrato ARIA.

## 🎯 Componentes

Todos los componentes admiten además los atributos HTML de su raíz (`className`, `style`, `id`, `data-*`, eventos) y una `ref` a ese elemento.

### `<HubProgress>`

Barra de progreso determinada o indeterminada. Rol de la raíz: `progressbar`.

| Prop            | Tipo                   | Por defecto | Descripción                                                                                               |
| --------------- | ---------------------- | ----------- | --------------------------------------------------------------------------------------------------------- |
| `value`         | `number`               | `0`         | Valor actual en la escala `[0, max]`.                                                                     |
| `max`           | `number`               | `100`       | Límite superior de la escala.                                                                             |
| `indeterminate` | `boolean`              | `false`     | Anima la barra en bucle y quita `aria-valuenow`.                                                          |
| `color`         | `HubMetricsColor`      | `undefined` | Acento semántico (`primary`, `success`, `neutral`…) o cualquier color CSS. Si no se pasa, decide el tema. |
| `size`          | `'sm' \| 'md' \| 'lg'` | `'md'`      | Grosor de la barra.                                                                                       |
| `showValue`     | `boolean`              | `false`     | Muestra el porcentaje redondeado.                                                                         |
| `label`         | `string`               | `''`        | Nombre accesible (`aria-label`) y rótulo delante de la barra.                                             |

### `<HubMeter>`

Medidor con la semántica del `<meter>` de HTML; el color del relleno sigue la banda del valor. Rol de la raíz: `meter`.

| Prop      | Tipo     | Por defecto | Descripción                                                                                    |
| --------- | -------- | ----------- | ---------------------------------------------------------------------------------------------- |
| `value`   | `number` | `0`         | Medida actual.                                                                                 |
| `min`     | `number` | `0`         | Límite inferior de la escala.                                                                  |
| `max`     | `number` | `1`         | Límite superior de la escala.                                                                  |
| `low`     | `number` | `min`       | Límite superior de la zona baja.                                                               |
| `high`    | `number` | `max`       | Límite inferior de la zona alta.                                                               |
| `optimum` | `number` | punto medio | Punto preferido.                                                                               |
| `label`   | `string` | `''`        | Nombre accesible. Un `meter` solo recibe nombre de quien lo escribe, así que conviene pasarlo. |

La banda se publica en `data-band` (`low` / `optimum` / `high`) y usa `--hub-meter-low-bg`, `--hub-meter-optimum-bg` y `--hub-meter-high-bg`.

### `<HubRing>`

Una puntuación normalizada dibujada como arco SVG. Sus `children` son un rótulo en el centro. Rol de la raíz: `meter`.

| Prop         | Tipo                              | Por defecto | Descripción                                                                                 |
| ------------ | --------------------------------- | ----------- | ------------------------------------------------------------------------------------------- |
| `value`      | `number`                          | `0`         | Puntuación como proporción `0..1` o cifra `0..max`.                                         |
| `max`        | `number`                          | `1`         | El valor se mide contra él.                                                                 |
| `size`       | `number \| string`                | `undefined` | Diámetro (un número son píxeles). Si no se pasa, decide `--hub-ring-size` (`4rem`).         |
| `thickness`  | `number \| string`                | `undefined` | Grosor del trazo. Si no se pasa, decide `--hub-ring-thickness` (`0.5rem`).                  |
| `thresholds` | `{ low?: number; high?: number }` | `undefined` | Cambia el color del arco según la banda.                                                    |
| `showValue`  | `boolean`                         | `true`      | Muestra el porcentaje redondeado en el centro.                                              |
| `label`      | `string`                          | `''`        | Nombre accesible. Ni el rótulo ni el porcentaje sirven de nombre, así que conviene pasarlo. |

### `<HubSparkline>`

Una serie corta dibujada como línea o barras, con el último valor destacado y, si se pide, el cambio respecto al primero. El dibujo se oculta a los lectores de pantalla y la raíz es una imagen con una frase por nombre, así que la tendencia no depende del color.

| Prop            | Tipo                | Por defecto                                 | Descripción                                                                |
| --------------- | ------------------- | ------------------------------------------- | -------------------------------------------------------------------------- |
| `values`        | `readonly number[]` | `[]`                                        | Serie, del más antiguo al más reciente. Se ignoran los valores no finitos. |
| `labels`        | `readonly string[]` | `[]`                                        | Rótulo de cada valor, mostrado como tooltip nativo.                        |
| `type`          | `'line' \| 'bar'`   | `'line'`                                    | Línea, o una barra por valor sobre la línea del cero.                      |
| `showChange`    | `boolean`           | `false`                                     | Escribe el cambio con flecha y signo.                                      |
| `lowerIsBetter` | `boolean`           | `false`                                     | Pinta una bajada como buena y una subida como mala.                        |
| `label`         | `string`            | `''`                                        | Qué mide la serie; va delante del resumen.                                 |
| `summaryLabel`  | `string`            | `'Trend: from {first} to {last}, {change}'` | Frase que se lee. Se pasa ya traducida.                                    |
| `locale`        | `string`            | `'en-US'`                                   | Configuración regional con la que se escriben las cifras.                  |

El cambio es un porcentaje del primer valor, o la diferencia absoluta si ese valor es `0`. La raíz lleva `hub-sparkline--up`, `--down` o `--flat`, y `hub-sparkline--positive`, `--negative` o `--neutral`.

---

## 🎨 Estilos

La hoja se importa una vez: `import 'react-hub-ui-metrics/styles.css'`.

Cada detalle visual es una propiedad personalizada CSS `--hub-*`. Cada componente
declara sus valores por defecto en su propio elemento anfitrión, con especificidad cero
(`:where(.hub-ring)` y sus hermanos), así que un valor puesto **en el elemento** gana al heredado de un
ancestro pelado. Define los tokens en el elemento del componente,
o en un wrapper que _apunte a los componentes como descendientes_
(`.wrapper :where(.hub-ring) { … }`) — que es justo lo que emite el mixin
`hub-metrics-theme()`. Para `<HubProgress>` prefiere la prop `color` por instancia
para tintes semánticos puntuales.

### `hub-progress`

| Token                         | Por defecto               | Descripción                                                                                               |
| ----------------------------- | ------------------------- | --------------------------------------------------------------------------------------------------------- |
| `--hub-progress-accent`       | `--hub-sys-color-primary` | Acento raíz del que derivan los demás slots; es lo que escriben la prop `color` y el `$accent` del mixin. |
| `--hub-progress-track-bg`     | tinte del acento          | Fondo de la pista.                                                                                        |
| `--hub-progress-indicator-bg` | `--hub-progress-accent`   | Color del indicador relleno.                                                                              |
| `--hub-progress-height`       | `0.5rem`                  | Grosor de la barra.                                                                                       |
| `--hub-progress-radius`       | `50rem`                   | Radio de las esquinas.                                                                                    |

### `hub-meter`

| Token                    | Por defecto               | Descripción                        |
| ------------------------ | ------------------------- | ---------------------------------- |
| `--hub-meter-track-bg`   | neutro sutil              | Fondo de la pista.                 |
| `--hub-meter-low-bg`     | `--hub-sys-color-danger`  | Relleno "por debajo del objetivo". |
| `--hub-meter-optimum-bg` | `--hub-sys-color-success` | Relleno "en el objetivo".          |
| `--hub-meter-high-bg`    | `--hub-sys-color-warning` | Relleno "por encima del objetivo". |
| `--hub-meter-height`     | `0.5rem`                  | Grosor de la barra.                |
| `--hub-meter-radius`     | `50rem`                   | Radio de las esquinas.             |

### `hub-ring`

| Token                      | Por defecto               | Descripción                          |
| -------------------------- | ------------------------- | ------------------------------------ |
| `--hub-ring-size`          | `4rem`                    | Diámetro exterior.                   |
| `--hub-ring-thickness`     | `0.5rem`                  | Grosor del trazo.                    |
| `--hub-ring-track`         | neutro sutil              | Trazo de la pista (sin rellenar).    |
| `--hub-ring-indicator`     | `--hub-sys-color-primary` | Trazo del indicador.                 |
| `--hub-ring-caption-color` | `--hub-sys-text-body`     | Color del rótulo central.            |
| `--hub-ring-low-color`     | `--hub-sys-color-danger`  | Trazo por debajo del umbral bajo.    |
| `--hub-ring-high-color`    | `--hub-sys-color-success` | Trazo en/por encima del umbral alto. |

### `hub-sparkline`

| Token                          | Por defecto                 | Descripción                                                                          |
| ------------------------------ | --------------------------- | ------------------------------------------------------------------------------------ |
| `--hub-sparkline-width`        | `6rem`                      | Ancho del gráfico.                                                                   |
| `--hub-sparkline-height`       | `2rem`                      | Alto del gráfico.                                                                    |
| `--hub-sparkline-thickness`    | `2px`                       | Grosor de la línea; el punto del último valor mide el triple.                        |
| `--hub-sparkline-color`        | `--hub-sys-color-primary`   | Color de la línea.                                                                   |
| `--hub-sparkline-bar-color`    | tinte del color de la línea | Barras anteriores a la última.                                                       |
| `--hub-sparkline-highlight`    | `--hub-sparkline-color`     | Último punto o última barra.                                                         |
| `--hub-sparkline-positive`     | `--hub-sys-color-success`   | Indicador de cambio cuando el movimiento es el bueno.                                |
| `--hub-sparkline-negative`     | `--hub-sys-color-danger`    | Indicador de cambio cuando el movimiento es el malo.                                 |
| `--hub-sparkline-flat`         | `--hub-sys-text-muted`      | Indicador de cambio cuando primero y último son iguales.                             |
| `--hub-sparkline-change-color` | `--hub-sparkline-flat`      | Color resuelto del cambio; la clase de tono lo cambia por el positivo o el negativo. |

### Tematización Sass en una llamada

```scss
@use 'react-hub-ui-metrics/styles/index' as hub;

.app-dashboard {
	@include hub.hub-metrics-theme($accent: var(--hub-sys-color-info), $radius: 0.25rem);
}
```

## 💼 Soporte comercial

Estas bibliotecas las mantiene [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), arquitecto frontend freelance que trabaja con equipos que crean y mantienen aplicaciones web.

Si tu equipo depende de Hub-UI y necesita más de lo que resuelve una incidencia, ese es mi trabajo diario: auditorías de arquitectura, sistemas de diseño, migraciones y acompañamiento de equipos. Los proyectos que además necesitan diseño y un equipo completo los llevo a través de [Frog Hub](https://froghub.es), mi estudio de desarrollo.

Puedes ver [los servicios](https://www.carlosmorcillo.com/es/services/) o [contarme tu proyecto](https://www.carlosmorcillo.com/es/contact/).

## 📄 Licencia

MIT © [Carlos Morcillo Fernández](https://www.carlosmorcillo.com)
