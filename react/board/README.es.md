# react-hub-ui-board

**Español** | [English](./README.md)

[![NPM Version](https://img.shields.io/npm/v/react-hub-ui-board.svg)](https://www.npmjs.com/package/react-hub-ui-board)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> Un tablero Kanban para React con arrastrar y soltar, columnas personalizables y un evento por movimiento.

## Documentación y ejemplos en vivo

Este paquete forma parte de [Hub UI](https://hubui.dev/es/?framework=react), una colección de bibliotecas de componentes para Angular y React.

- Documentación: https://hubui.dev/es/board/overview/?framework=react
- Ejemplos en vivo: https://hubui.dev/es/board/examples/?framework=react
- Hub UI: https://hubui.dev/es/?framework=react
- Hub UI en GitHub (incidencias, hoja de ruta y contribuciones): https://github.com/hub-env/hub-ui

## Familia de bibliotecas `react-hub-ui`

- [react-hub-ui-action-sheet](https://www.npmjs.com/package/react-hub-ui-action-sheet)
- [react-hub-ui-avatar](https://www.npmjs.com/package/react-hub-ui-avatar)
- [react-hub-ui-badges](https://www.npmjs.com/package/react-hub-ui-badges)
- [react-hub-ui-board](https://www.npmjs.com/package/react-hub-ui-board) ← Estás aquí
- [react-hub-ui-breadcrumbs](https://www.npmjs.com/package/react-hub-ui-breadcrumbs)
- [react-hub-ui-buttons](https://www.npmjs.com/package/react-hub-ui-buttons)
- [react-hub-ui-calendar](https://www.npmjs.com/package/react-hub-ui-calendar)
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

## Descripción

Un componente de tablero para aplicaciones React: tableros Kanban, gestión de tareas o cualquier interfaz de tarjetas que se arrastran, al estilo de Trello.

## Características

- Arrastrar y soltar nativo entre columnas y dentro de ellas, sobre `react-hub-ui-utils`
- Reordenación de tarjetas por teclado, con semántica de lista ARIA y avisos para el lector de pantalla
- Contenido propio para tarjetas, cabeceras, pies, columnas vacías, capas de destino, huecos e imágenes de arrastre
- Tres comportamientos al arrastrar: fantasma, oculto y plegado
- Desplazamiento infinito con `onReachedEnd`
- Tematización con variables CSS y los tokens de `ng-hub-ui-ds`
- Tipos genéricos de TypeScript para los datos de las tarjetas

## Instalación

```bash
npm install react-hub-ui-board react-hub-ui-utils
```

Importa la hoja de estilos una vez:

```ts
import 'react-hub-ui-board/styles.css';
```

`ng-hub-ui-ds` es una dependencia opcional (`>=22.14.1`). Aporta los tokens `--hub-sys-*` y el modo oscuro; sin ella cada token usa su valor por defecto.

## Inicio rápido

```tsx
import { useState } from 'react';
import { HubBoard, type Board } from 'react-hub-ui-board';
import 'react-hub-ui-board/styles.css';

const sprint: Board = {
	title: 'Project Sprint',
	columns: [
		{
			title: 'To Do',
			cards: [
				{ title: 'Login page', description: 'Build login form with validation' },
				{ title: 'Landing hero', description: 'Implement hero section' }
			]
		},
		{ title: 'In Progress', cards: [{ title: 'Set up CI/CD', description: 'Add GitHub Actions' }] },
		{ title: 'Done', cards: [{ title: 'Project scaffold', description: 'Initial setup' }] }
	]
};

export function SprintBoard() {
	const [board] = useState(sprint);

	return (
		<HubBoard
			board={board}
			onCardClick={(card) => console.log('Card clicked:', card.title)}
			onCardMoved={(event) => console.log('Card moved:', event)}
			renderCard={({ item }) => (
				<>
					<strong>{item.title}</strong>
					<p>{item.description}</p>
				</>
			)}
		/>
	);
}
```

Un movimiento reordena los arrays de `board` y el componente se vuelve a pintar. Mantén el mismo objeto en el estado, o cópialo a partir del evento si otras partes de tu aplicación lo leen.

## Plantillas

Cada parte del tablero tiene una prop de pintado que recibe su contexto.

```tsx
<HubBoard
	board={board}
	renderCard={({ item, column }) => <TaskCard card={item} column={column} />}
	renderColumnHeader={({ column }) => (
		<>
			<h2>{column.title}</h2>
			<span>{column.cards.length} items</span>
		</>
	)}
	renderColumnFooter={({ column }) => <button onClick={() => addCard(column)}>Add card</button>}
	renderColumnEmpty={({ column }) => <p>Nothing in {column.title} yet.</p>}
	renderColumnDrop={({ column, card }) => (
		<p>
			Drop "{card.title}" in {column.title}
		</p>
	)}
	renderCardDragPreview={({ card, column }) => <Preview title={card.title} tag={column.title} />}
	renderCardPlaceholder={() => <p>Drop card here</p>}
	renderColumnDragPreview={({ column }) => <h3>{column.title}</h3>}
	renderColumnPlaceholder={() => <span>Drop column here</span>}
/>
```

| Prop                      | Contexto         | Pinta                                                      |
| ------------------------- | ---------------- | ---------------------------------------------------------- |
| `renderCard`              | `item`, `column` | Cada tarjeta                                               |
| `renderColumnHeader`      | `column`         | La cabecera de cada columna                                |
| `renderColumnFooter`      | `column`         | El pie de cada columna                                     |
| `renderColumnEmpty`       | `column`         | El cuerpo de una columna sin tarjetas                      |
| `renderColumnDrop`        | `column`, `card` | Una capa sobre la columna que admite la tarjeta arrastrada |
| `renderCardPlaceholder`   | `column`, `card` | El hueco donde caería la tarjeta                           |
| `renderColumnPlaceholder` | `column`         | El hueco donde caería la columna                           |
| `renderCardDragPreview`   | `column`, `card` | La imagen que sigue al puntero                             |
| `renderColumnDragPreview` | `column`         | La imagen que sigue al puntero                             |

El contenido de columna vacía se pinta dentro del cuerpo, así que la columna sigue admitiendo tarjetas. La capa de destino no recibe el puntero y solo aparece si la columna admite la tarjeta: una columna cuyo `predicate` devuelve `false`, o con `cardSortingDisabled`, no la muestra.

## Eventos

- `onCardClick(card)`: se ha pulsado una tarjeta.
- `onCardMoved(event)`: una tarjeta se ha movido en su columna o a otra. `event.item.data` es la tarjeta, `event.previousContainer.data` y `event.container.data` las columnas.
- `onColumnMoved(event)`: se ha reordenado una columna.
- `onReachedEnd(event)`: se ha llegado al final del cuerpo de una columna. `event.data` es la columna y `event.index` su posición.

`onReachedEnd` necesita un límite de altura en el tablero o en su contenedor:

```tsx
function loadMore({ index }: ReachedEndEvent) {
	setBoard((current) => ({
		...current,
		columns: current.columns?.map((column, position) =>
			position === index ? { ...column, cards: [...column.cards, ...nextCards()] } : column
		)
	}));
}

<div style={{ height: 512 }}>
	<HubBoard board={board} onReachedEnd={loadMore} />
</div>;
```

## Teclado y accesibilidad

La raíz es una `region` con el nombre de `boardLabel` (por defecto `'Board'`). Las columnas forman una `list`, cada columna es un `group` con nombre, cada cuerpo una `list` y cada tarjeta un `listitem`. Una columna que muestra su contenido de vacía deja de ser lista hasta que llega una tarjeta.

Los títulos de columna son encabezados, para que un lector de pantalla salte de una columna a otra; los de las tarjetas no, porque la lista ya dice qué son. Pon en `headingLevel` uno más que el encabezado bajo el que está el tablero, o fíjalo para toda la aplicación:

```tsx
<HubBoardProvider headingLevel={3}>
	<App />
</HubBoardProvider>
```

A cada tarjeta activa se llega con el tabulador. Con una tarjeta enfocada:

- `Espacio` o `Intro` la cogen.
- Cogida, `ArrowUp` y `ArrowDown` la mueven en su columna, y `ArrowLeft` y `ArrowRight` a la de al lado, con las mismas reglas que al arrastrar.
- `Espacio` o `Intro` la sueltan y llaman a `onCardMoved` con el mismo evento que con el puntero.
- `Escape` la devuelve a su sitio sin evento.

Cada paso se aplica al momento y el foco sigue a la tarjeta. Una región viva lo anuncia, también cuando una columna no acepta la tarjeta. Las columnas solo se reordenan con el puntero.

La ayuda y los anuncios salen en inglés salvo que la aplicación dé estas claves con `HubTranslationProvider` o `HubTranslationAdapterProvider` de `react-hub-ui-utils`. La clave que falte conserva su frase en inglés.

| Clave                       | Huecos                                                |
| --------------------------- | ----------------------------------------------------- |
| `HUBUI.BOARD.KEYBOARD_HINT` |                                                       |
| `HUBUI.BOARD.GRABBED`       | `{{card}}`, `{{column}}`, `{{position}}`, `{{total}}` |
| `HUBUI.BOARD.MOVED`         | `{{card}}`, `{{column}}`, `{{position}}`, `{{total}}` |
| `HUBUI.BOARD.REFUSED`       | `{{card}}`, `{{column}}`                              |
| `HUBUI.BOARD.DROPPED`       | `{{card}}`, `{{column}}`, `{{position}}`, `{{total}}` |
| `HUBUI.BOARD.CANCELLED`     | `{{card}}`                                            |

## Props

| Prop                    | Tipo                               | Descripción                                                                                                      | Por defecto  |
| ----------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------ |
| `board`                 | `Board`                            | Columnas y tarjetas                                                                                              | `undefined`  |
| `boardLabel`            | `string`                           | Nombre accesible del tablero                                                                                     | `'Board'`    |
| `headingLevel`          | `HubBoardHeadingLevel` (`1` a `6`) | Nivel de los títulos de columna                                                                                  | `2`          |
| `columnSortingDisabled` | `boolean`                          | Impide reordenar columnas                                                                                        | `false`      |
| `dragBehavior`          | `DragBehavior`                     | `'ghost'`, `'hide'` o `'collapse'`                                                                               | `'collapse'` |
| `variant`               | `string`                           | Acento de los huecos: `primary`, `success`, `danger`, `warning`, `info`, el nombre de otro acento o un color CSS | `undefined`  |

El resto de atributos pasa al elemento raíz.

## Ref

```tsx
const board = useRef<HubBoardHandle>(null);
<HubBoard ref={board} board={data} />;
```

El objeto de la `ref` tiene `element`, `columnGroupId(index, column)`, `shouldShowColumnDropIndicator(index)`, `shouldShowColumnDropOverlay(index)` y `shouldShowCardDropIndicator(column, card)`.

`hubBoardInvertColor(hex, bw)` invierte un color HEX, o da blanco o negro con `bw`.

## Interfaces

### Board

```ts
interface Board<T = any> {
	id?: number;
	title: string;
	description?: string;
	columns?: BoardColumn<T>[];
	classlist?: string[];
	style?: { [key: string]: any };
}
```

### BoardColumn

```ts
interface BoardColumn<T = any> {
	id?: number;
	boardId?: number;
	title: string;
	description?: string;
	cards: BoardCard<T>[];
	style?: { [key: string]: any };
	classlist?: string[] | string;
	disabled?: boolean;
	data?: any;
	cardSortingDisabled?: boolean;
	predicate?: (item?: BoardDragItem<T>) => boolean;
}
```

### BoardCard

```ts
interface BoardCard<T = any> {
	id?: number;
	columnId?: number;
	title: string;
	description?: string;
	data?: T;
	classlist?: string[];
	style?: { [key: string]: any };
	disabled?: boolean;
}
```

### CardDragDropEvent

```ts
interface CardDragDropEvent<T = any> {
	previousIndex: number;
	currentIndex: number;
	container: BoardDropContainer<BoardColumn<T>>;
	previousContainer: BoardDropContainer<BoardColumn<T>>;
	item: BoardDragItem<BoardCard<T>>;
	isPointerOverContainer: boolean;
	distance?: { x: number; y: number };
	dropPoint?: { x: number; y: number };
}
```

### ColumnDragDropEvent

```ts
interface ColumnDragDropEvent<T = any> {
	previousIndex: number;
	currentIndex: number;
	container: BoardDropContainer<BoardColumn<T>[]>;
	previousContainer: BoardDropContainer<BoardColumn<T>[]>;
	item: BoardDragItem<BoardColumn<T>>;
	isPointerOverContainer: boolean;
	distance?: { x: number; y: number };
	dropPoint?: { x: number; y: number };
}
```

### ReachedEndEvent

```ts
interface ReachedEndEvent<T = any> {
	index: number;
	data: T;
}
```

### DragBehavior

```ts
type DragBehavior = 'ghost' | 'hide' | 'collapse';
```

- `'ghost'`: lo arrastrado se queda en su sitio a media opacidad.
- `'hide'`: deja de verse y conserva su espacio.
- `'collapse'` (por defecto): deja de verse y su espacio se cierra.

## Estilos

La lista completa de tokens está en la [referencia de variables CSS](https://github.com/hub-env/hub-ui/blob/main/projects/board/docs/css-variables-reference.md).

`variant` fija `--hub-board-accent` y su tinte `--hub-board-accent-subtle`, que colorean el hueco de destino:

```tsx
<HubBoard board={board} variant="success" />
```

`primary`, `success`, `danger`, `warning` e `info` usan los tintes del sistema de diseño. Cualquier otra palabra se lee como `--hub-sys-color-<variant>` de tu aplicación, y un color (`#hex`, `rgb()`, `oklch()`, `var()`) se usa tal cual. Sin `variant`, el hueco conserva el acento primario.

### Mixin Sass `hub-board-theme()`

Todos los parámetros son opcionales; solo se emiten los que pases.

```scss
@use 'react-hub-ui-board/styles/mixins/board-theme' as *;

.sprint-board {
	@include hub-board-theme(
		$accent: var(--hub-sys-color-success),
		$column-bg: #f6f8fa,
		$card-border-radius: 0.75rem,
		$columns-gap: 1.25rem
	);
}
```

### Personalización rápida

```css
.hub-board {
	--hub-board-columns-gap: 1.25rem;
	--hub-board-column-bg: #f8f9fa;
	--hub-board-card-bg: #ffffff;
	--hub-board-card-border-color: #d0d7de;
	--hub-board-placeholder-border-color: #0d6efd;
}
```

### Integración con Bootstrap

```css
.hub-board {
	--hub-board-column-bg: var(--bs-light);
	--hub-board-card-bg: var(--bs-body-bg);
	--hub-board-card-border-color: var(--bs-border-color);
	--hub-board-placeholder-border-color: var(--bs-primary);
}
```

## Cristal

Lo activa la capa de cristal de `ng-hub-ui-ds`: pon `[data-hub-glass]` o `data-theme="glass"` en un antecesor. Columnas y tarjetas se vuelven translúcidas, sin desenfoque, y sus bandas de cabecera y pie no añaden tinte propio. La imagen de arrastre es una captura del navegador y no puede desenfocar; añade `hub-glass-surface` a tu imagen si quieres que parezca cristal. La luz del puntero necesita `HubGlassLightProvider` de `react-hub-ui-utils`.

## Casos de uso

Gestión de proyectos, tableros de incidencias, procesos de selección, embudos de ventas y calendarios editoriales.

## Solución de problemas

- **No se puede arrastrar**: comprueba que `react-hub-ui-utils` está instalado y que el navegador admite el arrastrar y soltar de HTML5.
- **`onReachedEnd` no se llama**: da una altura al tablero o a su contenedor y comprueba que la columna tiene tarjetas suficientes para desplazarse.
- **No hay estilos**: importa `react-hub-ui-board/styles.css`.
- **El tablero va lento con muchas tarjetas**: cárgalas por partes con `onReachedEnd` y deja fuera de `renderCard` lo que se pueda calcular antes.
- **Un cambio que hace tu código en el tablero no se ve**: pasa un objeto `board` nuevo.

## Contribuir

Las contribuciones son bienvenidas:

1. Haz un fork del repositorio
2. Crea tu rama: `git checkout -b feature/my-new-feature`
3. Guarda tus cambios: `git commit -am 'Add some feature'`
4. Sube la rama: `git push origin feature/my-new-feature`
5. Abre un pull request

## Apoya el proyecto

Si el proyecto te resulta útil, puedes invitarme a un café:

[!["Buy Me A Coffee"](https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png)](https://buymeacoffee.com/carlosmorcillo)

## Soporte comercial

Estas bibliotecas las mantiene [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), arquitecto frontend freelance que trabaja con equipos que crean y mantienen aplicaciones web.

Si tu equipo depende de Hub-UI y necesita más de lo que resuelve una incidencia, ese es mi trabajo diario: auditorías de arquitectura, sistemas de diseño, migraciones y acompañamiento de equipos. Los proyectos que además necesitan diseño y un equipo completo los llevo a través de [Frog Hub](https://froghub.es), mi estudio de desarrollo.

Puedes ver [los servicios](https://www.carlosmorcillo.com/es/services/) o [contarme tu proyecto](https://www.carlosmorcillo.com/es/contact/).

## Licencia

MIT © [Carlos Morcillo Fernández](https://www.carlosmorcillo.com). Consulta el fichero [LICENSE](LICENSE).
