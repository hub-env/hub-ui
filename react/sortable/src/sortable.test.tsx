/** The Angular tests that look inside the directive, told through what a page can see. */
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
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
