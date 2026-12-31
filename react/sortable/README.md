# react-hub-ui-sortable

[Español](./README.es.md) | **English**

[![NPM Version](https://img.shields.io/npm/v/react-hub-ui-sortable.svg)](https://www.npmjs.com/package/react-hub-ui-sortable)

## Documentation and Live Examples

This package is part of [Hub UI](https://hubui.dev/en/?framework=react), a collection of component libraries for Angular and React.

- Docs: https://hubui.dev/en/sortable/overview/?framework=react
- Live examples: https://hubui.dev/en/sortable/examples/?framework=react
- Hub UI: https://hubui.dev/en/?framework=react
- Hub UI on GitHub (issues, roadmap and contributing): https://github.com/hub-env/hub-ui

## 🧩 Library Family `react-hub-ui`

This library is part of the **react-hub-ui** ecosystem:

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
- [**react-hub-ui-sortable**](https://www.npmjs.com/package/react-hub-ui-sortable) ← You are here
- [**react-hub-ui-spreadsheet**](https://www.npmjs.com/package/react-hub-ui-spreadsheet)
- [**react-hub-ui-stepper**](https://www.npmjs.com/package/react-hub-ui-stepper)
- [**react-hub-ui-toast**](https://www.npmjs.com/package/react-hub-ui-toast)
- [**react-hub-ui-utils**](https://www.npmjs.com/package/react-hub-ui-utils)

## Description

**react-hub-ui-sortable** brings [SortableJS](https://github.com/SortableJS/Sortable) to React with one hook, `useHubSortable`. Put its `ref` on any element and its children can be dragged.

It covers simple reordering, **nested lists**, transfers between lists, cloning and deep customization through SortableJS options and events. The nodes SortableJS moves are put back before your data changes, so the order on screen always comes from your render.

## Features

- **One hook** for any container
- **Array binding**: drag and drop keeps your array in step
- **Manual control mode**: update the data yourself
- **Full SortableJS API**: every option and event
- **Keyboard reordering** with live announcements
- **Clone mode** with custom clone functions
- **Connected lists**
- **TypeScript** types

## Installation

```bash
# SortableJS is a dependency of this package and installs with it
npm install react-hub-ui-sortable

# The published typings refer to the SortableJS types, so install them too
npm install -D @types/sortablejs
```

### Requirements

- `react` and `react-dom` 18 or later.
- SortableJS is a regular dependency. Do not add it to your own manifest: a second copy pinned apart is a version skew waiting to happen.

## Quick Start

### 1. Use the hook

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

### 2. (Optional) Share global options

To start every list from the same SortableJS options, wrap the application in the provider:

```tsx
import { HubSortableProvider } from 'react-hub-ui-sortable';

<HubSortableProvider options={{ animation: 150, ghostClass: 'sortable-ghost' }}>
	<App />
</HubSortableProvider>;
```

## API

`useHubSortable(items?, options)` returns `{ ref, sortable }`: the `ref` for the list and the SortableJS instance, or `null` while there is none.

### Arguments and options

| Argument / option  | Type                                                                                 | Description                                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `items`            | `any[]`, `SortableBindings` or an object with `at`, `insert`, `removeAt` and `reset` | First argument: the data behind the list, in the order it is painted                                           |
| `onItemsChange`    | `(items) => void`                                                                    | Receives a new array with the new order, for `items` held in state. Without it the array is reordered in place |
| `container`        | `string`                                                                             | Selector, inside the element with the `ref`, of the one whose children are sorted                              |
| `options`          | `Options`                                                                            | Native SortableJS options. A new object updates the instance                                                   |
| `cloneFunction`    | `(item: any) => any`                                                                 | Copies an item in clone mode                                                                                   |
| `autoUpdateArray`  | `boolean`                                                                            | `true` by default. With `false` nothing is changed and you update your data                                    |
| `keyboardSorting`  | `boolean`                                                                            | Keyboard reordering, on by default. See [Accessibility](#accessibility)                                        |
| `keyboardMessages` | `Partial<SortableKeyboardMessages>`                                                  | Sentences announced while sorting with the keyboard; what is left out stays in English                         |

### SortableJS options one by one

All SortableJS options can be passed either inside `options` or one by one:

| Option                  | Type                 | Description                                                                       |
| ----------------------- | -------------------- | --------------------------------------------------------------------------------- |
| `group`                 | `string \| object`   | Group name or options for dragging between lists                                  |
| `sort`                  | `boolean`            | Enable/disable sorting within the list                                            |
| `delay`                 | `number`             | Time in milliseconds to define when sorting should start                          |
| `disabled`              | `boolean`            | Disable the sortable if set to true                                               |
| `draggable`             | `string`             | CSS selector for draggable items within the container                             |
| `handle`                | `string`             | CSS selector for drag handle within list items                                    |
| `animation`             | `number`             | Animation speed in milliseconds when sorting                                      |
| `ghostClass`            | `string`             | CSS class applied to the ghost element during drag                                |
| `chosenClass`           | `string`             | CSS class applied to the chosen element                                           |
| `dragClass`             | `string`             | CSS class applied to the dragging element                                         |
| `fallbackOnBody`        | `boolean`            | Append ghost element to document body                                             |
| `fallbackTolerance`     | `number`             | Number of pixels a point should move before triggering drag                       |
| `fallbackClass`         | `string`             | CSS class applied when using forceFallback                                        |
| `fallbackOffset`        | `object`             | Fallback offset configuration                                                     |
| `forceFallback`         | `boolean`            | Force the fallback to activate                                                    |
| `filter`                | `string \| function` | CSS selector or function to filter items that should not be draggable             |
| `preventOnFilter`       | `boolean`            | Call preventDefault on filter event                                               |
| `direction`             | `string`             | Direction of Sortable ('vertical' or 'horizontal', auto-detected if not provided) |
| `swapThreshold`         | `number`             | Threshold of swap zone (0-1)                                                      |
| `invertSwap`            | `boolean`            | Inverts swap threshold direction                                                  |
| `invertedSwapThreshold` | `number`             | Threshold when swapping direction is inverted                                     |
| `removeCloneOnHide`     | `boolean`            | Remove clone element when not showing                                             |
| `ignore`                | `string`             | CSS selector for elements to ignore                                               |
| `touchStartThreshold`   | `number`             | Number of pixels a point should move before cancelling a delayed drag event       |
| `emptyInsertThreshold`  | `number`             | Distance mouse must be from empty sortable to insert drag element into it         |
| `dropBubble`            | `boolean`            | Enable drop bubble                                                                |
| `dragoverBubble`        | `boolean`            | Enable dragover bubble                                                            |
| `dataIdAttr`            | `string`             | HTML attribute that defines the data id                                           |
| `delayOnTouchOnly`      | `boolean`            | Only delay on touch devices                                                       |
| `easing`                | `string`             | Easing for animation (e.g., 'cubic-bezier(1, 0, 0, 1)')                           |
| `setData`               | `function`           | Function to set data for dragover/drop events                                     |
| `store`                 | `object`             | Store module for saving and restoring the sort order                              |

### Events

| Option          | Receives                                     | When                                      |
| --------------- | -------------------------------------------- | ----------------------------------------- |
| `onInit`        | `Sortable`                                   | The SortableJS instance has been created  |
| `onStart`       | `SortableEvent`                              | A drag starts                             |
| `onEnd`         | `SortableEvent`                              | A drag ends                               |
| `onAdd`         | `SortableEvent`                              | An item arrives from another list         |
| `onRemove`      | `SortableEvent`                              | An item leaves for another list           |
| `onUpdate`      | `SortableEvent`                              | An item changes position inside the list  |
| `onSortEvent`   | `SortableEvent`                              | The list has been sorted in any way       |
| `onFilterEvent` | `SortableEvent`                              | Somebody tried to drag a filtered element |
| `onChange`      | `SortableEvent`                              | The order changes while dragging          |
| `onChoose`      | `SortableEvent`                              | An item is chosen                         |
| `onUnchoose`    | `SortableEvent`                              | An item is no longer chosen               |
| `onClone`       | `SortableEvent`                              | A clone of the dragged item is made       |
| `onMove`        | `{ event: MoveEvent; originalEvent: Event }` | An item is being moved over another one   |

## SortableJS Options

All SortableJS options can be passed via `options`.

### Common Options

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

### Event Callbacks

Inside `options`, callbacks use the names of SortableJS:

```typescript
import type { Options } from 'react-hub-ui-sortable';

const options: Options = {
	onStart: (event) => {
		/* Drag started */
	},
	onEnd: (event) => {
		/* Drag ended */
	},
	onAdd: (event) => {
		/* Item added from another list */
	},
	onRemove: (event) => {
		/* Item removed to another list */
	},
	onUpdate: (event) => {
		/* Item order changed within list */
	},
	onSort: (event) => {
		/* Any sorting change */
	},
	onChange: (event) => {
		/* Item moved within or between lists */
	},
	onChoose: (event) => {
		/* Item chosen */
	},
	onUnchoose: (event) => {
		/* Item unchosen */
	},
	onFilter: (event) => {
		/* Filtered element clicked */
	},
	onClone: (event) => {
		/* Clone created */
	}
};
```

## Examples

### Simple Sortable List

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

### With Animation and Handle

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

### Multiple Connected Lists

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

### With a form library

A form library that owns its array reorders it itself: turn `autoUpdateArray` off and tell it what moved. With react-hook-form:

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

### With state

```tsx
const [items, setItems] = useState([
	{ id: 1, name: 'Item 1' },
	{ id: 2, name: 'Item 2' }
]);
const { ref } = useHubSortable(items, { onItemsChange: setItems });
const names = items.map((item) => item.name).join(', ');
```

### Clone Mode

```tsx
const [items, setItems] = useState([{ name: 'Item 1' }, { name: 'Item 2' }]);
const { ref } = useHubSortable(items, {
	group: { name: 'clone-group', pull: 'clone', put: false },
	cloneFunction: (item) => ({ ...item, name: `${item.name} (copy)` }),
	onItemsChange: setItems
});
```

### Custom Container

When the element you can give the `ref` to wraps the real list:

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

### Manual Control Mode

By default the hook updates your array when items are dragged and dropped. With `autoUpdateArray: false` you decide when and how.

#### When to Use Manual Control

Use manual control mode (`autoUpdateArray: false`) when you need to:

- **Validate changes** before updating the data model
- **Make API calls** to persist changes to a backend
- **Implement undo/redo** functionality
- **Use immutable data patterns** for optimal change detection
- **Add custom business logic** to drag operations
- **Handle errors gracefully** before committing changes

#### How It Works

In manual mode the hook only reports what happened. You update the data from the event.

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

#### Helper Functions

The library provides three helper functions for manual array manipulation:

##### moveItemInArray

Moves an item within the same array:

```typescript
import { moveItemInArray } from 'react-hub-ui-sortable';

const items = ['A', 'B', 'C', 'D'];
moveItemInArray(items, 1, 3);
// Result: ['A', 'C', 'D', 'B']
```

##### transferArrayItem

Transfers an item from one array to another:

```typescript
import { transferArrayItem } from 'react-hub-ui-sortable';

const source = ['A', 'B', 'C'];
const target = ['1', '2', '3'];
transferArrayItem(source, target, 1, 2);
// source: ['A', 'C']
// target: ['1', '2', 'B', '3']
```

##### copyArrayItem

Copies an item to another array without removing it from the source:

```typescript
import { copyArrayItem } from 'react-hub-ui-sortable';

const source = ['A', 'B', 'C'];
const target = ['1', '2', '3'];
copyArrayItem(source, target, 1, 2);
// source: ['A', 'B', 'C'] (unchanged)
// target: ['1', '2', 'B', '3']
```

#### Multiple Lists Example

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

#### Comparison: Automatic vs Manual

| Aspect              | Automatic Mode (default)   | Manual Mode                    |
| ------------------- | -------------------------- | ------------------------------ |
| **Array updates**   | Automatic                  | You control when and how       |
| **Code required**   | Minimal                    | Event handlers needed          |
| **Validation**      | Not possible before update | Full validation support        |
| **API integration** | Update after the fact      | Update before committing       |
| **Immutability**    | Mutates arrays in place    | Can create new arrays          |
| **Best for**        | Simple lists, prototypes   | Production apps, complex logic |

When an item goes from an automatic list to a manual one, it stays in the source array until
the add handler of the manual list takes it out, for instance with `transferArrayItem`.
The other way round, `onRemove` of the manual list is the one that makes the move.

> **Note on Event Handling:** SortableJS internally fires multiple events for a single drag operation (e.g., both `update` and `sort`). **react-hub-ui-sortable handles this automatically**, ensuring you only receive one event per operation in manual mode.

## Real-world Use Cases

The `react-hub-ui-sortable` component is versatile and can be used in various real-world applications:

- **Task Lists** - Reorder tasks by priority with drag-and-drop
- **Playlist Managers** - Arrange media items in custom order
- **Form Builders** - Drag-and-drop form field ordering
- **Dashboard Widgets** - User-customizable widget layouts
- **Photo Galleries** - Rearrange images in albums
- **Menu Editors** - CMS navigation menu ordering
- **Kanban Boards** - (For advanced boards, see [react-hub-ui-board](https://www.npmjs.com/package/react-hub-ui-board))

## Troubleshooting

Common issues and how to solve them:

### Drag and drop not working

- **Check the ref**: it has to reach a DOM element
- **Check the container**: items must be direct children of the sortable element

### Array not updating

- **State**: pass `onItemsChange` when the array lives in state
- **Keys**: give every row a stable key, never its index

### Events not firing

- Callbacks can be given one by one (`onUpdate`) or inside `options`, with the SortableJS names (`onSort`, `onFilter`).

### Multi-list issues

- **Group name**: every list needs the same `group`

### Form arrays out of step

- With a form library, turn `autoUpdateArray` off and move the fields with its own method

If problems persist, open an issue at: https://github.com/hub-env/hub-ui/issues

## Connected lists with `SortableBindings`

A single drag can keep several parallel arrays in step. `SortableBindings` applies every insertion and removal at the same index across all of them, which is what a table stored as one array per column needs. Pass it where the array would go:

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

Dragging the second row to the top moves `'Bob'`, `30` and `bob@example.com` together. The arrays must stay the same length and in the same order. Connecting two different lists so items travel between them is the `group` option.

Each list inside is a `SortableBinding`, exported too, with `insert`, `get` and `remove`.

## Accessibility

SortableJS reordering is pointer-only: it binds `mousedown` and `touchstart` and nothing
else. This wrapper adds the other half, so a list can be reordered from
the keyboard without any work on your side.

Every item — or its `handle`, when one is configured — becomes a Tab stop, and from there
the interaction follows the grab / move / drop model of the WAI-ARIA authoring practices:

| Key               | While nothing is held            | While an item is held                       |
| ----------------- | -------------------------------- | ------------------------------------------- |
| `Enter` / `Space` | picks the item up                | drops it where it now sits                  |
| `↑` / `←`         | nothing (the page still scrolls) | moves the item one position back            |
| `↓` / `→`         | nothing                          | moves the item one position forward         |
| `Home` / `End`    | nothing                          | sends the item to the first / last position |
| `Escape`          | nothing                          | abandons the move and puts the item back    |

A key pressed in a field, a button, a link or editable content inside an item is left to that
control, and so is one that somebody has already cancelled with `preventDefault()`. In nested
lists only the innermost item is picked up.

Each of those steps is announced through a polite live region the hook appends to the
document and removes on destroy, because the rest of the feedback is purely visual. The
arrows are only claimed once an item is held, so a list inside a scrollable page stays
scrollable.

Reordering with the keyboard obeys the same rules a drag does: it is off while `disabled`
is `true` or `sort` is `false`, it honours `autoUpdateArray` — in manual mode the array is
left to you, exactly as after a drop — and it emits the same `onUpdate` and `onSortEvent`
events, with `oldIndex` and `newIndex` filled in.

The announcements are English by default. This package carries no translation machinery, so
localising them means handing over the sentences:

```tsx
const messages: Partial<SortableKeyboardMessages> = {
	grabbed: (position, total) => `Elemento ${position} de ${total} agarrado.`,
	moved: (position, total) => `Movido a la posición ${position} de ${total}.`,
	dropped: (position, total) => `Soltado en la posición ${position} de ${total}.`,
	cancelled: (position, total) => `Movimiento cancelado. De vuelta en la posición ${position} de ${total}.`
};

const { ref } = useHubSortable(items, { keyboardMessages: messages, onItemsChange: setItems });
```

To turn the keyboard path off — because the application supplies its own — set
`keyboardSorting: false`. The hook then removes the tab stops it added and leaves
any `tabindex` you set yourself alone.

## Changelog

See [CHANGELOG.md](./CHANGELOG.md) for the full version history, and
[BREAKING_CHANGES.md](./BREAKING_CHANGES.md) for migration notes.

## Contributing

Contributions are welcome! Here's how you can help:

1. Fork the repository
2. Create your feature branch: `git checkout -b feature/my-new-feature`
3. Commit your changes: `git commit -am 'Add some feature'`
4. Push to the branch: `git push origin feature/my-new-feature`
5. Submit a pull request

## Support the Project

If you find this project helpful and would like to support its development, you can buy me a coffee:

[!["Buy Me A Coffee"](https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png)](https://www.buymeacoffee.com/carlosmorcillo)

Your support is greatly appreciated and helps maintain and improve this project!

## Commercial support

These libraries are maintained by [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), a freelance frontend architect working with teams that build and maintain web applications.

If your team depends on Hub-UI and needs more than an issue thread can solve, that is my day job: architecture audits, design systems, migrations and team mentoring. For projects that also need design and a full team, I run them through [Frog Hub](https://froghub.es), my development studio.

Have a look at [the services](https://www.carlosmorcillo.com/en/services/) or [tell me about your project](https://www.carlosmorcillo.com/en/contact/).

## License

This project is licensed under the **MIT License**.

For full license details, see the [LICENSE](LICENSE) file.

---

Made with love by [Carlos Morcillo Fernández](https://www.carlosmorcillo.com/)
