import { act, fireEvent, render } from '@testing-library/react';
import { createRef } from 'react';
import {
	HubDropdown,
	HubPaginableList,
	SelectionTypes,
	type HubPaginableListHandle,
	type HubPaginableListProps,
	HubPaginableProvider
} from './index';

interface Row {
	id: number;
	label: string;
	children?: Row[];
}

const items = (): Row[] => [
	{ id: 1, label: 'First item' },
	{ id: 2, label: 'Second item' }
];
const building = (): Row[] => [
	{
		id: 10,
		label: 'Building',
		children: [
			{ id: 11, label: 'Room A' },
			{ id: 12, label: 'Room B' }
		]
	}
];

/** Paints a list and gives ways to read its controls and to change its props. */
function paint(props: HubPaginableListProps<Row>) {
	const ref = createRef<HubPaginableListHandle<Row>>();
	const onValueChange = vi.fn();
	const all = { onValueChange, ...props };
	const view = render(<HubPaginableList<Row> ref={ref} {...all} />);
	return {
		ref,
		onValueChange,
		boxes: () => [...view.container.querySelectorAll<HTMLInputElement>('.hub-list__checkbox')],
		radios: () => [...view.container.querySelectorAll<HTMLInputElement>('.hub-list__radio')],
		labels: () => [...view.container.querySelectorAll('.hub-list__label')].map((each) => each.textContent?.trim()),
		type: (term: string) => {
			const input = view.container.querySelector('.hub-list__search-input')!;
			fireEvent.change(input, { target: { value: term } });
			fireEvent.keyUp(input, { key: 'Enter' });
		},
		update: (next: HubPaginableListProps<Row>) => view.rerender(<HubPaginableList<Row> ref={ref} {...all} {...next} />),
		publish: () => act(() => ref.current!.onSelectionChange())
	};
}

const checked = (inputs: HTMLInputElement[]) => inputs.map((input) => input.checked);
const single = { items: items(), selectable: SelectionTypes.Single, bindValue: 'id' };
const multiple = { items: items(), selectable: SelectionTypes.Multiple, bindValue: 'id' };

