import { act, fireEvent, render } from '@testing-library/react';
import { createRef, useContext } from 'react';
import { HUB_FIELD_FEEDBACK } from 'react-hub-ui-utils';
import {
	HubPaginableFormControlsProvider,
	HubPaginableList,
	HubDropdown,
	HubPaginableProvider,
	HubTable,
	type HubPaginableControlConfig,
	type HubPaginableFormControlsAdapter,
	type HubPaginableListHandle,
	type HubTableHandle,
	type HubTableProps,
	type PaginableTableHeader
} from './index';

interface Row {
	id: number;
	name: string;
}

const PEOPLE: Row[] = [
	{ id: 1, name: 'Ada' },
	{ id: 2, name: 'Grace' }
];

const DATASET = Array.from({ length: 25 }, (_, index) => ({ id: index + 1, name: `User ${index + 1}` }));

/** Paints a table and gives ways to read it and to change its props. */
function paint(props: HubTableProps<any> = {}) {
	const ref = createRef<HubTableHandle<any>>();
	/* The provider brings the English labels. */
	const view = render(<HubTable ref={ref} {...props} />, { wrapper: HubPaginableProvider });
	const all = <E extends Element = HTMLElement>(selector: string) => [...view.container.querySelectorAll<E>(selector)];
	const one = <E extends Element = HTMLElement>(selector: string) => view.container.querySelector<E>(selector);
	return {
		ref,
		view,
		all,
		one,
		host: () => view.container.firstElementChild as HTMLElement,
		rows: () => all('tr.hub-table__body-row'),
		ids: () => all('tr.hub-table__body-row td[data-col="id"]').map((cell) => Number(cell.textContent)),
		info: () => one('.hub-table__bottom-bar-info')?.textContent,
		pages: () => all('.hub-paginator__page-link, .hub-paginator__link').map((link) => link.textContent?.trim()),
		boxes: () => all<HTMLInputElement>('tbody input[type="checkbox"]'),
		update: (next: HubTableProps<any>) => view.rerender(<HubTable ref={ref} {...props} {...next} />)
	};
}

const COLUMNS = ['id', 'name'];
/** The page the «last» arrow leads to, or `null` when the number of pages is unknown. */
const lastPage = (table: ReturnType<typeof paint>) => {
	const last = table.one('.hub-paginator__icon--angle-double-right')?.closest('button');
	if (!last) return null;
	fireEvent.click(last);
	return Number(table.one('[aria-current="page"]')!.textContent);
};

