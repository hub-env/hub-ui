# react-hub-ui-history

**Español** | [English](./README.md)

[![npm](https://img.shields.io/npm/v/react-hub-ui-history.svg)](https://www.npmjs.com/package/react-hub-ui-history)
[![license](https://img.shields.io/npm/l/react-hub-ui-history.svg)](LICENSE)

Store de historial para React con varios objetos, deshacer y rehacer, transacciones y seguimiento de formularios.

## Documentación y ejemplos en vivo

Este paquete forma parte de [Hub UI](https://hubui.dev/en/?framework=react), una colección de bibliotecas de componentes para Angular y React.

- Documentación: https://hubui.dev/en/history/overview/?framework=react
- Ejemplos en vivo: https://hubui.dev/en/history/examples/?framework=react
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
- [**react-hub-ui-history**](https://www.npmjs.com/package/react-hub-ui-history) ← Estás aquí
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

## 📋 Tabla de contenidos

- [Descripción](#descripción)
- [Características](#características)
- [Instalación](#instalación)
- [Inicio rápido](#inicio-rápido)
- [Referencia de API](#referencia-de-api)
- [Changelog](#changelog)
- [Contribuir](#contribuir)
- [Soporte](#soporte)
- [Licencia](#-licencia)

## Descripción

`react-hub-ui-history` es un store de historial para aplicaciones React. Sigue cualquier número de objetos, cada uno con su propio historial y su identificador.

Guarda parches de ida y vuelta en lugar de copias completas y limita cada historial por número de entradas y por memoria aproximada. Las transacciones juntan varios cambios en una entrada y `watchForm` guarda cada cambio de un formulario.

No trae componentes visuales, así que no hay sección de variables CSS.

## Características

- Varios objetos, con el tipo de clave que quieras.
- Parches en lugar de copias completas.
- Deshacer y rehacer lineales; un cambio nuevo tras deshacer descarta lo que se podía rehacer.
- Límite por número de entradas y por bytes aproximados.
- Transacciones.
- Estrategias propias de diff y patch.
- `watchForm` para cualquier cosa que publique sus valores.
- Cada entrada lleva su fecha en `timestamp`, lista para una línea de tiempo con `react-hub-ui-milestones`.
- `useHistoryStates` vuelve a renderizar tu componente tras cada cambio.

## Instalación

```bash
npm install react-hub-ui-history
```

**Peer dependencies:** `react` y `react-dom` (`>=18.0.0`).

## Inicio rápido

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

// Registra un objeto para empezar su historial.
store.registerObject('a-1', { id: 'a-1', name: 'Initial' });

// Devuelve false si el estado no cambia. Dentro de una transacción devuelve
// siempre true y aún no guarda nada.
store.commit('a-1', { id: 'a-1', name: 'Edited' }, { label: 'Rename' });

store.undo('a-1'); // -> { id: 'a-1', name: 'Initial' }
store.redo('a-1'); // -> { id: 'a-1', name: 'Edited' }

const current = store.getState('a-1');
const all = store.states(); // Map<string, Note>
const stop = store.subscribe(() => console.log(store.states()));
```

### En un componente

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

`useHistoryStates(store)` vuelve a renderizar el componente tras cada cambio y devuelve `store.states()`. El store tiene que sobrevivir a los renders: se crea fuera del componente o dentro de `useState`.

### Transacciones

```ts
store.beginTransaction('a-1', 'Bulk edit');
store.commit('a-1', { id: 'a-1', name: 'Step 1' });
store.commit('a-1', { id: 'a-1', name: 'Step 2' });
store.endTransaction('a-1'); // Se guarda como una sola entrada.
```

### Entradas con fecha y línea de tiempo

Cada entrada lleva el momento del commit. Pasa `timestamp` cuando el cambio ocurrió antes:

```ts
store.commit('a-1', note, { label: 'First consultation', timestamp: new Date('2024-11-05T12:00:00') });
```

El paquete no dibuja nada. Pinta `history(id).entries` con [`react-hub-ui-milestones`](https://www.npmjs.com/package/react-hub-ui-milestones):

```tsx
import { useHistoryStates, type HistoryStore } from 'react-hub-ui-history';
import { HubMilestone, HubMilestones } from 'react-hub-ui-milestones';

function Timeline({ store }: { store: HistoryStore<Note, string> }) {
	useHistoryStates(store); // Vuelve a renderizar tras cada cambio.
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

Las entradas quedan en orden de commit, así que deshacer y rehacer siguen ese orden y no el de las fechas.

### Seguir un formulario

```ts
// Cualquier objeto con `valueChanges.subscribe(next)` que devuelva `{ unsubscribe() }`.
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

// Más tarde, deja de seguirlo.
stop();
```

## Referencia de API

### `createHistoryStore<T, K>(config?)`

Crea un store. `T` es el tipo seguido y `K` el de la clave (`string | number` por defecto). Funciona fuera de React.

**`HistoryStoreConfig<T, K>`**

| Opción        | Tipo                                                     | Por defecto | Descripción                                             |
| ------------- | -------------------------------------------------------- | ----------- | ------------------------------------------------------- |
| `maxEntries`  | `number`                                                 | `100`       | Número máximo de entradas por historial de objeto.      |
| `maxBytes`    | `number`                                                 | `512000`    | Bytes aproximados máximos por historial de objeto.      |
| `keySelector` | `(state: T) => K`                                        | —           | Resolutor de clave usado por los helpers `*FromObject`. |
| `diff`        | `(previous: T, next: T) => HistoryPatchOperation[]`      | integrado   | Estrategia de diff personalizada opcional.              |
| `patch`       | `(current: T, operations: HistoryPatchOperation[]) => T` | integrado   | Estrategia de patch personalizada opcional.             |

### API del store (`HistoryStore<T, K>`)

| Miembro                                | Devuelve          | Descripción                                                                                                            |
| -------------------------------------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `states()`                             | `Map<K, T>`       | Copia del estado actual de cada objeto por id. El mismo mapa mientras nada cambie.                                     |
| `subscribe(listener)`                  | `() => void`      | Llama a la función tras cada cambio; devuelve la que lo para.                                                          |
| `registerObject(id, initialState)`     | `void`            | Registra un objeto y empieza un historial nuevo.                                                                       |
| `registerFromObject(initialState)`     | `K`               | Registra con el `keySelector` configurado; devuelve el id.                                                             |
| `commit(id, newState, options?)`       | `boolean`         | Guarda un estado. `false` si nada cambia; dentro de una transacción solo actualiza el estado actual y devuelve `true`. |
| `commitFromObject(newState, options?)` | `boolean`         | Guarda con el `keySelector` configurado.                                                                               |
| `undo(id)`                             | `boolean`         | Deshace un paso; `false` en la base.                                                                                   |
| `redo(id)`                             | `boolean`         | Rehace un paso; `false` si no hay.                                                                                     |
| `canUndo(id)`                          | `boolean`         | Si se puede deshacer.                                                                                                  |
| `canRedo(id)`                          | `boolean`         | Si se puede rehacer.                                                                                                   |
| `getState(id)`                         | `T \| undefined`  | Estado actual, o `undefined` si no está registrado.                                                                    |
| `history(id)`                          | `HistoryMetadata` | Puntero, longitud, bytes y datos de cada entrada.                                                                      |
| `beginTransaction(id, label?)`         | `void`            | Une los siguientes commits en una entrada.                                                                             |
| `endTransaction(id)`                   | `boolean`         | Cierra la transacción y guarda una entrada.                                                                            |
| `watchForm(id, form, options?)`        | `() => void`      | Guarda cada valor de `form.valueChanges`; devuelve la función que lo para.                                             |
| `clearHistory(id)`                     | `void`            | Borra las entradas y deja el estado actual como base.                                                                  |

### `useHistoryStates(store)`

`useHistoryStates(store)` vuelve a renderizar el componente tras cada cambio y devuelve `store.states()`. El store tiene que sobrevivir a los renders: se crea fuera del componente o dentro de `useState`.

### `HistoryCommitOptions`

| Propiedad   | Tipo             | Descripción                                                                                                                                             |
| ----------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`     | `string`         | Etiqueta opcional almacenada en los metadatos del historial y la UI.                                                                                    |
| `timestamp` | `Date \| number` | Momento en que ocurrió el cambio (`Date` o milisegundos epoch). Por defecto, el momento del commit; un valor inválido hace que `commit` lance un error. |

### `WatchFormOptions`

| Propiedad     | Tipo      | Descripción                                            |
| ------------- | --------- | ------------------------------------------------------ |
| `label`       | `string`  | Etiqueta opcional usada para cada commit automático.   |
| `skipInitial` | `boolean` | Indica si se debe ignorar la primera emisión de valor. |

### `HistoryMetadata`

| Propiedad | Tipo                                                           | Descripción                                      |
| --------- | -------------------------------------------------------------- | ------------------------------------------------ |
| `pointer` | `number`                                                       | Puntero actual; `-1` indica la instantánea base. |
| `length`  | `number`                                                       | Total de entradas retenidas en memoria.          |
| `bytes`   | `number`                                                       | Bytes aproximados acumulados retenidos.          |
| `entries` | `Array<Pick<HistoryEntry, 'label' \| 'timestamp' \| 'bytes'>>` | Metadatos legibles por entrada.                  |

Tipos exportados adicionales: `HistoryEntry`, `HistoryPatchOperation`.

## Changelog

Consulta [CHANGELOG.md](./CHANGELOG.md).

## Contribuir

```bash
git clone https://github.com/hub-env/hub-ui.git
cd hub-ui
npm install
```

Haz un fork, crea una rama, añade pruebas de tus cambios y abre un pull request. Al informar de un fallo, incluye la versión de React, los pasos para reproducirlo, lo esperado y lo que ocurre y un ejemplo mínimo.

## Soporte

[!["Buy Me A Coffee"](https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png)](https://buymeacoffee.com/carlosmorcillo)

- Incidencias: https://github.com/hub-env/hub-ui/issues

## 💼 Soporte comercial

Estas bibliotecas las mantiene [Carlos Morcillo Fernández](https://www.carlosmorcillo.com), arquitecto frontend freelance que trabaja con equipos que crean y mantienen aplicaciones web.

Si tu equipo depende de Hub-UI y necesita más de lo que resuelve una incidencia, ese es mi trabajo diario: auditorías de arquitectura, sistemas de diseño, migraciones y acompañamiento de equipos. Los proyectos que además necesitan diseño y un equipo completo los llevo a través de [Frog Hub](https://froghub.es), mi estudio de desarrollo.

Puedes ver [los servicios](https://www.carlosmorcillo.com/es/services/) o [contarme tu proyecto](https://www.carlosmorcillo.com/es/contact/).

## 📄 Licencia

MIT © [Carlos Morcillo Fernández](https://www.carlosmorcillo.com)
