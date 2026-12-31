import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHubTranslation } from 'ng-hub-ui-utils';
import { HubBoardColumnDropDirective } from '../../directives/board-column-drop.directive';
import { HubCardDragPreviewDirective } from '../../directives/card-drag-preview.directive';
import { Board } from '../../models/board';
import { HubBoardComponent } from './board.component';

// jsdom does not implement `DragEvent`; a bubbling `Event` is enough for the handlers.
if (typeof (globalThis as any).DragEvent === 'undefined') {
	(globalThis as any).DragEvent = class DragEvent extends Event {
		dataTransfer: unknown = null;
		clientY = 0;
	};
}

@Component({
	selector: 'hub-board-drop-host',
	imports: [HubBoardComponent, HubBoardColumnDropDirective],
	template: `
		<hub-board [board]="board()">
			<ng-template columnDropTpt let-column="column" let-card="card">
				<span class="drop-marker">Drop {{ card?.title }} in {{ column.title }}</span>
			</ng-template>
		</hub-board>
	`
})
class ColumnDropHostComponent {
	readonly board = signal<Board>({
		title: 'Drop board',
		columns: [
			{ id: 1, title: 'Source', cards: [{ id: 11, columnId: 1, title: 'Card', data: {} }] },
			{ id: 2, title: 'Open', cards: [] },
			{ id: 3, title: 'Closed', cards: [], predicate: () => false }
		]
	});
	readonly boardRef = viewChild.required(HubBoardComponent);
}

describe('HubBoardComponent drop-target template', () => {
	function setup() {
		const fixture = TestBed.createComponent(ColumnDropHostComponent);
		fixture.detectChanges();
		const boardRef = fixture.componentInstance.boardRef();
		(boardRef as any).dragState.set({
			type: 'card',
			sourceColumnIndex: 0,
			sourceCardIndex: 0,
			item: fixture.componentInstance.board().columns![0].cards[0]
		});
		return { fixture, boardRef };
	}

	function dragOver(fixture: ReturnType<typeof setup>['fixture'], columnIndex: number): void {
		const bodies = fixture.nativeElement.querySelectorAll('.hub-board__column-body');
		bodies[columnIndex].dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true } as EventInit));
		fixture.detectChanges();
	}

	it('draws nothing until a card is dragged over a column', () => {
		const { fixture } = setup();
		expect(fixture.nativeElement.querySelector('.drop-marker')).toBeNull();
	});

	it('covers an accepting column with the template, with column and card as context', () => {
		const { fixture } = setup();
		dragOver(fixture, 1);

		const layers = fixture.nativeElement.querySelectorAll('.hub-board__column-drop');
		expect(layers.length).toBe(1);
		expect(layers[0].getAttribute('aria-hidden')).toBe('true');
		expect(layers[0].textContent).toContain('Drop Card in Open');
	});

	it('never shows the template over a column whose predicate refuses the card', () => {
		const { fixture } = setup();
		dragOver(fixture, 2);
		expect(fixture.nativeElement.querySelector('.drop-marker')).toBeNull();
	});

	it('removes the template when the drag ends', () => {
		const { fixture, boardRef } = setup();
		dragOver(fixture, 1);
		boardRef.onCardDragEnd(new DragEvent('dragend'));
		fixture.detectChanges();
		expect(fixture.nativeElement.querySelector('.drop-marker')).toBeNull();
	});
});

@Component({
	selector: 'hub-board-move-host',
	imports: [HubBoardComponent, HubCardDragPreviewDirective],
	template: `
		<hub-board [board]="board()">
			<ng-template cardDragPreview let-card="card">
				<span class="preview">{{ card.title }}</span>
			</ng-template>
		</hub-board>
	`
})
class MoveHostComponent {
	readonly board = signal<Board>(moveBoard());
}

function moveBoard(): Board {
	return {
		title: 'Move board',
		columns: [
			{ id: 1, title: 'First', cards: [{ id: 11, columnId: 1, title: 'Card', data: {} }] },
			{ id: 2, title: 'Second', cards: [] }
		]
	};
}