describe('HubTableComponent', () => {
	describe('Component Creation and Basic Functionality', () => {
		it('should have default values', () => {
			const table = paint({ headers: COLUMNS, data: PEOPLE, selectable: true, multiple: true });

			expect(table.boxes().map((box) => [box.checked, box.disabled])).toEqual([
				[false, false],
				[false, false]
			]);
			expect(table.one<HTMLInputElement>('thead input[type="checkbox"]')!.checked).toBe(false);
		});

		it('should generate unique id', () => {
			const id = () => paint({ data: PEOPLE, page: 1 }).one('.hub-paginator__select')!.id;
			const [first, second] = [id(), id()];

			expect(first).toMatch(/^hub-table.+-per-page-bottom$/);
			expect(second).not.toBe(first);
		});
	});

	describe('Headers Configuration', () => {
		it('should count headers correctly', () => {
			expect(paint({ headers: ['name', 'email'] }).all('thead th')).toHaveLength(2);
		});
	});

	describe('Pagination Logic', () => {
		it('should calculate number of pages correctly', () => {
			expect(lastPage(paint({ defaultPage: 1, perPage: 10, totalItems: 25 }))).toBe(3);
		});

		it('should return null when pagination data is missing', () => {
			expect(lastPage(paint({ defaultPage: 1, perPage: null, totalItems: 25 }))).toBeNull();
		});

		it('floors the page count at one for an empty client-side table', () => {
			const table = paint({ perPage: 10, data: [], defaultPage: 1 });

			expect(table.info()).toContain('0');
			expect(lastPage(table)).toBe(1);
		});

		it('treats a server-side total of zero as a single, known page', () => {
			const table = paint({ defaultPage: 1, perPage: 10, totalItems: 0, data: [] });

			expect(lastPage(table)).toBe(1);
		});
	});

	describe('Filtering System', () => {
		const filterable: PaginableTableHeader[] = [{ title: 'Name', property: 'name', filter: { type: 'text' } }];

		it('should identify headers with filters', () => {
			const table = paint({
				headers: [
					...filterable,
					{ title: 'Age', property: 'age', filter: { type: 'number-range' } },
					{ title: 'Email', property: 'email' }
				]
			});

			const cells = table.all('.hub-table__filter-cell');
			expect(cells.filter((cell) => cell.querySelector('input'))).toHaveLength(2);
		});

		it('should detect inline column filters', () => {
			expect(paint({ headers: filterable }).one('.hub-table__filter-row')).not.toBeNull();
		});

		it('should not detect menu-only filters as inline', () => {
			const table = paint({ headers: [{ title: 'Name', property: 'name', filter: { type: 'text', mode: 'menu' } }] });

			expect(table.one('.hub-table__filter-row')).toBeNull();
		});

		it('should clear filters', () => {
			vi.useFakeTimers();
			const onFiltersChange = vi.fn();
			const table = paint({
				headers: [...filterable, { title: 'Age', property: 'age', filter: { type: 'number' } }],
				defaultFilters: { name: 'John', age: 25 },
				onFiltersChange
			});
			const values = () => table.all<HTMLInputElement>('.hub-table__filter-cell input').map((input) => input.value);
			expect(values()).toEqual(['John', '25']);

			act(() => table.ref.current!.clearFilters());
			act(() => void vi.runAllTimers());

			expect(values()).toEqual(['', '']);
			expect(onFiltersChange).toHaveBeenLastCalledWith({ name: null, age: null });
			vi.useRealTimers();
		});
	});

	describe('Sorting Functionality', () => {
		it('should return correct sort icon class', () => {
			const table = paint({ headers: [{ title: 'Name', property: 'name', sortable: true }] });
			const icon = () => table.one('.hub-table__sort-icon')!.classList;

			expect(icon()).toContain('hub-table__icon--sort');
			fireEvent.click(table.one('.hub-table__sort-btn')!);
			expect(icon()).toContain('hub-table__icon--sort-up');
			fireEvent.click(table.one('.hub-table__sort-btn')!);
			expect(icon()).toContain('hub-table__icon--sort-down');
		});
	});

	describe('Event Handling', () => {
		it('should handle row click events', () => {
			const table = paint({ headers: COLUMNS, data: PEOPLE });

			expect(() => fireEvent.click(table.rows()[0])).not.toThrow();
		});

		it('should not handle clicks when no click function is set', () => {
			const table = paint({ headers: COLUMNS, data: PEOPLE });
			fireEvent.click(table.rows()[0]);

			expect(table.rows()).toHaveLength(2);
			expect(table.host().querySelector('.hub-table__body-row--selected')).toBeNull();
		});

		it('should handle action button clicks', () => {
			const handler = vi.fn();
			const clickFn = vi.fn();
			const table = paint({
				headers: [{ property: '', buttons: [{ title: 'Edit', handler }] }],
				data: PEOPLE,
				clickFn
			});
			fireEvent.click(table.one('.hub-table__cell-btn')!);

			expect(handler).toHaveBeenCalledWith(expect.objectContaining({ data: PEOPLE[0] }));
			expect(clickFn).not.toHaveBeenCalled();
		});

		it('should handle batch actions', () => {
			const handler = vi.fn();
			const table = paint({
				headers: COLUMNS,
				data: PEOPLE,
				defaultValue: [...PEOPLE],
				selectable: true,
				multiple: true,
				batchActions: [{ label: 'Delete', handler }]
			});
			fireEvent.click(table.one('.hub-table__batch-actions-btn')!);

			expect(handler).toHaveBeenCalledWith(PEOPLE);
		});
	});

	describe('ControlValueAccessor Implementation', () => {
		const selection = { headers: COLUMNS, data: PEOPLE, selectable: true, multiple: true, bindValue: 'id' };
		const checked = (table: ReturnType<typeof paint>) => table.boxes().map((box) => box.checked);

		it('should write value', () => {
			const table = paint({ ...selection, value: [] });
			table.update({ value: [2] });

			expect(checked(table)).toEqual([false, true]);
		});

		it('should write single value as array', () => {
			expect(checked(paint({ ...selection, value: 1 }))).toEqual([true, false]);
		});

		it('should handle null value', () => {
			const table = paint({ ...selection, value: [1] });
			table.update({ value: null });

			expect(checked(table)).toEqual([false, false]);
		});

		it('should set disabled state', () => {
			const table = paint({ ...selection, disabled: true });
			const all = () => table.one<HTMLInputElement>('thead input[type="checkbox"]')!.disabled;
			expect(all()).toBe(true);

			table.update({ disabled: false });
			expect(all()).toBe(false);
		});
	});

	describe('Utility Methods', () => {
		const marked = (value: unknown[]) =>
			paint({ headers: COLUMNS, data: PEOPLE, selectable: true, multiple: true, value })
				.boxes()
				.map((box) => box.checked);

		it('should check if array contains primitive values', () => {
			const table = paint({
				headers: COLUMNS,
				data: PEOPLE,
				selectable: true,
				multiple: true,
				bindValue: 'id',
				value: [2, 4]
			});

			expect(table.boxes().map((box) => box.checked)).toEqual([false, true]);
		});

		it('should check if array contains objects', () => {
			expect(marked([{ id: 1, name: 'Ada' }])).toEqual([true, false]);
			expect(marked([{ id: 3, name: 'Bob' }])).toEqual([false, false]);
		});
	});

	describe('Performance and Memory Management', () => {
		it('should properly cleanup when destroyed', async () => {
			const disconnect = vi.fn();
			vi.stubGlobal(
				'ResizeObserver',
				class {
					observe() {}
					disconnect = disconnect;
				}
			);
			const table = paint({ headers: COLUMNS, data: PEOPLE });
			await act(async () => undefined);

			table.view.unmount();

			expect(disconnect).toHaveBeenCalled();
			vi.unstubAllGlobals();
		});
	});

	describe('Client-side pagination mode', () => {
		const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index);
		const client = (props: HubTableProps<any> = {}) =>
			paint({ headers: COLUMNS, data: DATASET, defaultPerPage: 10, defaultPage: 1, ...props });

		it('enters client mode with a plain array and paginate=true', () => {
			const onPageChange = vi.fn();
			const table = paint({ headers: COLUMNS, data: DATASET, defaultPerPage: 10, onPageChange });

			expect(table.info()).toContain('25');
			expect(table.ids()).toEqual(range(1, 10));
			expect(lastPage(table)).toBe(3);
			expect(onPageChange).toHaveBeenCalledWith(1);
		});

		it('slices the requested page from the array', () => {
			const table = client();
			table.update({ page: 2 });

			expect(table.ids()).toEqual(range(11, 20));
		});

		it('searches in memory and recomputes the total', () => {
			const table = client();
			/* «User 1» also matches «User 10» to «User 19». */
			table.update({ searchTerm: 'User 1' });

			expect(table.info()).toContain('11');
			expect(table.rows()).toHaveLength(10);
			expect(lastPage(table)).toBe(2);
		});

		it('sorts the array in memory', () => {
			const table = client({ defaultPerPage: 30 });
			table.update({ ordination: { property: 'id', direction: 'DESC' } });

			expect(table.ids()[0]).toBe(25);
		});

		it('renders the full array when paginate is false', () => {
			expect(client({ paginate: false }).rows()).toHaveLength(25);
		});

		it('draws no pagination bar when paginate is false, even if the data names its page', () => {
			const table = paint({
				headers: COLUMNS,
				data: { page: 1, perPage: 10, totalItems: 25, data: DATASET.slice(0, 10) },
				paginate: false
			});

			expect(table.one('hub-paginator')).toBeNull();
			expect(table.rows()).toHaveLength(10);
		});

		it('stays in server mode when totalItems is provided', () => {
			const table = client({ data: DATASET.slice(0, 10), totalItems: 25 });

			expect(table.rows()).toHaveLength(10);
			expect(lastPage(table)).toBe(3);
		});

		it('stays in server mode when given a PaginationState', () => {
			const onTotalItemsChange = vi.fn();
			const onPageChange = vi.fn();
			const table = paint({
				headers: COLUMNS,
				data: { page: 2, perPage: 10, totalItems: 25, data: DATASET.slice(10, 20) },
				onTotalItemsChange,
				onPageChange
			});

			expect(onPageChange).toHaveBeenCalledWith(2);
			expect(onTotalItemsChange).toHaveBeenCalledWith(25);
			expect(table.rows()).toHaveLength(10);
		});
	});
});

