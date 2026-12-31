# react-hub-ui-milestones

**Español** | [English](./README.md)

[![npm](https://img.shields.io/npm/v/react-hub-ui-milestones.svg)](https://www.npmjs.com/package/react-hub-ui-milestones)
[![license](https://img.shields.io/npm/l/react-hub-ui-milestones.svg)](LICENSE)

Componente de línea de tiempo o pasos de progreso para React: coloca los nodos en vertical u horizontal, mete en cada uno lo que quieras y cambia su aspecto con variables CSS.

## Documentación y ejemplos en vivo

Este paquete forma parte de [Hub UI](https://hubui.dev/en/?framework=react), una colección de bibliotecas de componentes para Angular y React.

- Documentación: https://hubui.dev/en/milestones/overview/?framework=react
- Ejemplos en vivo: https://hubui.dev/en/milestones/examples/?framework=react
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
- [**react-hub-ui-metrics**](https://www.npmjs.com/package/react-hub-ui-metrics)
- [**react-hub-ui-milestones**](https://www.npmjs.com/package/react-hub-ui-milestones) ← Estás aquí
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

## 📑 Tabla de contenidos

- [Descripción](#-descripción)
- [Características](#-características)
- [Instalación](#-instalación)
- [Uso](#-uso)
- [Referencia de API](#-referencia-de-api)
- [Estilos](#-estilos)
- [Changelog](#-changelog)
- [Contribuir](#-contribuir)
- [Soporte](#-soporte)
- [Licencia](#-licencia)

## 📖 Descripción

`react-hub-ui-milestones` pinta una línea de tiempo (o pasos de progreso) formada por nodos unidos por un raíl. Solo presenta, no sabe nada de tus datos: se compone con dos componentes.

- `HubMilestones` es el contenedor. Coloca sus pasos en vertical u horizontal, dibuja el raíl y numera los nodos en orden.
- `HubMilestone` es un paso. Tiene un `state` visual (`complete` · `active` · `pending` · `error`), un `color` opcional, un `label` y la prop `node` para meter contenido propio en el círculo. Sus `children` son el cuerpo del paso.

## ✨ Características

- **Dos orientaciones**: `vertical` y `horizontal`.
- **Numeración automática**: los nodos se numeran (1, 2, 3 …) en el orden en que se escriben.
- **Estados visuales**: `complete`, `active`, `pending` y `error` deciden el color del nodo y del conector.
- **Contenido propio en el nodo**: números, iconos o avatares con `node`.
- **Color por nodo**: cualquier color CSS con `color`.
- **Animación de revelado**: el trazo de acento se llena hasta el nodo activo cuando la línea entra en pantalla. Activada por defecto, se cambia para todo con `HubMilestonesProvider` o en cada línea con `reveal`. Se desactiva con `prefers-reduced-motion`.
- **Pulso del nodo activo** (`pulse`): una onda suave sobre el paso actual.
- **De derecha a izquierda**: disposición, conectores y animación se reflejan con `dir="rtl"`.
- **Temas con variables CSS** mediante los tokens `--hub-milestone-*`.
- **Renderizado en servidor**: el servidor pinta el trazo completo.

## 📦 Instalación

```bash
npm install react-hub-ui-milestones react-hub-ui-utils
```

### Peer dependencies

```json
{
	"react": ">=18.0.0",
	"react-dom": ">=18.0.0",
	"react-hub-ui-utils": ">=19.0.0"
}
```

## 🚀 Uso

```tsx
import { HubMilestone, HubMilestones } from 'react-hub-ui-milestones';
import 'react-hub-ui-milestones/styles.css';

export function Roadmap() {
	return (
		<HubMilestones orientation="vertical">
			<HubMilestone state="complete">
				<h4>Inicio del proyecto</h4>
				<p>Requisitos recopilados y aprobados.</p>
			</HubMilestone>

			<HubMilestone state="active">
				<h4>Desarrollo</h4>
				<p>Construyendo las funciones principales.</p>
			</HubMilestone>

			<HubMilestone state="pending" node="★">
				<h4>Lanzamiento</h4>
				<p>Despliegue a producción.</p>
			</HubMilestone>
		</HubMilestones>
	);
}
```

`HubMilestones` solo pinta elementos y cuenta cada uno como un paso. Escribe los pasos como hijos directos, en una lista o dentro de fragmentos. También vale un componente tuyo que pinte un `HubMilestone`.

### Orientación horizontal

```tsx
<HubMilestones orientation="horizontal">
	<HubMilestone state="complete">
		<h4>Paso 1</h4>
	</HubMilestone>
	<HubMilestone state="active">
		<h4>Paso 2</h4>
	</HubMilestone>
</HubMilestones>
```

### El estado sin el color

Un nodo en `error` es el estado que no se puede pasar por alto, y el color solo no basta. Dos cosas salen solas:

- **Una marca sobre el círculo**, para que la diferencia se vea en escala de grises y con daltonismo.
- **El estado como palabra en el cuerpo**, recortada fuera de la página: no se ve y se lee junto al paso.

```tsx
<HubMilestones>
	<HubMilestone state="complete">
		<h4>Pedido</h4>
	</HubMilestone>
	<HubMilestone state="error">
		<h4>Pago rechazado</h4>
	</HubMilestone>
	<HubMilestone state="pending" stateLabel="Pendiente">
		<h4>Entrega</h4>
	</HubMilestone>
</HubMilestones>
```

Las palabras por defecto están en inglés (`Completed`, `Pending`, `Error`, y ninguna para `active`, que ya nombra `aria-current="step"`). Se traducen una vez:

```tsx
import { HubMilestonesProvider } from 'react-hub-ui-milestones';

// Fuera del componente, para que sea el mismo objeto en cada render.
const stateLabels = { complete: 'Completado', pending: 'Pendiente', error: 'Error' };

export function Root() {
	return (
		<HubMilestonesProvider stateLabels={stateLabels}>
			<App />
		</HubMilestonesProvider>
	);
}
```

Cada nodo lleva además `data-state`.

### Etiquetas y color por nodo

```tsx
<HubMilestones>
	<HubMilestone state="complete" label="A">
		<h4>Fase A</h4>
	</HubMilestone>
	<HubMilestone state="active" color="#0d6efd">
		<h4>Fase B</h4>
	</HubMilestone>
	<HubMilestone state="error">
		<h4>Fase C</h4>
	</HubMilestone>
</HubMilestones>
```

Un nodo sin `node` ni `label` muestra su número. Un `node` a `false`, como en `node={done && <Check />}`, cuenta como si no lo hubiera.

### Pulso del nodo activo

```tsx
<HubMilestones orientation="horizontal" pulse>
	<HubMilestone state="active">
		<h4>En camino</h4>
	</HubMilestone>
</HubMilestones>
```

### Animación de revelado

El trazo se llena la primera vez que la línea entra en pantalla. Se quita en toda la aplicación con `<HubMilestonesProvider reveal={false}>`. La prop `reveal` de una línea gana al proveedor y se lee al montarla.

## 📚 Referencia de API

Los dos componentes admiten además los atributos HTML de su raíz (`className`, `style`, `id`, `data-*`, eventos).

### `HubMilestones`

| Prop          | Tipo                       | Por defecto   | Descripción                                                           |
| ------------- | -------------------------- | ------------- | --------------------------------------------------------------------- |
| `orientation` | `HubMilestonesOrientation` | `'vertical'`  | Dirección de la línea.                                                |
| `pulse`       | `boolean`                  | `false`       | Onda suave en el nodo `active`.                                       |
| `reveal`      | `boolean`                  | _(proveedor)_ | Animación de revelado. Toma el valor del proveedor, `true` si no hay. |

Su `ref` es el elemento raíz.

### `HubMilestonesProvider`

| Prop          | Tipo                                         | Por defecto | Descripción                                   |
| ------------- | -------------------------------------------- | ----------- | --------------------------------------------- |
| `reveal`      | `boolean`                                    | `true`      | Valor por defecto de la animación.            |
| `stateLabels` | `Partial<Record<HubMilestoneState, string>>` | _(inglés)_  | La palabra de cada estado; `''` silencia uno. |

### `HubMilestone`

| Prop         | Tipo                | Por defecto   | Descripción                                 |
| ------------ | ------------------- | ------------- | ------------------------------------------- |
| `state`      | `HubMilestoneState` | `'pending'`   | Estado visual.                              |
| `color`      | `string`            | `''`          | Color de este nodo; gana al del estado.     |
| `label`      | `string`            | `''`          | Texto dentro del nodo cuando no hay `node`. |
| `stateLabel` | `string`            | _(proveedor)_ | Palabra de este nodo; `''` la silencia.     |
| `node`       | `ReactNode`         |               | Contenido del círculo.                      |

Su `ref` tiene `element` y `setAutoIndex(index)`, que numera el nodo a mano, desde cero.

### Tipos y contextos exportados

| Tipo                       | Valores                                                                          |
| -------------------------- | -------------------------------------------------------------------------------- |
| `HubMilestonesOrientation` | `'vertical' \| 'horizontal'`                                                     |
| `HubMilestoneState`        | `'complete' \| 'active' \| 'pending' \| 'error'`                                 |
| `HubMilestonesConfig`      | `{ reveal?: boolean; stateLabels?: Partial<Record<HubMilestoneState, string>> }` |

`HUB_MILESTONES_CONFIG` es el contexto que rellena `HubMilestonesProvider`. Se lee con `useContext(HUB_MILESTONES_CONFIG)`; sin proveedor vale `null`.

## 🎨 Estilos

La hoja se importa una vez: `import 'react-hub-ui-milestones/styles.css'`.

La librería se personaliza por completo mediante variables CSS `--hub-milestone-*`, con valores de respaldo seguros para que funcione de forma autónoma y se re-tematice en tiempo de ejecución. Sobreescríbelas en `:root`, en un selector `hub-milestones` o por nodo mediante la prop `color`.

Las tres vías llegan al componente. Los valores por defecto se publican dentro de un bloque `:where(:root)`, cuya especificidad es cero, de modo que cualquier regla que escribas —`:root`, `html`, `hub-milestones`, una clase contenedora— gana sin necesidad de `!important`. Cuanto más cercano el selector, más estrecho el alcance: `:root` re-tematiza todas las líneas de tiempo de la aplicación, `hub-milestones` solo las que coincidan con ese selector, y la prop `color`, un único nodo.

| Variable CSS                           | Por defecto                                    | Descripción                                                                                                                  |
| -------------------------------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `--hub-milestone-node-size`            | `2.75rem`                                      | Diámetro del círculo del nodo.                                                                                               |
| `--hub-milestone-node-font-size`       | `1.05rem`                                      | Tamaño de fuente del contenido del nodo.                                                                                     |
| `--hub-milestone-node-color`           | `var(--hub-sys-color-primary, #0d6efd)`        | Color de fondo del nodo (completado/activo). También tiñe el trazo.                                                          |
| `--hub-milestone-node-text`            | derivado de `--hub-milestone-node-color`       | Color del texto/contenido del nodo. Sin fijar, es el negro o el blanco, elegido según la claridad del propio color del nodo. |
| `--hub-milestone-pending-bg`           | `var(--hub-sys-surface-elevated, #f8f9fa)`     | Fondo de un nodo pendiente.                                                                                                  |
| `--hub-milestone-pending-color`        | `var(--hub-sys-text-muted, #6a737b)`           | Color del texto de un nodo pendiente.                                                                                        |
| `--hub-milestone-pending-border`       | `var(--hub-sys-border-color-default, #dee2e6)` | Borde de un nodo pendiente.                                                                                                  |
| `--hub-milestone-error-bg`             | `var(--hub-sys-color-danger, #dc3545)`         | Fondo de un nodo de error.                                                                                                   |
| `--hub-milestone-connector-thickness`  | `3px`                                          | Grosor del raíl de conexión.                                                                                                 |
| `--hub-milestone-connector-bg`         | por defecto, `--hub-milestone-node-color`      | Fondo del conector para segmentos completados. Sin fijar, sigue el acento del nodo, incluido un `color` por nodo.            |
| `--hub-milestone-connector-pending-bg` | `var(--hub-sys-border-color-default, #dee2e6)` | Fondo del conector que lleva a un nodo pendiente.                                                                            |
| `--hub-milestone-gap`                  | `1rem`                                         | Espacio entre el nodo y su cuerpo.                                                                                           |
| `--hub-milestone-spacing`              | `1.75rem`                                      | Espaciado entre hitos consecutivos.                                                                                          |
| `--hub-milestone-body-color`           | `var(--hub-sys-text-body, #212529)`            | Color del texto del cuerpo.                                                                                                  |
| `--hub-milestone-body-muted`           | `var(--hub-sys-text-muted, #6a737b)`           | Color atenuado del texto del cuerpo.                                                                                         |
| `--hub-milestone-pulse-color`          | `var(--hub-milestone-node-color)`              | Color de la onda de pulso del nodo activo (`[pulse]`).                                                                       |
| `--hub-milestone-pulse-duration`       | `1.6s`                                         | Duración de un ciclo de pulso.                                                                                               |
| `--hub-milestone-pulse-spread`         | `0.75rem`                                      | Cuánto se expande la onda de pulso desde el nodo.                                                                            |
| `--hub-milestone-reveal-duration`      | `0.5s`                                         | Duración del rellenado de cada conector durante el revelado.                                                                 |
| `--hub-milestone-reveal-stagger`       | `0.14s`                                        | Retardo entre el rellenado de conectores consecutivos (cascada).                                                             |

Ejemplo de personalización independiente del framework:

```scss
hub-milestones {
	--hub-milestone-node-size: 3rem;
	--hub-milestone-node-color: #2563eb; // también tiñe el trazo del conector
	--hub-milestone-spacing: 2rem;
}
```

Ejemplo de integración con Bootstrap (opcional):

```scss
hub-milestones {
	--hub-milestone-node-color: var(--bs-primary);
	--hub-milestone-error-bg: var(--bs-danger);
	--hub-milestone-pending-bg: var(--bs-secondary-bg);
	--hub-milestone-body-color: var(--bs-body-color);
}
```

### Tematización Sass en una sola llamada

Para proyectos Sass, la librería publica sus hojas de estilo en `react-hub-ui-milestones/styles`, donde el mixin `hub-milestones-theme()` escribe los tokens `--hub-milestone-*` en un único `@include`. Todos los parámetros son opcionales y valen `null` por defecto, así que solo se emiten los que pases; el resto conserva los valores por defecto del componente.

```scss
@use 'react-hub-ui-milestones/styles/index' as *;

.onboarding {
	@include hub-milestones-theme($node-color: var(--hub-sys-color-primary), $connector-thickness: 3px);
}
```

Parámetros disponibles: `$node-color`, `$node-text`, `$node-size`, `$node-font-size`, `$connector-bg`, `$connector-pending-bg`, `$connector-thickness`, `$pending-bg`, `$pending-border`, `$pending-color`, `$error-bg`, `$body-color`, `$body-muted`, `$gap`, `$spacing`.

> Los tokens del componente van en singular (`--hub-milestone-*`) mientras que el paquete y el mixin van en plural (`react-hub-ui-milestones` / `hub-milestones-theme`).

## 📝 Changelog

Consulta [CHANGELOG.md](./CHANGELOG.md).

## 🤝 Contribuir

Las contribuciones son bienvenidas. Abre una incidencia para hablar de los cambios grandes antes de un pull request y sigue el estilo del código.

- Repositorio: https://github.com/hub-env/hub-ui
- Incidencias: https://github.com/hub-env/hub-ui/issues

## 📞 Soporte

- **Incidencias**: [GitHub Issues](https://github.com/hub-env/hub-ui/issues)
- **Autor**: [Carlos Morcillo](https://www.carlosmorcillo.com)

## 💼 Soporte comercial

Estas bibliotecas las mantiene [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), arquitecto frontend freelance que trabaja con equipos que crean y mantienen aplicaciones web.

Si tu equipo depende de Hub-UI y necesita más de lo que resuelve una incidencia, ese es mi trabajo diario: auditorías de arquitectura, sistemas de diseño, migraciones y acompañamiento de equipos. Los proyectos que además necesitan diseño y un equipo completo los llevo a través de [Frog Hub](https://froghub.es), mi estudio de desarrollo.

Puedes ver [los servicios](https://www.carlosmorcillo.com/es/services/) o [contarme tu proyecto](https://www.carlosmorcillo.com/es/contact/).

## 📄 Licencia

MIT © [Carlos Morcillo Fernández](https://www.carlosmorcillo.com)
