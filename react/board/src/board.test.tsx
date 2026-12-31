/** The behaviour of the board seen from outside: what it paints, what it reports and where the focus goes. */
import { act, fireEvent, render } from '@testing-library/react';
import { createRef, StrictMode } from 'react';
import {
	HubBoard,
	HubBoardProvider,
	type Board,
	type CardDragDropEvent,
	type HubBoardHandle,
	type HubBoardProps
} from './index';

/* jsdom has no DragEvent, and a plain Event would lose the position of the pointer. */
globalThis.DragEvent ??= class extends MouseEvent {} as unknown as typeof DragEvent;

const mockBoard: Board = {
	id: 1,
	title: 'Test Board',
	columns: [
		{
			id: 1,
			title: 'Column 1',
			cards: [
				{ id: 101, columnId: 1, title: 'Card 1', data: {} },
				{ id: 102, columnId: 1, title: 'Card 2', data: {} }
			]
		},
		{ id: 2, title: 'Column 2', cards: [{ id: 201, columnId: 2, title: 'Card 3', data: {} }] }
	]
};

function setup(props: HubBoardProps = {}, board: Board = structuredClone(mockBoard)) {
	const ref = createRef<HubBoardHandle>();
	const view = render(<HubBoard ref={ref} board={board} {...props} />);
	const host = () => ref.current!.element;
	const all = (selector: string) => [...host().querySelectorAll<HTMLElement>(selector)];
	return {
		board,
		ref,
		host,
		all,
		cards: () => all('.hub-board__card'),
		bodies: () => all('.hub-board__column-body'),
		containers: () => all('.hub-board__column-container'),
		live: () => host().querySelector('[aria-live="polite"]')!,
		rerender: (next: HubBoardProps) => view.rerender(<HubBoard ref={ref} board={board} {...next} />)
	};
}

const ids = (board: Board, column: number) => board.columns![column].cards.map((card) => card.id);
const transfer = () => ({ setData: vi.fn(), setDragImage: vi.fn(), effectAllowed: 'none' });
const frame = () => act(() => new Promise<void>((resolve) => void requestAnimationFrame(() => resolve())));

async function pick(element: Element): Promise<void> {
	fireEvent.dragStart(element, { dataTransfer: transfer() });
	await frame();
}

function place(elements: HTMLElement[], vertical = false): void {
	elements.forEach((element, index) => {
		const start = index * 100;
		element.getBoundingClientRect = () =>
			(vertical
				? { top: start, bottom: start + 100, height: 100, left: 0, right: 100, width: 100 }
				: { left: start, right: start + 100, width: 100, top: 0, bottom: 100, height: 100 }) as DOMRect;
	});
}

function scroll(element: HTMLElement, scrollTop: number): void {
	Object.defineProperties(element, {
		scrollTop: { value: scrollTop, configurable: true },
		clientHeight: { value: 100, configurable: true },
		scrollHeight: { value: 200, configurable: true }
	});
	fireEvent.scroll(element);
}

const key = (element: Element, name: string) => fireEvent.keyDown(element, { key: name });