describe('Paginable input defaults provider', () => {
	it('applies every table default from the provider config', () => {
		vi.useFakeTimers();
		const onSearchTermChange = vi.fn();
		const view = render(
			<HubPaginableProvider
				config={{
					defaults: {
						paginate: true,
						perPage: 25,
						perPageOptions: [25, 50, 100],
						paginationPosition: 'both',
						paginationInfo: false,
						searchable: true,
						debounce: 300
					}
				}}
			>
				<HubTable data={DATASET} defaultPage={1} headers={COLUMNS} onSearchTermChange={onSearchTermChange} />
			</HubPaginableProvider>
		);
		const selects = view.container.querySelectorAll<HTMLSelectElement>('.hub-paginator__select');

		expect(selects).toHaveLength(2);
		expect(selects[0].value).toBe('25');
		expect([...selects[0].options].map((option) => Number(option.value))).toEqual([25, 50, 100]);
		expect(view.container.querySelector('.hub-table__bottom-bar-info')).toBeNull();

		fireEvent.change(view.container.querySelector('.hub-table__search-input')!, { target: { value: 'a' } });
		act(() => void vi.advanceTimersByTime(299));
		expect(onSearchTermChange).not.toHaveBeenCalled();
		act(() => void vi.advanceTimersByTime(1));
		expect(onSearchTermChange).toHaveBeenCalledWith('a');
		vi.useRealTimers();

		const off = render(
			<HubPaginableProvider config={{ defaults: { paginate: false, searchable: false } }}>
				<HubTable data={DATASET} page={1} headers={COLUMNS} />
			</HubPaginableProvider>
		);
		expect(off.container.querySelector('hub-paginator')).toBeNull();
		expect(off.container.querySelector('.hub-table__search')).toBeNull();
	});

	it('applies list defaults from the provider config', () => {
		const view = render(
			<HubPaginableProvider config={{ defaults: { paginate: true, perPage: 15, perPageOptions: [15, 30] } }}>
				<HubPaginableList items={DATASET.map(({ id, name }) => ({ id, label: name }))} />
			</HubPaginableProvider>
		);
		const select = view.container.querySelector<HTMLSelectElement>('select')!;

		expect(select.value).toBe('15');
		expect([...select.options].map((option) => Number(option.value))).toEqual([15, 30]);
	});

	it('keeps per-component fallbacks when a key is omitted', () => {
		const list = createRef<HubPaginableListHandle<any>>();
		const view = render(
			<HubPaginableProvider config={{ defaults: { perPage: 25 } }}>
				<HubTable data={DATASET} defaultPage={1} headers={COLUMNS} />
				<HubPaginableList ref={list} items={DATASET.map(({ id, name }) => ({ id, label: name }))} />
			</HubPaginableProvider>
		);
		const table = view.container.querySelector('hub-table')!;

		/* The table pages by default; the list does not. */
		expect(table.querySelector<HTMLSelectElement>('select')!.value).toBe('25');
		expect(table.querySelectorAll('tr.hub-table__body-row')).toHaveLength(25);
		expect(view.container.querySelectorAll('select')).toHaveLength(1);
	});
});