describe('HubListComponent', () => {
	describe('single selection', () => {
		it('emits the value itself, not a list of one', () => {
			const list = paint(single);
			fireEvent.click(list.radios()[0]);
			expect(list.onValueChange.mock.calls).toEqual([[1]]);
		});

		it('releases the previous row when another is picked', () => {
			const list = paint(single);
			fireEvent.click(list.radios()[0]);
			fireEvent.click(list.radios()[1]);
			expect(list.onValueChange.mock.calls).toEqual([[1], [2]]);
			expect(checked(list.radios())).toEqual([false, true]);
		});

		it('accepts a bare value from the form, since that is what it emits', () => {
			const list = paint({ ...single, value: 2 });
			expect(checked(list.radios())).toEqual([false, true]);
		});

		it('reports nothing selected as null rather than an empty list', () => {
			const list = paint(single);
			fireEvent.click(list.radios()[0]);
			list.update({ value: null });
			list.publish();
			expect(list.onValueChange).toHaveBeenLastCalledWith(null);
		});

		it('gives each list its own radio group', () => {
			const mine = paint(single);
			const theirs = paint({ ...single, items: items() });
			expect(mine.radios()[0].name).not.toBe(theirs.radios()[0].name);
		});
	});

	it('keeps emitting an array in multiple selection', () => {
		const list = paint(multiple);
		fireEvent.click(list.boxes()[0]);
		expect(list.onValueChange.mock.calls).toEqual([[[1]]]);
	});

	describe('rebuilding the items', () => {
		it('keeps the selection: a refresh is not the user changing their mind', () => {
			const list = paint({ ...multiple, value: [2] });
			list.update({ items: items() });
			expect(checked(list.boxes())).toEqual([false, true]);
		});

		it('keeps what is no longer on offer, because only the consumer knows why it went', () => {
			const list = paint({ ...multiple, value: [1, 2] });
			list.update({ items: items().slice(0, 1) });
			list.update({ items: items() });
			expect(checked(list.boxes())).toEqual([true, true]);
		});

		it('ticks only the rows it can actually show', () => {
			const list = paint({ ...multiple, value: [1, 2] });
			list.update({ items: items().slice(0, 1) });
			expect(checked(list.boxes())).toEqual([true]);
		});

		it('says nothing through the CVA when the offer shrinks', () => {
			const list = paint({ ...multiple, value: [1, 2] });
			list.update({ items: items().slice(0, 1) });
			expect(list.onValueChange).not.toHaveBeenCalled();
		});

		it('says nothing through the CVA when the refresh changed nothing', () => {
			const list = paint({ ...multiple, value: [2] });
			list.update({ items: items() });
			expect(list.onValueChange).not.toHaveBeenCalled();
		});
	});

	describe('a disabled list', () => {
		it('disables its controls rather than only remembering it was told to', () => {
			const list = paint({ ...multiple, disabled: true });
			expect(list.boxes().map((box) => box.disabled)).toEqual([true, true]);
		});

		it('does not change the selection when something drives it anyway', () => {
			const list = paint({ ...multiple, disabled: true });
			list.publish();
			expect(list.onValueChange).not.toHaveBeenCalled();
		});
	});

	describe('a group of children', () => {
		const group = { ...multiple, items: building() };

		it('does not travel in the selection: a heading is not a datum', () => {
			const list = paint({ ...group, value: [11, 12] });
			list.publish();
			expect(list.onValueChange).toHaveBeenLastCalledWith([11, 12]);
		});

		it('ticking it takes everything under it', () => {
			const list = paint({ ...group, items: building() });
			fireEvent.click(list.boxes()[0]);
			expect(list.onValueChange).toHaveBeenLastCalledWith([11, 12]);
		});

		it('is indeterminate while it holds some of its children but not all', () => {
			const list = paint({ ...group, items: building(), value: [11] });
			expect(list.boxes()[0].indeterminate).toBe(true);
			list.update({ value: [11, 12] });
			expect(list.boxes()[0].indeterminate).toBe(false);
		});
	});

	describe('search', () => {
		const searchable = { items: items(), options: { searchable: true } };

		it('filters, which is what the box has always looked like it did', () => {
			const list = paint(searchable);
			list.type('second');
			expect(list.labels()).toEqual(['Second item']);
		});

		it('keeps a group whose child matches, or the match would be hidden with it', () => {
			const list = paint({
				...searchable,
				items: [{ id: 10, label: 'Building', children: [{ id: 11, label: 'Timple room' }] }]
			});
			list.type('timple');
			expect(list.labels()).toEqual(['Building']);
		});

		it('returns to the first page, so a narrowed list is not shown empty', () => {
			const onPageChange = vi.fn();
			const list = paint({ ...searchable, paginate: true, perPage: 1, defaultPage: 2, onPageChange });
			list.type('first');
			expect(onPageChange).toHaveBeenLastCalledWith(1);
			expect(list.labels()).toEqual(['First item']);
		});
	});
});

