import { act, render } from '@testing-library/react';
import { StrictMode, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { createHistoryStore, useHistoryStates, type HistoryStore } from './index';

function noteStore(): HistoryStore<{ text: string }, string> {
	const store = createHistoryStore<{ text: string }, string>();
	store.registerObject('note', { text: '' });
	return store;
}

function Note({ store }: { store: HistoryStore<{ text: string }, string> }) {
	const states = useHistoryStates(store);
	return (
		<output data-undo={store.canUndo('note')} data-redo={store.canRedo('note')}>
			{states.get('note')!.text}
		</output>
	);
}

describe('useHistoryStates', () => {
	it('renders again after every change of the store, in StrictMode and on the server', () => {
		const store = noteStore();
		const view = render(
			<StrictMode>
				<Note store={store} />
			</StrictMode>
		);
		const output = () => view.container.querySelector('output')!;
		const shown = () => [output().textContent, output().dataset['undo'], output().dataset['redo']];

		act(() => void store.commit('note', { text: 'one' }));
		expect(shown()).toEqual(['one', 'true', 'false']);
		act(() => void store.undo('note'));
		expect(shown()).toEqual(['', 'false', 'true']);
		act(() => store.clearHistory('note'));
		expect(shown()).toEqual(['', 'false', 'false']);
		expect(renderToString(<Note store={store} />)).toContain('<output');
	});

	it('follows the store it is given, and stops listening when unmounted', () => {
		const first = noteStore();
		const second = noteStore();
		second.commit('note', { text: 'second' });
		let renders = 0;
		function Counted() {
			const [store, setStore] = useState(first);
			renders++;
			return (
				<button type="button" onClick={() => setStore(second)}>
					<Note store={store} />
				</button>
			);
		}
		const view = render(<Counted />);

		act(() => view.container.querySelector('button')!.click());
		expect(view.container.textContent).toBe('second');
		view.unmount();
		const before = renders;
		act(() => void second.commit('note', { text: 'later' }));
		expect(renders).toBe(before);
	});
});

describe('the options of a store', () => {
	it('keys its objects with keySelector and drops the oldest entries past maxBytes', () => {
		const store = createHistoryStore<{ id: string; text: string }, string>({
			keySelector: (note) => note.id,
			maxBytes: 250
		});

		expect(store.registerFromObject({ id: 'a', text: '' })).toBe('a');
		for (const text of ['one', 'two', 'three', 'four']) store.commitFromObject({ id: 'a', text });
		expect(store.history('a').bytes).toBeLessThanOrEqual(250);
		expect(store.history('a').length).toBeLessThan(4);
		expect(store.getState('a')!.text).toBe('four');
		expect(store.commitFromObject({ id: 'a', text: 'four' })).toBe(false);
	});

	it('records and applies changes with a diff and a patch of your own', () => {
		const store = createHistoryStore<{ count: number }, string>({
			diff: (_, next) => [{ op: 'set', path: ['count'], value: next.count }],
			patch: (current, [operation]) => ({ ...current, count: operation.value as number })
		});
		store.registerObject('a', { count: 1 });
		store.commit('a', { count: 2 }, { label: 'add' });

		store.undo('a');
		expect(store.getState('a')).toEqual({ count: 1 });
		store.redo('a');
		expect(store.getState('a')).toEqual({ count: 2 });
		expect(store.history('a').entries[0].label).toBe('add');
	});

	it('labels the entries of a watched form, skips its first value and stops when told', () => {
		const listeners = new Set<(value: unknown) => void>();
		const form = {
			valueChanges: {
				subscribe(next: (value: unknown) => void) {
					listeners.add(next);
					return { unsubscribe: () => void listeners.delete(next) };
				}
			}
		};
		const push = (text: string) => listeners.forEach((next) => next({ text }));
		const store = noteStore();
		const stop = store.watchForm('note', form, { skipInitial: true, label: 'Form edit' });

		push('initial');
		push('typed');
		expect(store.history('note').entries.map((entry) => entry.label)).toEqual(['Form edit']);
		stop();
		push('after');
		expect(store.getState('note')).toEqual({ text: 'typed' });
	});
});
