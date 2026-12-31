# react-hub-ui-history

[Español](./README.es.md) | **English**

[![npm](https://img.shields.io/npm/v/react-hub-ui-history.svg)](https://www.npmjs.com/package/react-hub-ui-history)
[![license](https://img.shields.io/npm/l/react-hub-ui-history.svg)](LICENSE)

History store for React with several objects, undo and redo, transactions and form tracking.

## Documentation and Live Examples

This package is part of [Hub UI](https://hubui.dev/en/?framework=react), a collection of component libraries for Angular and React.

- Docs: https://hubui.dev/en/history/overview/?framework=react
- Live examples: https://hubui.dev/en/history/examples/?framework=react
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
- [**react-hub-ui-history**](https://www.npmjs.com/package/react-hub-ui-history) ← You are here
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
- [**react-hub-ui-utils**](https://www.npmjs.com/package/react-hub-ui-utils)

## 📋 Table of Contents

- [Description](#description)
- [Features](#features)
- [Installation](#installation)
- [Quick Start](#quick-start)
- [API Reference](#api-reference)
- [Changelog](#changelog)
- [Contribution](#contribution)
- [Support](#support)
- [License](#-license)

## Description

`react-hub-ui-history` is a history store for React applications. It tracks any number of objects, each with its own timeline and keyed by an identifier.

It records forward and backward diff patches instead of full snapshots, and keeps each timeline within a maximum number of entries and an approximate memory budget. Transactions collapse several updates into one entry, and `watchForm` commits every change of a form.

It ships no visual components, so there is no CSS-variables section.

## Features

- Multi-object tracking by configurable key type.
- Diff patches instead of full snapshots.
- Linear undo and redo; a new commit after undo drops the redo branch.
- Retention by number of entries and approximate bytes.
- Transactions.
- Custom diff and patch strategies.
- `watchForm` for anything that publishes its values.
- Entries carry their own date through `timestamp`, ready for a timeline drawn with `react-hub-ui-milestones`.
- `useHistoryStates` renders your component again after every change.

## Installation

```bash
npm install react-hub-ui-history
```

**Peer dependencies:** `react` and `react-dom` (`>=18.0.0`).

## Quick Start

```ts
import { createHistoryStore } from 'react-hub-ui-history';

interface Note {
	id: string;
	name: string;
}

const store = createHistoryStore<Note, string>({
	maxEntries: 100,
	maxBytes: 250_000,
	keySelector: (state) => state.id
});

// Register an object to start tracking its history.
store.registerObject('a-1', { id: 'a-1', name: 'Initial' });

// Returns false when the state is unchanged. Inside a transaction it always
// returns true and records nothing yet.
store.commit('a-1', { id: 'a-1', name: 'Edited' }, { label: 'Rename' });

store.undo('a-1'); // -> { id: 'a-1', name: 'Initial' }
store.redo('a-1'); // -> { id: 'a-1', name: 'Edited' }

const current = store.getState('a-1');
const all = store.states(); // Map<string, Note>
const stop = store.subscribe(() => console.log(store.states()));
```

### In a component

```tsx
import { useState } from 'react';
import { createHistoryStore, useHistoryStates } from 'react-hub-ui-history';

export function NoteEditor() {
	const [store] = useState(() => {
		const created = createHistoryStore<{ text: string }, string>();
		created.registerObject('note', { text: '' });
		return created;
	});
	const states = useHistoryStates(store);

	return (
		<>
			<textarea
				value={states.get('note')!.text}
				onChange={(event) => store.commit('note', { text: event.target.value })}
			/>
			<button disabled={!store.canUndo('note')} onClick={() => store.undo('note')}>
				Undo
			</button>
			<button disabled={!store.canRedo('note')} onClick={() => store.redo('note')}>
				Redo
			</button>
		</>
	);
}
```

`useHistoryStates(store)` renders the component again after every change and returns `store.states()`. The store has to live across renders: create it outside the component or inside `useState`.

### Transactions

```ts
store.beginTransaction('a-1', 'Bulk edit');
store.commit('a-1', { id: 'a-1', name: 'Step 1' });
store.commit('a-1', { id: 'a-1', name: 'Step 2' });
store.endTransaction('a-1'); // Stored as a single history entry.
```

### Dated entries and a visual timeline

Every entry is stamped with the moment of the commit. Pass `timestamp` when the change happened earlier:

```ts
store.commit('a-1', note, { label: 'First consultation', timestamp: new Date('2024-11-05T12:00:00') });
```

The package draws nothing. Render `history(id).entries` with [`react-hub-ui-milestones`](https://www.npmjs.com/package/react-hub-ui-milestones):

```tsx
import { useHistoryStates, type HistoryStore } from 'react-hub-ui-history';
import { HubMilestone, HubMilestones } from 'react-hub-ui-milestones';

function Timeline({ store }: { store: HistoryStore<Note, string> }) {
	useHistoryStates(store); // Renders again after every change.
	const { entries, pointer } = store.history('a-1');
	const rows = entries
		.map((entry, index) => ({
			id: index,
			label: entry.label ?? '',
			date: new Date(entry.timestamp),
			undone: index > pointer
		}))
		.sort((a, b) => b.date.getTime() - a.date.getTime());

	return (
		<HubMilestones>
			{rows.map((row) => (
				<HubMilestone key={row.id} state={row.undone ? 'pending' : 'complete'}>
					<h4>{row.label}</h4>
					<time dateTime={row.date.toISOString()}>{row.date.toLocaleDateString()}</time>
				</HubMilestone>
			))}
		</HubMilestones>
	);
}
```

Entries stay in commit order, so undo and redo follow the order of the commits, not the dates.

### Watching a form

```ts
// Anything with `valueChanges.subscribe(next)` that returns `{ unsubscribe() }`.
const listeners = new Set<(value: Note) => void>();
const form = {
	valueChanges: {
		subscribe(next: (value: unknown) => void) {
			listeners.add(next);
			return { unsubscribe: () => listeners.delete(next) };
		}
	}
};

const stop = store.watchForm('a-1', form, { skipInitial: true, label: 'Form edit' });

// Later, stop tracking.
stop();
```

## API Reference

### `createHistoryStore<T, K>(config?)`

Creates a store. `T` is the tracked type and `K` the key type (`string | number` by default). It works outside React.

**`HistoryStoreConfig<T, K>`**

| Option        | Type                                                     | Default  | Description                                     |
| ------------- | -------------------------------------------------------- | -------- | ----------------------------------------------- |
| `maxEntries`  | `number`                                                 | `100`    | Maximum number of entries per object history.   |
| `maxBytes`    | `number`                                                 | `512000` | Maximum approximate bytes per object history.   |
| `keySelector` | `(state: T) => K`                                        | —        | Key resolver used by the `*FromObject` helpers. |
| `diff`        | `(previous: T, next: T) => HistoryPatchOperation[]`      | built-in | Optional custom diff strategy.                  |
| `patch`       | `(current: T, operations: HistoryPatchOperation[]) => T` | built-in | Optional custom patch strategy.                 |

### Store API (`HistoryStore<T, K>`)

| Member                                 | Returns           | Description                                                                                                                  |
| -------------------------------------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `states()`                             | `Map<K, T>`       | Copy of the current state of each object by id. The same map until something changes.                                        |
| `subscribe(listener)`                  | `() => void`      | Calls the listener after every change; returns the function that stops it.                                                   |
| `registerObject(id, initialState)`     | `void`            | Registers a tracked object and starts a fresh timeline.                                                                      |
| `registerFromObject(initialState)`     | `K`               | Registers with the configured `keySelector`; returns the id.                                                                 |
| `commit(id, newState, options?)`       | `boolean`         | Commits a snapshot. `false` when nothing changed; inside a transaction it only updates the current state and returns `true`. |
| `commitFromObject(newState, options?)` | `boolean`         | Commits with the configured `keySelector`.                                                                                   |
| `undo(id)`                             | `boolean`         | Reverts one step; `false` at the base.                                                                                       |
| `redo(id)`                             | `boolean`         | Re-applies one step; `false` when there is none.                                                                             |
| `canUndo(id)`                          | `boolean`         | Whether undo is possible.                                                                                                    |
| `canRedo(id)`                          | `boolean`         | Whether redo is possible.                                                                                                    |
| `getState(id)`                         | `T \| undefined`  | Current state, or `undefined` when not registered.                                                                           |
| `history(id)`                          | `HistoryMetadata` | Pointer, length, bytes and entry info.                                                                                       |
| `beginTransaction(id, label?)`         | `void`            | Merges the next commits into one entry.                                                                                      |
| `endTransaction(id)`                   | `boolean`         | Ends the transaction and stores one entry.                                                                                   |
| `watchForm(id, form, options?)`        | `() => void`      | Commits every value of `form.valueChanges`; returns the function that stops.                                                 |
| `clearHistory(id)`                     | `void`            | Clears the entries and keeps the current state as base.                                                                      |

### `useHistoryStates(store)`

`useHistoryStates(store)` renders the component again after every change and returns `store.states()`. The store has to live across renders: create it outside the component or inside `useState`.

### `HistoryCommitOptions`

| Property    | Type             | Description                                                                                                                             |
| ----------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `label`     | `string`         | Optional label stored in history metadata and UI.                                                                                       |
| `timestamp` | `Date \| number` | Moment the change happened (`Date` or epoch milliseconds). Defaults to the moment of the commit; an invalid value makes `commit` throw. |

### `WatchFormOptions`

| Property      | Type      | Description                                    |
| ------------- | --------- | ---------------------------------------------- |
| `label`       | `string`  | Optional label used for each automatic commit. |
| `skipInitial` | `boolean` | Whether to ignore the first value emission.    |

### `HistoryMetadata`

| Property  | Type                                                           | Description                                    |
| --------- | -------------------------------------------------------------- | ---------------------------------------------- |
| `pointer` | `number`                                                       | Current pointer; `-1` means the base snapshot. |
| `length`  | `number`                                                       | Total entries retained in memory.              |
| `bytes`   | `number`                                                       | Accumulated approximate bytes retained.        |
| `entries` | `Array<Pick<HistoryEntry, 'label' \| 'timestamp' \| 'bytes'>>` | Human-readable per-entry metadata.             |

Additional exported types: `HistoryEntry`, `HistoryPatchOperation`.

## Changelog

See [CHANGELOG.md](./CHANGELOG.md).

## Contribution

```bash
git clone https://github.com/hub-env/hub-ui.git
cd hub-ui
npm install
```

Fork the repository, create a branch, add tests for your changes and open a pull request. When reporting a bug, include the React version, the steps to reproduce, the expected and actual behaviour and a minimal example.

## Support

[!["Buy Me A Coffee"](https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png)](https://buymeacoffee.com/carlosmorcillo)

- Issues: https://github.com/hub-env/hub-ui/issues

## 💼 Commercial support

These libraries are maintained by [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), a freelance frontend architect working with teams that build and maintain web applications.

If your team depends on Hub-UI and needs more than an issue thread can solve, that is my day job: architecture audits, design systems, migrations and team mentoring. For projects that also need design and a full team, I run them through [Frog Hub](https://froghub.es), my development studio.

Have a look at [the services](https://www.carlosmorcillo.com/en/services/) or [tell me about your project](https://www.carlosmorcillo.com/en/contact/).

## 📄 License

MIT © [Carlos Morcillo Fernández](https://www.carlosmorcillo.com)
