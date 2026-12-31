# react-hub-ui-badges

**Español** | [English](./README.md)

[![NPM Version](https://img.shields.io/npm/v/react-hub-ui-badges.svg)](https://www.npmjs.com/package/react-hub-ui-badges)
[![React](https://img.shields.io/badge/React-18%2B-blue.svg)](https://react.dev)
[![License](https://img.shields.io/npm/l/react-hub-ui-badges.svg)](LICENSE)

Badges semánticos para React orientados a estados, contadores y tags removibles, con variables CSS y mixins SCSS públicos para familias de color personalizadas.

## Documentación y ejemplos

Este paquete forma parte de [Hub UI](https://hubui.dev/en/?framework=react), una colección de librerías de componentes para React.

- Docs: https://hubui.dev/en/badges/overview/?framework=react
- Ejemplos: https://hubui.dev/en/badges/examples/?framework=react
- Hub UI: https://hubui.dev/en/?framework=react
- Hub UI en GitHub (incidencias, roadmap y cómo contribuir): https://github.com/hub-env/hub-ui

## Familia de librerías `react-hub-ui`

Esta librería forma parte del ecosistema **Hub UI**:

- [react-hub-ui-action-sheet](https://www.npmjs.com/package/react-hub-ui-action-sheet)
- [react-hub-ui-avatar](https://www.npmjs.com/package/react-hub-ui-avatar)
- [react-hub-ui-badges](https://www.npmjs.com/package/react-hub-ui-badges) ← Estás aquí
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
- [react-hub-ui-toast](https://www.npmjs.com/package/react-hub-ui-toast)
- [react-hub-ui-utils](https://www.npmjs.com/package/react-hub-ui-utils)

## Características

- `HubBadge` para etiquetas, contadores, pills de estado, tags removibles y toggles interactivos.
- `HubChip` y `HubChipSet` para chips de filtro conmutables con selección única o múltiple.
- Seis tratamientos visuales: `solid`, `soft`, `outline`, `ghost`, `subtle`, `surface`.
- Nueve colores semánticos integrados — `primary`, `secondary`, `success`, `danger`, `warning`, `info`, `neutral`, `light`, `dark` — más nombres personalizados registrados y colores literales.
- Escala de tamaños `xs`–`lg` y formas `pill`, `rounded`, `square`.
- Dot de estado opcional, en línea o fijado a una esquina, y acción de cierre accesible; los iconos se proyectan como contenido.
- Mixins SCSS públicos en `react-hub-ui-badges/styles`: `hub-badge-theme` para retematizar los tokens del contenedor y `hub-badge-variant-rules` / `hub-badge-color-rules` para registrar colores semánticos personalizados.

## Instalación

```bash
npm install react-hub-ui-badges
```

Tokens compartidos opcionales:

```bash
npm install ng-hub-ui-ds
```

```css
@import 'ng-hub-ui-ds/styles/tokens/hub-tokens.css';
```

## Inicio rápido

```tsx
import { HubBadge } from 'react-hub-ui-badges';
import 'react-hub-ui-badges/styles.css';

export function Example() {
	return (
		<div className="d-flex flex-wrap gap-2 align-items-center">
			<HubBadge color="success" dot>
				Online
			</HubBadge>
			<HubBadge variant="soft" color="danger" removable removeLabel="Quitar filtro urgente">
				Urgente
			</HubBadge>
		</div>
	);
}
```

## API

### `HubBadge`

| Prop           | Tipo                       | Por defecto      |
| -------------- | -------------------------- | ---------------- |
| `variant`      | `HubBadgeVariant`          | `'solid'`        |
| `color`        | `HubBadgeColor`            | `'primary'`      |
| `size`         | `HubBadgeSize`             | `'md'`           |
| `shape`        | `HubBadgeShape`            | `'pill'`         |
| `dot`          | `boolean`                  | `false`          |
| `removable`    | `boolean`                  | `false`          |
| `removeLabel`  | `string`                   | `'Remove badge'` |
| `disabled`     | `boolean`                  | `false`          |
| `tooltip`      | `string`                   | `''`             |
| `interactive`  | `boolean`                  | `false`          |
| `active`       | `boolean`                  | `false`          |
| `dotOverlay`   | `boolean`                  | `false`          |
| `dotPlacement` | `HubBadgeOverlayPlacement` | `'top-end'`      |

Eventos: `onRemoved`, `onSelected` (al hacer clic / Enter / Espacio cuando `interactive`). Un `ref` da el elemento raíz.

Activa `interactive` para convertir el badge en un toggle; combínalo con `active` para
reflejar el estado pulsado (`--hub-badge-active-bg`). El rol, la parada de tabulación y
`aria-pressed` van en el elemento de contenido del badge, no en la raíz, así que un badge
`removable` mantiene su botón de descarte como control hermano en vez de anidarlo dentro
del toggle. `dotOverlay` fija el punto
de estado en una esquina (`dotPlacement`, desplazamiento vía `--hub-badge-overlay-offset`) en
lugar del punto en línea.

El icono no es una prop: ponlo como hijo junto a la etiqueta. El layout interno
(`--hub-badge-gap`, `--hub-badge-direction`, `--hub-badge-align`) los mantiene alineados:

```tsx
<HubBadge color="danger">
	<i className="fa-solid fa-bell"></i> 5 alertas
</HubBadge>
```

> Distribuye los badges con las utilidades flex estándar — `<div className="d-flex flex-wrap gap-2">` — en vez de un componente dedicado.

### `HubChip`

Chip de filtro interactivo y conmutable. Reutiliza el contrato de acento del badge para sus colores.

| Prop              | Tipo            | Por defecto     |
| ----------------- | --------------- | --------------- |
| `selected`        | `boolean`       | —               |
| `defaultSelected` | `boolean`       | `false`         |
| `leading`         | `ReactNode`     | —               |
| `value`           | `unknown`       | —               |
| `color`           | `HubBadgeColor` | `'primary'`     |
| `disabled`        | `boolean`       | `false`         |
| `removable`       | `boolean`       | `false`         |
| `removeLabel`     | `string`        | `'Remove chip'` |

Eventos: `onSelectedChange`, `onRemoved`, `onChipClick`. Un `ref` da `element` y `setSelected(selected)`, que cambia el estado sin avisar al conjunto.

Pasa un icono o avatar en la prop `leading`; la etiqueta son los hijos. El toggle es un `<button class="hub-chip__action">` de verdad —con `aria-pressed`,
Espacio y Enter— y el botón de descarte es su hermano, de modo que ambas acciones se anuncian
y se alcanzan por separado.

```tsx
const [onlyFailed, setOnlyFailed] = useState(false);

<HubChip
	selected={onlyFailed}
	onSelectedChange={setOnlyFailed}
	value="failed"
	color="danger"
	leading={<i className="fa-solid fa-triangle-exclamation" />}
>
	Fallidos
</HubChip>;
```

### `HubChipSet`

Agrupa chips en un conjunto de selección única o múltiple.

| Prop            | Tipo                     | Por defecto |
| --------------- | ------------------------ | ----------- |
| `selectionMode` | `'single' \| 'multiple'` | `'single'`  |
| `value`         | `unknown`                | —           |
| `defaultValue`  | `unknown`                | —           |

Evento: `onValueChange`. Un `ref` da el elemento raíz.

En modo `single`, `value` contiene el `value` del chip seleccionado; en modo `multiple`,
el array de valores seleccionados. Seleccionar un chip en modo `single` deselecciona a sus hermanos.

```tsx
const [status, setStatus] = useState<unknown>('open');

<HubChipSet value={status} onValueChange={setStatus}>
	<HubChip value="open">Abierto</HubChip>
	<HubChip value="done">Hecho</HubChip>
</HubChipSet>;
```

## Sinergia con el tooltip (opcional, agnóstica)

Por defecto el tooltip de desbordamiento usa el atributo nativo `title` del navegador —
**cero dependencias**. Para que todos los badges usen el tooltip de hub-ui, más rico y
tematizable, registra un adaptador una sola vez (por ejemplo el que publica `react-hub-ui-utils`):

```tsx
import { HubBadgeTooltipProvider } from 'react-hub-ui-badges';
import { hubTooltipAdapter } from 'react-hub-ui-utils';
import 'react-hub-ui-utils/styles.css';

<HubBadgeTooltipProvider adapter={hubTooltipAdapter}>
	<App />
</HubBadgeTooltipProvider>;
```

Quita el proveedor y los badges vuelven al tooltip nativo. Consulta la sección
[Sinergias y agnosticidad](../../README.es.md#sinergias-y-agnosticidad) del ecosistema
para el patrón completo.

## Colores semánticos personalizados

Cada color integrado —y cualquiera personalizado— se deriva de un único acento semántico.
Hay tres formas de registrar un color personalizado, de la más simple a la más explícita.

Registrar solo hace falta para un **nombre que quieras reutilizar**. `color`
acepta también un color literal escrito en el JSX — `#7c3aed`, `rgb(124 58 237)`,
`oklch(...)`, un color con nombre de CSS — y la familia de roles se deriva igual:

```tsx
<HubBadge color="#7c3aed">Puntual</HubBadge>
<HubBadge variant="soft" color="rebeccapurple">Color con nombre</HubBadge>
```

Una palabra suelta se resuelve como `var(--hub-sys-color-<nombre>, <nombre>)`, así que un
nombre no registrado sigue pintando cuando coincide con un color de CSS; un literal se usa
tal cual.

### 1. Solo el token de acento (sin SCSS)

Define `--hub-sys-color-<nombre>` en cualquier ámbito. El badge deriva automáticamente los
colores de los roles `soft`, `outline`, `subtle`, … en todas las variantes:

```scss
:root {
	--hub-sys-color-brand: #7c3aed;
}
```

```tsx
<HubBadge color="brand">Brand</HubBadge>
<HubBadge variant="soft" color="brand">Brand soft</HubBadge>
```

### 2. `hub-badge-color-rules` — familia completa del design system

Cuando ya publicas la familia completa de tokens `--hub-sys-color-<nombre>-*`, este helper
fija cada rol a ella. Ejecútalo dentro de un selector que apunte a `.hub-badge`:

```scss
@use 'react-hub-ui-badges/styles/index' as hub;

:root {
	--hub-sys-color-brand: #7c3aed;
	--hub-sys-color-brand-subtle: #ede9fe;
	--hub-sys-color-brand-emphasis: #5b21b6;
	--hub-sys-color-brand-border-subtle: #c4b5fd;
}

.hub-badge {
	@include hub.hub-badge-color-rules('brand');
}
```

### 3. `hub-badge-variant-rules` — valores explícitos

Para registrar una variante fijando uno o varios slots de rol **finales** a un valor diseñado,
pasa los overrides opcionales. Lo que omitas conserva la derivación automática en runtime, así
que es retrocompatible con la forma de solo acento:

```scss
@use 'react-hub-ui-badges/styles/index' as hub;

.hub-badge {
	@include hub.hub-badge-variant-rules(
		'brand',
		$accent: #7c3aed,
		// --hub-badge-bg
		$bg: #ede9fe,
		// --hub-badge-color
		$fg: #5b21b6,
		// --hub-badge-border-color
		$border: #c4b5fd,
		// --hub-badge-accent-subtle
		$subtle: #ede9fe
	);
}
```

Y úsalo desde React con `color="brand"`.

## Estilado

La familia pública de tokens incluye:

- `--hub-badge-font-size`
- `--hub-badge-padding-x`
- `--hub-badge-padding-y`
- `--hub-badge-border-radius`
- `--hub-badge-gap`
- `--hub-badge-direction`
- `--hub-badge-align`
- `--hub-badge-accent`
- `--hub-badge-accent-subtle`
- `--hub-badge-accent-emphasis`
- `--hub-badge-accent-border`
- `--hub-badge-dot-size`
- `--hub-badge-remove-size`

Consulta [`docs/css-variables-reference.md`](https://github.com/hub-env/hub-ui/blob/main/projects/badges/docs/css-variables-reference.md) para la referencia completa.

### `hub-badge-theme` — tematizado en una sola llamada

Sobrescribir los tokens uno a uno vale para dos; a partir de ahí, `hub-badge-theme` declara
todo el contenedor en un único include. Cada parámetro es opcional y vale `null` por defecto,
así que solo se emite lo que pasas y el resto conserva los valores del componente. También
tematiza `<HubChip>`, que lee el mismo contrato de acento:

```scss
@use 'react-hub-ui-badges/styles/index' as hub;

.toolbar-badge {
	@include hub.hub-badge-theme(
		$accent: var(--hub-sys-color-brand),
		$border-radius: 0.25rem,
		$padding-x: 0.75rem,
		$font-weight: 500
	);
}
```

Parámetros aceptados: `$accent`, `$bg`, `$color`, `$border-color`, `$border-radius`,
`$border-width`, `$padding-x`, `$padding-y`, `$gap`, `$font-size`, `$font-weight`.

Úsalo para ajustar un ámbito existente; usa `hub-badge-variant-rules` /
`hub-badge-color-rules` de arriba para registrar un **acento con nombre nuevo** que
`color` pueda seleccionar después.

## Changelog

Consulta [CHANGELOG.md](./CHANGELOG.md).

## Contribuir

Las contribuciones y la colaboración son bienvenidas.

- Haz un fork del repositorio.
- Crea una rama de funcionalidad.
- Haz commit y push de tus cambios.
- Abre un pull request.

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