describe('table field feedback placement', () => {
	const seen: string[] = [];
	function Probe() {
		const placement = useContext(HUB_FIELD_FEEDBACK);
		seen.push(String(placement));
		return null;
	}
	const props = {
		headers: COLUMNS,
		data: PEOPLE.slice(0, 1),
		renderCell: { name: () => <Probe /> }
	};

	it('asks for the message below the control by default', () => {
		seen.length = 0;
		paint(props);

		expect(seen.at(-1)).toBe('bottom');
	});

	it('asks for a tooltip when the fields are flush, and follows the input', () => {
		const table = paint(props);
		table.update({ flushFields: true });
		expect(seen.at(-1)).toBe('tooltip');

		table.update({ flushFields: false });
		expect(seen.at(-1)).toBe('bottom');
	});
});

describe('table search box', () => {
	const type = (table: ReturnType<typeof paint>, term: string) =>
		fireEvent.change(table.one('.hub-table__search-input')!, { target: { value: term } });

	it('offers the clear affordance once the box holds a term', () => {
		const table = paint({ searchable: true });
		type(table, 'Laptop');

		expect(table.one('.hub-table__search-clear')).not.toBeNull();
	});

	it('empties the term and the pending keystroke when clicked', () => {
		vi.useFakeTimers();
		const onSearchTermChange = vi.fn();
		const table = paint({ searchable: true, debounce: 300, defaultSearchTerm: 'Lap', onSearchTermChange });
		type(table, 'Laptop');

		fireEvent.click(table.one('.hub-table__search-clear')!);
		act(() => void vi.runAllTimers());

		expect(onSearchTermChange.mock.calls).toEqual([['']]);
		expect(table.one<HTMLInputElement>('.hub-table__search-input')!.value).toBe('');
		expect(table.one('.hub-table__search-clear')).toBeNull();
		vi.useRealTimers();
	});
});

