# react-hub-ui-skeleton

**Español** | [English](./README.md)

[![npm](https://img.shields.io/npm/v/react-hub-ui-skeleton.svg)](https://www.npmjs.com/package/react-hub-ui-skeleton)
[![license](https://img.shields.io/npm/l/react-hub-ui-skeleton.svg)](LICENSE)

Placeholders de carga para React definidos con un DSL compacto al estilo Emmet, con presets reutilizables, valores responsive, variantes y presets propios.

## Documentación y ejemplos en vivo

Este paquete forma parte de [Hub UI](https://hubui.dev/en/?framework=react).

- Documentación: https://hubui.dev/en/skeleton/overview/?framework=react
- Ejemplos en vivo: https://hubui.dev/en/skeleton/examples/?framework=react
- Hub UI en GitHub (incidencias, hoja de ruta y contribución): https://github.com/hub-env/hub-ui

## Descripción

`react-hub-ui-skeleton` pinta placeholders de carga. En lugar de escribir un árbol de marcado por cada estado de carga, describes el placeholder con una cadena, un DSL pequeño inspirado en Emmet, o eliges uno de los presets incluidos. Los valores pueden cambiar por breakpoint, los presets tienen variantes y puedes añadir los tuyos.

`<HubSkeleton>` toma el breakpoint activo del ancho de la ventana, expande presets y alias, rellena los `{{param}}` y pinta las superficies animadas con CSS. No tiene más dependencias que React.

## Características

- **DSL compacto**: un árbol completo en una cadena.
- **Presets incluidos**: tarjetas, listas, tablas, formularios, paneles, gráficas, perfiles, feeds y estados vacíos.
- **Composición de presets**: cualquier nombre de preset vale dentro del DSL (`list-item*4`).
- **Valores responsive**: tokens por breakpoint (`base`, `sm`, `md`, `lg`, `xl`).
- **Variantes**: variantes con nombre como `compact`, elegidas con `variant` o `nombre@variante`.
- **Parámetros**: valores `{{param}}` que se fijan con `params`.
- **Presets propios**: se añaden con `HubSkeletonPresetsProvider`.
- **Apariencias**: `default`, `subtle` y `contrast`.
- **Animación en CSS**: se puede apagar; no hay bucle en JavaScript.
- **Renderizado en servidor**: el servidor pinta la disposición de una pantalla de 1200px y el navegador la ajusta.

## Instalación

```bash
npm install react-hub-ui-skeleton
```

Importa la hoja de estilos una vez:

```ts
import 'react-hub-ui-skeleton/styles.css';
```

## Uso

### Pintar un preset incluido

```tsx
import { HubSkeleton } from 'react-hub-ui-skeleton';

<>
	<HubSkeleton preset="card" />
	<HubSkeleton preset="list-item" />
	<HubSkeleton preset="dashboard-widget" />
</>;
```

Nombres de los presets incluidos: `card`, `list-item`, `table-row`, `detail-view`, `form-section`, `dashboard-widget`, `stat-card`, `chart-panel`, `profile-summary`, `master-detail`, `kanban-card`, `feed-item`, `search-result`, `table-toolbar`, `filter-bar`, `empty-state-skeleton`.

### Pintar una plantilla DSL en línea

```tsx
<HubSkeleton template="stack(gap:12)>circle(size:48)+stack(gap:8)>line(width:40%)+line(width:72%)" />
```

También vale un objeto de definición de plantilla (ver Plantillas responsive).

### Presets con parámetros

Los presets tienen huecos `{{param}}`. Lo que pasas en `params` se aplica sobre los valores por defecto del preset.

```tsx
<>
	<HubSkeleton preset="card" params={{ rows: 4, radius: 8 }} />
	<HubSkeleton preset="table-row" params={{ columns: 6 }} />
</>
```

### Variantes

`card` y `list-item` tienen una variante `compact`.

```tsx
<>
	<HubSkeleton preset="card" variant="compact" />
	<HubSkeleton template="card@compact" />
</>
```

### Plantillas responsive

```tsx
import type { HubSkeletonTemplateDefinition } from 'react-hub-ui-skeleton';

const grid: HubSkeletonTemplateDefinition = {
	dsl: 'grid(columns:1,gap:12)>block(height:120)*2',
	responsive: {
		md: 'grid(columns:2,gap:16)>block(height:160)*4',
		lg: 'grid(columns:4,gap:20)>block(height:200)*4'
	}
};

<HubSkeleton template={grid} />;
```

### Registrar presets propios

Envuelve la aplicación o una parte. Un preset con el nombre de uno incluido lo sustituye. Deja el array fuera del componente.

```tsx
import { HubSkeleton, HubSkeletonPresetsProvider, type HubSkeletonPreset } from 'react-hub-ui-skeleton';

const presets: HubSkeletonPreset[] = [
	{
		name: 'profile-card',
		template:
			'stack(gap:16)>circle(size:72)+line(width:52%,height:18)+line(width:70%,height:12)+grid(columns:2|md=4,gap:10)>block(height:56)*4',
		defaults: { rows: 2 },
		variants: { compact: { defaults: { rows: 1 } } }
	}
];

<HubSkeletonPresetsProvider presets={presets}>
	<HubSkeleton preset="profile-card" />
</HubSkeletonPresetsProvider>;
```

## El DSL de plantillas

El DSL se convierte en un árbol de nodos.

### Tipos de nodo

| Nodo     | ¿Superficie? | Descripción                             |
| -------- | ------------ | --------------------------------------- |
| `line`   | Sí           | Línea de texto                          |
| `block`  | Sí           | Rectángulo (imagen, botón, contenido)   |
| `circle` | Sí           | Círculo (avatar, icono)                 |
| `stack`  | No           | Contenedor flex, en columna por defecto |
| `grid`   | No           | Contenedor CSS grid                     |

Cualquier otro nombre se toma como alias de un preset y se expande.

### Operadores

| Operador    | Significado        | Ejemplo                       |
| ----------- | ------------------ | ----------------------------- |
| `>`         | Hijo               | `stack>line+line`             |
| `+`         | Hermano            | `circle+line`                 |
| `*N`        | Repetir            | `line*3`                      |
| `(k:v,...)` | Modificadores      | `block(height:120,radius:18)` |
| `@variant`  | Variante de preset | `card@compact`                |
| `{{param}}` | Parámetro          | `line(width:{{titleWidth}})`  |

### Modificadores

Un modificador sin valor vale `true`.

| Modificador | Se aplica a         | Descripción                                    |
| ----------- | ------------------- | ---------------------------------------------- |
| `width`     | line, block, circle | Ancho: porcentaje o medida con unidad          |
| `height`    | line, block, circle | Alto (un número suelto son px)                 |
| `size`      | circle              | Diámetro (un número suelto son px)             |
| `radius`    | superficies         | Radio del borde                                |
| `gap`       | stack, grid         | Separación entre hijos                         |
| `columns`   | grid                | Número de columnas                             |
| `direction` | stack               | `column` (por defecto) o `row`                 |
| `align`     | stack, grid         | `align-items`                                  |
| `justify`   | stack               | `justify-content`                              |
| `grow`      | cualquiera          | Con `true`, el nodo crece para llenar el hueco |

### Valores responsive

Un valor puede cambiar por breakpoint con `|` y `breakpoint=valor`. El valor suelto es el `base` y cada breakpoint se aplica desde su ancho.

```
grid(columns:1|md=2|lg=4)
block(height:220|lg=280)
```

Breakpoints y anchos mínimos: `sm` (576px), `md` (768px), `lg` (992px), `xl` (1280px). `base` se aplica por debajo de `sm`.

### Ejemplo completo

```
stack(gap:16)>block(height:180,radius:18)+line(height:18,width:56%)+stack(gap:10)>line(width:100%)*2+line(width:76%)
```

## Referencia de la API

### `HubSkeleton`

| Prop         | Tipo                               | Por defecto             | Descripción                                   |
| ------------ | ---------------------------------- | ----------------------- | --------------------------------------------- |
| `preset`     | `string \| null`                   | `null`                  | Preset incluido o registrado                  |
| `template`   | `HubSkeletonTemplateInput \| null` | `null`                  | Cadena DSL u objeto de definición             |
| `params`     | `HubSkeletonParams`                | `{}`                    | Valores de los huecos `{{param}}`             |
| `variant`    | `string \| null`                   | `null`                  | Variante del preset                           |
| `animated`   | `boolean`                          | `true`                  | Animación de brillo                           |
| `appearance` | `HubSkeletonAppearance`            | `'default'`             | `'default' \| 'subtle' \| 'contrast'`         |
| `ariaLabel`  | `string`                           | `'Loading placeholder'` | Nombre accesible de la región `role="status"` |

Hace falta `preset` o `template`; sin ellos, con un preset desconocido o con una plantilla que no se puede leer, el error sale en la consola y se queda el último dibujo que funcionó (ninguno, la primera vez). El resto de atributos y la `ref` van al elemento raíz. No tiene eventos.

### `HubSkeletonPresetsProvider`

La prop `presets` añade presets propios a lo que envuelve. Los proveedores se suman y gana el interior. `HUB_SKELETON_PRESETS` es el contexto que hay detrás.

### `useHubSkeletonPresetRegistry()`

| Miembro     | Firma                                              | Descripción                  |
| ----------- | -------------------------------------------------- | ---------------------------- |
| `presets`   | `ReadonlyMap<string, HubSkeletonPreset>`           | Todos los presets por nombre |
| `getPreset` | `(name: string) => HubSkeletonPreset \| undefined` | Un preset                    |

`createHubSkeletonPresetRegistry(grupos)` crea lo mismo fuera de un componente.

### Tipos exportados

`HubSkeletonBreakpoint`, `HubSkeletonPrimitive`, `HubSkeletonResponsiveValue`, `HubSkeletonParams`, `HubSkeletonAppearance`, `HubSkeletonTemplateInput`, `HubSkeletonTemplateDefinition`, `HubSkeletonPreset`, `HubSkeletonAstNode`, `HubSkeletonRenderNode`. También se exporta el catálogo `HUB_SKELETON_DEFAULT_PRESETS`.

## Estilos / Variables CSS

Las variables se declaran en el elemento `.hub-skeleton`, dentro de la raíz, así que hay que sobrescribirlas ahí, con un selector más fuerte que `.hub-skeleton.hub-skeleton`, que es el de la hoja.

| Variable                            | Por defecto                 | Descripción                  |
| ----------------------------------- | --------------------------- | ---------------------------- |
| `--hub-skeleton-bg`                 | `rgba(148, 163, 184, 0.18)` | Color de la superficie       |
| `--hub-skeleton-highlight`          | `rgba(255, 255, 255, 0.52)` | Color del brillo             |
| `--hub-skeleton-radius`             | `12px`                      | Radio                        |
| `--hub-skeleton-gap`                | `12px`                      | Separación en stacks y grids |
| `--hub-skeleton-animation-duration` | `1.35s`                     | Duración del brillo          |

```scss
hub-skeleton .hub-skeleton.hub-skeleton {
	--hub-skeleton-bg: rgba(0, 0, 0, 0.08);
	--hub-skeleton-highlight: rgba(255, 255, 255, 0.6);
	--hub-skeleton-radius: 8px;
	--hub-skeleton-animation-duration: 1.6s;
}
```

`appearance` cambia los dos colores por los tonos `subtle` y `contrast`. Los modificadores de cada nodo se aplican como propiedades `--hub-skeleton-node-*`.

### El mixin Sass `hub-skeleton-theme()`

Todos los parámetros son opcionales y solo se escriben los que pasas.

```scss
@use 'react-hub-ui-skeleton/styles/index' as *;

hub-skeleton.on-dark .hub-skeleton {
	@include hub-skeleton-theme(
		$bg: rgba(255, 255, 255, 0.1),
		$highlight: rgba(255, 255, 255, 0.22),
		$radius: 8px,
		$animation-duration: 1.8s
	);
}
```

Parámetros: `$bg`, `$highlight`, `$radius`, `$gap`, `$animation-duration`.

## Changelog

Consulta [CHANGELOG.md](./CHANGELOG.md).

## Contribuir

Las contribuciones son bienvenidas. Abre una incidencia antes de un cambio grande y apunta cada cambio de la biblioteca en `CHANGELOG.md`.

## Soporte

- **Incidencias**: [GitHub Issues](https://github.com/hub-env/hub-ui/issues)
- **Autor**: [Carlos Morcillo](https://www.carlosmorcillo.com)

## Soporte comercial

Mantengo estas librerías yo mismo: soy [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), arquitecto frontend autónomo, y trabajo con equipos que construyen y mantienen aplicaciones frontend.

Si tu equipo depende de Hub-UI y necesita más de lo que se resuelve en un hilo de incidencias, eso es a lo que me dedico: auditorías de arquitectura, sistemas de diseño, migraciones de Angular y mentoría de equipos. Cuando el proyecto pide además diseño y un equipo completo, lo llevo por [Frog Hub](https://froghub.es), mi estudio de desarrollo.

Aquí están [los servicios](https://www.carlosmorcillo.com/servicios/) y aquí puedes [contarme tu proyecto](https://www.carlosmorcillo.com/contacto/).

## Licencia

MIT © [Carlos Morcillo Fernández](https://www.carlosmorcillo.com)