describe('HubPaginableList in a React application', () => {
	it('does not click the row from a menu painted elsewhere', () => {
		const clickFn = vi.fn();
		const view = render(
			<HubPaginableList
				items={items()}
				clickFn={clickFn}
				renderItem={({ index }) => (
					<HubDropdown
						className={`menu-${index}`}
						button="More"
						content={
							<li>
								<button className="inside">Rename</button>
							</li>
						}
					/>
				)}
			/>
		);
		fireEvent.click(view.container.querySelector('.menu-0 .hub-dropdown__toggle')!);
		clickFn.mockClear();
		fireEvent.click(document.querySelector('.inside')!);

		expect(clickFn).not.toHaveBeenCalled();
	});

	it('takes the selection back to its first one when the form is reset', async () => {
		const view = render(
			<form>
				<HubPaginableList
					items={items()}
					selectable={SelectionTypes.Multiple}
					bindValue="id"
					name="item"
					defaultValue={[2]}
				/>
			</form>
		);
		const boxes = () => [...view.container.querySelectorAll<HTMLInputElement>('.hub-list__checkbox')];
		const sent = () => [...view.container.querySelectorAll<HTMLInputElement>('input[type="hidden"]')].map((i) => i.value);
		fireEvent.click(boxes()[0]);
		await act(async () => view.container.querySelector('form')!.reset());

		expect(boxes().map((box) => box.checked)).toEqual([false, true]);
		expect(sent()).toEqual(['2']);
	});
});

describe('HubPaginableList pages, actions and drags', () => {
	const many = () => Array.from({ length: 5 }, (_, index) => ({ id: index + 1, label: `Item ${index + 1}` }));
	const labels = (root: Element) => [...root.querySelectorAll('.hub-list__label')].map((each) => each.textContent?.trim());

	it('splits the root items in pages and moves between them', () => {
		const view = render(<HubPaginableList items={many()} paginate defaultPerPage={2} />);
		expect(labels(view.container)).toEqual(['Item 1', 'Item 2']);
		fireEvent.click(view.container.querySelector('.hub-paginator__icon--angle-right')!.closest('button')!);

		expect(labels(view.container)).toEqual(['Item 3', 'Item 4']);
	});

	it('runs a batch action on the selection', () => {
		const handler = vi.fn();
		const view = render(
			<HubPaginableList
				items={many()}
				selectable={SelectionTypes.Multiple}
				bindValue="id"
				batchActions={[{ label: 'Delete', handler }]}
			/>
		);
		const action = view.container.querySelector<HTMLButtonElement>('.hub-list__batch-action-btn')!;
		expect(action.disabled).toBe(true);
		fireEvent.click(view.container.querySelectorAll('.hub-list__checkbox')[1]);
		fireEvent.click(action);

		expect(handler).toHaveBeenCalledWith([2]);
	});

	it('reorders with the keyboard and announces each step', () => {
		const rows = many();
		const onSorted = vi.fn();
		const view = render(<HubPaginableList items={rows} sortable keyboardSortable onSorted={onSorted} />, {
			wrapper: HubPaginableProvider
		});
		const first = () => view.container.querySelector<HTMLElement>('.hub-list__item')!;
		const row = first();
		fireEvent.keyDown(row, { key: ' ' });
		fireEvent.keyDown(row, { key: 'ArrowDown' });
		fireEvent.keyDown(row, { key: ' ' });

		expect(labels(view.container).slice(0, 2)).toEqual(['Item 2', 'Item 1']);
		expect(rows[1].label).toBe('Item 1');
		expect(onSorted).toHaveBeenCalledTimes(1);
		expect(view.container.querySelector('[role="status"]')!.textContent).not.toBe('');
	});

	it('takes an item dragged from another list of its group', () => {
		const left = many().slice(0, 2);
		const right = many().slice(2, 3);
		const onSorted = vi.fn();
		const view = render(
			<>
				<HubPaginableList className="left" items={left} sortable dragGroup="shelf" />
				<HubPaginableList className="right" items={right} sortable dragGroup="shelf" onSorted={onSorted} />
			</>
		);
		const row = view.container.querySelector('.left .hub-list__item')!;
		const target = view.container.querySelector('.right .hub-list__item')!;
		fireEvent.pointerDown(row, { pointerType: 'mouse' });
		fireEvent.dragStart(row);
		fireEvent.dragOver(target);
		fireEvent.drop(target);

		expect(left.map((each) => each.id)).toEqual([2]);
		expect(right.map((each) => each.id).sort()).toEqual([1, 3]);
		expect(onSorted).toHaveBeenCalledTimes(1);
	});
});