describe('table cards: the details of a record', () => {
	describe('column filters', () => {
		it('count on the button how many are set, and offer to clean them once unfolded', () => {
			const table = paint({
				list: true,
				data: PEOPLE,
				headers: [{ title: 'Name', property: 'name', filter: { type: 'text' } }]
			});
			const toggle = () => table.one('.hub-table__filters-toggle')!;

			fireEvent.click(toggle());
			fireEvent.change(table.one('.hub-table__filter-cell input')!, { target: { value: 'Ada' } });

			expect(toggle().querySelector('.hub-table__filter-count')?.textContent?.trim()).toBe('1');
			expect(table.one('.hub-table__delete-filters')).not.toBeNull();
		});
	});
});

describe('table cards: the toolbar', () => {
	it('sorts by the option chosen, also when the property holds a colon', () => {
		const onOrdinationChange = vi.fn();
		const table = paint({
			list: true,
			data: PEOPLE,
			headers: [
				{ title: 'Name', property: 'name', sortable: true },
				{ title: 'Born', property: 'person:born', sortable: true }
			],
			onOrdinationChange
		});
		const choose = (value: string) =>
			fireEvent.change(table.one('.hub-table__sort-select-control')!, { target: { value } });

		choose('name:DESC');
		expect(onOrdinationChange).toHaveBeenLastCalledWith({ property: 'name', direction: 'DESC' });
		choose('person:born:ASC');
		expect(onOrdinationChange).toHaveBeenLastCalledWith({ property: 'person:born', direction: 'ASC' });
	});
});

