/** The Angular tests that look inside the directive, told through what a page can see. */
import { act, lazy, StrictMode, Suspense, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import Sortable from 'sortablejs';
import { SortableBindings } from '../../../projects/sortable/src/lib/sortable-bindings';
import { HubSortableProvider } from './provider';
import type { SortableData } from '../../../projects/sortable/src/lib/sortable-data';
import { useHubSortable, type HubSortableBinding, type HubSortableOptions } from './use-sortable';

let root: Root;
let host: HTMLElement;
let binding: HubSortableBinding;

function List({ data, ...options }: HubSortableOptions & { data?: SortableData<string> | SortableBindings }) {
	binding = useHubSortable(data, options);
	const rows = Array.isArray(data) ? data : ['a', 'b'];
	return (
		<ul ref={binding.ref} className="list">
			{rows.map((row) => (
				<li key={row} className="item">
					{row}
				</li>
			))}
		</ul>
	);
}

const render = (node: React.ReactNode) => act(() => root.render(node));
const list = () => host.querySelector<HTMLElement>('.list')!;
const instance = () => binding.sortable!;

/** Calls what SortableJS would after moving the first item to the second place. */
function drop() {
	const item = list().children[0] as HTMLElement;
	act(() => {
		(instance().options as any).onUpdate({
			item,
			from: list(),
			to: list(),
			oldIndex: 0,
			newIndex: 1
		});
	});
}

beforeEach(() => {
	(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
	host = document.body.appendChild(document.createElement('div'));
	root = createRoot(host);
});

afterEach(() => {
	act(() => root.unmount());
	host.remove();
	vi.restoreAllMocks();
});

describe('SortableDirective', () => {
	describe('Basic creation and lifecycle', () => {
		it('should clean up native event listeners on destroy', () => {
			render(<List data={['a', 'b']} />);
			const container = list();
			const heard = vi.fn();
			container.addEventListener('add', heard);

			container.dispatchEvent(new CustomEvent('add'));
			expect(heard).not.toHaveBeenCalled();

			render(null);
			container.dispatchEvent(new CustomEvent('add'));
			expect(heard).toHaveBeenCalledTimes(1);
		});
	});

	describe('Global config (GLOBALS injection token)', () => {
		it('should merge global config with local options', () => {
			render(
				<HubSortableProvider options={{ animation: 500, ghostClass: 'global-ghost' }}>
					<List options={{ animation: 150 }} />
				</HubSortableProvider>
			);

			expect(instance().options.animation).toBe(150);
			expect(instance().options.ghostClass).toBe('global-ghost');
		});
	});

	describe('ngOnChanges', () => {
		it('should update sortable options when options input changes', () => {
			render(<List options={{ animation: 150 }} />);
			const option = vi.spyOn(instance(), 'option');

			render(<List options={{ animation: 300 }} />);

			expect(option).toHaveBeenCalledWith('animation', 300);
		});

		it('should not update on first change', () => {
			const option = vi.spyOn(Sortable.prototype, 'option');

			render(<List options={{ animation: 300 }} />);

			expect(option).not.toHaveBeenCalled();
		});
	});

	describe('applyIndividualOptionChanges', () => {
		it('should apply individual input changes to the sortable instance', () => {
			render(<List animation={300} />);
			const option = vi.spyOn(instance(), 'option');

			render(<List animation={500} />);

			expect(option).toHaveBeenCalledWith('animation', 500);
		});

		it('should not apply changes when sortable instance is not created yet', () => {
			render(<List container=".nowhere" animation={100} />);

			render(<List container=".nowhere" animation={200} />);

			expect(binding.sortable).toBeNull();
		});
	});

	describe('getBindings with different input types', () => {
		it('should pass through a SortableBindings instance directly', () => {
			const names = ['a', 'b'];
			const ages = [1, 2];
			render(<List data={new SortableBindings([names, ages])} />);

			drop();

			expect(names).toEqual(['b', 'a']);
			expect(ages).toEqual([2, 1]);
		});

		it('should return empty bindings when items is undefined', () => {
			const onUpdate = vi.fn();
			render(<List onUpdate={onUpdate} />);

			drop();

			expect(onUpdate).toHaveBeenCalledTimes(1);
		});

		it('should return SortableBindings instance if passed directly', () => {
			const rows = ['x', 'y'];
			const bindings = new SortableBindings([rows]);
			const extract = vi.spyOn(bindings, 'extractFromEvery');
			render(<List data={bindings} />);

			drop();

			expect(extract).toHaveBeenCalledWith(0);
			expect(rows).toEqual(['y', 'x']);
		});
	});

	describe('optionsWithoutEvents merging', () => {
		it('should handle null globalConfig gracefully', () => {
			render(<List data={['a', 'b']} />);

			expect(binding.sortable).toBeTruthy();
		});

		it('should handle undefined options input', () => {
			render(<List data={['a', 'b']} options={undefined} />);

			expect(binding.sortable).toBeTruthy();
		});
	});
});

describe('SortableModule', () => {
	it('should provide global options via forRoot', () => {
		render(
			<HubSortableProvider options={{ animation: 200, ghostClass: 'custom-ghost' }}>
				<List />
			</HubSortableProvider>
		);

		expect(instance().options).toMatchObject({ animation: 200, ghostClass: 'custom-ghost' });
	});
});

describe('hubSortable keyboard announcements', () => {
	it('reports where the item landed on drop, and where it returned to on cancel', () => {
		function Stateful() {
			const [rows, setRows] = useState(['A', 'B', 'C', 'D']);
			return <List data={rows} onItemsChange={(next) => setRows(next as string[])} />;
		}
		render(<Stateful />);
		const first = list().querySelector('li')!;
		const press = (key: string) =>
			act(() => void first.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })));
		const said = () => document.querySelector('[data-hub-sortable-live-region]')!.textContent;

		press(' ');
		press('ArrowDown');
		press(' ');
		expect(said()).toBe('Dropped at position 2 of 4.');

		press(' ');
		press('ArrowDown');
		press('Escape');
		expect(said()).toBe('Move cancelled. Back at position 2 of 4.');
		expect([...list().children].map((item) => item.textContent)).toEqual(['B', 'A', 'C', 'D']);
	});
});