describe('HubBoardComponent moves', () => {
	async function render() {
		const fixture = TestBed.createComponent(MoveHostComponent);
		fixture.detectChanges();
		await fixture.whenStable();
		return fixture;
	}

	function drag(element: Element, type: string): void {
		const event = new DragEvent(type, { bubbles: true, cancelable: true } as EventInit);
		Object.defineProperty(event, 'dataTransfer', { value: { setData() {}, setDragImage() {} } });
		element.dispatchEvent(event);
	}

	/** The board takes note of a drag one frame after it starts. */
	const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

	const all = (fixture: { nativeElement: HTMLElement }, selector: string) =>
		Array.from(fixture.nativeElement.querySelectorAll<HTMLElement>(selector));

	const titles = (fixture: { nativeElement: HTMLElement }) =>
		all(fixture, '.hub-board__column-header-title').map((title) => title.textContent!.trim());

	const announcement = (fixture: { nativeElement: HTMLElement }) =>
		fixture.nativeElement.querySelector('[aria-live]')!.textContent!.trim();

	function press(fixture: { nativeElement: HTMLElement; detectChanges(): void }, key: string): void {
		all(fixture, '.hub-board__card')[0].dispatchEvent(
			new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
		);
		fixture.detectChanges();
	}

	it('moves a column that is dropped on the body of another one', async () => {
		const fixture = await render();

		drag(all(fixture, '.hub-board__column-container')[0], 'dragstart');
		await frame();
		fixture.detectChanges();
		const body = all(fixture, '.hub-board__column-body')[1];
		drag(body, 'dragover');
		fixture.detectChanges();
		drag(body, 'drop');
		fixture.detectChanges();

		expect(titles(fixture)).toEqual(['Second', 'First']);
	});

	it('takes the drag preview away when a card is dropped in another column', async () => {
		const fixture = await render();

		drag(all(fixture, '.hub-board__card')[0], 'dragstart');
		await frame();
		fixture.detectChanges();
		expect(all(fixture, '.preview').length).toBe(1);

		const body = all(fixture, '.hub-board__column-body')[1];
		drag(body, 'dragover');
		drag(body, 'drop');
		fixture.detectChanges();

		expect(all(fixture, '.preview').length).toBe(0);
	});

	it('lets go of the card held with the keyboard when the board changes', async () => {
		const fixture = await render();
		press(fixture, ' ');

		fixture.componentInstance.board.set(moveBoard());
		fixture.detectChanges();
		await fixture.whenStable();
		press(fixture, 'Enter');

		expect(all(fixture, '.hub-board__card--grabbed').length).toBe(1);
		expect(announcement(fixture)).toContain('Card "Card" grabbed.');
	});

	it('reads its texts to screen readers from the translations of the application', async () => {
		TestBed.configureTestingModule({
			providers: [
				provideHubTranslation({
					language: 'es',
					dictionaries: {
						es: {
							HUBUI: {
								BOARD: {
									KEYBOARD_HINT: 'Pulsa Espacio para coger la tarjeta.',
									GRABBED: 'Tarjeta {{card}} cogida: {{position}} de {{total}} en {{column}}.'
								}
							}
						}
					}
				})
			]
		});
		const fixture = await render();

		press(fixture, ' ');

		expect(announcement(fixture)).toBe('Tarjeta Card cogida: 1 de 1 en First.');
		press(fixture, 'ArrowRight');
		expect(announcement(fixture)).toBe('Card "Card" moved to "Second", position 1 of 1.');
		const hint = fixture.nativeElement.querySelector('.hub-board__card')!.getAttribute('aria-describedby')!;
		expect(fixture.nativeElement.querySelector(`#${hint}`)!.textContent!.trim()).toBe(
			'Pulsa Espacio para coger la tarjeta.'
		);
	});
});