describe('HubTableComponent', () => {
	describe('rowClass functionality', () => {
		const classes = (rowClass: HubTableProps<Row>['rowClass']) =>
			paint({ headers: COLUMNS, data: PEOPLE, rowClass })
				.rows()
				.map((row) => [...row.classList].filter((name) => !name.startsWith('hub-')));

		it('should apply a string rowClass', () => {
			expect(classes('my-class')).toEqual([['my-class'], ['my-class']]);
		});

		it('should apply a function rowClass', () => {
			expect(classes((person: Row) => (person.id === 1 ? 'first-row' : 'other-row'))).toEqual([
				['first-row'],
				['other-row']
			]);
		});
	});
});

describe('controls built through the adapter carry an accessible name', () => {
	const received: HubPaginableControlConfig[] = [];
	/* Reads `kind` and nothing else, so that the name can only come from the table. */
	const deaf: HubPaginableFormControlsAdapter = {
		create(container, config) {
			received.push(config);
			const control = document.createElement(config.kind === 'select' ? 'select' : 'input');
			container.append(control);
			return { setValue: () => {}, destroy: () => control.remove() };
		}
	};
	const paintDeaf = () => {
		received.length = 0;
		const element = () => (
			<HubPaginableFormControlsProvider adapter={deaf}>
				<HubTable searchable page={1} perPage={10} totalItems={25} />
			</HubPaginableFormControlsProvider>
		);
		const view = render(element(), { wrapper: HubPaginableProvider });
		return {
			container: view.container,
			controls: () => [...view.container.querySelectorAll<HTMLElement>('input, select')],
			repaint: () => view.rerender(element())
		};
	};

	it('asks the adapter for a label it can hide, not just for an aria string', () => {
		paintDeaf();
		const search = received.find((config) => config.kind === 'input');

		expect(search?.label).toBeTruthy();
		expect(search?.labelType).toBe('visually-hidden');
	});

	it('names every control the adapter built, however deaf the adapter is', () => {
		const controls = paintDeaf().controls();

		expect(controls).toHaveLength(2);
		for (const control of controls) expect(control.getAttribute('aria-label')?.trim()).toBeTruthy();
	});

	it('leaves the name alone when the adapter set one itself', () => {
		const table = paintDeaf();
		table.controls()[0].setAttribute('aria-label', 'named by the adapter');
		table.repaint();

		expect(table.controls()[0].getAttribute('aria-label')).toBe('named by the adapter');
	});

	it('never points the rows-per-page label at a control the adapter owns', () => {
		const label = paintDeaf().container.querySelector('.hub-paginator__label');

		expect(label).not.toBeNull();
		expect(label!.getAttribute('for')).toBeNull();
	});
});