describe('HubBoardComponent', () => {
	describe('Accent resolution (groupAccent)', () => {
		const accent = (variant: string) => setup({ variant }).host().style.getPropertyValue('--hub-board-accent');

		it('resolves a semantic variant name to a ds token with a raw fallback', () => {
			expect(accent('primary')).toBe('var(--hub-sys-color-primary, primary)');
		});

		it('passes a literal colour through unchanged', () => {
			expect(accent('#ff0000')).toBe('#ff0000');
		});
	});

	describe('Column Drag & Drop', () => {
		it('should start column drag', async () => {
			const data = transfer();
			const view = setup();
			fireEvent.dragStart(view.containers()[0], { dataTransfer: data });
			await frame();

			expect(data.effectAllowed).toBe('move');
			expect(data.setData).toHaveBeenCalledWith('text/plain', 'column:0');
		});
	});

	describe('Outputs', () => {
		it('should emit onCardClick', () => {
			const onCardClick = vi.fn();
			const view = setup({ onCardClick });
			fireEvent.click(view.cards()[0]);
			expect(onCardClick).toHaveBeenCalledWith(view.board.columns![0].cards[0]);
		});
	});

	describe('Scroll Infinite', () => {
		it('should emit reachedEnd when scrolled to bottom', () => {
			const onReachedEnd = vi.fn();
			const view = setup({ onReachedEnd });
			scroll(view.bodies()[0], 100);
			expect(onReachedEnd).toHaveBeenCalledWith({ index: 0, data: view.board.columns![0] });
		});

		it('should NOT emit reachedEnd when NOT scrolled to bottom', () => {
			const onReachedEnd = vi.fn();
			scroll(setup({ onReachedEnd }).bodies()[0], 0);
			expect(onReachedEnd).not.toHaveBeenCalled();
		});
	});

	describe('Drag Logic Direct', () => {
		it('should set drag state on column drag start', async () => {
			const view = setup();
			await pick(view.containers()[0]);
			expect(view.containers()[0].classList).toContain('hub-board__column-container--dragging-collapse');
		});

		it('should move column on drop', async () => {
			const onColumnMoved = vi.fn();
			const view = setup({ onColumnMoved });
			await pick(view.containers()[0]);
			place(view.containers());
			const list = view.host().querySelector('.hub-board__drop-list')!;
			fireEvent.dragOver(list, { clientX: 180 });
			expect(view.all('.hub-board__column-placeholder')).toHaveLength(1);
			fireEvent.drop(list);

			expect(onColumnMoved).toHaveBeenCalledWith(expect.objectContaining({ previousIndex: 0, currentIndex: 1 }));
			expect(view.board.columns!.map((column) => column.title)).toEqual(['Column 2', 'Column 1']);
			expect(view.all('.hub-board__column-header-title')[0].textContent).toBe('Column 2');
		});

		it('should move card within same column', async () => {
			const onCardMoved = vi.fn();
			const view = setup({ onCardMoved });
			const first = view.cards()[0];
			await pick(first);
			place([...view.bodies()[0].querySelectorAll<HTMLElement>('.hub-board__card')], true);
			fireEvent.dragOver(view.bodies()[0], { clientY: 500 });
			fireEvent.drop(view.bodies()[0]);

			expect(onCardMoved).toHaveBeenCalledTimes(1);
			expect(ids(view.board, 0)).toEqual([102, 101]);
			/* The element of the dragged card is the same one, in its new place. */
			expect(view.cards()[1]).toBe(first);
		});

		it('should move card to different column', async () => {
			const onCardMoved = vi.fn();
			const view = setup({ onCardMoved });
			await pick(view.cards()[0]);
			place([...view.bodies()[1].querySelectorAll<HTMLElement>('.hub-board__card')], true);
			fireEvent.dragOver(view.bodies()[1], { clientY: 10 });
			expect(view.bodies()[1].firstElementChild!.className).toBe('hub-board__card-placeholder');
			fireEvent.drop(view.bodies()[1]);

			expect(onCardMoved).toHaveBeenCalledTimes(1);
			expect(ids(view.board, 0)).toEqual([102]);
			expect(ids(view.board, 1)).toEqual([101, 201]);
		});
	});

	describe('Accessibility semantics', () => {
		it('should expose region/list/listitem roles with labels and stable ids', () => {
			const view = setup();
			expect(view.host().getAttribute('role')).toBe('region');
			expect(view.host().getAttribute('aria-label')).toBe('Board');
			expect(view.containers().map((each) => each.getAttribute('role'))).toEqual(['listitem', 'listitem']);

			const columns = view.all('.hub-board__column');
			columns.forEach((column, index) => {
				expect(column.getAttribute('role')).toBe('group');
				expect(column.getAttribute('aria-label')).toBe(`Column ${index + 1}`);
				expect(column.id).toBe(view.ref.current!.columnGroupId(index, view.board.columns![index]));
				expect(column.id).toMatch(new RegExp(`^hub-board-[\\w-]+-column-${index + 1}$`));
			});
			for (const body of view.bodies()) expect(body.getAttribute('role')).toBe('list');
			expect(view.cards()).toHaveLength(3);
			for (const card of view.cards()) expect(card.getAttribute('role')).toBe('listitem');
		});

		it('should own every column as an item of the board column list', () => {
			const view = setup();
			const list = view.host().querySelector('.hub-board__columns')!;
			expect(list.getAttribute('role')).toBe('list');
			expect([...list.children].map((child) => child.getAttribute('role'))).toEqual(['listitem', 'listitem']);
			expect(list.querySelector('[aria-live]')).toBeNull();
			const hint = view.host().querySelector(`#${view.cards()[0].getAttribute('aria-describedby')}`)!;
			expect(hint.closest('[role="list"]')).toBeNull();
		});

		it('should make enabled cards focusable with the keyboard hint, skipping disabled ones', () => {
			const board = structuredClone(mockBoard);
			board.columns![0].cards[1].disabled = true;
			const [enabled, disabled] = setup({}, board).cards();

			expect(enabled.getAttribute('tabindex')).toBe('0');
			const hint = document.getElementById(enabled.getAttribute('aria-describedby')!);
			expect(hint?.textContent).toContain('Press Space or Enter to grab the card');
			expect(disabled.hasAttribute('tabindex')).toBe(false);
			expect(disabled.hasAttribute('aria-describedby')).toBe(false);
		});
	});

	describe('Keyboard reordering', () => {
		const grabbed = (view: ReturnType<typeof setup>) => view.host().querySelector('.hub-board__card--grabbed');

		it('should grab a card with Space, apply the grabbed class and announce it', () => {
			const view = setup();
			key(view.cards()[0], ' ');

			expect(view.cards()[0].classList).toContain('hub-board__card--grabbed');
			expect(view.live().textContent).toContain('Card "Card 1" grabbed');
			expect(view.live().textContent).toContain('Position 1 of 2 in "Column 1"');
		});

		it('should leave the keys pressed on a control inside the card to that control', () => {
			const view = setup({ renderCard: ({ item }) => <button type="button">{item.title}</button> });
			for (const name of ['Enter', ' ']) {
				expect(key(view.cards()[0].querySelector('button')!, name)).toBe(true);
				expect(grabbed(view)).toBeNull();
			}
		});

		it('grab → ArrowDown → Enter commits and emits the same payload shape as a pointer drop', async () => {
			const onCardMoved = vi.fn();
			const view = setup({ onCardMoved });
			const card = view.cards()[0];
			card.focus();
			key(card, ' ');
			key(card, 'ArrowDown');
			expect(view.live().textContent).toContain('moved to "Column 1", position 2 of 2');
			expect(document.activeElement).toBe(card);

			key(card, 'Enter');

			expect(onCardMoved).toHaveBeenCalledTimes(1);
			const keyboard = onCardMoved.mock.calls[0][0] as CardDragDropEvent;
			const column = view.board.columns![0];
			expect(keyboard).toEqual({
				previousIndex: 0,
				currentIndex: 1,
				container: { data: column },
				previousContainer: { data: column },
				item: { data: column.cards[1] },
				isPointerOverContainer: true
			});
			expect(ids(view.board, 0)).toEqual([102, 101]);
			expect(grabbed(view)).toBeNull();
			expect(view.live().textContent).toContain('dropped in "Column 1", position 2 of 2');

			await pick(view.cards()[0]);
			fireEvent.drop(view.bodies()[1]);
			expect(Object.keys(keyboard).sort()).toEqual(Object.keys(onCardMoved.mock.calls[1][0]).sort());
		});

		it('grab → ArrowRight → Enter transfers the card to the adjacent column', () => {
			const onCardMoved = vi.fn();
			const view = setup({ onCardMoved });
			view.cards()[0].focus();
			key(view.cards()[0], ' ');
			key(view.cards()[0], 'ArrowRight');
			expect(view.live().textContent).toContain('moved to "Column 2", position 1 of 2');
			expect(document.activeElement).toBe(grabbed(view));

			key(grabbed(view)!, 'Enter');

			expect(onCardMoved).toHaveBeenCalledTimes(1);
			const payload = onCardMoved.mock.calls[0][0] as CardDragDropEvent;
			expect(payload.previousIndex).toBe(0);
			expect(payload.currentIndex).toBe(0);
			expect(payload.previousContainer.data).toBe(view.board.columns![0]);
			expect(payload.container.data).toBe(view.board.columns![1]);
			expect(payload.item.data.id).toBe(101);
			expect(payload.isPointerOverContainer).toBe(true);
			expect(ids(view.board, 0)).toEqual([102]);
			expect(ids(view.board, 1)).toEqual([101, 201]);
		});

		it('Escape restores the original order across columns without emitting', () => {
			const onCardMoved = vi.fn();
			const view = setup({ onCardMoved });
			key(view.cards()[0], ' ');
			key(grabbed(view)!, 'ArrowDown');
			key(grabbed(view)!, 'ArrowRight');
			key(grabbed(view)!, 'Escape');

			expect(onCardMoved).not.toHaveBeenCalled();
			expect(grabbed(view)).toBeNull();
			expect(ids(view.board, 0)).toEqual([101, 102]);
			expect(ids(view.board, 1)).toEqual([201]);
			expect(view.live().textContent).toContain('Move cancelled');
			expect(document.activeElement).toBe(view.cards()[0]);
		});

		it('dropping without moving releases the grab without emitting', () => {
			const onCardMoved = vi.fn();
			const view = setup({ onCardMoved });
			key(view.cards()[0], ' ');
			key(view.cards()[0], 'Enter');

			expect(onCardMoved).not.toHaveBeenCalled();
			expect(grabbed(view)).toBeNull();
			expect(ids(view.board, 0)).toEqual([101, 102]);
		});

		it('respects cardSortingDisabled on the target column, like the drag path', () => {
			const view = setup();
			view.board.columns![1].cardSortingDisabled = true;
			key(view.cards()[0], ' ');
			key(view.cards()[0], 'ArrowRight');

			expect(view.bodies()[0].querySelector('.hub-board__card--grabbed')).not.toBeNull();
			expect(ids(view.board, 1)).toEqual([201]);
			expect(view.live().textContent).toContain('cannot be moved to "Column 2"');
		});

		it('respects the target column predicate, like the drag path', () => {
			const view = setup();
			view.board.columns![1].predicate = () => false;
			key(view.cards()[0], ' ');
			key(view.cards()[0], 'ArrowRight');

			expect(view.bodies()[0].querySelector('.hub-board__card--grabbed')).not.toBeNull();
			expect(ids(view.board, 1)).toEqual([201]);
		});

		it('does not grab cards in a cardSortingDisabled column', () => {
			const view = setup();
			view.board.columns![0].cardSortingDisabled = true;
			view.rerender({});
			key(view.cards()[0], ' ');

			expect(grabbed(view)).toBeNull();
		});

		it('re-announces consecutive identical messages by alternating a suffix', () => {
			const view = setup();
			view.board.columns![1].cardSortingDisabled = true;
			key(view.cards()[0], ' ');
			key(view.cards()[0], 'ArrowRight');
			const first = view.live().textContent!;
			key(view.cards()[0], 'ArrowRight');
			const second = view.live().textContent!;

			expect(second).not.toBe(first);
			expect(second.replace(/\u00A0$/, '')).toBe(first.replace(/\u00A0$/, ''));
		});
	});
});

