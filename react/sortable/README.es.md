# react-hub-ui-sortable

**Español** | [English](./README.md)

[![NPM Version](https://img.shields.io/npm/v/react-hub-ui-sortable.svg)](https://www.npmjs.com/package/react-hub-ui-sortable)

## Documentación y ejemplos en vivo

Este paquete forma parte de [Hub UI](https://hubui.dev/en/?framework=react), una colección de bibliotecas de componentes para Angular y React.

- Documentación: https://hubui.dev/en/sortable/overview/?framework=react
- Ejemplos en vivo: https://hubui.dev/en/sortable/examples/?framework=react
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
- [**react-hub-ui-milestones**](https://www.npmjs.com/package/react-hub-ui-milestones)
- [**react-hub-ui-modal**](https://www.npmjs.com/package/react-hub-ui-modal)
- [**react-hub-ui-nav**](https://www.npmjs.com/package/react-hub-ui-nav)
- [**react-hub-ui-paginable**](https://www.npmjs.com/package/react-hub-ui-paginable)
- [**react-hub-ui-panels**](https://www.npmjs.com/package/react-hub-ui-panels)
- [**react-hub-ui-portal**](https://www.npmjs.com/package/react-hub-ui-portal)
- [**react-hub-ui-signature**](https://www.npmjs.com/package/react-hub-ui-signature)
- [**react-hub-ui-skeleton**](https://www.npmjs.com/package/react-hub-ui-skeleton)
- [**react-hub-ui-sortable**](https://www.npmjs.com/package/react-hub-ui-sortable) ← Estás aquí
- [**react-hub-ui-spreadsheet**](https://www.npmjs.com/package/react-hub-ui-spreadsheet)
- [**react-hub-ui-stepper**](https://www.npmjs.com/package/react-hub-ui-stepper)
- [**react-hub-ui-toast**](https://www.npmjs.com/package/react-hub-ui-toast)
- [**react-hub-ui-utils**](https://www.npmjs.com/package/react-hub-ui-utils)

## Descripción

**react-hub-ui-sortable** lleva [SortableJS](https://github.com/SortableJS/Sortable) a React con un hook, `useHubSortable`. Pon su `ref` en cualquier elemento y sus hijos se podrán arrastrar.

Cubre la reordenación sencilla, las **listas anidadas**, los traspasos entre listas, la clonación y la personalización con las opciones y los eventos de SortableJS. Los nodos que mueve SortableJS se devuelven a su sitio antes de que cambien tus datos, así que el orden en pantalla sale siempre de tu renderizado.

## Características

- **Un hook** para cualquier contenedor
- **Enlace con arrays**: arrastrar y soltar mantiene tu array al día
- **Modo de control manual**: actualizas los datos tú
- **API completa de SortableJS**: todas las opciones y eventos
- **Reordenación con teclado** con anuncios para lectores de pantalla
- **Modo de clonación** con funciones de copia propias
- **Listas conectadas**
- Tipos de **TypeScript**

## Instalación

```bash
# SortableJS es una dependencia del paquete y se instala con él
npm install react-hub-ui-sortable

# Los tipos publicados usan los de SortableJS: instálalos también
npm install -D @types/sortablejs
```

### Requisitos

- `react` y `react-dom` 18 o posteriores.
- SortableJS es una dependencia normal. No la añadas a tu manifiesto: una segunda copia fijada aparte acaba desajustando versiones.

## Inicio rápido

### 1. Usa el hook

```tsx
import { useState } from 'react';
import { useHubSortable } from 'react-hub-ui-sortable';

export function SortableDemo() {
	const [items, setItems] = useState(['Item 1', 'Item 2', 'Item 3', 'Item 4', 'Item 5']);
	const { ref } = useHubSortable(items, { animation: 150, onItemsChange: setItems });

	return (
		<div ref={ref}>
			{items.map((item) => (
				<div key={item} className="sortable-item">
					{item}
				</div>
			))}
		</div>
	);
}
```

### 2. (Opcional) Comparte opciones globales

Para que todas las listas partan de las mismas opciones, envuelve la aplicación en el proveedor:

```tsx
import { HubSortableProvider } from 'react-hub-ui-sortable';

<HubSortableProvider options={{ animation: 150, ghostClass: 'sortable-ghost' }}>
	<App />
</HubSortableProvider>;
```

## API

`useHubSortable(items?, options)` devuelve `{ ref, sortable }`: la `ref` de la lista y la instancia de SortableJS, o `null` mientras no la haya.

### Argumentos y opciones principales

| Argumento / opción | Tipo                                                                             | Descripción                                                                                                          |
| ------------------ | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `items`            | `any[]`, `SortableBindings` o un objeto con `at`, `insert`, `removeAt` y `reset` | Primer argumento: los datos de la lista, en el orden en que se pintan                                                |
| `onItemsChange`    | `(items) => void`                                                                | Recibe un array nuevo con el nuevo orden, para `items` guardados en estado. Sin él, el array se reordena en el sitio |
| `container`        | `string`                                                                         | Selector, dentro del elemento con la `ref`, de aquel cuyos hijos se ordenan                                          |
| `options`          | `Options`                                                                        | Opciones nativas de SortableJS. Un objeto nuevo actualiza la instancia                                               |
| `cloneFunction`    | `(item: any) => any`                                                             | Copia un elemento en modo clonación                                                                                  |
| `autoUpdateArray`  | `boolean`                                                                        | `true` por defecto. Con `false` no se cambia nada y actualizas tus datos                                             |
| `keyboardSorting`  | `boolean`                                                                        | Reordenación con teclado, activada por defecto. Ver [Accesibilidad](#accesibilidad)                                  |
| `keyboardMessages` | `Partial<SortableKeyboardMessages>`                                              | Frases que se anuncian al ordenar con teclado; lo que falte queda en inglés                                          |

### Opciones de SortableJS una a una

Todas las opciones de SortableJS pueden pasarse dentro de `options` o una a una:

| Opción                  | Tipo                 | Descripción                                                                                      |
| ----------------------- | -------------------- | ------------------------------------------------------------------------------------------------ |
| `group`                 | `string \| object`   | Nombre del grupo u opciones para arrastrar entre listas                                          |
| `sort`                  | `boolean`            | Habilita/deshabilita la ordenación dentro de la lista                                            |
| `delay`                 | `number`             | Tiempo en milisegundos para definir cuándo debe empezar la ordenación                            |
| `disabled`              | `boolean`            | Deshabilita el sortable si se establece en true                                                  |
| `draggable`             | `string`             | Selector CSS para los elementos arrastrables dentro del contenedor                               |
| `handle`                | `string`             | Selector CSS para el manejador de arrastre dentro de los elementos de la lista                   |
| `animation`             | `number`             | Velocidad de animación en milisegundos al ordenar                                                |
| `ghostClass`            | `string`             | Clase CSS aplicada al elemento fantasma durante el arrastre                                      |
| `chosenClass`           | `string`             | Clase CSS aplicada al elemento elegido                                                           |
| `dragClass`             | `string`             | Clase CSS aplicada al elemento que se está arrastrando                                           |
| `fallbackOnBody`        | `boolean`            | Añade el elemento fantasma al body del documento                                                 |
| `fallbackTolerance`     | `number`             | Número de píxeles que un punto debe moverse antes de disparar el arrastre                        |
| `fallbackClass`         | `string`             | Clase CSS aplicada al usar forceFallback                                                         |
| `fallbackOffset`        | `object`             | Configuración del offset del fallback                                                            |
| `forceFallback`         | `boolean`            | Fuerza la activación del fallback                                                                |
| `filter`                | `string \| function` | Selector CSS o función para filtrar los elementos que no deben ser arrastrables                  |
| `preventOnFilter`       | `boolean`            | Llama a preventDefault en el evento de filtro                                                    |
| `direction`             | `string`             | Dirección del Sortable ('vertical' u 'horizontal', autodetectada si no se indica)                |
| `swapThreshold`         | `number`             | Umbral de la zona de intercambio (0-1)                                                           |
| `invertSwap`            | `boolean`            | Invierte la dirección del umbral de intercambio                                                  |
| `invertedSwapThreshold` | `number`             | Umbral cuando la dirección de intercambio está invertida                                         |
| `removeCloneOnHide`     | `boolean`            | Elimina el elemento clon cuando no se muestra                                                    |
| `ignore`                | `string`             | Selector CSS para los elementos a ignorar                                                        |
| `touchStartThreshold`   | `number`             | Número de píxeles que un punto debe moverse antes de cancelar un evento de arrastre retardado    |
| `emptyInsertThreshold`  | `number`             | Distancia a la que el ratón debe estar de un sortable vacío para insertar el elemento arrastrado |
| `dropBubble`            | `boolean`            | Habilita el bubble de drop                                                                       |
| `dragoverBubble`        | `boolean`            | Habilita el bubble de dragover                                                                   |
| `dataIdAttr`            | `string`             | Atributo HTML que define el id de los datos                                                      |
| `delayOnTouchOnly`      | `boolean`            | Aplica el retardo solo en dispositivos táctiles                                                  |
| `easing`                | `string`             | Easing para la animación (p. ej., 'cubic-bezier(1, 0, 0, 1)')                                    |
| `setData`               | `function`           | Función para establecer los datos de los eventos dragover/drop                                   |
| `store`                 | `object`             | Módulo de almacenamiento para guardar y restaurar el orden de la lista                           |

### Eventos

| Opción          | Recibe                                       | Cuándo                                         |
| --------------- | -------------------------------------------- | ---------------------------------------------- |
| `onInit`        | `Sortable`                                   | Se ha creado la instancia de SortableJS        |
| `onStart`       | `SortableEvent`                              | Empieza un arrastre                            |
| `onEnd`         | `SortableEvent`                              | Termina un arrastre                            |
| `onAdd`         | `SortableEvent`                              | Llega un elemento de otra lista                |
| `onRemove`      | `SortableEvent`                              | Sale un elemento hacia otra lista              |
| `onUpdate`      | `SortableEvent`                              | Un elemento cambia de posición en la lista     |
| `onSortEvent`   | `SortableEvent`                              | La lista se ha ordenado de cualquier forma     |
| `onFilterEvent` | `SortableEvent`                              | Se ha intentado arrastrar un elemento filtrado |
| `onChange`      | `SortableEvent`                              | El orden cambia durante el arrastre            |
| `onChoose`      | `SortableEvent`                              | Se elige un elemento                           |
| `onUnchoose`    | `SortableEvent`                              | Un elemento deja de estar elegido              |
| `onClone`       | `SortableEvent`                              | Se hace un clon del elemento arrastrado        |
| `onMove`        | `{ event: MoveEvent; originalEvent: Event }` | Un elemento se mueve sobre otro                |

## Opciones de SortableJS

Todas las opciones de SortableJS pueden pasarse mediante `options`.

### Opciones comunes

```typescript
import { Options } from 'react-hub-ui-sortable';

const options: Options = {
	animation: 150, // Animation speed in ms
	handle: '.drag-handle', // CSS selector for drag handle
	filter: '.locked', // CSS selector for elements to ignore
	draggable: '.sortable-item', // CSS selector for draggable items
	ghostClass: 'sortable-ghost', // Class for the drop placeholder
	chosenClass: 'sortable-chosen', // Class for the chosen item
	dragClass: 'sortable-drag', // Class for the dragging item
	group: 'shared', // Group name for multi-list drag
	sort: true, // Enable sorting within list
	disabled: false // Disable the sortable
};
```

### Callbacks de eventos

Dentro de `options`, los callbacks llevan los nombres de SortableJS:

```typescript
import type { Options } from 'react-hub-ui-sortable';

const options: Options = {
	onStart: (event) => {
		/* Arrastre iniciado */
	},
	onEnd: (event) => {
		/* Arrastre finalizado */
	},
	onAdd: (event) => {
		/* Elemento añadido desde otra lista */
	},
	onRemove: (event) => {
		/* Elemento eliminado hacia otra lista */
	},
	onUpdate: (event) => {
		/* Orden del elemento cambiado dentro de la lista */
	},
	onSort: (event) => {
		/* Cualquier cambio de ordenación */
	},
	onChange: (event) => {
		/* Elemento movido dentro o entre listas */
	},
	onChoose: (event) => {
		/* Elemento elegido */
	},
	onUnchoose: (event) => {
		/* Elemento desseleccionado */
	},
	onFilter: (event) => {
		/* Clic en un elemento filtrado */
	},
	onClone: (event) => {
		/* Clon creado */
	}
};
```

## Ejemplos

### Lista ordenable simple

```tsx
const { ref } = useHubSortable(items, { onItemsChange: setItems });

return (
	<ul ref={ref}>
		{items.map((item) => (
			<li key={item}>{item}</li>
		))}
	</ul>
);
```

### Con animación y manejador

```tsx
const { ref } = useHubSortable(items, { animation: 150, handle: '.drag-handle', onItemsChange: setItems });

return (
	<div ref={ref}>
		{items.map((item) => (
			<div key={item.id} className="item">
				<span className="drag-handle">&#9776;</span>
				{item.name}
			</div>
		))}
	</div>
);
```

### Múltiples listas conectadas

```tsx
const [first, setFirst] = useState(['Item 1', 'Item 2', 'Item 3']);
const [second, setSecond] = useState(['Item 4', 'Item 5', 'Item 6']);
const left = useHubSortable(first, { group: 'shared', animation: 150, onItemsChange: setFirst });
const right = useHubSortable(second, { group: 'shared', animation: 150, onItemsChange: setSecond });

return (
	<>
		<div className="list" ref={left.ref}>
			{first.map((item) => (
				<div key={item}>{item}</div>
			))}
		</div>
		<div className="list" ref={right.ref}>
			{second.map((item) => (
				<div key={item}>{item}</div>
			))}
		</div>
	</>
);
```

### Con una biblioteca de formularios

Una biblioteca de formularios que es dueña de su array lo reordena ella: desactiva `autoUpdateArray` y dile qué se ha movido. Con react-hook-form:

```tsx
import { useFieldArray, useForm } from 'react-hook-form';
import { useHubSortable } from 'react-hub-ui-sortable';

const { control, register } = useForm({ defaultValues: { items: [{ name: 'Item 1' }, { name: 'Item 2' }] } });
const { fields, move } = useFieldArray({ control, name: 'items' });
const { ref } = useHubSortable(fields, {
	autoUpdateArray: false,
	onUpdate: ({ oldDraggableIndex, newDraggableIndex }) => move(oldDraggableIndex!, newDraggableIndex!)
});

return (
	<div ref={ref}>
		{fields.map((field, index) => (
			<div key={field.id}>
				<input {...register(`items.${index}.name`)} />
			</div>
		))}
	</div>
);
```

### Con estado

```tsx
const [items, setItems] = useState([
	{ id: 1, name: 'Item 1' },
	{ id: 2, name: 'Item 2' }
]);
const { ref } = useHubSortable(items, { onItemsChange: setItems });
const names = items.map((item) => item.name).join(', ');
```

### Modo de clonación

```tsx
const [items, setItems] = useState([{ name: 'Item 1' }, { name: 'Item 2' }]);
const { ref } = useHubSortable(items, {
	group: { name: 'clone-group', pull: 'clone', put: false },
	cloneFunction: (item) => ({ ...item, name: `${item.name} (copy)` }),
	onItemsChange: setItems
});
```

### Contenedor personalizado

Cuando el elemento al que puedes dar la `ref` envuelve a la lista real:

```tsx
const { ref } = useHubSortable(items, { container: '.list-inner', onItemsChange: setItems });

return (
	<Card ref={ref}>
		<div className="list-inner">
			{items.map((item) => (
				<div key={item}>{item}</div>
			))}
		</div>
	</Card>
);
```

### Modo de control manual

Por defecto el hook actualiza tu array al arrastrar y soltar. Con `autoUpdateArray: false` decides cuándo y cómo.

#### Cuándo usar el control manual

Usa el modo de control manual (`autoUpdateArray: false`) cuando necesites:

- **Validar los cambios** antes de actualizar el modelo de datos
- **Realizar llamadas a la API** para persistir los cambios en un backend
- **Implementar funcionalidad de deshacer/rehacer**
- **Usar patrones de datos inmutables** para una detección de cambios óptima
- **Añadir lógica de negocio personalizada** a las operaciones de arrastre
- **Manejar los errores con elegancia** antes de confirmar los cambios

#### Cómo funciona

En modo manual el hook solo cuenta lo que ha pasado. Actualizas los datos a partir del evento.

```tsx
const { ref } = useHubSortable(tasks, {
	autoUpdateArray: false,
	onUpdate: ({ oldIndex, newIndex }) => {
		if (oldIndex === undefined || newIndex === undefined || !isValidMove(oldIndex, newIndex)) return;
		const next = [...tasks];
		moveItemInArray(next, oldIndex, newIndex);
		setTasks(next);
		api.updateTaskOrder(next);
	}
});
```

#### Funciones auxiliares

La biblioteca proporciona tres funciones auxiliares para la manipulación manual de arrays:

##### moveItemInArray

Mueve un elemento dentro del mismo array:

```typescript
import { moveItemInArray } from 'react-hub-ui-sortable';

const items = ['A', 'B', 'C', 'D'];
moveItemInArray(items, 1, 3);
// Resultado: ['A', 'C', 'D', 'B']
```

##### transferArrayItem

Transfiere un elemento de un array a otro:

```typescript
import { transferArrayItem } from 'react-hub-ui-sortable';

const source = ['A', 'B', 'C'];
const target = ['1', '2', '3'];
transferArrayItem(source, target, 1, 2);
// source: ['A', 'C']
// target: ['1', '2', 'B', '3']
```

##### copyArrayItem

Copia un elemento a otro array sin eliminarlo del origen:

```typescript
import { copyArrayItem } from 'react-hub-ui-sortable';

const source = ['A', 'B', 'C'];
const target = ['1', '2', '3'];
copyArrayItem(source, target, 1, 2);
// source: ['A', 'B', 'C'] (sin cambios)
// target: ['1', '2', 'B', '3']
```

#### Ejemplo con múltiples listas

```tsx
const [todo, setTodo] = useState([{ id: 1, title: 'Task 1' }]);
const [done, setDone] = useState([{ id: 2, title: 'Task 2' }]);

const receive = (event: SortableEvent) => {
	const { from, to, oldIndex, newIndex } = event;
	if (oldIndex === undefined || newIndex === undefined) return;
	const lists = { todo: [...todo], done: [...done] };
	const list = (element: HTMLElement) => lists[element.dataset.list as 'todo' | 'done'];
	transferArrayItem(list(from), list(to), oldIndex, newIndex);
	setTodo(lists.todo);
	setDone(lists.done);
};

const reorder =
	(list: typeof todo, set: typeof setTodo) =>
	({ oldIndex, newIndex }: SortableEvent) => {
		const next = [...list];
		moveItemInArray(next, oldIndex!, newIndex!);
		set(next);
	};

const options = { group: 'tasks', autoUpdateArray: false, onAdd: receive };
const first = useHubSortable(todo, { ...options, onUpdate: reorder(todo, setTodo) });
const second = useHubSortable(done, { ...options, onUpdate: reorder(done, setDone) });

return (
	<div className="board">
		<ul ref={first.ref} data-list="todo">
			{todo.map((task) => (
				<li key={task.id}>{task.title}</li>
			))}
		</ul>
		<ul ref={second.ref} data-list="done">
			{done.map((task) => (
				<li key={task.id}>{task.title}</li>
			))}
		</ul>
	</div>
);
```

#### Comparación: automático frente a manual

| Aspecto                     | Modo automático (por defecto)     | Modo manual                         |
| --------------------------- | --------------------------------- | ----------------------------------- |
| **Actualización de arrays** | Automática                        | Tú controlas cuándo y cómo          |
| **Código necesario**        | Mínimo                            | Se necesitan manejadores de eventos |
| **Validación**              | No es posible antes de actualizar | Soporte completo de validación      |
| **Integración con API**     | Actualiza después del hecho       | Actualiza antes de confirmar        |
| **Inmutabilidad**           | Muta los arrays in situ           | Puede crear nuevos arrays           |
| **Ideal para**              | Listas simples, prototipos        | Apps de producción, lógica compleja |

Cuando un elemento pasa de una lista automática a una manual, se queda en el array de origen
hasta que el manejador de la lista manual lo saca, por ejemplo con `transferArrayItem`.
En el sentido contrario, el cambio lo hace `onRemove` de la lista manual.

> **Nota sobre el manejo de eventos:** SortableJS dispara internamente múltiples eventos para una sola operación de arrastre (p. ej., tanto `update` como `sort`). **react-hub-ui-sortable gestiona esto automáticamente**, garantizando que solo recibas un evento por operación en modo manual.

## Casos de uso reales

El componente `react-hub-ui-sortable` es versátil y puede usarse en diversas aplicaciones del mundo real:

- **Listas de tareas** - Reordena tareas por prioridad con arrastrar y soltar
- **Gestores de listas de reproducción** - Organiza elementos multimedia en un orden personalizado
- **Constructores de formularios** - Ordenación de campos de formulario mediante arrastrar y soltar
- **Widgets de dashboard** - Layouts de widgets personalizables por el usuario
- **Galerías de fotos** - Reorganiza imágenes en álbumes
- **Editores de menús** - Ordenación de menús de navegación de un CMS
- **Tableros Kanban** - (Para tableros avanzados, consulta [react-hub-ui-board](https://www.npmjs.com/package/react-hub-ui-board))

## Solución de problemas

Problemas habituales y cómo resolverlos:

### El arrastrar y soltar no funciona

- **Revisa la ref**: tiene que llegar a un elemento del DOM
- **Revisa el contenedor**: los elementos deben ser hijos directos del elemento ordenable

### El array no se actualiza

- **Estado**: pasa `onItemsChange` cuando el array vive en estado
- **Claves**: da a cada fila una clave estable, nunca su índice

### Los eventos no se disparan

- Los callbacks se pueden dar uno a uno (`onUpdate`) o dentro de `options`, con los nombres de SortableJS (`onSort`, `onFilter`).

### Problemas con múltiples listas

- **Nombre de grupo**: todas las listas necesitan el mismo `group`

### Los campos del formulario se desajustan

- Con una biblioteca de formularios, desactiva `autoUpdateArray` y mueve los campos con su propio método

Si el problema sigue, abre una incidencia en: https://github.com/hub-env/hub-ui/issues

## Listas conectadas con `SortableBindings`

Un solo arrastre puede mantener al día varios arrays paralelos. `SortableBindings` aplica cada inserción y borrado en el mismo índice de todos, que es lo que necesita una tabla guardada como un array por columna. Pásalo donde iría el array:

```tsx
import { useState } from 'react';
import { SortableBindings, useHubSortable } from 'react-hub-ui-sortable';

const [rows] = useState(() => ({
	names: ['Alice', 'Bob', 'Charlie'],
	ages: [25, 30, 35],
	emails: ['alice@example.com', 'bob@example.com', 'charlie@example.com']
}));
const { ref } = useHubSortable(new SortableBindings([rows.names, rows.ages, rows.emails]));

return (
	<tbody ref={ref}>
		{rows.names.map((name, i) => (
			<tr key={name}>
				<td>{name}</td>
				<td>{rows.ages[i]}</td>
				<td>{rows.emails[i]}</td>
			</tr>
		))}
	</tbody>
);
```

Arrastrar la segunda fila arriba mueve juntos `'Bob'`, `30` y `bob@example.com`. Los arrays deben tener la misma longitud y el mismo orden. Para que los elementos viajen entre dos listas distintas está la opción `group`.

Cada lista de dentro es un `SortableBinding`, también exportado, con `insert`, `get` y `remove`.

## Accesibilidad

La reordenación de SortableJS es solo con puntero: escucha `mousedown` y `touchstart`, y
nada más. Este wrapper añade la otra mitad, así que una lista se
reordena con el teclado sin que tengas que hacer nada.

Cada elemento — o su `handle`, si lo hay — pasa a ser una parada de tabulación, y a partir
de ahí la interacción sigue el modelo agarrar / mover / soltar de las prácticas de autoría
de WAI-ARIA:

| Tecla               | Sin nada agarrado                    | Con un elemento agarrado                        |
| ------------------- | ------------------------------------ | ----------------------------------------------- |
| `Enter` / `Espacio` | agarra el elemento                   | lo suelta donde esté                            |
| `↑` / `←`           | nada (la página sigue desplazándose) | lo mueve una posición atrás                     |
| `↓` / `→`           | nada                                 | lo mueve una posición adelante                  |
| `Inicio` / `Fin`    | nada                                 | lo lleva a la primera / última posición         |
| `Escape`            | nada                                 | abandona el movimiento y lo devuelve a su sitio |

Una tecla pulsada en un campo, un botón, un enlace o un contenido editable dentro de un
elemento es de ese control, igual que una que ya se ha cancelado con `preventDefault()`. En
listas anidadas solo se coge el elemento de dentro.

Cada uno de esos pasos se anuncia por una región viva `polite` que el hook añade al
documento y retira al destruirse, porque el resto del retorno es puramente visual. Las
flechas solo se capturan cuando hay algo agarrado, así que una lista dentro de una página
con scroll se sigue desplazando.

Reordenar con el teclado obedece las mismas reglas que un arrastre: está apagado mientras
`disabled` sea `true` o `sort` sea `false`, respeta `autoUpdateArray` — en modo manual el
array queda en tus manos, igual que tras un drop — y emite los mismos eventos `onUpdate` y
`onSortEvent`, con `oldIndex` y `newIndex` rellenos.

Los anuncios están en inglés por defecto. Este paquete no lleva sistema de traducción, así
que localizarlos consiste en entregar las frases:

```tsx
const messages: Partial<SortableKeyboardMessages> = {
	grabbed: (position, total) => `Elemento ${position} de ${total} agarrado.`,
	moved: (position, total) => `Movido a la posición ${position} de ${total}.`,
	dropped: (position, total) => `Soltado en la posición ${position} de ${total}.`,
	cancelled: (position, total) => `Movimiento cancelado. De vuelta en la posición ${position} de ${total}.`
};

const { ref } = useHubSortable(items, { keyboardMessages: messages, onItemsChange: setItems });
```

Para apagar el camino de teclado — porque la aplicación pone el suyo — usa
`keyboardSorting: false`. El hook retira entonces las paradas de tabulación que
había añadido y no toca ningún `tabindex` puesto por ti.

## Changelog

Consulta [CHANGELOG.md](./CHANGELOG.md) para el historial completo de versiones, y
[BREAKING_CHANGES.md](./BREAKING_CHANGES.md) para las notas de migración.

## Contribuir

¡Las contribuciones son bienvenidas! Así es como puedes ayudar:

1. Haz un fork del repositorio
2. Crea tu rama de funcionalidad: `git checkout -b feature/my-new-feature`
3. Confirma tus cambios: `git commit -am 'Add some feature'`
4. Sube la rama: `git push origin feature/my-new-feature`
5. Envía un pull request

## Apoya el proyecto

Si encuentras útil este proyecto y te gustaría apoyar su desarrollo, puedes invitarme a un café:

[!["Buy Me A Coffee"](https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png)](https://www.buymeacoffee.com/carlosmorcillo)

¡Tu apoyo es muy apreciado y ayuda a mantener y mejorar este proyecto!

## Soporte comercial

Mantengo estas librerías yo mismo: soy [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), arquitecto frontend autónomo, y trabajo con equipos que construyen y mantienen aplicaciones web.

Si tu equipo depende de Hub-UI y necesita más de lo que se resuelve en un hilo de incidencias, eso es a lo que me dedico: auditorías de arquitectura, sistemas de diseño, migraciones y mentoría de equipos. Cuando el proyecto pide además diseño y un equipo completo, lo llevo por [Frog Hub](https://froghub.es), mi estudio de desarrollo.

Aquí están [los servicios](https://www.carlosmorcillo.com/servicios/) y aquí puedes [contarme tu proyecto](https://www.carlosmorcillo.com/contacto/).

## Licencia

Este proyecto está licenciado bajo la **Licencia MIT**.

Para los detalles completos de la licencia, consulta el archivo [LICENSE](LICENSE).

---

Hecho con cariño por [Carlos Morcillo Fernández](https://www.carlosmorcillo.com/)