describe('controls built through the adapter follow the table', () => {
	/** The selects the table asked for, with what was written into each afterwards. */
	const selects: { config: HubPaginableControlConfig; written: unknown[]; destroyed: boolean }[] = [];
	const recording: HubPaginableFormControlsAdapter = {
		create(container, config) {
			const record = { config, written: [] as unknown[], destroyed: false };
			const control = document.createElement(config.kind === 'select' ? 'select' : 'input');
			container.append(control);
			if (config.kind === 'select') selects.push(record);
			return {
				setValue: (value) => record.written.push(value),
				destroy: () => {
					record.destroyed = true;
					control.remove();
				}
			};
		}
	};
	const paintRecording = () => {
		selects.length = 0;
		const element = (props: HubTableProps<any>) => (
			<HubPaginableFormControlsProvider adapter={recording}>
				<HubTable searchable page={1} perPage={10} totalItems={50} {...props} />
			</HubPaginableFormControlsProvider>
		);
		const view = render(element({}), { wrapper: HubPaginableProvider });
		return {
			container: view.container,
			update: (props: HubTableProps<any>) => view.rerender(element(props))
		};
	};

	it('writes a value back even when it is the last one the person chose', () => {
		const table = paintRecording();
		const [picker] = selects;
		act(() => picker.config.onValueChange(20));
		table.update({ perPage: 20 });
		table.update({ perPage: 10 });
		table.update({ perPage: 20 });

		expect(picker.written).toEqual([10, 20]);
	});

	it('offers the steps it is given after it was created', () => {
		paintRecording().update({ perPageOptions: [10, 25] });

		const current = selects.filter((select) => !select.destroyed);
		expect(current).toHaveLength(1);
		expect(current[0].config.options!.map((option) => option.value)).toEqual([10, 25]);
	});

	it('keeps the same control while the steps do not change', () => {
		const table = paintRecording();
		table.update({ perPageOptions: [10, 20, 50, 100] });

		expect(selects).toHaveLength(1);
	});

	it('leaves them out of reach while the table is disabled', () => {
		const table = paintRecording();
		const reachable = () =>
			[...table.container.querySelectorAll('input, select')].filter((control) => !control.closest('[inert]')).length;

		table.update({ disabled: true });
		expect(reachable()).toBe(0);

		table.update({ disabled: false });
		expect(reachable()).toBe(2);
	});
});

describe('what an adapter paints in the outlet it is given', () => {
	const seen: string[] = [];
	function Probe() {
		seen.push(String(useContext(HUB_FIELD_FEEDBACK)));
		return null;
	}

	it('reads the contexts of the table', () => {
		const painted: HubPaginableFormControlsAdapter = {
			create(container, _config, outlet) {
				const entry = outlet!.open(<Probe />, container);
				return { setValue: () => {}, destroy: () => entry.close() };
			}
		};
		render(
			<HubPaginableFormControlsProvider adapter={painted}>
				<HubTable searchable flushFields />
			</HubPaginableFormControlsProvider>,
			{ wrapper: HubPaginableProvider }
		);

		expect(seen.at(-1)).toBe('tooltip');
	});
});

describe('HubTable dropdown filter', () => {
	it('gives an option without an id the value the DOM would write', () => {
		const { one } = paint({
			headers: [{ property: 'name', filter: { type: 'dropdown', mode: 'row', options: [{ name: 'Office' }] } }],
			data: PEOPLE
		});
		expect(one('select.hub-table__filter-control option')!.getAttribute('value')).toBe('undefined');
	});
});