const dropBoard: Board = {
	title: 'Drop board',
	columns: [
		{ id: 1, title: 'Source', cards: [{ id: 11, columnId: 1, title: 'Card', data: {} }] },
		{ id: 2, title: 'Open', cards: [] },
		{ id: 3, title: 'Closed', cards: [], predicate: () => false }
	]
};

describe('HubBoardComponent drop-target template', () => {
	async function dragging() {
		const view = setup(
			{
				renderColumnDrop: ({ card, column }) => (
					<span className="drop-marker">
						Drop {card?.title} in {column.title}
					</span>
				)
			},
			structuredClone({
				...dropBoard,
				columns: dropBoard.columns!.map((column) => ({ ...column, predicate: undefined }))
			})
		);
		view.board.columns![2].predicate = () => false;
		await pick(view.cards()[0]);
		return view;
	}

	it('draws nothing until a card is dragged over a column', async () => {
		expect((await dragging()).host().querySelector('.drop-marker')).toBeNull();
	});

	it('covers an accepting column with the template, with column and card as context', async () => {
		const view = await dragging();
		fireEvent.dragOver(view.bodies()[1]);

		const layers = view.all('.hub-board__column-drop');
		expect(layers).toHaveLength(1);
		expect(layers[0].getAttribute('aria-hidden')).toBe('true');
		expect(layers[0].textContent).toContain('Drop Card in Open');
	});

	it('never shows the template over a column whose predicate refuses the card', async () => {
		const view = await dragging();
		fireEvent.dragOver(view.bodies()[2]);
		expect(view.host().querySelector('.drop-marker')).toBeNull();
	});

	it('removes the template when the drag ends', async () => {
		const view = await dragging();
		fireEvent.dragOver(view.bodies()[1]);
		fireEvent.dragEnd(view.cards()[0]);
		expect(view.host().querySelector('.drop-marker')).toBeNull();
	});
});