describe('useHubSortable in React', () => {
	const rows = () => [...list().children].map((item) => item.textContent);
	const press = (item: Element, key: string) =>
		act(() => void item.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })));
	const moveFirstDown = () => {
		const first = list().querySelector('li')!;
		press(first, ' ');
		press(first, 'ArrowDown');
		press(first, ' ');
	};

	it('goes on from what is painted when a new order is not accepted', () => {
		const offered: string[][] = [];
		const data = ['a', 'b', 'c'];
		render(<List data={data} onItemsChange={(next) => offered.push(next as string[])} />);

		drop();
		drop();

		expect(offered).toEqual([
			['b', 'a', 'c'],
			['b', 'a', 'c']
		]);
		expect(data).toEqual(['a', 'b', 'c']);
	});

	it('keeps one instance behind a ref composed in the JSX, and survives being kept in state', () => {
		const onInit = vi.fn();
		let paints = 0;
		function Composed() {
			const [, setNode] = useState<HTMLElement | null>(null);
			const [, setBinding] = useState<HubSortableBinding | null>(null);
			const own: HubSortableBinding = useHubSortable(['a'], { onInit: (made) => (onInit(made), setBinding(own)) });
			paints++;
			return (
				<ul
					className="list"
					ref={(node) => {
						own.ref(node);
						setNode(node);
					}}
				>
					<li>a</li>
				</ul>
			);
		}

		render(<Composed />);

		expect(onInit).toHaveBeenCalledTimes(1);
		expect(paints).toBeLessThan(8);
	});

	it('leaves one working instance in StrictMode', () => {
		function Stateful() {
			const [data, setData] = useState(['a', 'b', 'c']);
			return <List data={data} onItemsChange={(next) => setData(next as string[])} />;
		}
		render(
			<StrictMode>
				<Stateful />
			</StrictMode>
		);

		moveFirstDown();

		expect(rows()).toEqual(['b', 'a', 'c']);
		expect(document.querySelectorAll('[data-hub-sortable-live-region]')).toHaveLength(1);
	});

	it('moves an item between two lists held in state, and reports it to both', () => {
		const added = vi.fn();
		const removed = vi.fn();
		let lists: HubSortableBinding[] = [];
		function Board() {
			const [todo, setTodo] = useState(['a', 'b']);
			const [done, setDone] = useState(['c']);
			const left = useHubSortable(todo, { group: 'board', onItemsChange: setTodo, onRemove: removed });
			const right = useHubSortable(done, { group: 'board', onItemsChange: setDone, onAdd: added });
			lists = [left, right];
			return (
				<>
					<ul ref={left.ref} data-list="todo">
						{todo.map((row) => (
							<li key={row}>{row}</li>
						))}
					</ul>
					<ul ref={right.ref} data-list="done">
						{done.map((row) => (
							<li key={row}>{row}</li>
						))}
					</ul>
				</>
			);
		}
		render(<Board />);
		const [from, to] = ['todo', 'done'].map((name) => host.querySelector<HTMLElement>(`[data-list="${name}"]`)!);
		const item = from.children[0] as HTMLElement;
		const event = { item, from, to, clone: item.cloneNode(true), oldIndex: 0, newIndex: 1 };

		to.appendChild(item);
		act(() => {
			(lists[1].sortable!.options as any).onAdd(event);
			(lists[0].sortable!.options as any).onRemove(event);
		});

		expect([from.textContent, to.textContent]).toEqual(['b', 'ca']);
		expect(added).toHaveBeenCalledTimes(1);
		expect(removed).toHaveBeenCalledTimes(1);
	});

	it.each([
		['sort', false],
		['disabled', true],
		['delay', 120],
		['delayOnTouchOnly', true],
		['animation', 90],
		['easing', 'linear'],
		['draggable', '.item'],
		['handle', '.grip'],
		['filter', '.fixed'],
		['preventOnFilter', false],
		['ignore', 'img'],
		['ghostClass', 'ghost'],
		['chosenClass', 'chosen'],
		['dragClass', 'dragged'],
		['forceFallback', true],
		['fallbackClass', 'fallback'],
		['fallbackOnBody', true],
		['fallbackTolerance', 3],
		['fallbackOffset', { x: 1, y: 2 }],
		['direction', 'horizontal'],
		['swapThreshold', 0.5],
		['invertSwap', true],
		['invertedSwapThreshold', 0.4],
		['emptyInsertThreshold', 12],
		['removeCloneOnHide', false],
		['dropBubble', true],
		['dragoverBubble', true],
		['dataIdAttr', 'data-key'],
		['setData', () => undefined]
	])('hands %s to SortableJS, given on its own', (name, value) => {
		render(<List {...{ [name]: value }} />);

		expect((instance().options as any)[name]).toEqual(value);
	});

	/* SortableJS rewrites this one when it starts where nothing can be dragged natively, as here. */
	it('hands a new touchStartThreshold to SortableJS', () => {
		render(<List touchStartThreshold={4} />);

		render(<List touchStartThreshold={6} />);

		expect(instance().options.touchStartThreshold).toBe(6);
	});

	it('hands group and store to SortableJS, given on their own', () => {
		const get = vi.fn(() => []);
		render(<List group="board" store={{ get, set: () => undefined }} />);

		expect((instance().options.group as { name: string }).name).toBe('board');
		expect(get).toHaveBeenCalled();
	});

	it('puts an option given on its own before the options object, and that before the provider', () => {
		render(
			<HubSortableProvider options={{ animation: 1, delay: 1, swapThreshold: 0.1 }}>
				<List animation={3} options={{ animation: 2, delay: 2 }} />
			</HubSortableProvider>
		);

		expect(instance().options).toMatchObject({ animation: 3, delay: 2, swapThreshold: 0.1 });
	});

	it('takes its tab stops away when keyboard sorting is turned off', () => {
		render(<List data={['a', 'b']} />);
		expect(list().querySelectorAll('li[tabindex]')).toHaveLength(2);

		render(<List data={['a', 'b']} keyboardSorting={false} />);

		expect(list().querySelectorAll('li[tabindex]')).toHaveLength(0);
	});

	it('paints on a server without creating anything', () => {
		const create = vi.spyOn(Sortable, 'create');

		expect(renderToString(<List data={['a']} />)).toContain('<li class="item">a</li>');
		expect(create).not.toHaveBeenCalled();
	});

	it('lets the onMove of the options veto a move, and tells the onMove prop', () => {
		const onMove = vi.fn();
		render(<List options={{ onMove: () => false }} onMove={onMove} />);
		const [event, originalEvent] = [{}, new Event('dragover')];

		expect((instance().options as any).onMove(event, originalEvent)).toBe(false);
		expect(onMove).toHaveBeenCalledWith({ event, originalEvent });
	});

	it('writes nothing to the console, also with a container that matches nothing', () => {
		const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((name) => vi.spyOn(console, name));

		render(<List data={['a', 'b']} />);
		drop();
		render(<List data={['a', 'b']} container=".nowhere" key="again" />);
		render(null);

		for (const spy of spies) expect(spy).not.toHaveBeenCalled();
	});

	it('works again after the page around it suspends', async () => {
		let arrive!: () => void;
		const Late = lazy(() => new Promise<{ default: () => null }>((done) => (arrive = () => done({ default: () => null }))));
		let wait!: () => void;
		function Stateful() {
			const [data, setData] = useState(['a', 'b', 'c']);
			const [waiting, setWaiting] = useState(false);
			wait = () => setWaiting(true);
			return (
				<>
					<List data={data} onItemsChange={(next) => setData(next as string[])} />
					{waiting && <Late />}
				</>
			);
		}
		render(
			<Suspense fallback="...">
				<Stateful />
			</Suspense>
		);
		act(() => wait());
		await act(async () => arrive());

		moveFirstDown();

		expect(rows()).toEqual(['b', 'a', 'c']);
	});
});