describe('HubTable in a React application', () => {
	afterEach(() => vi.useRealTimers());

	it('keys columns of buttons and columns that share a property apart', () => {
		const error = vi.spyOn(console, 'error');
		const actions = (label: string) => ({ buttons: [{ label }] }) as unknown as PaginableTableHeader;
		paint({ headers: ['id', 'name', 'name', actions('Edit'), actions('Delete')], data: PEOPLE });

		expect(error).not.toHaveBeenCalled();
		error.mockRestore();
	});

	it('leaves the decimals of a number filter while they are typed', () => {
		const table = paint({ headers: [{ property: 'id', filter: { type: 'number' } }], data: PEOPLE });
		const input = table.one<HTMLInputElement>('.hub-table__filter-control')!;
		fireEvent.change(input, { target: { value: '1.0' } });

		expect(input.value).toBe('1.0');
	});

	it('keeps what is being typed when filters written in the JSX are given again', () => {
		vi.useFakeTimers();
		const headers: PaginableTableHeader[] = [{ property: 'name', filter: { type: 'text' } }];
		const props = () => ({ headers, data: PEOPLE, filters: { name: '' }, debounce: 300 });
		const table = paint(props());
		const input = table.one<HTMLInputElement>('.hub-table__filter-control')!;
		fireEvent.change(input, { target: { value: 'Ad' } });
		table.update(props());

		expect(input.value).toBe('Ad');
	});

	it('drops the keystrokes still waiting when the term is written from outside', () => {
		vi.useFakeTimers();
		const onSearchTermChange = vi.fn();
		const table = paint({ data: PEOPLE, searchTerm: '', debounce: 300, onSearchTermChange });
		const input = table.one<HTMLInputElement>('.hub-table__search-input')!;
		fireEvent.change(input, { target: { value: 'Ad' } });
		table.update({ searchTerm: 'Gr' });
		act(() => vi.advanceTimersByTime(400));

		expect(input.value).toBe('Gr');
		expect(onSearchTermChange).not.toHaveBeenCalled();
	});

	it('leaves a disabled selection out of the form', () => {
		const table = paint({ data: PEOPLE, selectable: true, name: 'person', defaultValue: PEOPLE[0], disabled: true });

		expect(table.one<HTMLInputElement>('input[type="hidden"]')!.disabled).toBe(true);
	});

	it('takes the selection back to its first one when the form is reset', async () => {
		const view = render(
			<form>
				<HubTable data={PEOPLE} headers={COLUMNS} selectable multiple name="person" bindValue="id" defaultValue={[2]} />
			</form>,
			{ wrapper: HubPaginableProvider }
		);
		const boxes = () => [...view.container.querySelectorAll<HTMLInputElement>('tbody input[type="checkbox"]')];
		const sent = () => [...view.container.querySelectorAll<HTMLInputElement>('input[type="hidden"]')].map((i) => i.value);
		fireEvent.click(boxes()[0]);
		await act(async () => view.container.querySelector('form')!.reset());

		expect(boxes().map((box) => box.checked)).toEqual([false, true]);
		expect(sent()).toEqual(['2']);
	});

	it('does not open the record on a click inside a menu painted elsewhere', () => {
		const clickFn = vi.fn();
		const menu = () => (
			<HubDropdown
				button="More"
				content={
					<li>
						<button className="inside">Rename</button>
					</li>
				}
			/>
		);
		const table = paint({ data: [PEOPLE[0]], headers: COLUMNS, clickFn, renderCell: { name: menu } });
		fireEvent.click(table.one('.hub-dropdown__toggle')!);
		clickFn.mockClear();
		fireEvent.click(document.querySelector('.inside')!);

		expect(clickFn).not.toHaveBeenCalled();
	});

	it('stops following the columns that new definitions replace', () => {
		let followed = 0;
		const hidden = () => ({
			subscribe: (next: (value: boolean) => void) => {
				followed++;
				next(false);
				return { unsubscribe: () => void followed-- };
			}
		});
		const headers = () => [{ property: 'name', hidden }] as unknown as PaginableTableHeader[];
		const table = paint({ data: PEOPLE, headers: headers() });
		table.update({ headers: headers() });
		table.update({ headers: headers() });

		expect(followed).toBe(1);
	});
});

describe('HubTable render props and switches', () => {
	it('draws the rows of the application with renderRow', () => {
		const table = paint({
			headers: COLUMNS,
			data: PEOPLE,
			renderRow: ({ row, index }) => (
				<tr className="own-row">
					<td>{`${index}:${(row.data as Row).name}`}</td>
				</tr>
			)
		});

		expect(table.all('tr.own-row').map((row) => row.textContent)).toEqual(['0:Ada', '1:Grace']);
		expect(table.rows()).toHaveLength(0);
	});

	it('pins the expander column with stickyActions', () => {
		const pinned = (stickyActions: boolean) =>
			paint({ headers: COLUMNS, data: PEOPLE, stickyActions, renderExpandingRow: () => null })
				.one('td.hub-table__cell--expander')!
				.classList.contains('sticky-end');

		expect(pinned(true)).toBe(true);
		expect(pinned(false)).toBe(false);
	});
});