describe('HubBoardComponent empty-column template', () => {
	it('keeps the empty column a drop target while the template is shown', async () => {
		const onCardMoved = vi.fn();
		const view = setup(
			{
				onCardMoved,
				renderColumnEmpty: ({ column }) => <span className="empty-marker">Nothing in {column.title}</span>
			},
			{
				title: 'Empty column board',
				columns: [
					{ id: 1, title: 'Filled', cards: [{ id: 11, columnId: 1, title: 'Card', data: {} }] },
					{ id: 2, title: 'Vacant', cards: [] }
				]
			}
		);
		await pick(view.cards()[0]);

		const marker = view.host().querySelector('.empty-marker')!;
		expect(fireEvent.dragOver(marker)).toBe(false);
		expect(view.bodies()[1].classList).toContain('hub-board__column-body--drag-over');
		fireEvent.drop(marker);

		expect(onCardMoved).toHaveBeenCalledTimes(1);
		expect(ids(view.board, 1)).toEqual([11]);
		const markers = view.all('.empty-marker');
		expect(markers).toHaveLength(1);
		expect(markers[0].textContent).toContain('Nothing in Filled');
	});
});

describe('HubBoard options', () => {
	it('draws the preview of a dragged card and of a dragged column, and removes it when the drag ends', async () => {
		const view = setup({
			renderCardDragPreview: ({ card, column }) => (
				<b className="preview">
					{card.title} from {column.title}
				</b>
			),
			renderColumnDragPreview: ({ column }) => <b className="preview">{column.title}</b>
		});
		const holder = view.host().querySelector('.hub-board__drag-preview-container')!;

		for (const [element, text] of [
			[view.cards()[0], 'Card 1 from Column 1'],
			[view.containers()[1], 'Column 2']
		] as const) {
			const data = transfer();
			fireEvent.dragStart(element, { dataTransfer: data });
			expect(data.setDragImage).toHaveBeenCalledWith(holder.firstElementChild, 0, 0);
			expect(holder.textContent).toBe(text);
			await frame();
			await act(async () => void fireEvent.dragEnd(element));
			expect(holder.childElementCount).toBe(0);
		}
	});

	it('paints the card placeholder where the card would land, with its content', async () => {
		const view = setup({ renderCardPlaceholder: ({ card, column }) => `${card.title} to ${column.title}` });
		await pick(view.cards()[0]);
		fireEvent.dragOver(view.bodies()[1], { clientY: 500 });
		expect(view.all('.hub-board__card-placeholder').map((slot) => slot.textContent)).toEqual(['Card 1 to Column 2']);
		fireEvent.dragLeave(view.bodies()[1]);
		expect(view.all('.hub-board__card-placeholder')).toHaveLength(0);
	});

	it('paints the column placeholder where the column would land, with its content', async () => {
		const view = setup({ renderColumnPlaceholder: ({ column }) => `Here goes ${column.title}` });
		await pick(view.containers()[0]);
		place(view.containers());
		fireEvent.dragOver(view.host().querySelector('.hub-board__drop-list')!, { clientX: 500 });
		expect(view.all('.hub-board__column-placeholder').map((slot) => slot.textContent)).toEqual(['Here goes Column 1']);
		expect(view.ref.current!.shouldShowColumnDropIndicator(2)).toBe(true);
	});

	it.each(['ghost', 'hide', 'collapse'] as const)('marks what is dragged as the %s drag behavior', async (behavior) => {
		const view = setup({ dragBehavior: behavior });
		await pick(view.cards()[0]);
		expect(view.cards()[0].classList).toContain(`hub-board__card--dragging-${behavior}`);
	});

	it('does not let the columns be dragged with columnSortingDisabled', () => {
		const view = setup({ columnSortingDisabled: true });
		expect(view.containers().map((column) => column.getAttribute('draggable'))).toEqual(['false', 'false']);
		expect(fireEvent.dragStart(view.containers()[0], { dataTransfer: transfer() })).toBe(false);
		expect(view.cards()[0].getAttribute('draggable')).toBe('true');
	});

	it('takes the heading level of its provider, and the prop over it', () => {
		const titles = (level?: 4) => {
			const { container, unmount } = render(
				<HubBoardProvider headingLevel={3}>
					<HubBoard board={structuredClone(mockBoard)} headingLevel={level} />
				</HubBoardProvider>
			);
			const found = container.querySelector('.hub-board__column-header-title')!.getAttribute('aria-level');
			unmount();
			return found;
		};
		expect([titles(), titles(4)]).toEqual(['3', '4']);
	});

	it('works the same in StrictMode, with no warning from React', async () => {
		const error = vi.spyOn(console, 'error');
		const onCardMoved = vi.fn();
		const board = structuredClone(mockBoard);
		const view = render(
			<StrictMode>
				<HubBoard board={board} onCardMoved={onCardMoved} renderCardDragPreview={({ card }) => <b>{card.title}</b>} />
			</StrictMode>
		);
		const card = view.container.querySelector<HTMLElement>('.hub-board__card')!;
		await pick(card);
		key(card, ' ');
		key(card, 'ArrowDown');
		key(document.activeElement!, 'Enter');
		view.unmount();

		expect(onCardMoved).toHaveBeenCalledTimes(1);
		expect(ids(board, 0)).toEqual([102, 101]);
		expect(error).not.toHaveBeenCalled();
		error.mockRestore();
	});

	it('keeps apart a column without id from one whose id is its position', () => {
		const error = vi.spyOn(console, 'error');
		const view = setup(
			{},
			{
				title: 'Mixed',
				columns: [
					{ id: 1, title: 'Saved', cards: [] },
					{ title: 'New', cards: [] }
				]
			}
		);
		view.board.columns!.reverse();
		view.rerender({});

		expect(view.all('.hub-board__column-header-title').map((title) => title.textContent)).toEqual(['New', 'Saved']);
		expect(error).not.toHaveBeenCalled();
		error.mockRestore();
	});
});
