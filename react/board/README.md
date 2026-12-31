# react-hub-ui-board

[Español](./README.es.md) | **English**

[![NPM Version](https://img.shields.io/npm/v/react-hub-ui-board.svg)](https://www.npmjs.com/package/react-hub-ui-board)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> A Kanban board component for React with drag and drop, customizable columns and one event per move.

## Documentation and Live Examples

This package is part of [Hub UI](https://hubui.dev/en/?framework=react), a collection of component libraries for Angular and React.

- Docs: https://hubui.dev/en/board/overview/?framework=react
- Live examples: https://hubui.dev/en/board/examples/?framework=react
- Hub UI: https://hubui.dev/en/?framework=react
- Hub UI on GitHub (issues, roadmap and contributing): https://github.com/hub-env/hub-ui

## Library Family `react-hub-ui`

- [react-hub-ui-action-sheet](https://www.npmjs.com/package/react-hub-ui-action-sheet)
- [react-hub-ui-avatar](https://www.npmjs.com/package/react-hub-ui-avatar)
- [react-hub-ui-badges](https://www.npmjs.com/package/react-hub-ui-badges)
- [react-hub-ui-board](https://www.npmjs.com/package/react-hub-ui-board) ← You are here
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

## Description

A board component for React applications: Kanban boards, task management or any card interface with drag and drop, in the style of Trello.

## Features

- Native drag and drop between and within columns, built on `react-hub-ui-utils`
- Keyboard card reorder with ARIA list semantics and screen reader announcements
- Custom content for cards, headers, footers, empty columns, drop layers, placeholders and drag previews
- Three drag behaviours: ghost, hide and collapse
- Infinite scroll through `onReachedEnd`
- Theming through CSS custom properties and the `ng-hub-ui-ds` tokens
- Generic TypeScript types for your card data

## Installation

```bash
npm install react-hub-ui-board react-hub-ui-utils
```

Import the stylesheet once:

```ts
import 'react-hub-ui-board/styles.css';
```

`ng-hub-ui-ds` is an optional peer dependency (`>=22.14.1`). It adds the shared `--hub-sys-*` tokens and dark mode; without it every token falls back to its default.

## Quick Start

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

A move rearranges the arrays inside `board` and the component repaints itself. Keep the same object in state, or copy it from the event when other parts of your application read it.

## Templates

Each part of the board takes a render prop that receives its context.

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

| Prop                      | Context          | Paints                                            |
| ------------------------- | ---------------- | ------------------------------------------------- |
| `renderCard`              | `item`, `column` | Each card                                         |
| `renderColumnHeader`      | `column`         | Header of each column                             |
| `renderColumnFooter`      | `column`         | Footer of each column                             |
| `renderColumnEmpty`       | `column`         | Body of a column without cards                    |
| `renderColumnDrop`        | `column`, `card` | Layer over a column that accepts the dragged card |
| `renderCardPlaceholder`   | `column`, `card` | Slot where the card would land                    |
| `renderColumnPlaceholder` | `column`         | Slot where the column would land                  |
| `renderCardDragPreview`   | `column`, `card` | Image that follows the pointer                    |
| `renderColumnDragPreview` | `column`         | Image that follows the pointer                    |

The empty content renders inside the column body, so the column keeps accepting cards. The drop layer ignores the pointer and only shows when the column accepts the card: a column whose `predicate` returns `false`, or with `cardSortingDisabled`, never shows it.

## Events

- `onCardClick(card)`: a card was clicked.
- `onCardMoved(event)`: a card moved within its column or to another one. `event.item.data` is the card, `event.previousContainer.data` and `event.container.data` the columns.
- `onColumnMoved(event)`: a column was reordered.
- `onReachedEnd(event)`: a column body was scrolled to its bottom. `event.data` is the column and `event.index` its position.

`onReachedEnd` needs a height limit on the board or on its parent:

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

## Keyboard and accessibility

The root is a `region` named by `boardLabel` (default `'Board'`). The columns form a `list`, each column is a labelled `group`, each body a `list` and each card a `listitem`. A column that shows its empty content drops the list role until a card arrives.

Column titles are headings, so a screen reader can jump from one column to the next; card titles are not, because the list already says what they are. Set `headingLevel` to one more than the heading the board sits under, or set it for the whole application:

```tsx
<HubBoardProvider headingLevel={3}>
	<App />
</HubBoardProvider>
```

Every enabled card is a tab stop. With a card focused:

- `Space` or `Enter` grabs it.
- While grabbed, `ArrowUp` and `ArrowDown` move it within its column, and `ArrowLeft` and `ArrowRight` to the next column, with the same rules as dragging.
- `Space` or `Enter` drops it and calls `onCardMoved` with the same event as a pointer drop.
- `Escape` puts it back with no event.

Each step is applied at once and the focus follows the card. A polite live region announces it, also when a column does not accept the card. Columns are reordered with the pointer only.

The hint and the announcements are in English unless the application provides these keys through `HubTranslationProvider` or `HubTranslationAdapterProvider` of `react-hub-ui-utils`. A key left out keeps its English sentence.

| Key                         | Placeholders                                          |
| --------------------------- | ----------------------------------------------------- |
| `HUBUI.BOARD.KEYBOARD_HINT` |                                                       |
| `HUBUI.BOARD.GRABBED`       | `{{card}}`, `{{column}}`, `{{position}}`, `{{total}}` |
| `HUBUI.BOARD.MOVED`         | `{{card}}`, `{{column}}`, `{{position}}`, `{{total}}` |
| `HUBUI.BOARD.REFUSED`       | `{{card}}`, `{{column}}`                              |
| `HUBUI.BOARD.DROPPED`       | `{{card}}`, `{{column}}`, `{{position}}`, `{{total}}` |
| `HUBUI.BOARD.CANCELLED`     | `{{card}}`                                            |

## Props

| Prop                    | Type                                | Description                                                                                                         | Default      |
| ----------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------ |
| `board`                 | `Board`                             | Columns and cards                                                                                                   | `undefined`  |
| `boardLabel`            | `string`                            | Accessible name of the board                                                                                        | `'Board'`    |
| `headingLevel`          | `HubBoardHeadingLevel` (`1` to `6`) | Level of the column titles                                                                                          | `2`          |
| `columnSortingDisabled` | `boolean`                           | Stops column reordering                                                                                             | `false`      |
| `dragBehavior`          | `DragBehavior`                      | `'ghost'`, `'hide'` or `'collapse'`                                                                                 | `'collapse'` |
| `variant`               | `string`                            | Accent of the placeholders: `primary`, `success`, `danger`, `warning`, `info`, any other accent name or a CSS color | `undefined`  |

Every other attribute goes to the root element.

## Ref

```tsx
const board = useRef<HubBoardHandle>(null);
<HubBoard ref={board} board={data} />;
```

The handle has `element`, `columnGroupId(index, column)`, `shouldShowColumnDropIndicator(index)`, `shouldShowColumnDropOverlay(index)` and `shouldShowCardDropIndicator(column, card)`.

`hubBoardInvertColor(hex, bw)` inverts a HEX color, or gives black or white with `bw`.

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

- `'ghost'`: what is dragged stays where it was at half opacity.
- `'hide'`: it goes out of sight and keeps its space.
- `'collapse'` (default): it goes out of sight and its space closes.

## Styling

The full token list is in the [CSS variables reference](https://github.com/hub-env/hub-ui/blob/main/projects/board/docs/css-variables-reference.md).

`variant` sets `--hub-board-accent` and its tint `--hub-board-accent-subtle`, which color the drop placeholder:

```tsx
<HubBoard board={board} variant="success" />
```

`primary`, `success`, `danger`, `warning` and `info` use the tints of the design system. Any other word is read as `--hub-sys-color-<variant>` from your application, and a color (`#hex`, `rgb()`, `oklch()`, `var()`) is used as it is. Without `variant` the placeholder keeps the primary accent.

### `hub-board-theme()` Sass mixin

Every parameter is optional; only the ones you pass are emitted.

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

### Quick customization

```css
.hub-board {
	--hub-board-columns-gap: 1.25rem;
	--hub-board-column-bg: #f8f9fa;
	--hub-board-card-bg: #ffffff;
	--hub-board-card-border-color: #d0d7de;
	--hub-board-placeholder-border-color: #0d6efd;
}
```

### Bootstrap integration

```css
.hub-board {
	--hub-board-column-bg: var(--bs-light);
	--hub-board-card-bg: var(--bs-body-bg);
	--hub-board-card-border-color: var(--bs-border-color);
	--hub-board-placeholder-border-color: var(--bs-primary);
}
```

## Glass

The glass layer of `ng-hub-ui-ds` turns it on: put `[data-hub-glass]` or `data-theme="glass"` on an ancestor. Columns and cards become translucent, without blur, and their header and footer bands add no tint of their own. The drag preview is a browser snapshot and cannot blur; add `hub-glass-surface` to your preview if you want it to look like glass. The pointer light needs `HubGlassLightProvider` from `react-hub-ui-utils`.

## Use cases

Project management, support ticket boards, recruitment pipelines, sales pipelines and editorial calendars.

## Troubleshooting

- **Drag and drop does not work**: check that `react-hub-ui-utils` is installed and that the browser supports the HTML5 drag and drop API.
- **`onReachedEnd` never fires**: give the board or its parent a height and make sure the column has enough cards to scroll.
- **No styles**: import `react-hub-ui-board/styles.css`.
- **The board is slow with many cards**: load them in parts with `onReachedEnd`, and keep out of `renderCard` anything that can be worked out before.
- **A change made to the board by your code does not show**: pass a new `board` object.

## Contributing

Contributions are welcome:

1. Fork the repository
2. Create your feature branch: `git checkout -b feature/my-new-feature`
3. Commit your changes: `git commit -am 'Add some feature'`
4. Push to the branch: `git push origin feature/my-new-feature`
5. Submit a pull request

## Support the Project

If this project is useful to you, you can buy me a coffee:

[!["Buy Me A Coffee"](https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png)](https://buymeacoffee.com/carlosmorcillo)

## Commercial support

These libraries are maintained by [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), a freelance frontend architect working with teams that build and maintain web applications.

If your team depends on Hub-UI and needs more than an issue thread can solve, that is my day job: architecture audits, design systems, migrations and team mentoring. For projects that also need design and a full team, I run them through [Frog Hub](https://froghub.es), my development studio.

Have a look at [the services](https://www.carlosmorcillo.com/en/services/) or [tell me about your project](https://www.carlosmorcillo.com/en/contact/).

## License

MIT © [Carlos Morcillo Fernández](https://www.carlosmorcillo.com). See the [LICENSE](LICENSE) file.
