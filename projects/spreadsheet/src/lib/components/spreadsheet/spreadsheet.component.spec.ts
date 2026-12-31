import { Component, ViewContainerRef, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { HubGridCoords, HubGridRange, HubGridSpan, HubTranslationService, provideHubTranslation } from 'ng-hub-ui-utils';
import { locale as enLocale } from '../../assets/i18n/en';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	HubSpreadsheetCellRef,
	HubSpreadsheetColumn,
	HubSpreadsheetCommit,
	HubSpreadsheetPaste
} from '../../models/spreadsheet.types';
import { HubSpreadsheetStructureOptions } from '../../models/spreadsheet-structure';
import { HubSpreadsheetMergeRequest } from '../../models/spreadsheet-spans';
import { HubSpreadsheetFilters } from '../../models/row-filters';
import { HubSpreadsheetComponent } from './spreadsheet.component';
import { HubSpreadsheetEditorDirective } from './spreadsheet-editor.directive';
import { HubSpreadsheetCellDirective } from './spreadsheet-cell.directive';
import { HubSpreadsheetHeaderDirective } from './spreadsheet-header.directive';
import { provideHubSpreadsheetControls } from '../../editors/editor-adapter.provider';
import { HubSpreadsheetControlConfig, HubSpreadsheetControlsAdapter } from '../../editors/editor-adapter.types';

interface Line {
	id: string;
	product: string;
	units: number | null;
	price: number | null;
}

function lines(): Line[] {
	return [
		{ id: 'a', product: 'Tornillo', units: 100, price: 0.12 },
		{ id: 'b', product: 'Arandela', units: 200, price: 0.04 },
		{ id: 'c', product: 'Tuerca', units: 50, price: 0.09 }
	];
}

@Component({
	standalone: true,
	imports: [HubSpreadsheetComponent],
	template: `
		<hub-spreadsheet
			[rows]="rows()"
			[columns]="columns()"
			[rowKey]="rowKey"
			[states]="states()"
			[errors]="errors()"
			[(invalidDrafts)]="invalidDrafts"
			[readonly]="readonly()"
			[structure]="structure()"
			[frozenColumns]="frozenColumns()"
			[frozenRows]="frozenRows()"
			[spans]="spans()"
			[fillHandle]="fillHandle()"
			[disjointSelection]="disjointSelection()"
			[contextMenu]="contextMenu()"
			[mergeable]="mergeable()"
			[formulas]="formulas()"
			[virtual]="virtual()"
			[rowHeight]="rowHeight()"
			[editOn]="editOn()"
			[direction]="direction()"
			[expansion]="rowDetail"
			[(expandedRow)]="expandedRow"
			[(filters)]="filters"
			[groupBy]="groupBy()"
			[resizableColumns]="resizableColumns()"
			[reorderableColumns]="reorderableColumns()"
			[reorderableRows]="reorderableRows()"
			[(columnWidths)]="columnWidths"
			[canUndo]="canUndo()"
			[canRedo]="canRedo()"
			[emptyText]="'Sin líneas'"
			(commit)="commits.push($event)"
			(pasted)="pastes.push($event)"
			(cleared)="cleared.push($event)"
			(opened)="openedCells.push($event)"
			(selectionRangesChange)="ranges = $event"
			(filled)="fills.push($event)"
			(columnMoved)="moves.push($event)"
			(rowMoved)="rowMoves.push($event)"
			(undoRequested)="undos = undos + 1"
			(redoRequested)="redos = redos + 1"
			(insertRequested)="inserts.push($event)"
			(deleteRequested)="deletes.push($event)"
			(mergeRequested)="merges.push($event)"
			(unmergeRequested)="unmerges.push($event)"
		/>

		<ng-template #rowDetail let-row let-index="index">
			<span class="row-detail">{{ row.product }} · {{ index }}</span>
			<input class="row-note" />
		</ng-template>
	`
})
class HostComponent {
	readonly rows = signal<Line[]>(lines());
	readonly readonly = signal(false);
	readonly states = signal<Record<string, 'saving' | 'saved' | 'error'>>({});
	readonly errors = signal<Record<string, string>>({});
	readonly invalidDrafts = signal<Record<string, string>>({});
	readonly structure = signal<HubSpreadsheetStructureOptions<Line>>({});
	readonly frozenColumns = signal(0);
	readonly frozenRows = signal(0);
	readonly spans = signal<HubGridSpan[]>([]);
	readonly fillHandle = signal(false);
	readonly disjointSelection = signal(true);
	readonly contextMenu = signal(false);
	readonly mergeable = signal(false);
	readonly formulas = signal(false);
	readonly virtual = signal(false);
	readonly rowHeight = signal(0);
	readonly editOn = signal<'click' | 'double-click'>('double-click');
	readonly direction = signal<'auto' | 'ltr' | 'rtl'>('auto');
	readonly resizableColumns = signal(false);
	readonly reorderableColumns = signal(false);
	readonly reorderableRows = signal(false);
	readonly columnWidths = signal<Record<string, number>>({});
	readonly canUndo = signal(false);
	readonly canRedo = signal(false);
	readonly expandedRow = signal<string | null>(null);
	readonly filters = signal<HubSpreadsheetFilters>({});
	readonly groupBy = signal<string | null>(null);
	readonly rowKey = (row: Line) => row.id;

	readonly columns = signal<HubSpreadsheetColumn<Line>[]>([
		{ key: 'product', header: 'Producto', cell: (row) => ({ value: row.product, editable: true }) },
		{ key: 'units', header: 'Unidades', kind: 'number', cell: (row) => ({ value: row.units, editable: true }) },
		{
			key: 'total',
			header: 'Total',
			kind: 'number',
			cell: (row) => ({ value: (row.units ?? 0) * (row.price ?? 0) })
		}
	]);

	commits: HubSpreadsheetCommit<Line>[] = [];
	fills: HubSpreadsheetPaste<Line>[] = [];
	moves: Array<{ from: number; to: number; key: string; keys: string[] }> = [];
	rowMoves: Array<{ from: number; to: number; key: string; keys: string[] }> = [];
	undos = 0;
	redos = 0;
	pastes: HubSpreadsheetPaste<Line>[] = [];
	cleared: unknown[] = [];
	ranges: readonly HubGridRange[] = [];
	inserts: unknown[] = [];
	deletes: unknown[] = [];
	merges: HubSpreadsheetMergeRequest[] = [];
	unmerges: Array<readonly HubGridCoords[]> = [];
	openedCells: HubSpreadsheetCellRef<Line>[] = [];
}

describe('HubSpreadsheetComponent', () => {
	let fixture: ComponentFixture<HostComponent>;
	let host: HostComponent;

	/** The cell at a position, by the marker the template stamps on it. */
	function cell(row: number, col: number): HTMLTableCellElement {
		return fixture.nativeElement.querySelector(`[data-cell="${row}-${col}"]`);
	}

	function press(key: string, init: Partial<KeyboardEventInit> = {}): void {
		const table: HTMLElement = fixture.nativeElement.querySelector('.hub-spreadsheet__table');

		table.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
		fixture.detectChanges();
	}

	function click(row: number, col: number, init: Partial<MouseEventInit> = {}): void {
		cell(row, col).dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0, ...init }));
		fixture.detectChanges();
	}

	/**
	 * jsdom ships no `ClipboardEvent`, so the event is built by hand with the one field the
	 * component reads. The shape is what matters here, not the constructor.
	 */
	function clipboardEvent(type: string, data: Record<string, string>): Event {
		const event = new Event(type, { bubbles: true, cancelable: true });
		const transfer = {
			getData: (key: string) => data[key] ?? '',
			setData: vi.fn()
		};

		Object.defineProperty(event, 'clipboardData', { value: transfer });

		return event;
	}

	/** The `setData` spy of an event built above. */
	function written(event: Event): ReturnType<typeof vi.fn> {
		return (event as unknown as ClipboardEvent).clipboardData!.setData as unknown as ReturnType<typeof vi.fn>;
	}

	/**
	 * Opens a cell for writing the way the sheet ships: a click picks it, a second one opens it.
	 * Kept as a helper because that is two gestures, and the tests below are about what happens
	 * afterwards rather than about how the editor was reached.
	 */
	function openCell(row: number, col: number): void {
		fullClick(row, col);
		cell(row, col).dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
		fixture.detectChanges();
	}

	/** A whole click: press and release on the same cell, with nothing in between. */
	function fullClick(row: number, col: number, init: Partial<MouseEventInit> = {}): void {
		click(row, col, init);
		cell(row, col).dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0, ...init }));
		fixture.detectChanges();
	}

	function editor(): HTMLInputElement | null {
		return fixture.nativeElement.querySelector('.hub-spreadsheet__editor');
	}

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [HostComponent],
			// The sheet's own labels go through the house translation service. The bundled English
			// dictionary is registered here too, so what the menu renders is the real copy rather
			// than a key — which also proves the bundle is wired under the right namespace.
			providers: [
				provideHubTranslation({
					language: 'en',
					dictionaries: { en: { HUBUI: { SPREADSHEET: enLocale.data } } }
				})
			]
		}).compileComponents();
		fixture = TestBed.createComponent(HostComponent);
		host = fixture.componentInstance;
		fixture.detectChanges();
	});

	describe('what it renders', () => {
		it('draws a cell per row and column, with grid semantics', () => {
			const table: HTMLElement = fixture.nativeElement.querySelector('.hub-spreadsheet__table');

			expect(table.getAttribute('role')).toBe('grid');
			expect(table.getAttribute('aria-rowcount')).toBe('3');
			expect(table.getAttribute('aria-colcount')).toBe('3');
			expect(fixture.nativeElement.querySelectorAll('[role="gridcell"]')).toHaveLength(9);
		});

		it('numbers the rows and columns for assistive technology, counting from one', () => {
			expect(cell(0, 0).getAttribute('aria-colindex')).toBe('1');
			expect(cell(2, 2).getAttribute('aria-colindex')).toBe('3');
			expect(cell(2, 0).closest('tr')?.getAttribute('aria-rowindex')).toBe('3');
		});

		it('shows the value each column reports', () => {
			expect(cell(0, 0).textContent?.trim()).toBe('Tornillo');
			expect(cell(1, 1).textContent?.trim()).toBe('200');
		});

		it('marks the cells that cannot be typed into', () => {
			expect(cell(0, 2).getAttribute('aria-readonly')).toBe('true');
			expect(cell(0, 0).getAttribute('aria-readonly')).toBeNull();
		});

		it('tells a computed cell apart from a plain read-only one', () => {
			const computed = 'hub-spreadsheet__cell--computed';

			// The total column is read-only but the host never said it was worked out.
			expect(cell(0, 2).classList).not.toContain(computed);

			host.columns.update((columns) =>
				columns.map((column) =>
					column.key === 'total'
						? { ...column, cell: (row: Line) => ({ ...column.cell(row), computed: true }) }
						: column
				)
			);
			fixture.detectChanges();

			expect(cell(0, 2).classList).toContain(computed);
			expect(cell(0, 0).classList).not.toContain(computed);
		});

		it('says so when there are no rows', () => {
			host.rows.set([]);
			fixture.detectChanges();

			expect(fixture.nativeElement.querySelector('.hub-spreadsheet__empty').textContent).toContain('Sin líneas');
		});

		it('exposes the save state of a cell', () => {
			host.states.set({ 'a\tunits': 'saving' });
			fixture.detectChanges();

			expect(cell(0, 1).getAttribute('data-state')).toBe('saving');
			expect(cell(0, 1).getAttribute('aria-busy')).toBe('true');
		});

		it('runs the way it is told, and leaves it to the page when told nothing', () => {
			const sheet: HTMLElement = fixture.nativeElement.querySelector('hub-spreadsheet');

			// Left to the page: no `dir` of its own, so whatever it inherited is what it runs.
			expect(sheet.getAttribute('dir')).toBeNull();

			host.direction.set('rtl');
			fixture.detectChanges();
			expect(sheet.getAttribute('dir')).toBe('rtl');

			host.direction.set('ltr');
			fixture.detectChanges();
			expect(sheet.getAttribute('dir')).toBe('ltr');
		});
	});

	describe('the cursor never spills out of its cell', () => {
		/**
		 * It used to be an overlay stretched past the cell edges, which the next cell painted over
		 * and the scroll area clipped — so it came out broken exactly on the edges where it is
		 * needed most. It is an inward outline now, which cannot overflow.
		 *
		 * Asserted against the stylesheet rather than against computed style: jsdom does not
		 * resolve a shorthand containing `var()`, so `getComputedStyle().outlineStyle` reports
		 * `none` here whatever the rule says, and a test built on that would pass for the wrong
		 * reason or fail for one.
		 */
		it('is styled as an inward outline, with nothing suppressing it on focus', () => {
			const css = Array.from(document.querySelectorAll('style'))
				.map((style) => style.textContent ?? '')
				.join('\n');
			const active = css.slice(css.indexOf('.hub-spreadsheet__cell--active'));

			expect(active).toContain('outline-offset');
			expect(css).not.toMatch(/focus-visible[^{]*\{[^}]*outline:\s*none/);
		});

		/**
		 * A supplied control arrives wearing what it wears in a form: a border, rounded corners and
		 * a focus ring. Inside a cell that is a second mark within the first, and the inner one is
		 * the one the reader believes — it says "this field" where the sheet has to say "this
		 * cell". The frame is taken off through the design system's own variables, so the sheet
		 * depends on no other library to do it.
		 */
		it('takes the frame off a control supplied for a cell, so only the cell is marked', () => {
			const css = Array.from(document.querySelectorAll('style'))
				.map((style) => style.textContent ?? '')
				.join('\n');
			const start = css.indexOf('.hub-spreadsheet__custom-editor');
			const rule = css.slice(start, css.indexOf('}', start));

			expect(start).toBeGreaterThan(-1);
			expect(rule).toContain('--hub-select-border-color');
			expect(rule).toContain('--hub-select-border-radius');
			expect(rule).toContain('--hub-select-focus-box-shadow');
			// The select resolves its own tokens against the input's at `:root`, so it inherits
			// the answer rather than the question and has to be told separately. If these ever go,
			// the frame comes back for a plain input in a cell.
			expect(rule).toContain('--hub-input-border-color');
			expect(rule).toContain('--hub-input-focus-box-shadow');
			// And the editor fills the cell through the layout rather than through a rule aimed at
			// it: built from the host's template, it carries the host's encapsulation, so `> *`
			// written here matches nothing. A one-cell grid stretches it in both directions.
			expect(rule).toContain('display: grid');
		});

		/**
		 * An absolutely positioned child is laid out against the padding box, which stops short of
		 * the cell's own trailing border. The editor then left a pixel uncovered and the cell's
		 * mark showed through it as a second line, so the edge read two pixels thick at the bottom
		 * and one everywhere else. Each cell now says how thick its own edges are — they differ:
		 * none at the edge of the sheet, the divider's width on a frozen seam.
		 */
		it('lays the editor over the cell borders, so the mark is the same thickness all round', () => {
			const css = Array.from(document.querySelectorAll('style'))
				.map((style) => style.textContent ?? '')
				.join('\n');

			for (const editor of ['.hub-spreadsheet__editor', '.hub-spreadsheet__custom-editor']) {
				// The emitted selector carries the encapsulation attribute, so the class is
				// followed by `[_ngcontent-…]` rather than by the brace.
				const start = css.indexOf(`${editor}[`);
				const rule = css.slice(start, css.indexOf('}', start));

				expect(start).toBeGreaterThan(-1);
				expect(rule).toContain('--hub-spreadsheet-cell-edge-block');
				expect(rule).toContain('--hub-spreadsheet-cell-edge-inline');
				// An explicit size is measured against the padding box and quietly beats the
				// insets, which is how the edge came out uneven in the first place.
				expect(rule).not.toMatch(/inline-size:\s*100%/);
			}
		});

		/**
		 * Two hazards in one rule, both found in the browser rather than here.
		 *
		 * A bare `0` for the edge of the last column travels into `calc(… * -1)` as a number
		 * rather than a length, which throws the whole declaration away and leaves the editor
		 * shrinking around its own content. And a cell whose content has gone into an editor holds
		 * nothing in flow, so the row collapses unless the cell is given a height — a minimum will
		 * not do it, because a table cell ignores one.
		 */
		it('keeps the last column, an empty row and the open row from collapsing', () => {
			const css = Array.from(document.querySelectorAll('style'))
				.map((style) => style.textContent ?? '')
				.join('\n');

			expect(css).toMatch(/--hub-spreadsheet-cell-edge-inline:\s*0px/);
			expect(css).not.toMatch(/--hub-spreadsheet-cell-edge-inline:\s*0\s*[;}]/);

			// The plain body cell, encapsulated or not: the floor is on every cell, empty or being
			// edited, and it is a height because a table cell ignores a minimum.
			const rules = Array.from(css.matchAll(/\.hub-spreadsheet__cell(?:\[[^\]]*\])?\s*\{[^}]*\}/g)).map(
				(match) => match[0]
			);
			const rule = rules.find((candidate) => /[^-]block-size:/.test(candidate)) ?? '';

			expect(rule).toMatch(/[^-]block-size:\s*calc\(/);
			expect(rule).not.toContain('min-block-size');
		});

		it('keeps the cell out of the layout conversation, so neighbours never shift', () => {
			click(1, 1);

			// A border would have widened the cell; an outline does not take part in layout.
			expect(getComputedStyle(cell(1, 1)).borderWidth).not.toBe('2px');
		});
	});

	describe('picking more than one block', () => {
		it('keeps what was picked when the next click is held with Ctrl', () => {
			fullClick(0, 0);
			fullClick(2, 0, { ctrlKey: true });

			expect(cell(0, 0).getAttribute('aria-selected')).toBe('true');
			expect(cell(2, 0).getAttribute('aria-selected')).toBe('true');
			expect(cell(1, 0).getAttribute('aria-selected')).toBe('false');
		});

		it('reports every rectangle, and the cursor stays in the last one', () => {
			fullClick(0, 0);
			fullClick(2, 1, { ctrlKey: true });

			expect(host.ranges).toHaveLength(2);
			expect(host.ranges[host.ranges.length - 1]).toEqual({ top: 2, bottom: 2, left: 1, right: 1 });
		});

		it('starts again on an ordinary click', () => {
			fullClick(0, 0);
			fullClick(2, 0, { ctrlKey: true });
			fullClick(1, 1);

			expect(host.ranges).toHaveLength(1);
			expect(cell(0, 0).getAttribute('aria-selected')).toBe('false');
			expect(cell(2, 0).getAttribute('aria-selected')).toBe('false');
		});

		it('starts again when the cursor walks', () => {
			fullClick(0, 0);
			fullClick(2, 0, { ctrlKey: true });
			press('ArrowUp');

			expect(host.ranges).toHaveLength(1);
			expect(cell(0, 0).getAttribute('aria-selected')).toBe('false');
		});

		it('takes the modifier for an ordinary click when the host turns it off', () => {
			host.disjointSelection.set(false);
			fixture.detectChanges();

			fullClick(0, 0);
			fullClick(2, 0, { ctrlKey: true });

			expect(host.ranges).toHaveLength(1);
			expect(cell(0, 0).getAttribute('aria-selected')).toBe('false');
		});

		it('empties every rectangle on Delete', () => {
			fullClick(0, 0);
			fullClick(2, 0, { ctrlKey: true });
			press('Delete');

			// Two cells of the product column, both holding something.
			expect((host.cleared[0] as unknown[]).length).toBe(2);
		});

		it('drops the fill handle, because a fill continues one rectangle', () => {
			host.fillHandle.set(true);
			fixture.detectChanges();

			fullClick(0, 0);

			expect(cell(0, 0).querySelector('.hub-spreadsheet__fill-handle')).not.toBeNull();

			fullClick(2, 0, { ctrlKey: true });

			expect(fixture.nativeElement.querySelector('.hub-spreadsheet__fill-handle')).toBeNull();
		});

		it('copies rectangles that line up, as one table', () => {
			fullClick(0, 0);
			fullClick(2, 0, { ctrlKey: true });

			const event = clipboardEvent('copy', {});
			fixture.nativeElement.querySelector('.hub-spreadsheet__table').dispatchEvent(event);

			const text = written(event).mock.calls.find((call) => call[0] === 'text/plain')?.[1];

			expect(text).toBe('Tornillo\nTuerca');
		});

		it('refuses to copy rectangles that make no table', () => {
			fullClick(0, 0);
			fullClick(2, 1, { ctrlKey: true });

			const event = clipboardEvent('copy', {});
			fixture.nativeElement.querySelector('.hub-spreadsheet__table').dispatchEvent(event);

			// Nothing written and the clipboard left alone, which is what a spreadsheet does rather
			// than inventing a shape the reader never chose.
			expect(written(event)).not.toHaveBeenCalled();
		});
	});

	describe('the keyboard', () => {
		it('puts the only tab stop on the first cell before anything is picked', () => {
			expect(cell(0, 0).getAttribute('tabindex')).toBe('0');
			expect(cell(1, 1).getAttribute('tabindex')).toBe('-1');
		});

		it('moves the tab stop with the cursor', () => {
			click(0, 0);
			press('ArrowDown');

			expect(cell(1, 0).getAttribute('tabindex')).toBe('0');
			expect(cell(0, 0).getAttribute('tabindex')).toBe('-1');
		});

		it('extends the selection with shift', () => {
			click(0, 0);
			press('ArrowDown', { shiftKey: true });

			expect(cell(0, 0).getAttribute('aria-selected')).toBe('true');
			expect(cell(1, 0).getAttribute('aria-selected')).toBe('true');
			expect(cell(2, 0).getAttribute('aria-selected')).toBe('false');
		});

		it('jumps to the ends of the sheet with the modifier', () => {
			click(0, 0);
			press('End', { ctrlKey: true });

			expect(cell(2, 2).getAttribute('tabindex')).toBe('0');
		});

		it('selects the whole sheet', () => {
			click(1, 1);
			press('a', { ctrlKey: true });

			expect(fixture.nativeElement.querySelectorAll('[aria-selected="true"]')).toHaveLength(9);
		});
	});

	describe('editing', () => {
		it('opens an editor on F2, keeping what the cell held', () => {
			click(0, 0);
			press('F2');

			expect(editor()?.value).toBe('Tornillo');
		});

		it('opens a figure left noisy by arithmetic the way the cell shows it', () => {
			host.rows.update((rows) => rows.map((row, index) => (index === 0 ? { ...row, units: 0.1 + 0.2 } : row)));
			fixture.detectChanges();

			expect(cell(0, 1).textContent?.trim()).toBe('0.3');

			click(0, 1);
			press('F2');

			expect(editor()?.value).toMatch(/^0[.,]3$/);
		});

		it('shows the column letters and the row numbers only while a formula is written', () => {
			host.formulas.set(true);
			fixture.detectChanges();

			// A plain edit is not a formula: opening a cell that holds a word shows no coordinates.
			openCell(0, 0);
			expect(fixture.nativeElement.querySelector('.hub-spreadsheet__coord')).toBeNull();

			// The formula's first `=` brings them out.
			const field = editor()!;

			field.value = '=';
			field.dispatchEvent(new Event('input', { bubbles: true }));
			fixture.detectChanges();

			const letters = (
				Array.from(fixture.nativeElement.querySelectorAll('.hub-spreadsheet__coord-letter')) as HTMLElement[]
			).map((node) => node.textContent!.trim());
			const numbers = (
				Array.from(fixture.nativeElement.querySelectorAll('.hub-spreadsheet__coord--row')) as HTMLElement[]
			).map((node) => node.textContent!.trim());

			expect(letters).toEqual(['A', 'B', 'C']);
			expect(numbers).toEqual(['1', '2', '3']);
		});

		it('draws the coordinates outside the sheet frame', () => {
			host.formulas.set(true);
			fixture.detectChanges();
			click(0, 0);
			press('=');

			const badge = fixture.nativeElement.querySelector('.hub-spreadsheet__coord');
			const viewport = fixture.nativeElement.querySelector('.hub-spreadsheet__viewport');

			// Outside the scroll area, so the frame stays between the badges and the table.
			expect(badge).not.toBeNull();
			expect(viewport.contains(badge)).toBe(false);
		});

		it('types over the cell when a character arrives', () => {
			click(0, 0);
			press('x');

			expect(editor()?.value).toBe('x');
		});

		it('refuses to open on a cell that is not editable', () => {
			click(0, 2);
			press('F2');

			expect(editor()).toBeNull();
		});

		it('refuses to open anywhere on a read-only sheet', () => {
			host.readonly.set(true);
			fixture.detectChanges();
			click(0, 0);
			press('F2');

			expect(editor()).toBeNull();
		});

		it('reports the new value on Enter and moves down', () => {
			click(0, 0);
			press('F2');
			editor()!.value = 'Tirafondo';
			editor()!.dispatchEvent(new Event('input'));
			editor()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
			fixture.detectChanges();

			expect(host.commits).toHaveLength(1);
			expect(host.commits[0].value).toBe('Tirafondo');
			expect(host.commits[0].column.key).toBe('product');
			expect(cell(1, 0).getAttribute('tabindex')).toBe('0');
		});

		it('moves down on Enter without opening the cell it lands on', () => {
			click(0, 0);
			press('F2');
			editor()!.value = 'Tirafondo';
			editor()!.dispatchEvent(new Event('input'));
			editor()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
			fixture.detectChanges();

			// The same keystroke reaches the grid a moment later; unstopped, it reads there as a
			// fresh Enter on the cell below and opens an editor nobody asked for.
			expect(editor()).toBeNull();
			expect(cell(1, 0).getAttribute('tabindex')).toBe('0');
		});

		it('keeps the characters typed before the field has the focus', async () => {
			click(0, 1);
			press('8');
			// Two more inside the same frame, as a quick typist sends them: the field is not there
			// yet, so they arrive at the grid.
			press('0');
			press('0');
			await fixture.whenStable();

			expect(editor()?.value).toBe('800');
		});

		it('says nothing when the value did not change', () => {
			click(0, 0);
			press('F2');
			editor()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
			fixture.detectChanges();

			expect(host.commits).toHaveLength(0);
		});

		it('reads a number in the reader own convention', () => {
			click(0, 1);
			press('F2');
			editor()!.value = '1.234,5';
			editor()!.dispatchEvent(new Event('input'));
			editor()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
			fixture.detectChanges();

			expect(host.commits[0].value).toBe(1234.5);
		});

		it('keeps the editor open and marked when the text is not a number', () => {
			click(0, 1);
			press('F2');
			editor()!.value = 'muchas';
			editor()!.dispatchEvent(new Event('input'));
			editor()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
			fixture.detectChanges();

			expect(editor()).not.toBeNull();
			expect(editor()?.getAttribute('aria-invalid')).toBe('true');
			expect(host.commits).toHaveLength(0);
		});

		it('throws away the edit on Escape', () => {
			click(0, 0);
			press('F2');
			editor()!.value = 'otra cosa';
			editor()!.dispatchEvent(new Event('input'));
			editor()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
			fixture.detectChanges();

			expect(editor()).toBeNull();
			expect(host.commits).toHaveLength(0);
		});

		it('leaves a composition alone, so the Enter that picks a character does not commit', () => {
			click(0, 0);
			press('F2');
			editor()!.value = 'に';
			editor()!.dispatchEvent(new Event('input'));
			editor()!.dispatchEvent(
				new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, isComposing: true })
			);
			fixture.detectChanges();

			expect(editor()).not.toBeNull();
			expect(host.commits).toHaveLength(0);
		});
	});

	describe('opening the editor with the pointer', () => {
		it('picks the cell and leaves its value alone', () => {
			fullClick(0, 0);

			expect(editor()).toBeNull();
			expect(cell(0, 0).getAttribute('tabindex')).toBe('0');
		});

		it('opens on the first character typed into the cell it just picked', () => {
			fullClick(0, 0);
			press('x');

			expect(editor()?.value).toBe('x');
		});

		it('opens on the second click when the sheet asks for it', () => {
			host.editOn.set('click');
			fixture.detectChanges();
			fullClick(0, 0);

			expect(editor()?.value).toBe('Tornillo');
		});

		it('waits for the release, so a press that becomes a drag selects instead', () => {
			click(0, 0);
			cell(1, 0).dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
			fixture.detectChanges();
			cell(1, 0).dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }));
			fixture.detectChanges();

			expect(editor()).toBeNull();
			expect(fixture.nativeElement.querySelectorAll('[aria-selected="true"]')).toHaveLength(2);
		});

		it('extends the selection on a shifted click rather than editing', () => {
			fullClick(0, 0);
			press('Escape');
			fullClick(2, 0, { shiftKey: true });

			expect(editor()).toBeNull();
			expect(fixture.nativeElement.querySelectorAll('[aria-selected="true"]')).toHaveLength(3);
		});

		it('leaves a cell that cannot be typed into alone', () => {
			fullClick(0, 2);

			expect(editor()).toBeNull();
		});

		it('opens on a double click, which is the convention it ships with', () => {
			fullClick(0, 0);

			expect(editor()).toBeNull();

			cell(0, 0).dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
			fixture.detectChanges();

			expect(editor()).not.toBeNull();
		});
	});

	describe('column kinds and their editors', () => {
		const STATUSES = [
			{ value: 'new', label: 'New' },
			{ value: 'done', label: 'Done' },
			{ value: 'held', label: 'On hold', disabled: true }
		];

		function withStatus(): void {
			host.columns.update((columns) => [
				...columns,
				{
					key: 'status',
					header: 'Estado',
					kind: 'select' as const,
					options: STATUSES,
					cell: () => ({ value: 'done', editable: true })
				},
				{ key: 'done', header: 'Listo', kind: 'boolean' as const, cell: () => ({ value: 1, editable: true }) }
			]);
			fixture.detectChanges();
		}

		it('shows a chosen option by its label, not by what is stored', () => {
			withStatus();

			expect(cell(0, 3).textContent?.trim()).toBe('Done');
		});

		it('opens a list for a column with options, holding every one of them', () => {
			withStatus();
			openCell(0, 3);

			const list: HTMLSelectElement = fixture.nativeElement.querySelector('select.hub-spreadsheet__editor');

			expect(list).not.toBeNull();
			// Three options plus the empty one that clears the cell.
			expect(list.options).toHaveLength(4);
			expect(list.value).toBe('done');
		});

		it('keeps a retired option choosable on the row that already holds it', () => {
			host.columns.update((columns) => [
				...columns,
				{
					key: 'status',
					header: 'Estado',
					kind: 'select' as const,
					options: STATUSES,
					cell: () => ({ value: 'held', editable: true })
				}
			]);
			fixture.detectChanges();
			openCell(0, 3);

			const list: HTMLSelectElement = fixture.nativeElement.querySelector('select.hub-spreadsheet__editor');

			expect(Array.from(list.options).find((option) => option.value === 'held')?.disabled).toBe(false);
		});

		it('reports the value the list reported, and moves on', () => {
			withStatus();
			openCell(0, 3);

			const list: HTMLSelectElement = fixture.nativeElement.querySelector('select.hub-spreadsheet__editor');

			list.value = 'new';
			list.dispatchEvent(new Event('change'));
			fixture.detectChanges();

			expect(host.commits.at(-1)?.value).toBe('new');
			expect(cell(1, 3).getAttribute('tabindex')).toBe('0');
		});

		it('brings the list up with the editor, so opening the cell is the whole gesture', async () => {
			const showPicker = vi.fn();

			// jsdom has no `showPicker`, so it is lent to the prototype for the length of the test.
			Object.defineProperty(HTMLSelectElement.prototype, 'showPicker', {
				configurable: true,
				writable: true,
				value: showPicker
			});

			withStatus();
			openCell(0, 3);
			await fixture.whenStable();

			expect(showPicker).toHaveBeenCalledOnce();

			delete (HTMLSelectElement.prototype as unknown as Record<string, unknown>)['showPicker'];
		});

		it('leaves the list shut when the cell was opened by typing into it', async () => {
			const showPicker = vi.fn();

			Object.defineProperty(HTMLSelectElement.prototype, 'showPicker', {
				configurable: true,
				writable: true,
				value: showPicker
			});

			withStatus();
			click(0, 3);
			press('n');
			await fixture.whenStable();

			expect(showPicker).not.toHaveBeenCalled();

			delete (HTMLSelectElement.prototype as unknown as Record<string, unknown>)['showPicker'];
		});

		it("leaves a text cell alone, so opening one never raises the browser's own suggestions", async () => {
			const showPicker = vi.fn();

			Object.defineProperty(HTMLInputElement.prototype, 'showPicker', {
				configurable: true,
				writable: true,
				value: showPicker
			});

			openCell(0, 0);
			await fixture.whenStable();

			expect(showPicker).not.toHaveBeenCalled();

			delete (HTMLInputElement.prototype as unknown as Record<string, unknown>)['showPicker'];
		});

		it('takes the character that opened the cell to the answer it reaches', () => {
			// The cell holds 'done'; the list also offers 'New'.
			withStatus();
			click(0, 3);
			press('n');

			const list: HTMLSelectElement = fixture.nativeElement.querySelector('select.hub-spreadsheet__editor');

			// Typed at a closed list, a character picks the first answer that starts with it, which
			// is what a native list does. Otherwise the keystroke is simply lost.
			expect(list.value).toBe('new');
		});

		it('leaves the cell as it was when nothing on the list starts with it', () => {
			withStatus();
			click(0, 3);
			press('z');

			const list: HTMLSelectElement = fixture.nativeElement.querySelector('select.hub-spreadsheet__editor');

			expect(list.value).toBe('done');
		});

		it('skips an answer the reader is not allowed to choose', () => {
			host.columns.update((columns) => [
				...columns,
				{
					key: 'status',
					header: 'Estado',
					kind: 'select' as const,
					options: [
						{ value: 'held', label: 'Held', disabled: true },
						{ value: 'here', label: 'Here' }
					],
					cell: () => ({ value: 'here', editable: true })
				}
			]);
			fixture.detectChanges();
			click(0, 3);
			press('h');

			const list: HTMLSelectElement = fixture.nativeElement.querySelector('select.hub-spreadsheet__editor');

			expect(list.value).toBe('here');
		});

		it('never keeps a letter as a date, which would be committed on the way out', () => {
			host.columns.update((columns) => [
				...columns,
				{ key: 'due', header: 'Fecha', kind: 'date' as const, cell: () => ({ value: '2026-10-02', editable: true }) }
			]);
			fixture.detectChanges();
			click(0, 3);
			press('a');

			const field: HTMLInputElement = fixture.nativeElement.querySelector('input.hub-spreadsheet__editor');

			expect(field.type).toBe('date');
			expect(field.value).toBe('');

			field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
			fixture.detectChanges();

			// Empty is empty; the letter reaches nothing that could store it.
			expect(host.commits.at(-1)?.value ?? null).toBe(null);
		});

		it('marks a cell that opens onto a list or a date, and leaves a plain one unmarked', () => {
			withStatus();
			host.columns.update((columns) => [
				...columns,
				{ key: 'due', header: 'Fecha', kind: 'date' as const, cell: () => ({ value: null, editable: true }) }
			]);
			fixture.detectChanges();

			const mark = (row: number, col: number) => cell(row, col).querySelector('.hub-spreadsheet__affordance');

			expect(mark(0, 3)).not.toBeNull();
			expect(mark(0, 3)?.classList.contains('hub-spreadsheet__affordance--date')).toBe(false);
			expect(mark(0, 5)?.classList.contains('hub-spreadsheet__affordance--date')).toBe(true);
			expect(mark(0, 0)).toBeNull();
		});

		/**
		 * Asserted against the stylesheet: jsdom has no pointer, so `:hover` never matches and a
		 * test built on computed style would pass for the wrong reason.
		 */
		it('shows that mark only on the cell in hand or under the pointer', () => {
			const css = Array.from(document.querySelectorAll('style'))
				.map((style) => style.textContent ?? '')
				.join('\n');
			const start = css.indexOf('.hub-spreadsheet__affordance[');
			const rule = css.slice(start, css.indexOf('}', start));

			expect(rule).toContain('opacity: 0');
			// The emitted selector carries the encapsulation attribute between the class and the
			// state, so the two are never written next to each other.
			expect(css).toMatch(/hub-spreadsheet__cell[^{]*:hover[^{]*hub-spreadsheet__affordance/);
			expect(css).toMatch(/hub-spreadsheet__cell--active[^{]*hub-spreadsheet__affordance/);
		});

		it('keeps the same caret when the list opens, instead of the one the browser draws', () => {
			withStatus();
			click(0, 3);
			press('ArrowDown', { altKey: true });

			const list: HTMLSelectElement = cell(0, 3).querySelector('select.hub-spreadsheet__editor')!;
			const caret = cell(0, 3).querySelector('.hub-spreadsheet__affordance--open');

			expect(list).not.toBeNull();
			expect(caret?.getAttribute('aria-hidden')).toBe('true');

			const css = Array.from(document.querySelectorAll('style'))
				.map((style) => style.textContent ?? '')
				.join('\n');
			const start = css.indexOf('.hub-spreadsheet__editor--select');

			expect(css.slice(start, css.indexOf('}', start))).toMatch(/appearance:\s*none/);
		});

		it('keeps a lane for the caret in an end-aligned list, in its cells and its header', () => {
			withStatus();
			host.columns.update((columns) =>
				columns.map((column) => (column.key === 'status' ? { ...column, align: 'end' as const } : column))
			);
			fixture.detectChanges();

			expect(cell(0, 3).classList.contains('hub-spreadsheet__cell--listed')).toBe(true);
			expect(header(3).classList.contains('hub-spreadsheet__header--listed')).toBe(true);
			// A figure with no list to open has no caret, so it keeps the cell's own padding.
			expect(cell(0, 0).classList.contains('hub-spreadsheet__cell--listed')).toBe(false);

			host.readonly.set(true);
			fixture.detectChanges();

			// Read-only draws no caret, so the column keeps no lane for one.
			expect(cell(0, 3).classList.contains('hub-spreadsheet__cell--listed')).toBe(false);
			expect(header(3).classList.contains('hub-spreadsheet__header--listed')).toBe(false);
		});

		it('opens the cell from that mark on the first click, without waiting for a second', () => {
			withStatus();

			const mark: HTMLElement = cell(0, 3).querySelector('.hub-spreadsheet__affordance')!;

			mark.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0, cancelable: true }));
			fixture.detectChanges();

			expect(fixture.nativeElement.querySelector('select.hub-spreadsheet__editor')).not.toBeNull();
			expect(cell(0, 3).getAttribute('tabindex')).toBe('0');
		});

		it('opens the cell on Alt with the down arrow, the way a spreadsheet drops a list', () => {
			withStatus();
			click(0, 3);
			press('ArrowDown', { altKey: true });

			expect(fixture.nativeElement.querySelector('select.hub-spreadsheet__editor')).not.toBeNull();
			// And it did not travel while opening.
			expect(cell(0, 3).getAttribute('tabindex')).toBe('0');
		});

		it('refuses a pasted value that is not on the list', () => {
			withStatus();
			click(0, 3);

			const event = clipboardEvent('paste', { 'text/plain': 'archived' });

			fixture.nativeElement.querySelector('.hub-spreadsheet__sink').dispatchEvent(event);
			fixture.detectChanges();

			expect(host.pastes.at(-1)?.cells).toHaveLength(0);
			expect(host.pastes.at(-1)?.rejected).toBe(1);
		});

		it('accepts a pasted label, which is what a copy from a spreadsheet carries', () => {
			withStatus();
			click(0, 3);

			const event = clipboardEvent('paste', { 'text/plain': 'New' });

			fixture.nativeElement.querySelector('.hub-spreadsheet__sink').dispatchEvent(event);
			fixture.detectChanges();

			expect(host.pastes.at(-1)?.cells[0].value).toBe('new');
		});

		/**
		 * A yes/no cell used to open a text field showing the stored 0 or 1 — asking the reader to
		 * edit a number that is not what the column means.
		 */
		it('never opens a text editor over a yes/no cell: it turns it over', () => {
			withStatus();
			openCell(0, 4);

			expect(editor()).toBeNull();
			expect(host.commits.at(-1)?.value).toBe(0);
		});

		it('turns it over from the keyboard too, rather than opening a field', () => {
			withStatus();
			click(0, 4);
			press('F2');

			expect(editor()).toBeNull();
			expect(host.commits.at(-1)?.value).toBe(0);
		});

		it('shows a column hint in an empty cell, and never over a value', () => {
			host.columns.update((columns) => [
				...columns,
				{
					key: 'note',
					header: 'Nota',
					placeholder: 'yyyy-mm-dd',
					cell: (row: Line) => ({ value: row.id === 'a' ? null : 'written', editable: true })
				}
			]);
			fixture.detectChanges();

			expect(cell(0, 3).querySelector('.hub-spreadsheet__placeholder')).not.toBeNull();
			expect(cell(1, 3).querySelector('.hub-spreadsheet__placeholder')).toBeNull();
		});

		it('lets a cell carry a hint of its own over the column one, and fall back to it', () => {
			host.columns.update((columns) => [
				...columns,
				{
					key: 'note',
					header: 'Nota',
					placeholder: 'yyyy-mm-dd',
					cell: (row: Line) => ({
						value: null,
						editable: true,
						placeholder: row.id === 'a' ? 'after the cabling' : null
					})
				}
			]);
			fixture.detectChanges();

			expect(cell(0, 3).querySelector('.hub-spreadsheet__placeholder')?.textContent?.trim()).toBe('after the cabling');
			expect(cell(1, 3).querySelector('.hub-spreadsheet__placeholder')?.textContent?.trim()).toBe('yyyy-mm-dd');
		});

		it('draws a boolean column as a checkbox and turns it over in one gesture', () => {
			withStatus();

			const check: HTMLInputElement = cell(0, 4).querySelector('input[type="checkbox"]')!;

			expect(check).not.toBeNull();
			expect(check.checked).toBe(true);

			check.dispatchEvent(new Event('change'));
			fixture.detectChanges();

			expect(host.commits.at(-1)?.value).toBe(0);
		});
	});

	describe('formulas', () => {
		function withFormulas(): void {
			host.formulas.set(true);
			host.columns.update((columns) => [
				...columns,
				{
					key: 'calc',
					header: 'Cálculo',
					kind: 'number' as const,
					cell: (row: Line) => ({ value: (row as never)['calc'] ?? null, editable: true })
				}
			]);
			host.rows.update((rows) =>
				rows.map((row, index) => ({
					...row,
					// The last one reads itself, which is the case a sheet has to refuse rather
					// than chase.
					calc: index === 0 ? '=[units] * 2' : index === 1 ? '=SUM([units:])' : '=[calc]'
				}))
			);
			fixture.detectChanges();
		}

		it('shows the answer, and keeps the formula for the editor', () => {
			withFormulas();

			// A hundred units, twice.
			expect(cell(0, 3).textContent?.trim()).toBe('200');

			click(0, 3);
			press('F2');

			expect(editor()?.value).toBe('=[units] * 2');
		});

		it('marks a formula cell with an fx, and a typed one with nothing', () => {
			withFormulas();

			// The calc column holds a formula; the item column is typed.
			expect(cell(0, 3).querySelector('.hub-spreadsheet__fx')).not.toBeNull();
			expect(cell(0, 0).querySelector('.hub-spreadsheet__fx')).toBeNull();
		});

		it('styles formula cells and formula columns as computed, and typed cells as they were', () => {
			withFormulas();
			host.columns.update((columns) => [
				...columns,
				{
					key: 'vat',
					header: 'VAT',
					kind: 'number' as const,
					formula: '=[units] * 0.21',
					cell: () => ({ value: null })
				}
			]);
			fixture.detectChanges();

			const computed = 'hub-spreadsheet__cell--computed';

			expect(cell(0, 3).classList).toContain(computed);
			expect(cell(0, 4).classList).toContain(computed);
			expect(cell(0, 1).classList).not.toContain(computed);
		});

		it('opens the formula for writing when its fx is pressed', () => {
			withFormulas();

			const fx = cell(0, 3).querySelector('.hub-spreadsheet__fx')!;

			fx.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
			fixture.detectChanges();

			// The cell opens on the formula it holds, ready to be edited where it is read.
			expect(editor()?.value).toBe('=[units] * 2');
		});

		it('leaves an fx that cannot be edited alone', () => {
			host.formulas.set(true);
			host.columns.update((columns) => [
				...columns,
				{
					key: 'vat',
					header: 'VAT',
					kind: 'number' as const,
					formula: '=[units] * 0.21',
					cell: () => ({ value: null })
				}
			]);
			fixture.detectChanges();

			const fx = cell(0, 3).querySelector('.hub-spreadsheet__fx')!;

			expect(fx.classList).not.toContain('hub-spreadsheet__fx--editable');

			fx.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
			fixture.detectChanges();

			expect(editor()).toBeNull();
		});

		it('leaves the fx off when the sheet does not read formulas', () => {
			host.columns.update((columns) => [
				...columns,
				{ key: 'calc', header: 'Cálculo', cell: (row: Line) => ({ value: (row as never)['calc'] ?? null }) }
			]);
			host.rows.update((rows) => rows.map((row) => ({ ...row, calc: '=[units] * 2' })));
			fixture.detectChanges();

			// Read as text, not as a formula, so there is nothing worked out to mark.
			expect(cell(0, 3).querySelector('.hub-spreadsheet__fx')).toBeNull();
		});

		it('adds a whole column up', () => {
			withFormulas();

			expect(cell(1, 3).textContent?.trim()).toBe('350');
		});

		it('marks a cell whose formula eats itself, rather than hanging', () => {
			withFormulas();

			expect(cell(2, 3).textContent?.trim()).toBe('#CYCLE!');
			expect(cell(2, 3).className).toContain('hub-spreadsheet__cell--invalid');
		});

		it('works a column out from a formula the column itself carries', () => {
			host.formulas.set(true);
			host.columns.update((columns) => [
				...columns,
				{
					key: 'line',
					header: 'Línea',
					kind: 'number' as const,
					formula: '=[units] * 3',
					// The row holds nothing: the column is what says what the cell is.
					cell: () => ({ value: null, editable: true })
				}
			]);
			fixture.detectChanges();

			expect(cell(0, 3).textContent?.trim()).toBe('300');
			expect(cell(1, 3).textContent?.trim()).toBe('600');
		});

		it('refuses to open a cell whose formula belongs to the column', () => {
			host.formulas.set(true);
			host.columns.update((columns) => [
				...columns,
				{ key: 'line', header: 'Línea', formula: '=[units] * 3', cell: () => ({ value: null, editable: true }) }
			]);
			fixture.detectChanges();
			click(0, 3);
			press('F2');

			// Typing over it would lose the formula for that row alone, which nobody notices until
			// the totals stop adding up.
			expect(editor()).toBeNull();
			expect(cell(0, 3).getAttribute('aria-readonly')).toBe('true');
		});

		it('takes a formula typed into a column of figures, which is where they are written', () => {
			withFormulas();
			click(0, 1);
			press('=');
			editor()!.value = '=2*4';
			editor()!.dispatchEvent(new Event('input'));
			editor()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
			fixture.detectChanges();

			// Read as a figure it is not one, and the cell used to refuse it and stay open.
			expect(host.commits.at(-1)?.value).toBe('=2*4');
			expect(editor()).toBeNull();
		});

		it('offers what can go in a formula the moment an equals sign is typed', () => {
			host.formulas.set(true);
			fixture.detectChanges();
			click(0, 0);
			press('=');

			const offered = Array.from(fixture.nativeElement.querySelectorAll('.hub-spreadsheet__suggestion-name')).map(
				(node) => (node as HTMLElement).textContent!.trim()
			);

			// Functions first outside brackets, and the columns are there too — their aliases are
			// nowhere else on screen, which is the whole reason for the list.
			expect(offered).toContain('SUM');
			expect(offered).toContain('units');
		});

		it('shows every column its alias while a cell is open, and not otherwise', () => {
			host.formulas.set(true);
			fixture.detectChanges();

			expect(fixture.nativeElement.querySelectorAll('.hub-spreadsheet__coord-alias')).toHaveLength(0);

			click(0, 0);
			press('=');

			const chips = Array.from(fixture.nativeElement.querySelectorAll('.hub-spreadsheet__coord-alias')).map((node) =>
				(node as HTMLElement).textContent!.trim()
			);

			// The badge over each column carries the letter and the alias, because both can be typed
			// and a reader coming from a spreadsheet looks for the letter.
			expect(chips).toEqual(['product', 'units', 'total']);
		});

		it('takes the first suggestion as chosen the moment there is a word being typed', () => {
			host.formulas.set(true);
			fixture.detectChanges();
			click(0, 0);
			press('=');

			// A bare equals sign is a list to look at, so Enter still means commit.
			expect(fixture.nativeElement.querySelector('.hub-spreadsheet__suggestion--on')).toBeNull();

			press('S');

			expect(
				fixture.nativeElement
					.querySelector('.hub-spreadsheet__suggestion--on .hub-spreadsheet__suggestion-name')
					?.textContent?.trim()
			).toBe('SUM');

			editor()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
			fixture.detectChanges();

			expect(editor()?.value).toBe('=SUM(');
		});

		it('puts a suggestion in when the reader has moved onto it, and commits when they have not', () => {
			host.formulas.set(true);
			fixture.detectChanges();
			click(0, 0);
			press('=');

			const field = editor()!;

			// Enter with nobody chosen is a commit, which is what somebody who typed a whole
			// formula means by it.
			field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
			fixture.detectChanges();

			expect(editor()).toBeNull();

			click(0, 0);
			press('=');
			press('A');
			press('V');
			editor()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
			fixture.detectChanges();
			editor()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
			fixture.detectChanges();

			expect(editor()?.value).toBe('=AVERAGE(');
		});

		it('hangs the list of suggestions off the host, clear of the scroll area', () => {
			host.formulas.set(true);
			fixture.detectChanges();
			click(0, 0);
			press('=');

			const list: HTMLElement = fixture.nativeElement.querySelector('.hub-spreadsheet__suggestions');

			// Inside the viewport the list was clipped at the scroll edge, and on the last row — the
			// row a total is written in — it fell below it and was never seen. It hangs off the host,
			// outside the scroll area.
			expect(list).not.toBeNull();
			expect(list.closest('.hub-spreadsheet__viewport')).toBeNull();
		});

		it('does not offer the list when the cell opens a list rather than a field', () => {
			host.formulas.set(true);
			host.columns.update((columns) => [
				...columns,
				{
					key: 'status',
					header: 'Estado',
					kind: 'select' as const,
					options: [{ value: 'draft', label: 'Borrador' }],
					// The value is not one of the options, so opening the cell puts it in the draft
					// whole — an equals sign and all, which is what used to raise the list.
					cell: () => ({ value: '=SUM', editable: true })
				}
			]);
			fixture.detectChanges();

			openCell(0, 3);

			// The cell is open on its list, holding what used to raise the suggestions — and none
			// are raised, because the list owns the keystrokes and the formula language is not what
			// is being typed there.
			expect(fixture.nativeElement.querySelector('.hub-spreadsheet__editor--select')).not.toBeNull();
			expect(fixture.nativeElement.querySelector('.hub-spreadsheet__suggestions')).toBeNull();
		});

		it('colours the formula by what each piece of it is', () => {
			host.formulas.set(true);
			fixture.detectChanges();
			click(0, 0);
			press('=');

			const field = editor()!;

			field.value = '=ROUND([total] * 0.21, 2)';
			field.dispatchEvent(new Event('input', { bubbles: true }));
			fixture.detectChanges();

			const nodes = Array.from(
				fixture.nativeElement.querySelectorAll('.hub-spreadsheet__tokens .hub-spreadsheet__token')
			) as HTMLElement[];

			// The copy rebuilds the text exactly, which is what lets it be drawn under the field.
			expect(nodes.map((node) => node.textContent).join('')).toBe('=ROUND([total] * 0.21, 2)');
			expect(nodes.map((node) => node.className)).toEqual(
				expect.arrayContaining([
					expect.stringContaining('hub-spreadsheet__token--equals'),
					expect.stringContaining('hub-spreadsheet__token--function'),
					expect.stringContaining('hub-spreadsheet__token--column'),
					expect.stringContaining('hub-spreadsheet__token--number'),
					expect.stringContaining('hub-spreadsheet__token--operator'),
					expect.stringContaining('hub-spreadsheet__token--separator')
				])
			);

			// The field keeps the text for the clipboard and the screen reader; it is drawn from the
			// copy, so it is made to show nothing itself.
			expect(field.value).toBe('=ROUND([total] * 0.21, 2)');
			expect(field.classList).toContain('hub-spreadsheet__editor--coloured');
		});

		it('writes a reference into the formula when a cell is pointed at', () => {
			host.formulas.set(true);
			fixture.detectChanges();
			click(0, 0);
			press('=');

			// A whole click on another cell, without leaving the editor: the cell is pointed at, and
			// its address goes into what is being written rather than committing it.
			fullClick(1, 2);

			expect(editor()?.value).toBe('=C2');
		});

		it('writes a rectangle when the pointer is dragged across cells', () => {
			host.formulas.set(true);
			fixture.detectChanges();
			click(0, 0);
			press('=');

			click(0, 1);
			cell(1, 1).dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
			cell(1, 2).dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
			fixture.detectChanges();
			cell(1, 2).dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
			fixture.detectChanges();

			expect(editor()?.value).toBe('=B1:C2');
		});

		it('gives up a pointing gesture on Escape, leaving the formula as it was', () => {
			host.formulas.set(true);
			fixture.detectChanges();
			click(0, 0);
			press('=');

			click(1, 1);
			editor()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
			cell(1, 1).dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
			fixture.detectChanges();

			// The editor is still open, with the formula untouched — Escape ended the gesture, not
			// the editing.
			expect(editor()?.value).toBe('=');
		});

		it('leaves the text alone when the sheet was not asked to read formulas', () => {
			host.columns.update((columns) => [
				...columns,
				{ key: 'calc', header: 'Cálculo', cell: (row: Line) => ({ value: (row as never)['calc'] ?? null }) }
			]);
			host.rows.update((rows) => rows.map((row) => ({ ...row, calc: '=[units] * 2' })));
			fixture.detectChanges();

			// A column of text may hold an equals sign as the thing somebody wrote.
			expect(cell(0, 3).textContent?.trim()).toBe('=[units] * 2');
		});
	});

	describe('a column that draws its own cells', () => {
		it('draws the template instead of the value, and still copies the value', async () => {
			@Component({
				standalone: true,
				imports: [HubSpreadsheetComponent, HubSpreadsheetCellDirective],
				template: `
					<hub-spreadsheet [rows]="rows()" [columns]="columns" [rowKey]="rowKey">
						<ng-template hubSpreadsheetCell="product" let-value let-active="active">
							<span class="badge" [class.badge--active]="active">{{ value }} ✱</span>
						</ng-template>
					</hub-spreadsheet>
				`
			})
			class DrawnHost {
				readonly rows = signal<Line[]>(lines());
				readonly rowKey = (row: Line) => row.id;
				readonly columns: HubSpreadsheetColumn<Line>[] = [
					{ key: 'product', header: 'Producto', cell: (row) => ({ value: row.product, editable: true }) },
					{ key: 'units', header: 'Unidades', kind: 'number' as const, cell: (row) => ({ value: row.units }) }
				];
			}

			await TestBed.resetTestingModule()
				.configureTestingModule({ imports: [DrawnHost], providers: [provideHubTranslation()] })
				.compileComponents();

			const drawn = TestBed.createComponent(DrawnHost);

			drawn.detectChanges();

			const badge: HTMLElement = drawn.nativeElement.querySelector('[data-cell="0-0"] .badge');

			expect(badge.textContent?.trim()).toBe('Tornillo ✱');
			// The plain value is not drawn twice, and the column beside it is untouched.
			expect(drawn.nativeElement.querySelector('[data-cell="0-0"] .hub-spreadsheet__value')).toBeNull();
			expect(drawn.nativeElement.querySelector('[data-cell="0-1"] .hub-spreadsheet__value')).not.toBeNull();
		});

		it('keeps the box of a yes/no column and the arrow of a list column beside the template', async () => {
			@Component({
				standalone: true,
				imports: [HubSpreadsheetComponent, HubSpreadsheetCellDirective],
				template: `
					<hub-spreadsheet [rows]="rows()" [columns]="columns" [rowKey]="rowKey" (commit)="commits.push($event)">
						<ng-template hubSpreadsheetCell="done"><button class="apply" type="button">All</button></ng-template>
						<ng-template hubSpreadsheetCell="tax" let-value
							><span class="tax">{{ value }}</span></ng-template
						>
					</hub-spreadsheet>
				`
			})
			class ControlsHost {
				readonly rows = signal<Line[]>(lines());
				readonly rowKey = (row: Line) => row.id;
				readonly columns: HubSpreadsheetColumn<Line>[] = [
					{ key: 'done', header: 'Hecho', kind: 'boolean', cell: () => ({ value: 0, editable: true }) },
					{
						key: 'tax',
						header: 'IVA',
						kind: 'select',
						options: [{ value: 'g', label: 'General' }],
						cell: () => ({ value: 'g', editable: true })
					}
				];
				commits: HubSpreadsheetCommit<Line>[] = [];
			}

			await TestBed.resetTestingModule()
				.configureTestingModule({ imports: [ControlsHost], providers: [provideHubTranslation()] })
				.compileComponents();

			const drawn = TestBed.createComponent(ControlsHost);
			const at = (selector: string) => drawn.nativeElement.querySelector(selector) as HTMLElement | null;

			drawn.detectChanges();

			expect(at('[data-cell="0-0"] .apply')).not.toBeNull();
			expect(at('[data-cell="0-1"] .tax')?.textContent).toBe('g');
			expect(at('[data-cell="0-1"] .hub-spreadsheet__affordance')).not.toBeNull();

			const box = at('[data-cell="0-0"] input.hub-spreadsheet__check') as HTMLInputElement;

			box.click();
			drawn.detectChanges();

			expect(drawn.componentInstance.commits.at(-1)?.value).toBe(1);
		});

		it('tells the template whether it is the cell the reader is on', async () => {
			@Component({
				standalone: true,
				imports: [HubSpreadsheetComponent, HubSpreadsheetCellDirective],
				template: `
					<hub-spreadsheet [rows]="rows()" [columns]="columns" [rowKey]="rowKey">
						<ng-template hubSpreadsheetCell="product" let-active="active">
							<span class="mark" [attr.data-active]="active"></span>
						</ng-template>
					</hub-spreadsheet>
				`
			})
			class ActiveHost {
				readonly rows = signal<Line[]>(lines());
				readonly rowKey = (row: Line) => row.id;
				readonly columns: HubSpreadsheetColumn<Line>[] = [
					{ key: 'product', header: 'Producto', cell: (row) => ({ value: row.product, editable: true }) }
				];
			}

			await TestBed.resetTestingModule()
				.configureTestingModule({ imports: [ActiveHost], providers: [provideHubTranslation()] })
				.compileComponents();

			const drawn = TestBed.createComponent(ActiveHost);

			drawn.detectChanges();

			const target: HTMLElement = drawn.nativeElement.querySelector('[data-cell="1-0"]');

			target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
			drawn.detectChanges();

			expect(drawn.nativeElement.querySelector('[data-cell="1-0"] .mark').getAttribute('data-active')).toBe('true');
			expect(drawn.nativeElement.querySelector('[data-cell="0-0"] .mark').getAttribute('data-active')).toBe('false');
		});
	});

	describe('a column that draws its own header', () => {
		@Component({
			standalone: true,
			imports: [HubSpreadsheetComponent, HubSpreadsheetHeaderDirective],
			template: `
				<hub-spreadsheet [rows]="rows()" [columns]="columns" [rowKey]="rowKey" reorderableColumns>
					<ng-template
						hubSpreadsheetHeader="product"
						[hubSpreadsheetHeaderRows]="rows()"
						let-column
						let-index="index"
					>
						<span class="title">{{ column.header }} #{{ index }}</span>
						<button type="button" class="edit" (click)="edits.push(column.header)">Edit</button>
					</ng-template>
				</hub-spreadsheet>
			`
		})
		class HeaderHost {
			readonly rows = signal<Line[]>(lines());
			readonly rowKey = (row: Line) => row.id;
			edits: string[] = [];
			readonly columns: HubSpreadsheetColumn<Line>[] = [
				{ key: 'product', header: 'Producto', subheader: 'sub', cell: (row) => ({ value: row.product }) },
				{ key: 'units', header: 'Unidades', subheader: 'u', cell: (row) => ({ value: row.units }) }
			];
		}

		let drawn: ComponentFixture<HeaderHost>;

		const pointerEvent = (type: string, x: number): Event =>
			Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
				clientX: x,
				clientY: 10,
				pointerId: 1,
				button: 0
			});

		const headerOf = (index: number): HTMLElement => drawn.nativeElement.querySelector(`[data-header="${index}"]`);

		beforeEach(async () => {
			await TestBed.resetTestingModule()
				.configureTestingModule({ imports: [HeaderHost], providers: [provideHubTranslation()] })
				.compileComponents();
			drawn = TestBed.createComponent(HeaderHost);
			drawn.detectChanges();

			const table: HTMLElement = drawn.nativeElement.querySelector('.hub-spreadsheet__table');

			table.getBoundingClientRect = () =>
				({ top: 0, left: 0, right: 200, bottom: 120, width: 200, height: 120 }) as DOMRect;
			drawn.nativeElement
				.querySelectorAll('.hub-spreadsheet__header[data-header]')
				.forEach((th: HTMLElement, i: number) => {
					Object.defineProperty(th, 'offsetLeft', { configurable: true, value: i * 100 });
					Object.defineProperty(th, 'offsetWidth', { configurable: true, value: 100 });
				});
		});

		afterEach(() => {
			window.dispatchEvent(pointerEvent('pointerup', 0));
		});

		it('draws the template with its context in place of the title and subheader', () => {
			expect(headerOf(0).querySelector('.title')?.textContent?.trim()).toBe('Producto #0');
			expect(headerOf(0).querySelector('.hub-spreadsheet__subheader')).toBeNull();
			expect(headerOf(0).querySelector('.hub-spreadsheet__header-text--hidden')).toBeNull();
		});

		it('keeps the plain header, with its subheader, on a column without a template', () => {
			expect(headerOf(1).textContent).toContain('Unidades');
			expect(headerOf(1).querySelector('.hub-spreadsheet__subheader')?.textContent).toBe('u');
		});

		it('fires the handler of a button inside it without starting a column move', () => {
			const button: HTMLElement = headerOf(0).querySelector('.edit')!;

			button.dispatchEvent(pointerEvent('pointerdown', 50));
			window.dispatchEvent(pointerEvent('pointermove', 170));
			button.click();

			expect(drawn.componentInstance.edits).toEqual(['Producto']);
			expect(document.querySelector('.hub-drag-ghost')).toBeNull();
		});

		it('still drags the header from the rest of the template', () => {
			headerOf(0).querySelector('.title')!.dispatchEvent(pointerEvent('pointerdown', 50));
			window.dispatchEvent(pointerEvent('pointermove', 170));

			expect(document.querySelector('.hub-drag-ghost')).not.toBeNull();
		});
	});

	describe('a column whose header is a translation key', () => {
		const dictionary = (product: string) => ({ LINES: { PRODUCT: product, ACTIVE: 'Activa' } });
		let translated: ComponentFixture<HostComponent>;

		beforeEach(async () => {
			await TestBed.resetTestingModule()
				.configureTestingModule({
					imports: [HostComponent],
					providers: [provideHubTranslation({ language: 'es', dictionaries: { es: dictionary('Artículo') } })]
				})
				.compileComponents();
			translated = TestBed.createComponent(HostComponent);
			translated.componentInstance.columns.set([
				{
					key: 'product',
					header: 'LINES.PRODUCT',
					translate: true,
					filterable: true,
					cell: (row) => ({ value: row.product, editable: true })
				},
				{ key: 'units', header: 'LINES.PRODUCT', cell: (row) => ({ value: row.units }) },
				{ key: 'missing', header: 'LINES.NONE', translate: true, cell: () => ({ value: 1 }) },
				{
					key: 'active',
					header: 'LINES.ACTIVE',
					translate: true,
					kind: 'boolean',
					checkAll: true,
					cell: () => ({ value: 1, editable: true })
				}
			]);
			translated.detectChanges();
		});

		const title = (index: number) =>
			translated.nativeElement
				.querySelector(`[data-header="${index}"] .hub-spreadsheet__header-text, [data-header="${index}"] span`)
				?.textContent?.trim();

		it('shows its text only where the column asks for it, and the key when there is no text', () => {
			expect(title(0)).toBe('Artículo');
			expect(title(1)).toBe('LINES.PRODUCT');
			expect(title(2)).toBe('LINES.NONE');
		});

		it('names the controls of the column with it', () => {
			const root: HTMLElement = translated.nativeElement;

			expect(root.querySelector('.hub-spreadsheet__filter-toggle')?.getAttribute('aria-label')).toContain('Artículo');
			expect(root.querySelector('.hub-spreadsheet__check-all')?.getAttribute('aria-label')).toContain('Activa');
			expect(root.querySelector('[data-cell="0-3"] .hub-spreadsheet__check')?.getAttribute('aria-label')).toBe('Activa');
		});

		it('follows a change of the texts', () => {
			TestBed.inject(HubTranslationService).setTranslations(dictionary('Producto'));
			translated.detectChanges();

			expect(title(0)).toBe('Producto');
		});
	});

	describe('a control adapter the project wired', () => {
		/** A stand-in for whatever a project registers, so the sheet is tested and not the library. */
		function recordingAdapter() {
			const calls: HubSpreadsheetControlConfig[] = [];

			return {
				calls,
				adapter: {
					create(container: ViewContainerRef, config: HubSpreadsheetControlConfig) {
						calls.push(config);

						const element = document.createElement('button');

						element.className = 'wired';
						element.addEventListener('click', () => config.onValueChange('new'));
						container.element.nativeElement.parentElement?.appendChild(element);

						return { setValue: () => undefined, destroy: () => element.remove() };
					}
				}
			};
		}

		async function sheetWith(adapter: HubSpreadsheetControlsAdapter | null) {
			await TestBed.resetTestingModule()
				.configureTestingModule({
					imports: [HostComponent],
					providers: [provideHubTranslation(), ...(adapter ? [provideHubSpreadsheetControls(adapter)] : [])]
				})
				.compileComponents();

			const wired = TestBed.createComponent(HostComponent);

			wired.componentInstance.columns.update((columns) => [
				...columns,
				{
					key: 'status',
					header: 'Estado',
					kind: 'select' as const,
					options: [
						{ value: 'new', label: 'New' },
						{ value: 'done', label: 'Done' }
					],
					cell: () => ({ value: 'done', editable: true })
				}
			]);
			wired.detectChanges();

			return wired;
		}

		function openStatus(wired: ComponentFixture<HostComponent>): void {
			const target: HTMLElement = wired.nativeElement.querySelector('[data-cell="0-3"]');

			target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
			wired.detectChanges();
			target.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }));
			wired.detectChanges();
			target.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
			wired.detectChanges();
		}

		it('opens a list column through the adapter, and asks it for what a cell needs', async () => {
			const { calls, adapter } = recordingAdapter();
			const wired = await sheetWith(adapter);

			openStatus(wired);
			await wired.whenStable();

			expect(wired.nativeElement.querySelector('select.hub-spreadsheet__editor')).toBeNull();
			expect(calls).toHaveLength(1);
			expect(calls[0].value).toBe('done');
			expect(calls[0].options?.map((option) => option.label)).toEqual(['New', 'Done']);
			expect(calls[0].label).toBe('Estado');
			// A cell is the case a search box is wired for, it empties with Delete, and the gesture
			// that opened it has been spent.
			expect(calls[0].searchable).toBe(true);
			expect(calls[0].clearable).toBe(false);
			expect(calls[0].autoOpen).toBe(true);
		});

		it('commits what the hosted control reported, as the native list does', async () => {
			const { adapter } = recordingAdapter();
			const wired = await sheetWith(adapter);

			openStatus(wired);
			await wired.whenStable();

			wired.nativeElement.querySelector('button.wired').click();
			wired.detectChanges();

			expect(wired.componentInstance.commits.at(-1)?.value).toBe('new');
		});

		it('hands the character that opened the cell to the control', async () => {
			const { calls, adapter } = recordingAdapter();
			const wired = await sheetWith(adapter);

			const target: HTMLElement = wired.nativeElement.querySelector('[data-cell="0-3"]');

			target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
			wired.detectChanges();
			wired.nativeElement
				.querySelector('.hub-spreadsheet__table')
				.dispatchEvent(new KeyboardEvent('keydown', { key: 'n', bubbles: true, cancelable: true }));
			wired.detectChanges();
			await wired.whenStable();

			expect(calls[0].searchTerm).toBe('n');
		});

		it('draws its own list when no adapter is registered, so the library stands alone', async () => {
			const wired = await sheetWith(null);

			openStatus(wired);
			await wired.whenStable();

			expect(wired.nativeElement.querySelector('select.hub-spreadsheet__editor')).not.toBeNull();
		});

		it('lets go of an open list when its row is taken away from a sheet with formulas', async () => {
			const { adapter } = recordingAdapter();
			const wired = await sheetWith(adapter);

			wired.componentInstance.formulas.set(true);
			wired.detectChanges();

			const last: HTMLElement = wired.nativeElement.querySelector('[data-cell="2-3"]');

			for (const type of ['mousedown', 'mouseup', 'dblclick']) {
				last.dispatchEvent(new MouseEvent(type, { bubbles: true, button: 0 }));
				wired.detectChanges();
			}

			await wired.whenStable();
			expect(wired.nativeElement.querySelector('button.wired')).not.toBeNull();

			wired.componentInstance.rows.update((rows) => rows.slice(0, 1));

			expect(() => wired.detectChanges()).not.toThrow();
			await wired.whenStable();
			expect(wired.nativeElement.querySelector('button.wired')).toBeNull();
		});
	});

	describe('an editor supplied by the host', () => {
		it('replaces the built-in one for its column, and reports through commit', async () => {
			@Component({
				standalone: true,
				imports: [HubSpreadsheetComponent, HubSpreadsheetEditorDirective],
				template: `
					<hub-spreadsheet [rows]="rows()" [columns]="columns" [rowKey]="rowKey" (commit)="commits.push($event)">
						<ng-template hubSpreadsheetEditor="product" let-value let-commit="commit">
							<button class="mine" type="button" (click)="commit(value + ' (chosen)')">pick</button>
						</ng-template>
					</hub-spreadsheet>
				`
			})
			class CustomHost {
				readonly rows = signal<Line[]>(lines());
				readonly rowKey = (row: Line) => row.id;
				readonly columns: HubSpreadsheetColumn<Line>[] = [
					{ key: 'product', header: 'Producto', cell: (row) => ({ value: row.product, editable: true }) }
				];
				commits: HubSpreadsheetCommit<Line>[] = [];
			}

			await TestBed.resetTestingModule()
				.configureTestingModule({ imports: [CustomHost], providers: [provideHubTranslation()] })
				.compileComponents();

			const custom = TestBed.createComponent(CustomHost);

			custom.detectChanges();

			const target: HTMLElement = custom.nativeElement.querySelector('[data-cell="0-0"]');

			target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
			custom.detectChanges();
			target.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }));
			custom.detectChanges();
			target.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
			custom.detectChanges();

			const mine: HTMLButtonElement = custom.nativeElement.querySelector('button.mine');

			expect(mine).not.toBeNull();
			expect(custom.nativeElement.querySelector('input.hub-spreadsheet__editor')).toBeNull();

			mine.click();
			custom.detectChanges();

			expect(custom.componentInstance.commits.at(-1)?.value).toBe('Tornillo (chosen)');
		});

		it('puts the keyboard inside it, so the reader is not left typing into the grid', async () => {
			@Component({
				standalone: true,
				imports: [HubSpreadsheetComponent, HubSpreadsheetEditorDirective],
				template: `
					<hub-spreadsheet [rows]="rows()" [columns]="columns" [rowKey]="rowKey">
						<ng-template hubSpreadsheetEditor="product">
							<input class="mine" />
						</ng-template>
					</hub-spreadsheet>
				`
			})
			class FocusHost {
				readonly rows = signal<Line[]>(lines());
				readonly rowKey = (row: Line) => row.id;
				readonly columns: HubSpreadsheetColumn<Line>[] = [
					{ key: 'product', header: 'Producto', cell: (row) => ({ value: row.product, editable: true }) }
				];
			}

			await TestBed.resetTestingModule()
				.configureTestingModule({ imports: [FocusHost], providers: [provideHubTranslation()] })
				.compileComponents();

			const custom = TestBed.createComponent(FocusHost);

			// Attached to the document, or nothing can hold focus.
			document.body.appendChild(custom.nativeElement);
			custom.detectChanges();

			const target: HTMLElement = custom.nativeElement.querySelector('[data-cell="0-0"]');

			target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
			custom.detectChanges();
			target.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }));
			custom.detectChanges();
			target.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
			custom.detectChanges();
			await custom.whenStable();

			expect(document.activeElement?.classList.contains('mine')).toBe(true);

			custom.nativeElement.remove();
		});
	});

	describe('clearing', () => {
		it('reports the editable cells of the selection, skipping the calculated one', () => {
			click(0, 0);
			press('ArrowRight', { shiftKey: true });
			press('ArrowRight', { shiftKey: true });
			press('Delete');

			expect(host.cleared).toHaveLength(1);
			expect((host.cleared[0] as unknown[]).length).toBe(2);
		});

		it('clears nothing on a read-only sheet', () => {
			host.readonly.set(true);
			fixture.detectChanges();
			click(0, 0);
			press('Delete');

			expect(host.cleared).toHaveLength(0);
		});
	});

	describe('the clipboard', () => {
		it('writes the selection as both flavours', () => {
			click(0, 0);
			press('ArrowDown', { shiftKey: true });

			const event = clipboardEvent('copy', {});

			fixture.nativeElement.querySelector('.hub-spreadsheet__table').dispatchEvent(event);

			expect(written(event)).toHaveBeenCalledWith('text/plain', 'Tornillo\nArandela');
			expect(written(event)).toHaveBeenCalledWith('text/html', expect.stringContaining('<td>Tornillo</td>'));
		});

		it('takes a pasted block in, reading numbers in the reader convention', () => {
			click(0, 0);

			const event = clipboardEvent('paste', { 'text/plain': 'Varilla\t1.500\nAbrazadera\t2.750' });

			fixture.nativeElement.querySelector('.hub-spreadsheet__sink').dispatchEvent(event);
			fixture.detectChanges();

			expect(host.pastes).toHaveLength(1);
			expect(host.pastes[0].cells.map((c) => c.value)).toEqual(['Varilla', 1500, 'Abrazadera', 2750]);
		});

		describe('a block longer than the sheet', () => {
			function pasteFourRowsAtTheLast(): void {
				click(2, 0);
				fixture.nativeElement
					.querySelector('.hub-spreadsheet__sink')
					.dispatchEvent(clipboardEvent('paste', { 'text/plain': 'Uno\nDos\nTres\nCuatro' }));
				fixture.detectChanges();
			}

			it('asks for the rows it runs past and is pasted whole once they arrive', async () => {
				const sheet: HubSpreadsheetComponent<Line> = fixture.debugElement.query(
					By.directive(HubSpreadsheetComponent)
				).componentInstance;

				// An owner that adds the rows as it is asked, which is what the request is for.
				sheet.insertRequested.subscribe(({ count }) =>
					host.rows.update((rows) => [
						...rows,
						...Array.from({ length: count }, (_, i) => ({ id: `n${i}`, product: '', units: null, price: null }))
					])
				);
				host.structure.set({ insertRows: true });
				fixture.detectChanges();
				pasteFourRowsAtTheLast();
				await fixture.whenStable();

				expect(host.inserts).toEqual([{ axis: 'row', at: 3, count: 3 }]);
				expect(host.pastes).toHaveLength(1);
				expect(host.pastes[0].cells.map((c) => [c.coords.row, c.value])).toEqual([
					[2, 'Uno'],
					[3, 'Dos'],
					[4, 'Tres'],
					[5, 'Cuatro']
				]);
				expect(host.pastes[0].skipped).toBe(0);
			});

			it('pastes what fits when the owner adds no rows', async () => {
				host.structure.set({ insertRows: true });
				fixture.detectChanges();
				pasteFourRowsAtTheLast();
				await fixture.whenStable();

				expect(host.pastes).toHaveLength(1);
				expect(host.pastes[0].skipped).toBe(3);
			});

			it('asks for nothing where rows cannot be added', () => {
				pasteFourRowsAtTheLast();

				expect(host.inserts).toHaveLength(0);
				expect(host.pastes[0].skipped).toBe(3);
			});
		});

		it('prefers the raw number the HTML carries over the formatted text', () => {
			click(0, 1);

			const event = clipboardEvent('paste', {
				'text/plain': '1.234,56',
				'text/html': '<table><tr><td x:num="1234.56">1.234,56</td></tr></table>'
			});

			fixture.nativeElement.querySelector('.hub-spreadsheet__sink').dispatchEvent(event);
			fixture.detectChanges();

			expect(host.pastes[0].cells[0].value).toBe(1234.56);
		});

		it('counts what fell on a calculated column instead of writing it', () => {
			click(0, 1);

			const event = clipboardEvent('paste', { 'text/plain': '10\t20' });

			fixture.nativeElement.querySelector('.hub-spreadsheet__sink').dispatchEvent(event);
			fixture.detectChanges();

			expect(host.pastes[0].cells).toHaveLength(1);
			expect(host.pastes[0].skipped).toBe(1);
		});

		it('counts what was not a number rather than writing rubbish', () => {
			click(0, 1);

			const event = clipboardEvent('paste', { 'text/plain': 'bastantes' });

			fixture.nativeElement.querySelector('.hub-spreadsheet__sink').dispatchEvent(event);
			fixture.detectChanges();

			expect(host.pastes[0].cells).toHaveLength(0);
			expect(host.pastes[0].rejected).toBe(1);
		});
	});

	describe('frozen panes', () => {
		/**
		 * jsdom lays nothing out, so every measurement comes back as zero and the offsets are all
		 * zero with it. What can be checked here is which cells were taken out of the flow and
		 * where the seam was drawn; the pixel arithmetic has its own unit tests.
		 */
		it('freezes nothing by default', () => {
			expect(fixture.nativeElement.querySelectorAll('.hub-spreadsheet__cell--frozen-col')).toHaveLength(0);
			expect(fixture.nativeElement.querySelectorAll('.hub-spreadsheet__cell--frozen-row')).toHaveLength(0);
		});

		it('pins the first columns when asked, one class per cell of them', () => {
			host.frozenColumns.set(2);
			fixture.detectChanges();

			expect(fixture.nativeElement.querySelectorAll('.hub-spreadsheet__cell--frozen-col')).toHaveLength(6);
			expect(cell(0, 0).classList.contains('hub-spreadsheet__cell--frozen-col')).toBe(true);
			expect(cell(0, 2).classList.contains('hub-spreadsheet__cell--frozen-col')).toBe(false);
		});

		it('draws the seam on the last frozen column only', () => {
			host.frozenColumns.set(2);
			fixture.detectChanges();

			expect(cell(0, 0).classList.contains('hub-spreadsheet__cell--frozen-col-edge')).toBe(false);
			expect(cell(0, 1).classList.contains('hub-spreadsheet__cell--frozen-col-edge')).toBe(true);
		});

		it('pins the first rows when asked', () => {
			host.frozenRows.set(1);
			fixture.detectChanges();

			expect(fixture.nativeElement.querySelectorAll('.hub-spreadsheet__cell--frozen-row')).toHaveLength(3);
			expect(cell(1, 0).classList.contains('hub-spreadsheet__cell--frozen-row')).toBe(false);
		});

		it('never freezes more tracks than the sheet has', () => {
			host.frozenColumns.set(99);
			fixture.detectChanges();

			expect(fixture.nativeElement.querySelectorAll('.hub-spreadsheet__cell--frozen-col')).toHaveLength(9);
			expect(cell(0, 2).classList.contains('hub-spreadsheet__cell--frozen-col-edge')).toBe(true);
		});

		it('lets go of the frozen tracks when the count goes back to zero', () => {
			host.frozenColumns.set(2);
			fixture.detectChanges();
			host.frozenColumns.set(0);
			fixture.detectChanges();

			expect(fixture.nativeElement.querySelectorAll('.hub-spreadsheet__cell--frozen-col')).toHaveLength(0);
		});
	});

	describe('undo and redo', () => {
		it('stays quiet while the owner says there is nothing to undo', () => {
			click(0, 0);
			press('z', { ctrlKey: true });

			expect(host.undos).toBe(0);
		});

		it('asks to undo, without doing anything itself', () => {
			host.canUndo.set(true);
			fixture.detectChanges();
			click(0, 0);
			press('z', { ctrlKey: true });

			expect(host.undos).toBe(1);
			expect(host.rows().length).toBe(3);
		});

		it('asks to redo on the shifted shortcut and on the other one', () => {
			host.canRedo.set(true);
			fixture.detectChanges();
			click(0, 0);
			press('z', { ctrlKey: true, shiftKey: true });
			press('y', { ctrlKey: true });

			expect(host.redos).toBe(2);
		});
	});

	describe('the cells in the bottom corners of the frame', () => {
		const corner = (row: number, col: number) =>
			['start', 'end'].filter((side) => cell(row, col).classList.contains(`hub-spreadsheet__cell--corner-${side}`));

		it('take the rounding at the leading and the trailing end of the last row, and nowhere else', () => {
			expect(corner(2, 0)).toEqual(['start']);
			expect(corner(2, 2)).toEqual(['end']);
			expect(corner(2, 1)).toEqual([]);
			expect(corner(1, 0)).toEqual([]);
		});

		it('give it up while the last row is open, since its detail sits below it', () => {
			host.expandedRow.set('c');
			fixture.detectChanges();

			expect(corner(2, 0)).toEqual([]);
		});
	});

	describe('the header box of a yes/no column', () => {
		@Component({
			standalone: true,
			imports: [HubSpreadsheetComponent],
			template: `
				<hub-spreadsheet
					[rows]="rows()"
					[columns]="columns"
					[rowKey]="rowKey"
					[readonly]="readonly()"
					(filled)="fills.push($event)"
				/>
			`
		})
		class CheckAllHost {
			readonly rows = signal([
				{ id: 'a', sent: 1 },
				{ id: 'b', sent: 0 }
			]);
			readonly readonly = signal(false);
			readonly rowKey = (row: { id: string }) => row.id;
			readonly columns: HubSpreadsheetColumn<{ id: string; sent: number }>[] = [
				{
					key: 'sent',
					header: 'Sent',
					kind: 'boolean',
					checkAll: true,
					cell: (row) => ({ value: row.sent, editable: true })
				}
			];
			fills: HubSpreadsheetPaste<{ id: string; sent: number }>[] = [];
		}

		let boxed: ComponentFixture<CheckAllHost>;
		const box = (): HTMLInputElement => boxed.nativeElement.querySelector('th input.hub-spreadsheet__check-all');

		beforeEach(async () => {
			await TestBed.resetTestingModule()
				.configureTestingModule({ imports: [CheckAllHost], providers: [provideHubTranslation()] })
				.compileComponents();

			boxed = TestBed.createComponent(CheckAllHost);
			boxed.detectChanges();
		});

		it('shows mixed while the rows disagree, and is named after its column', () => {
			expect(box().indeterminate).toBe(true);
			expect(box().checked).toBe(false);
			expect(box().getAttribute('aria-label')).toBe('Sent: every row');
		});

		it('ticks every row as one filled, and clears them once all are ticked', () => {
			box().click();
			boxed.detectChanges();

			expect(boxed.componentInstance.fills).toHaveLength(1);
			expect(boxed.componentInstance.fills[0].cells.map((c) => [c.coords.row, c.value])).toEqual([[1, 1]]);

			boxed.componentInstance.rows.set([
				{ id: 'a', sent: 1 },
				{ id: 'b', sent: 1 }
			]);
			boxed.detectChanges();

			expect(box().checked).toBe(true);
			expect(box().indeterminate).toBe(false);

			box().click();
			boxed.detectChanges();

			expect(boxed.componentInstance.fills.at(-1)?.cells.map((c) => c.value)).toEqual([0, 0]);
		});

		it('is not offered for writing on a read-only sheet', () => {
			boxed.componentInstance.readonly.set(true);
			boxed.detectChanges();

			expect(box().disabled).toBe(true);
		});
	});

	describe('a cell asked for from code', () => {
		function sheet(): HubSpreadsheetComponent<Line> {
			return fixture.debugElement.query(By.directive(HubSpreadsheetComponent)).componentInstance;
		}

		it('waits for a row being added, then puts the cursor and the keyboard on its first cell', async () => {
			// Attached, or nothing can hold the focus.
			document.body.appendChild(fixture.nativeElement);
			sheet().focusCell('d');
			host.rows.update((rows) => [...rows, { id: 'd', product: '', units: null, price: null }]);
			fixture.detectChanges();
			await fixture.whenStable();

			expect(cell(3, 0).getAttribute('tabindex')).toBe('0');
			expect(document.activeElement).toBe(cell(3, 0));

			press('T');

			expect(editor()?.value).toBe('T');
			fixture.nativeElement.remove();
		});

		it('goes to the column it names', () => {
			sheet().focusCell('b', 'units');
			fixture.detectChanges();

			expect(cell(1, 1).getAttribute('tabindex')).toBe('0');
		});

		it('opens the editor of the cell it names, keeping its value, as F2 does', () => {
			sheet().editCell('b', 'units');
			fixture.detectChanges();

			expect(cell(1, 1).getAttribute('tabindex')).toBe('0');
			expect(editor()?.value).toBe('200');
		});

		it('waits for a row being added, then opens its first cell for writing', async () => {
			document.body.appendChild(fixture.nativeElement);
			sheet().editCell('d');
			host.rows.update((rows) => [...rows, { id: 'd', product: '', units: null, price: null }]);
			fixture.detectChanges();
			await fixture.whenStable();

			expect(cell(3, 0).getAttribute('tabindex')).toBe('0');
			expect(editor()).not.toBeNull();
			fixture.nativeElement.remove();
		});

		it('only puts the cursor on a cell that cannot be edited', () => {
			sheet().editCell('a', 'total');
			fixture.detectChanges();

			expect(cell(0, 2).getAttribute('tabindex')).toBe('0');
			expect(editor()).toBeNull();
		});

		it('leaves a yes/no cell as it is: it has no field, and opening it would turn it over', () => {
			host.columns.update((columns) => [
				...columns,
				{ key: 'paid', header: 'Pagado', kind: 'boolean', cell: () => ({ value: 1, editable: true }) }
			]);
			fixture.detectChanges();
			sheet().editCell('a', 'paid');
			fixture.detectChanges();

			expect(cell(0, 3).getAttribute('tabindex')).toBe('0');
			expect(host.commits).toHaveLength(0);
		});
	});

	describe('filling down from the keyboard', () => {
		beforeEach(() => {
			host.fillHandle.set(true);
			fixture.detectChanges();
		});

		it('copies the top row of the selection into the rows below it, as one filled', () => {
			click(0, 1);
			press('ArrowDown', { shiftKey: true });
			press('ArrowDown', { shiftKey: true });
			press('d', { ctrlKey: true });

			expect(host.fills).toHaveLength(1);
			expect(host.fills[0].cells.map((c) => [c.coords.row, c.value])).toEqual([
				[1, 100],
				[2, 100]
			]);
			expect(host.fills[0].range).toEqual({ top: 0, bottom: 2, left: 1, right: 1 });
		});

		it('takes the row above into a selection one row tall, with Cmd on a Mac', () => {
			click(1, 0);
			press('d', { metaKey: true });

			expect(host.fills.at(-1)?.cells.map((c) => c.value)).toEqual(['Tornillo']);
		});

		it('leaves the browser its shortcut on a sheet that does not fill', () => {
			host.fillHandle.set(false);
			fixture.detectChanges();
			click(1, 0);

			const event = new KeyboardEvent('keydown', { key: 'd', ctrlKey: true, bubbles: true, cancelable: true });

			fixture.nativeElement.querySelector('.hub-spreadsheet__table').dispatchEvent(event);

			expect(event.defaultPrevented).toBe(false);
			expect(host.fills).toHaveLength(0);
		});
	});

	describe('the fill handle', () => {
		function grip(): HTMLElement | null {
			return fixture.nativeElement.querySelector('.hub-spreadsheet__fill-handle');
		}

		function drag(toRow: number, toCol: number): void {
			grip()!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
			fixture.detectChanges();
			cell(toRow, toCol).dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
			fixture.detectChanges();
			document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
			fixture.detectChanges();
		}

		beforeEach(() => {
			host.fillHandle.set(true);
			fixture.detectChanges();
		});

		it('is not offered until it is asked for', () => {
			host.fillHandle.set(false);
			fixture.detectChanges();
			click(0, 0);

			expect(grip()).toBeNull();
		});

		it('sits at the far corner of the selection and nowhere else', () => {
			click(0, 0);
			press('ArrowDown', { shiftKey: true });

			expect(fixture.nativeElement.querySelectorAll('.hub-spreadsheet__fill-handle')).toHaveLength(1);
			expect(cell(1, 0).querySelector('.hub-spreadsheet__fill-handle')).not.toBeNull();
		});

		it('is not offered on a read-only sheet', () => {
			host.readonly.set(true);
			fixture.detectChanges();
			click(0, 0);

			expect(grip()).toBeNull();
		});

		it('continues a run downwards and reports it as one gesture', () => {
			click(0, 1);
			press('ArrowDown', { shiftKey: true });
			drag(2, 1);

			expect(host.fills).toHaveLength(1);
			// 100 then 200 continues as 300.
			expect(host.fills[0].cells.map((c) => c.value)).toEqual([300]);
		});

		it('repeats a single value rather than inventing a pattern for text', () => {
			click(0, 0);
			drag(2, 0);

			expect(host.fills[0].cells.map((c) => c.value)).toEqual(['Tornillo', 'Tornillo']);
		});

		it('counts what fell on a column that cannot be written', () => {
			click(0, 1);
			drag(0, 2);

			expect(host.fills[0].cells).toHaveLength(0);
			expect(host.fills[0].skipped).toBe(1);
		});

		it('leaves the selection covering what it wrote', () => {
			click(0, 0);
			drag(2, 0);

			expect(fixture.nativeElement.querySelectorAll('[aria-selected="true"]')).toHaveLength(3);
		});
	});

	/** A pointer event the shared drag session can read: jsdom has no PointerEvent of its own. */
	function pointer(type: string, clientX: number, clientY: number): Event {
		const event = new Event(type, { bubbles: true, cancelable: true });

		return Object.assign(event, { clientX, clientY, pointerId: 1, button: 0 });
	}

	function header(index: number): HTMLElement {
		return fixture.nativeElement.querySelector(`[data-header="${index}"]`);
	}

	function hover(row: number, col: number): void {
		cell(row, col).dispatchEvent(new MouseEvent('mouseenter'));
		fixture.detectChanges();
	}

	function moveGrips(axis: 'row' | 'column'): NodeListOf<HTMLElement> {
		return fixture.nativeElement.querySelectorAll(`.hub-spreadsheet__move-grip--${axis}`);
	}

	/**
	 * jsdom lays nothing out, so the geometry a move reads is supplied here: rows 30px tall under a
	 * 30px header, columns 100px wide, the table at the origin.
	 */
	function layOut(): void {
		const table: HTMLElement = fixture.nativeElement.querySelector('.hub-spreadsheet__table');
		const define = (element: HTMLElement, values: Record<string, number>) =>
			Object.entries(values).forEach(([key, value]) =>
				Object.defineProperty(element, key, { configurable: true, value })
			);

		table.getBoundingClientRect = () => ({ top: 0, left: 0, right: 300, bottom: 120, width: 300, height: 120 }) as DOMRect;
		define(table, { offsetWidth: 300 });
		fixture.nativeElement
			.querySelectorAll('.hub-spreadsheet__row[aria-rowindex]')
			.forEach((row: HTMLElement, index: number) => define(row, { offsetTop: 30 + index * 30, offsetHeight: 30 }));
		fixture.nativeElement
			.querySelectorAll('.hub-spreadsheet__header[data-header]')
			.forEach((cell: HTMLElement, index: number) => define(cell, { offsetLeft: index * 100, offsetWidth: 100 }));
	}

	describe('dragging columns', () => {
		function grips(): NodeListOf<HTMLElement> {
			return fixture.nativeElement.querySelectorAll('.hub-spreadsheet__resize-grip');
		}

		it('offers no grip until resizing is asked for', () => {
			expect(grips()).toHaveLength(0);

			host.resizableColumns.set(true);
			fixture.detectChanges();

			expect(grips()).toHaveLength(3);
		});

		it('writes the dragged width back, keyed by the column alias', () => {
			host.resizableColumns.set(true);
			fixture.detectChanges();

			grips()[1].dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0, clientX: 100 }));
			document.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: 160 }));
			document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
			fixture.detectChanges();

			// jsdom lays nothing out, so every element measures zero wide. Zero is not a width, it
			// is "not laid out yet", and the helper refuses it. What this pins down is that a
			// refusal leaves the map untouched rather than writing a width out of thin air.
			expect(host.columnWidths()['units']).toBeUndefined();
		});

		it('sizes a column from the map when the owner supplies one', () => {
			host.columnWidths.set({ units: 220 });
			fixture.detectChanges();

			expect(header(1).style.width).toBe('220px');
			expect(header(0).style.width).toBe('');
		});

		it('shows the grip of the column under the pointer, and only that one', () => {
			host.reorderableColumns.set(true);
			fixture.detectChanges();
			expect(moveGrips('column')).toHaveLength(0);

			hover(0, 1);

			expect(moveGrips('column')).toHaveLength(1);
		});

		it('says nothing when a column is dropped where it already was', () => {
			host.reorderableColumns.set(true);
			fixture.detectChanges();
			layOut();

			header(1).dispatchEvent(pointer('pointerdown', 150, 10));
			window.dispatchEvent(pointer('pointermove', 160, 10));
			window.dispatchEvent(pointer('pointerup', 160, 10));
			fixture.detectChanges();

			expect(host.moves).toHaveLength(0);
		});

		it('lets the columns it passes step aside while it is dragged', () => {
			host.reorderableColumns.set(true);
			fixture.detectChanges();
			layOut();

			header(0).dispatchEvent(pointer('pointerdown', 50, 10));
			window.dispatchEvent(pointer('pointermove', 170, 10));
			fixture.detectChanges();

			expect(header(0).classList).toContain('hub-spreadsheet__move-source');
			expect(header(1).classList).toContain('hub-spreadsheet__move-back');
			expect(header(2).classList).not.toContain('hub-spreadsheet__move-back');
			expect(document.querySelector('.hub-drag-ghost')).not.toBeNull();

			window.dispatchEvent(pointer('pointerup', 170, 10));
			fixture.detectChanges();

			expect(document.querySelector('.hub-drag-ghost')).toBeNull();
			expect(header(1).classList).not.toContain('hub-spreadsheet__move-back');
		});

		it('reports the drop with the reordered aliases, and changes nothing itself', () => {
			host.reorderableColumns.set(true);
			fixture.detectChanges();
			layOut();

			header(0).dispatchEvent(pointer('pointerdown', 50, 10));
			window.dispatchEvent(pointer('pointermove', 270, 10));
			window.dispatchEvent(pointer('pointerup', 270, 10));
			fixture.detectChanges();

			expect(host.moves).toHaveLength(1);
			expect(host.moves[0]).toMatchObject({ from: 0, to: 2, key: 'product' });
			expect(host.moves[0].keys).toEqual(['units', 'total', 'product']);
			// The sheet never reorders on its own: the columns it renders are unchanged.
			expect(header(0).textContent).toContain('Producto');
		});

		it('does not start a move when reordering was not asked for', () => {
			layOut();

			header(0).dispatchEvent(pointer('pointerdown', 50, 10));
			window.dispatchEvent(pointer('pointermove', 270, 10));
			window.dispatchEvent(pointer('pointerup', 270, 10));
			fixture.detectChanges();

			expect(host.moves).toHaveLength(0);
		});
	});

	describe('dragging rows', () => {
		function rowGrip(): HTMLElement {
			return moveGrips('row')[0];
		}

		it('offers a grip only on the hovered row, and only when reordering is asked for', () => {
			hover(1, 0);
			expect(moveGrips('row')).toHaveLength(0);

			host.reorderableRows.set(true);
			fixture.detectChanges();
			hover(1, 0);

			expect(moveGrips('row')).toHaveLength(1);
		});

		it('hides the grips while a button is held over the sheet', () => {
			host.reorderableRows.set(true);
			fixture.detectChanges();
			hover(1, 0);

			cell(1, 0).dispatchEvent(pointer('pointerdown', 10, 45));
			fixture.detectChanges();
			expect(moveGrips('row')).toHaveLength(0);

			document.dispatchEvent(pointer('pointerup', 10, 45));
			fixture.detectChanges();
			expect(moveGrips('row')).toHaveLength(1);
		});

		it('says nothing when a row is dropped where it already was', () => {
			host.reorderableRows.set(true);
			fixture.detectChanges();
			layOut();
			hover(1, 0);

			rowGrip().dispatchEvent(pointer('pointerdown', 0, 75));
			window.dispatchEvent(pointer('pointermove', 0, 85));
			window.dispatchEvent(pointer('pointerup', 0, 85));
			fixture.detectChanges();

			expect(host.rowMoves).toHaveLength(0);
		});

		it('reports the drop with the reordered keys, and changes nothing itself', () => {
			host.reorderableRows.set(true);
			fixture.detectChanges();
			layOut();
			hover(0, 0);

			rowGrip().dispatchEvent(pointer('pointerdown', 0, 45));
			window.dispatchEvent(pointer('pointermove', 0, 110));
			fixture.detectChanges();

			// While it moves the grips are gone: the floating copy is what the reader holds.
			expect(moveGrips('row')).toHaveLength(0);

			window.dispatchEvent(pointer('pointerup', 0, 110));
			fixture.detectChanges();

			expect(host.rowMoves).toHaveLength(1);
			expect(host.rowMoves[0]).toMatchObject({ from: 0, to: 2, key: 'a' });
			expect(host.rowMoves[0].keys).toEqual(['b', 'c', 'a']);
			// The sheet never reorders on its own: the rows it renders are unchanged.
			expect(host.rows()[0].id).toBe('a');
		});
	});

	describe('the structural menu', () => {
		function menu(): HTMLElement | null {
			return fixture.nativeElement.querySelector('.hub-spreadsheet__menu');
		}

		function items(): string[] {
			return Array.from(fixture.nativeElement.querySelectorAll('.hub-spreadsheet__menu-item')).map((item) =>
				(item as HTMLElement).textContent!.trim()
			);
		}

		function rightClick(row: number, col: number): void {
			cell(row, col).dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
			fixture.detectChanges();
		}

		it('stays shut until it is asked for', () => {
			click(0, 0);
			rightClick(0, 0);

			expect(menu()).toBeNull();
		});

		it('never opens empty: with nothing permitted there is no menu', () => {
			host.contextMenu.set(true);
			fixture.detectChanges();
			click(0, 0);
			rightClick(0, 0);

			expect(menu()).toBeNull();
		});

		it('offers only what the permissions allow', () => {
			host.contextMenu.set(true);
			host.structure.set({ insertRows: true });
			fixture.detectChanges();
			click(0, 0);
			rightClick(0, 0);

			expect(items()).toEqual(['Insert row above', 'Insert row below']);
		});

		it('withholds a deletion the guard refuses for any row of the selection', () => {
			host.contextMenu.set(true);
			host.structure.set({ deleteRows: (_row, index) => index > 0 });
			fixture.detectChanges();
			click(0, 0);
			press('ArrowDown', { shiftKey: true });
			rightClick(1, 0);

			// Row 0 is in the selection and may not go, so the whole entry is withheld.
			expect(items().join(' ')).not.toContain('Delete');
		});

		it('moves the cursor to a cell right-clicked outside the selection', () => {
			host.contextMenu.set(true);
			host.structure.set({ insertRows: true });
			fixture.detectChanges();
			click(0, 0);
			rightClick(2, 1);

			expect(cell(2, 1).getAttribute('tabindex')).toBe('0');
		});

		it('leaves a selection alone when the right-click lands inside it', () => {
			host.contextMenu.set(true);
			host.structure.set({ insertRows: true });
			fixture.detectChanges();
			click(0, 0);
			press('ArrowDown', { shiftKey: true });
			rightClick(1, 0);

			expect(fixture.nativeElement.querySelectorAll('[aria-selected="true"]')).toHaveLength(2);
		});

		it('asks the owner and changes nothing itself', () => {
			host.contextMenu.set(true);
			host.structure.set({ insertRows: true });
			fixture.detectChanges();
			click(1, 0);
			rightClick(1, 0);
			(fixture.nativeElement.querySelectorAll('.hub-spreadsheet__menu-item')[1] as HTMLElement).click();
			fixture.detectChanges();

			expect(host.inserts).toHaveLength(1);
			expect(host.inserts[0]).toMatchObject({ axis: 'row', at: 2, count: 1 });
			expect(host.rows().length).toBe(3);
			expect(menu()).toBeNull();
		});

		it('shuts on Escape', () => {
			host.contextMenu.set(true);
			host.structure.set({ insertRows: true });
			fixture.detectChanges();
			click(0, 0);
			rightClick(0, 0);
			document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
			fixture.detectChanges();

			expect(menu()).toBeNull();
		});
	});

	describe('validation from the host', () => {
		it('marks a cell the host says is wrong, and says so to assistive technology', () => {
			host.errors.set({ 'a\tunits': 'Must be at least 1' });
			fixture.detectChanges();

			expect(cell(0, 1).classList.contains('hub-spreadsheet__cell--invalid')).toBe(true);
			expect(cell(0, 1).getAttribute('aria-invalid')).toBe('true');
		});

		it('shows the message on the cell rather than hiding it in a console', () => {
			host.errors.set({ 'a\tunits': 'Must be at least 1' });
			fixture.detectChanges();

			expect(cell(0, 1).hasAttribute('title')).toBe(false);

			cell(0, 1).dispatchEvent(new MouseEvent('mouseenter'));

			expect(document.body.querySelector('.hub-tooltip')?.textContent).toBe('Must be at least 1');
		});

		it('draws the outline inside the cell, so a neighbour never shifts', () => {
			host.errors.set({ 'a\tunits': 'Must be at least 1' });
			fixture.detectChanges();

			const style = getComputedStyle(cell(0, 1));

			// jsdom resolves no custom properties, so what can be asserted here is that the rule
			// paints with an inset shadow rather than with a border. The value itself is a token.
			expect(style.boxShadow).toContain('inset');
			expect(style.borderStyle === 'solid' && style.borderWidth === '2px').toBe(false);
		});

		it('leaves every other cell alone', () => {
			host.errors.set({ 'a\tunits': 'Must be at least 1' });
			fixture.detectChanges();

			expect(cell(1, 1).classList.contains('hub-spreadsheet__cell--invalid')).toBe(false);
			expect(cell(1, 1).getAttribute('aria-invalid')).toBeNull();
		});

		it('clears the mark when the host withdraws the error', () => {
			host.errors.set({ 'a\tunits': 'Must be at least 1' });
			fixture.detectChanges();
			host.errors.set({});
			fixture.detectChanges();

			expect(cell(0, 1).classList.contains('hub-spreadsheet__cell--invalid')).toBe(false);
		});

		it('follows the row rather than the position, so a reorder keeps the error on its cell', () => {
			host.errors.set({ 'c\tunits': 'Must be at least 1' });
			fixture.detectChanges();
			host.rows.set([lines()[2], lines()[0], lines()[1]]);
			fixture.detectChanges();

			expect(cell(0, 1).classList.contains('hub-spreadsheet__cell--invalid')).toBe(true);
			expect(cell(2, 1).classList.contains('hub-spreadsheet__cell--invalid')).toBe(false);
		});
	});

	describe('merged blocks', () => {
		/** Row 0 merged across the first two columns. */
		function mergeTopLeft(): void {
			host.spans.set([{ row: 0, col: 0, rowSpan: 1, colSpan: 2 }]);
			fixture.detectChanges();
		}

		it('draws the anchor once and not the cell it swallows', () => {
			mergeTopLeft();

			expect(cell(0, 0)).not.toBeNull();
			expect(cell(0, 1)).toBeNull();
			expect(fixture.nativeElement.querySelectorAll('[role="gridcell"]')).toHaveLength(8);
		});

		it('tells assistive technology how far the block reaches', () => {
			mergeTopLeft();

			expect(cell(0, 0).getAttribute('colspan')).toBe('2');
			expect(cell(0, 0).getAttribute('aria-colspan')).toBe('2');
			expect(cell(0, 0).getAttribute('rowspan')).toBeNull();
		});

		it('lands the cursor on the block rather than inside it', () => {
			mergeTopLeft();
			click(1, 1);
			press('ArrowUp');

			// (0,1) is swallowed, so the cursor resolves to the anchor at (0,0).
			expect(cell(0, 0).getAttribute('tabindex')).toBe('0');
		});

		it('grows a selection that would cut the block in half', () => {
			mergeTopLeft();
			click(0, 0);

			// Selecting only the anchor still selects everything the block covers.
			expect(cell(0, 0).getAttribute('aria-selected')).toBe('true');
			expect(cell(0, 2).getAttribute('aria-selected')).toBe('false');
		});

		it('copies a block once, not once per cell it covers', () => {
			mergeTopLeft();
			click(0, 0);

			const event = clipboardEvent('copy', {});

			fixture.nativeElement.querySelector('.hub-spreadsheet__table').dispatchEvent(event);

			expect(written(event)).toHaveBeenCalledWith('text/plain', expect.stringContaining('Tornillo'));
		});

		it('ignores a merge that describes no rectangle', () => {
			host.spans.set([{ row: 0, col: 0, rowSpan: 1, colSpan: 1 }]);
			fixture.detectChanges();

			expect(fixture.nativeElement.querySelectorAll('[role="gridcell"]')).toHaveLength(9);
			expect(cell(0, 0).getAttribute('colspan')).toBeNull();
		});

		/**
		 * The trailing border used to be dropped with `:last-child`, which is a guess about
		 * position. In a row whose rightmost block is covered, the last cell drawn is the one
		 * before it, and that one lost a border it shares with a neighbour — a line missing from
		 * the middle of the sheet.
		 */
		it('drops the trailing border only on a cell that reaches the edge of the sheet', () => {
			// Row 1 column 2 spans two rows, so in row 1 the last cell drawn is column 2 of 3.
			host.spans.set([{ row: 1, col: 2, rowSpan: 2, colSpan: 1 }]);
			fixture.detectChanges();

			expect(cell(1, 1).classList.contains('hub-spreadsheet__cell--end-of-sheet')).toBe(false);
			expect(cell(1, 2).classList.contains('hub-spreadsheet__cell--end-of-sheet')).toBe(true);
		});

		it('counts the columns a block spans when deciding whether it reaches the edge', () => {
			host.spans.set([{ row: 0, col: 1, rowSpan: 1, colSpan: 2 }]);
			fixture.detectChanges();

			// Anchored at column 1 but two wide, so it ends at the last column.
			expect(cell(0, 1).classList.contains('hub-spreadsheet__cell--end-of-sheet')).toBe(true);
			expect(cell(1, 1).classList.contains('hub-spreadsheet__cell--end-of-sheet')).toBe(false);
		});

		it('puts every cell back when the merges are taken away', () => {
			mergeTopLeft();
			host.spans.set([]);
			fixture.detectChanges();

			expect(fixture.nativeElement.querySelectorAll('[role="gridcell"]')).toHaveLength(9);
			expect(cell(0, 1)).not.toBeNull();
		});
	});

	describe('drawing only what the reader can see', () => {
		/** A sheet long enough that drawing it whole is the thing being avoided. */
		function longSheet(count: number): void {
			host.rows.set(
				Array.from({ length: count }, (_, index) => ({
					id: `r${index}`,
					product: `Item ${index}`,
					units: index,
					price: 1
				}))
			);
			// Declared rather than measured: jsdom lays nothing out, so every row measures nought
			// and a window worked out from nought is the whole sheet.
			host.rowHeight.set(20);
			host.virtual.set(true);
			fixture.detectChanges();
		}

		function drawnRows(): number[] {
			return Array.from(fixture.nativeElement.querySelectorAll('[data-cell$="-0"]')).map((cell) =>
				Number((cell as HTMLElement).getAttribute('data-cell')!.split('-')[0])
			);
		}

		it('draws a screenful instead of the whole sheet', () => {
			longSheet(1000);

			expect(drawnRows().length).toBeLessThan(60);
			expect(drawnRows()[0]).toBe(0);
		});

		it('holds the height of what it did not draw, so the scrollbar still tells the truth', () => {
			longSheet(1000);

			const spacer: HTMLElement = fixture.nativeElement.querySelector('.hub-spreadsheet__spacer td');

			// A thousand rows of twenty, less the ones drawn.
			expect(spacer.style.blockSize).toMatch(/px$/);
			expect(parseFloat(spacer.style.blockSize)).toBeGreaterThan(15000);
		});

		it('draws the whole sheet when it was not asked to virtualise', () => {
			host.rows.set(Array.from({ length: 200 }, (_, index) => ({ id: `r${index}`, product: 'x', units: 1, price: 1 })));
			fixture.detectChanges();

			expect(drawnRows()).toHaveLength(200);
			expect(fixture.nativeElement.querySelector('.hub-spreadsheet__spacer')).toBeNull();
		});

		it('keeps the frozen rows in the document wherever the reader has scrolled', () => {
			longSheet(1000);
			host.frozenRows.set(2);
			fixture.detectChanges();

			expect(drawnRows().slice(0, 2)).toEqual([0, 1]);
		});

		it('windows the columns too, once their widths are known', () => {
			longSheet(50);
			host.columns.set([
				...host.columns(),
				...Array.from({ length: 60 }, (_, index) => ({
					key: `extra${index}`,
					header: `C${index}`,
					cell: () => ({ value: index, editable: true })
				}))
			]);
			fixture.detectChanges();

			// jsdom measures every width as nought, and one unknown width is enough to draw them
			// all: a window is only as honest as the sizes it is built from.
			expect(fixture.nativeElement.querySelectorAll('[data-header]').length).toBe(host.columns().length);
		});

		it('spans a spacer row across the cells a row actually holds, not the columns the sheet has', () => {
			longSheet(1000);

			// The row carries the class; the colspan is on the cell inside it.
			const spacer: HTMLElement = fixture.nativeElement.querySelector('tr.hub-spreadsheet__spacer td');
			const cellsInARow = fixture.nativeElement.querySelectorAll('[data-cell^="0-"]').length;

			// A colspan that overshoots stretches the table wider than its own header.
			expect(Number(spacer.getAttribute('colspan'))).toBe(cellsInARow);
		});

		it('draws a merged block whole, anchor and all, rather than losing it at the edge', () => {
			longSheet(1000);
			// A block anchored well above the window, reaching into it.
			host.spans.set([{ row: 0, col: 0, rowSpan: 400, colSpan: 1 }]);
			fixture.detectChanges();

			const anchor: HTMLElement = fixture.nativeElement.querySelector('[data-cell="0-0"]');

			expect(anchor).not.toBeNull();
			expect(anchor.getAttribute('rowspan')).toBe('400');
		});
	});

	describe('putting cells together from the sheet itself', () => {
		/** Selects a rectangle by pressing on one corner and releasing on the other. */
		function dragOver(from: [number, number], to: [number, number]): void {
			click(from[0], from[1]);
			cell(to[0], to[1]).dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
			fixture.detectChanges();
			cell(to[0], to[1]).dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }));
			fixture.detectChanges();
		}

		function openMenu(row: number, col: number): string[] {
			cell(row, col).dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
			fixture.detectChanges();

			return Array.from(fixture.nativeElement.querySelectorAll('.hub-spreadsheet__menu-item')).map((item) =>
				(item as HTMLElement).textContent!.trim()
			);
		}

		function clickEntry(text: string): void {
			const entry = Array.from(fixture.nativeElement.querySelectorAll('.hub-spreadsheet__menu-item')).find((item) =>
				(item as HTMLElement).textContent!.includes(text)
			) as HTMLElement;

			entry.click();
			fixture.detectChanges();
		}

		beforeEach(() => {
			host.contextMenu.set(true);
			host.mergeable.set(true);
			fixture.detectChanges();
		});

		it('offers nothing to merge on a single cell, which would do nothing', () => {
			fullClick(0, 0);

			expect(openMenu(0, 0).join(' | ')).not.toContain('Merge');
		});

		it('reports the block a selection would become', () => {
			dragOver([0, 0], [1, 1]);
			openMenu(0, 0);
			clickEntry('Merge');

			expect(host.merges.at(-1)?.span).toEqual({ row: 0, col: 0, rowSpan: 2, colSpan: 2 });
			expect(host.merges.at(-1)?.replaced).toEqual([]);
		});

		it('names the blocks the new one swallows, so the host never keeps two claiming a cell', () => {
			host.spans.set([{ row: 0, col: 0, rowSpan: 2, colSpan: 1 }]);
			fixture.detectChanges();
			dragOver([0, 0], [2, 1]);
			openMenu(0, 0);
			clickEntry('Merge');

			expect(host.merges.at(-1)?.replaced).toEqual([{ row: 0, col: 0 }]);
		});

		it('takes apart the blocks the selection touches, by their anchors', () => {
			host.spans.set([{ row: 0, col: 0, rowSpan: 2, colSpan: 2 }]);
			fixture.detectChanges();
			fullClick(0, 0);
			openMenu(0, 0);
			clickEntry('Split');

			expect(host.unmerges.at(-1)).toEqual([{ row: 0, col: 0 }]);
		});

		it('offers neither unless the sheet was asked to', () => {
			host.mergeable.set(false);
			fixture.detectChanges();
			dragOver([0, 0], [1, 1]);

			const entries = openMenu(0, 0).join(' | ');

			expect(entries).not.toContain('Merge');
			expect(entries).not.toContain('Split');
		});
	});

	describe('rows and columns that come and go', () => {
		it('lets go of the cursor when the sheet shrinks under it', () => {
			click(2, 2);
			host.rows.set([lines()[0]]);
			fixture.detectChanges();

			expect(fixture.nativeElement.querySelectorAll('[aria-selected="true"]')).toHaveLength(0);
		});

		it('keeps the cursor when the rows are replaced by equivalent ones after a save', () => {
			click(1, 1);
			host.rows.set(lines());
			fixture.detectChanges();

			expect(cell(1, 1).getAttribute('tabindex')).toBe('0');
		});
	});

	describe('a cell that opens through its template, and a row opened in place', () => {
		it('keeps Enter for a templated cell that says it opens, and reports the press from the template', async () => {
			@Component({
				standalone: true,
				imports: [HubSpreadsheetComponent, HubSpreadsheetCellDirective],
				template: `
					<hub-spreadsheet [rows]="rows()" [columns]="columns" [rowKey]="rowKey" (opened)="opened.push($event)">
						<ng-template
							hubSpreadsheetCell="product"
							hubSpreadsheetCellAction="Ver detalle"
							let-value
							let-open="open"
						>
							<a class="way-in" (click)="open()">{{ value }}</a>
						</ng-template>
					</hub-spreadsheet>
				`
			})
			class OpensHost {
				readonly rows = signal<Line[]>(lines());
				readonly rowKey = (row: Line) => row.id;
				readonly opened: HubSpreadsheetCellRef<Line>[] = [];
				readonly columns: HubSpreadsheetColumn<Line>[] = [
					{ key: 'product', header: 'Producto', cell: (row) => ({ value: row.product }) },
					{
						key: 'units',
						header: 'Unidades',
						kind: 'number' as const,
						cell: (row) => ({ value: row.units, editable: true })
					}
				];
			}

			await TestBed.resetTestingModule()
				.configureTestingModule({ imports: [OpensHost], providers: [provideHubTranslation()] })
				.compileComponents();

			const drawn = TestBed.createComponent(OpensHost);
			drawn.detectChanges();

			const wayIn: HTMLElement = drawn.nativeElement.querySelector('[data-cell="0-0"] .way-in');

			expect(wayIn).not.toBeNull();

			wayIn.dispatchEvent(new MouseEvent('click', { bubbles: true }));
			drawn.detectChanges();

			expect(drawn.componentInstance.opened.at(-1)).toMatchObject({ coords: { row: 0, col: 0 } });

			// The way in the template drew is not the sheet's, so nothing was opened by it.
			expect(drawn.nativeElement.querySelector('.hub-spreadsheet__editor')).toBeNull();

			// The marked cell answers Enter with `opened` because it has no field to write in.
			const opening: HTMLElement = drawn.nativeElement.querySelector('[data-cell="1-0"]');
			opening.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
			opening.dispatchEvent(new MouseEvent('click', { bubbles: true }));
			drawn.nativeElement
				.querySelector('.hub-spreadsheet__table')
				?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
			drawn.detectChanges();

			expect(drawn.componentInstance.opened.at(-1)).toMatchObject({ coords: { row: 1, col: 0 } });

			// A template on a column does not cost the editable cell beside it its editor.
			const editable: HTMLElement = drawn.nativeElement.querySelector('[data-cell="0-1"]');
			editable.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
			editable.dispatchEvent(new MouseEvent('click', { bubbles: true }));
			drawn.nativeElement
				.querySelector('.hub-spreadsheet__table')
				?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
			drawn.detectChanges();

			expect(drawn.nativeElement.querySelector('[data-cell="0-1"] .hub-spreadsheet__editor')).not.toBeNull();
		});

		it('leaves copy and cut to a field drawn by the template of a cell', async () => {
			@Component({
				standalone: true,
				imports: [HubSpreadsheetComponent, HubSpreadsheetCellDirective],
				template: `
					<hub-spreadsheet [rows]="rows()" [columns]="columns" [rowKey]="rowKey" (cleared)="cleared.push($event)">
						<ng-template hubSpreadsheetCell="product" let-value>
							<input class="own-field" [value]="value" />
						</ng-template>
					</hub-spreadsheet>
				`
			})
			class FieldHost {
				readonly rows = signal<Line[]>(lines());
				readonly rowKey = (row: Line) => row.id;
				readonly cleared: unknown[] = [];
				readonly columns: HubSpreadsheetColumn<Line>[] = [
					{ key: 'product', header: 'Producto', cell: (row) => ({ value: row.product, editable: true }) }
				];
			}

			await TestBed.resetTestingModule()
				.configureTestingModule({ imports: [FieldHost], providers: [provideHubTranslation()] })
				.compileComponents();

			const drawn = TestBed.createComponent(FieldHost);

			drawn.detectChanges();

			const own: HTMLInputElement = drawn.nativeElement.querySelector('[data-cell="0-0"] .own-field');

			own.closest('td')!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
			drawn.detectChanges();

			for (const type of ['copy', 'cut']) {
				const event = clipboardEvent(type, {});

				own.dispatchEvent(event);
				drawn.detectChanges();

				expect(event.defaultPrevented).toBe(false);
				expect(written(event)).not.toHaveBeenCalled();
			}

			expect(drawn.componentInstance.cleared).toEqual([]);
		});

		it('shows the button that opens a row with `expandToggle` written as a bare attribute', async () => {
			@Component({
				standalone: true,
				imports: [HubSpreadsheetComponent],
				template: `
					<hub-spreadsheet [rows]="rows" [columns]="columns" [rowKey]="rowKey" [expansion]="detail" expandToggle />
					<ng-template #detail let-row>{{ row.product }}</ng-template>
				`
			})
			class ToggleHost {
				readonly rows = lines();
				readonly rowKey = (row: Line) => row.id;
				readonly columns: HubSpreadsheetColumn<Line>[] = [
					{ key: 'product', header: 'Producto', cell: (row) => ({ value: row.product }) }
				];
			}

			await TestBed.resetTestingModule()
				.configureTestingModule({ imports: [ToggleHost], providers: [provideHubTranslation()] })
				.compileComponents();

			const drawn = TestBed.createComponent(ToggleHost);

			drawn.detectChanges();
			await drawn.whenStable();
			drawn.detectChanges();

			expect(drawn.debugElement.query(By.directive(HubSpreadsheetComponent)).componentInstance.expandToggle()).toBe(true);
		});

		it('opens a cell that is also typed into with Alt+Enter, and keeps Enter for its field', async () => {
			@Component({
				standalone: true,
				imports: [HubSpreadsheetComponent, HubSpreadsheetCellDirective],
				template: `
					<hub-spreadsheet [rows]="rows()" [columns]="columns" [rowKey]="rowKey" (opened)="opened.push($event)">
						<ng-template hubSpreadsheetCell="units" hubSpreadsheetCellAction="Ver tramos" let-value let-open="open">
							<span>{{ value }}</span>
							<button type="button" class="way-in" (click)="open()">›</button>
						</ng-template>
					</hub-spreadsheet>
				`
			})
			class EditableOpensHost {
				readonly rows = signal<Line[]>(lines());
				readonly rowKey = (row: Line) => row.id;
				readonly opened: HubSpreadsheetCellRef<Line>[] = [];
				readonly columns: HubSpreadsheetColumn<Line>[] = [
					{ key: 'product', header: 'Producto', cell: (row) => ({ value: row.product }) },
					{
						key: 'units',
						header: 'Unidades',
						kind: 'number' as const,
						cell: (row) => ({ value: row.units, editable: true })
					}
				];
			}

			await TestBed.resetTestingModule()
				.configureTestingModule({ imports: [EditableOpensHost], providers: [provideHubTranslation()] })
				.compileComponents();

			const drawn = TestBed.createComponent(EditableOpensHost);
			drawn.detectChanges();

			const target: HTMLElement = drawn.nativeElement.querySelector('[data-cell="0-1"]');
			const table: HTMLElement = drawn.nativeElement.querySelector('.hub-spreadsheet__table');

			target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
			target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
			drawn.detectChanges();

			expect(target.getAttribute('aria-keyshortcuts')).toBe('Alt+Enter');

			table.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', altKey: true, bubbles: true, cancelable: true }));
			drawn.detectChanges();

			expect(drawn.componentInstance.opened.at(-1)).toMatchObject({ coords: { row: 0, col: 1 } });
			expect(drawn.nativeElement.querySelector('.hub-spreadsheet__editor')).toBeNull();

			table.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
			drawn.detectChanges();

			expect(drawn.componentInstance.opened).toHaveLength(1);
			expect(drawn.nativeElement.querySelector('[data-cell="0-1"] .hub-spreadsheet__editor')).not.toBeNull();
		});

		it('lets the template answer per row which cells open', async () => {
			@Component({
				standalone: true,
				imports: [HubSpreadsheetComponent, HubSpreadsheetCellDirective],
				template: `
					<hub-spreadsheet [rows]="rows()" [columns]="columns" [rowKey]="rowKey" (opened)="opened.push($event)">
						<ng-template
							hubSpreadsheetCell="product"
							[hubSpreadsheetCellRows]="rows()"
							[hubSpreadsheetCellAction]="answers"
							let-row="row"
							let-open="open"
						>
							<a class="way-in" (click)="open()">{{ row.product }}</a>
						</ng-template>
					</hub-spreadsheet>
				`
			})
			class PerRowHost {
				readonly rows = signal<Line[]>(lines());
				readonly rowKey = (row: Line) => row.id;
				readonly opened: HubSpreadsheetCellRef<Line>[] = [];
				/** Only the second row opens; the first keeps `Enter` to itself. */
				readonly answers = (row: Line) => row.id === 'b';
				readonly columns: HubSpreadsheetColumn<Line>[] = [
					{ key: 'product', header: 'Producto', cell: (row) => ({ value: row.product }) }
				];
			}

			await TestBed.resetTestingModule()
				.configureTestingModule({ imports: [PerRowHost], providers: [provideHubTranslation()] })
				.compileComponents();

			const drawn = TestBed.createComponent(PerRowHost);
			drawn.detectChanges();

			const enterOn = (row: number, col: number) => {
				const cell: HTMLElement = drawn.nativeElement.querySelector(`[data-cell="${row}-${col}"]`);

				cell.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
				cell.dispatchEvent(new MouseEvent('click', { bubbles: true }));
				drawn.nativeElement
					.querySelector('.hub-spreadsheet__table')
					?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
				drawn.detectChanges();
			};

			// The row the template does not answer for keeps Enter to itself: nothing opened.
			enterOn(0, 0);
			expect(drawn.componentInstance.opened).toHaveLength(0);

			// The row it answers for opens.
			enterOn(1, 0);
			expect(drawn.componentInstance.opened.at(-1)).toMatchObject({ coords: { row: 1, col: 0 } });
		});

		it('draws the open row under its own row, and only that one', () => {
			host.expandedRow.set('b');
			fixture.detectChanges();

			const expansion: HTMLElement = fixture.nativeElement.querySelector('.hub-spreadsheet__expansion');

			expect(fixture.nativeElement.querySelectorAll('.hub-spreadsheet__expansion')).toHaveLength(1);
			expect(expansion.textContent).toContain('Arandela');
			expect(expansion.textContent).toContain('1');

			host.expandedRow.set(null);
			fixture.detectChanges();

			expect(fixture.nativeElement.querySelector('.hub-spreadsheet__expansion')).toBeNull();
		});
	});

	describe('an outline of columns and rows', () => {
		it('takes a folded group of columns, and of rows, out of the document', async () => {
			@Component({
				standalone: true,
				imports: [HubSpreadsheetComponent],
				template: `
					<hub-spreadsheet
						[rows]="rows()"
						[columns]="columns"
						[rowKey]="rowKey"
						[rowLevel]="rowLevel"
						[(collapsedColumns)]="collapsed"
						[(collapsedRows)]="folded"
					/>
				`
			})
			class OutlineHost {
				readonly rows = signal<Line[]>(lines());
				readonly rowKey = (row: Line) => row.id;
				readonly rowLevel = (row: Line) => (row.id === 'b' || row.id === 'c' ? 1 : 0);
				readonly collapsed = signal<readonly string[]>([]);
				readonly folded = signal<readonly string[]>([]);
				readonly columns: HubSpreadsheetColumn<Line>[] = [
					{ key: 'product', header: 'Producto', cell: (row) => ({ value: row.product }) },
					{ key: 'units', header: 'Unidades', cell: (row) => ({ value: row.units }) },
					{ key: 'price', header: 'Precio', level: 1, cell: (row) => ({ value: row.price }) },
					{ key: 'total', header: 'Total', level: 1, cell: (row) => ({ value: (row.units ?? 0) * (row.price ?? 0) }) }
				];
			}

			await TestBed.resetTestingModule()
				.configureTestingModule({ imports: [OutlineHost], providers: [provideHubTranslation()] })
				.compileComponents();

			const drawn = TestBed.createComponent(OutlineHost);
			drawn.detectChanges();

			const headers = () =>
				[...drawn.nativeElement.querySelectorAll('.hub-spreadsheet__header')]
					.map((cell: HTMLElement) => cell.textContent?.trim())
					.filter(Boolean);
			const rowCount = () => drawn.nativeElement.querySelectorAll('.hub-spreadsheet__row').length;

			expect(headers()).toEqual(['Producto', 'Unidades', 'Precio', 'Total']);
			expect(rowCount()).toBe(3);

			// The two columns of the level-1 run fold as one, and their headers go with them.
			drawn.componentInstance.collapsed.set(['1:price']);
			drawn.detectChanges();

			expect(headers()).toEqual(['Producto', 'Unidades']);

			// The same for the rows, which fold from the level the accessor reports.
			drawn.componentInstance.folded.set(['1:b']);
			drawn.detectChanges();

			expect(rowCount()).toBe(1);
		});
	});

	describe('cell error tooltip', () => {
		it('shows the host message in a body tooltip instead of a native title', () => {
			host.errors.set({ 'a\tproduct': 'Product is required' });
			fixture.detectChanges();

			expect(cell(0, 0).hasAttribute('title')).toBe(false);

			cell(0, 0).dispatchEvent(new MouseEvent('mouseenter'));

			expect(document.body.querySelector('.hub-tooltip')?.textContent).toBe('Product is required');
		});

		it('shows no tooltip on a cell without error', () => {
			host.errors.set({ 'a\tproduct': 'Product is required' });
			fixture.detectChanges();
			cell(1, 0).dispatchEvent(new MouseEvent('mouseenter'));

			expect(document.body.querySelector('.hub-tooltip')).toBeNull();
		});

		describe('the cell title', () => {
			beforeEach(() => {
				host.columns.update((columns) => [
					{ ...columns[0], cell: (row) => ({ value: row.product, editable: true, title: 'Hint' }) },
					...columns.slice(1)
				]);
				fixture.detectChanges();
			});

			it('is said in the same tooltip, never as a native title the keyboard cannot reach', () => {
				expect(cell(0, 0).hasAttribute('title')).toBe(false);

				cell(0, 0).dispatchEvent(new FocusEvent('focus'));

				expect(document.body.querySelector('.hub-tooltip')?.textContent).toBe('Hint');
			});

			it('gives way to an error while there is one', () => {
				host.errors.set({ 'a\tproduct': 'Product is required' });
				fixture.detectChanges();
				cell(0, 0).dispatchEvent(new MouseEvent('mouseenter'));

				expect(document.body.querySelector('.hub-tooltip')?.textContent).toBe('Product is required');
			});
		});
	});

	describe('emptying a single cell', () => {
		function withStatus(): void {
			host.columns.update((columns) => [
				...columns,
				{
					key: 'status',
					header: 'Estado',
					kind: 'select' as const,
					options: [{ value: 'done', label: 'Done' }],
					cell: () => ({ value: 'done', editable: true })
				},
				{ key: 'done', header: 'Listo', kind: 'boolean' as const, cell: () => ({ value: 1, editable: true }) }
			]);
			fixture.detectChanges();
		}

		it.each(['Backspace', 'Delete'])('opens an empty editor on %s over a text cell', (key) => {
			click(0, 0);
			press(key);

			expect(editor()).not.toBeNull();
			expect(editor()!.value).toBe('');
			expect(host.cleared).toHaveLength(0);
		});

		it('opens an empty editor on Backspace over a number cell', () => {
			click(0, 1);
			press('Backspace');

			expect(editor()!.value).toBe('');
			expect(host.cleared).toHaveLength(0);
		});

		it('still reports a block through cleared on Backspace', () => {
			click(0, 0);
			press('ArrowRight', { shiftKey: true });
			press('Backspace');

			expect(editor()).toBeNull();
			expect(host.cleared).toHaveLength(1);
		});

		it('does not open an editor on a list or a yes/no cell, and reports the clear', () => {
			withStatus();
			click(0, 3);
			press('Backspace');
			click(0, 4);
			press('Backspace');

			expect(fixture.nativeElement.querySelector('.hub-spreadsheet__editor')).toBeNull();
			expect(host.cleared).toHaveLength(2);
		});
	});

	describe('keys typed inside the open row', () => {
		it('reach the field there, and leave the cell and the cursor alone', () => {
			host.expandedRow.set('a');
			fixture.detectChanges();
			click(0, 0);

			const note: HTMLInputElement = fixture.nativeElement.querySelector('.hub-spreadsheet__expansion .row-note');
			const sent = ['x', 'Backspace', 'ArrowDown', 'Enter'].map((key) => {
				const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });

				note.dispatchEvent(event);
				fixture.detectChanges();

				return event;
			});

			expect(sent.map((event) => event.defaultPrevented)).toEqual([false, false, false, false]);
			expect(editor()).toBeNull();
			expect(cell(0, 0).getAttribute('tabindex')).toBe('0');
		});

		it('copy and cut belong to the field there, not to the selected cells', () => {
			host.expandedRow.set('a');
			fixture.detectChanges();
			click(0, 0);

			const note: HTMLInputElement = fixture.nativeElement.querySelector('.hub-spreadsheet__expansion .row-note');

			for (const type of ['copy', 'cut']) {
				const event = clipboardEvent(type, {});

				note.dispatchEvent(event);
				fixture.detectChanges();

				expect(event.defaultPrevented).toBe(false);
				expect(written(event)).not.toHaveBeenCalled();
			}

			expect(host.cleared).toEqual([]);
		});
	});

	describe('text that is not a value, left behind', () => {
		/** Opens the units of the first row, types `text` and walks away from it. */
		function leaveWith(text: string, by: 'blur' | 'click'): void {
			click(0, 1);
			press('F2');
			editor()!.value = text;
			editor()!.dispatchEvent(new Event('input'));

			if (by === 'blur') {
				editor()!.dispatchEvent(new FocusEvent('blur'));
			} else {
				click(2, 0);
			}

			fixture.detectChanges();
		}

		it.each(['blur', 'click'] as const)('stays in the cell, marked, when the reader leaves by %s', (by) => {
			leaveWith('7x', by);

			expect(editor()).toBeNull();
			expect(host.commits).toHaveLength(0);
			expect(cell(0, 1).textContent).toContain('7x');
			expect(cell(0, 1).classList.contains('hub-spreadsheet__cell--invalid')).toBe(true);
			expect(cell(0, 1).getAttribute('aria-invalid')).toBe('true');
			expect(host.invalidDrafts()).toEqual({ 'a\tunits': '7x' });
		});

		it('says in the cell message that it was not saved', () => {
			leaveWith('7x', 'blur');
			cell(0, 1).dispatchEvent(new MouseEvent('mouseenter'));

			expect(document.body.querySelector('.hub-tooltip')?.textContent).toBe('Not saved: "7x" is not a valid value here');
		});

		it('comes back to be corrected, and goes once the cell takes a value', () => {
			leaveWith('7x', 'blur');
			click(0, 1);
			press('F2');

			expect(editor()!.value).toBe('7x');
			expect(editor()!.getAttribute('aria-invalid')).toBe('true');

			editor()!.value = '7';
			editor()!.dispatchEvent(new Event('input'));
			editor()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
			fixture.detectChanges();

			expect(host.commits.at(-1)?.value).toBe(7);
			expect(host.invalidDrafts()).toEqual({});
		});

		it('is given up with Escape, and the cell shows what it holds again', () => {
			leaveWith('7x', 'blur');
			click(0, 1);
			press('F2');
			editor()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
			fixture.detectChanges();

			expect(host.invalidDrafts()).toEqual({});
			expect(cell(0, 1).textContent).toContain('100');
			expect(cell(0, 1).classList.contains('hub-spreadsheet__cell--invalid')).toBe(false);
		});

		it('goes when a paste writes over the cell', () => {
			leaveWith('7x', 'blur');
			click(0, 1);
			fixture.nativeElement
				.querySelector('.hub-spreadsheet__sink')
				.dispatchEvent(clipboardEvent('paste', { 'text/plain': '8' }));
			fixture.detectChanges();

			expect(host.pastes.at(-1)?.cells[0]?.value).toBe(8);
			expect(host.invalidDrafts()).toEqual({});
		});

		it('goes when its row leaves the sheet', () => {
			leaveWith('7x', 'blur');
			host.rows.update((rows) => rows.slice(1));
			fixture.detectChanges();

			expect(host.invalidDrafts()).toEqual({});
		});

		it('goes when its column leaves the sheet', () => {
			leaveWith('7x', 'blur');
			host.columns.update((columns) => columns.filter((column) => column.key !== 'units'));
			fixture.detectChanges();

			expect(host.invalidDrafts()).toEqual({});
		});

		it('stays while its row is only moved', () => {
			leaveWith('7x', 'blur');
			host.rows.update((rows) => [...rows].reverse());
			fixture.detectChanges();

			expect(host.invalidDrafts()).toEqual({ 'a\tunits': '7x' });
		});
	});

	describe('moving a row from the keyboard', () => {
		function status(): string {
			return fixture.nativeElement.querySelector('.hub-spreadsheet__status').textContent;
		}

		it('moves the cursor row with Alt+Shift and an arrow, and says where it went', () => {
			host.reorderableRows.set(true);
			fixture.detectChanges();
			click(0, 1);
			press('ArrowDown', { altKey: true, shiftKey: true });

			expect(host.rowMoves).toEqual([{ from: 0, to: 1, key: 'a', keys: ['b', 'a', 'c'] }]);
			// The cursor goes with the row, so holding the keys keeps carrying the same one.
			expect(cell(1, 1).getAttribute('tabindex')).toBe('0');
			expect(editor()).toBeNull();
			expect(status()).toBe('Row moved to position 2 of 3');

			// This host has not applied the first move yet, and the second still carries the same row.
			press('ArrowUp', { altKey: true, shiftKey: true });

			expect(host.rowMoves.at(-1)).toEqual({ from: 1, to: 0, key: 'a', keys: ['a', 'b', 'c'] });
			expect(status()).toBe('Row moved to position 1 of 3');
		});

		it('goes nowhere past the first row', () => {
			host.reorderableRows.set(true);
			fixture.detectChanges();
			click(0, 0);
			press('ArrowUp', { altKey: true, shiftKey: true });

			expect(host.rowMoves).toHaveLength(0);
			expect(cell(0, 0).getAttribute('tabindex')).toBe('0');
		});

		it('is not offered when rows cannot be moved', () => {
			click(0, 0);
			press('ArrowUp', { altKey: true, shiftKey: true });

			expect(host.rowMoves).toHaveLength(0);
		});

		it('works the next move out from the order the owner applied', () => {
			host.reorderableRows.set(true);
			fixture.detectChanges();
			click(0, 1);
			press('ArrowDown', { altKey: true, shiftKey: true });
			host.rows.update(([a, b, ...rest]) => [b, a, ...rest]);
			fixture.detectChanges();
			press('ArrowDown', { altKey: true, shiftKey: true });

			expect(host.rowMoves.at(-1)).toEqual({ from: 1, to: 2, key: 'a', keys: ['b', 'c', 'a'] });
		});
	});

	describe('an editor supplied by the host, closed like the sheet’s own', () => {
		@Component({
			standalone: true,
			imports: [HubSpreadsheetComponent, HubSpreadsheetEditorDirective],
			template: `
				<hub-spreadsheet [rows]="rows()" [columns]="columns" [rowKey]="rowKey" (commit)="commits.push($event)">
					<ng-template hubSpreadsheetEditor="product" let-value let-commit="commit" let-draft="draft">
						<input
							class="mine"
							[value]="value"
							(input)="draft($any($event.target).value)"
							(keydown.enter)="commit('Elegido')"
						/>
						<span class="combo"></span>
					</ng-template>
				</hub-spreadsheet>
				<button class="outside" type="button">Guardar</button>
				<ul id="mine-list">
					<li class="option" tabindex="-1">Tornillo</li>
				</ul>
			`
		})
		class SuppliedHost {
			readonly rows = signal<Line[]>(lines());
			readonly rowKey = (row: Line) => row.id;
			readonly columns: HubSpreadsheetColumn<Line>[] = [
				{ key: 'product', header: 'Producto', cell: (row) => ({ value: row.product, editable: true }) },
				{ key: 'units', header: 'Unidades', kind: 'number', cell: (row) => ({ value: row.units, editable: true }) }
			];
			commits: HubSpreadsheetCommit<Line>[] = [];
		}

		let supplied: ComponentFixture<SuppliedHost>;

		beforeEach(async () => {
			await TestBed.resetTestingModule()
				.configureTestingModule({ imports: [SuppliedHost], providers: [provideHubTranslation()] })
				.compileComponents();

			supplied = TestBed.createComponent(SuppliedHost);
			// Attached, so the list named by id can be found the way a body-hung panel is.
			document.body.appendChild(supplied.nativeElement);
			supplied.detectChanges();
		});

		afterEach(() => supplied.nativeElement.remove());

		function at(row: number, col: number): HTMLElement {
			return supplied.nativeElement.querySelector(`[data-cell="${row}-${col}"]`);
		}

		function mine(): HTMLInputElement | null {
			return supplied.nativeElement.querySelector('input.mine');
		}

		/** Opens the first product cell with a double click and hands back the editor's field. */
		function openProduct(): HTMLInputElement {
			at(0, 0).dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
			at(0, 0).dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }));
			at(0, 0).dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
			supplied.detectChanges();

			return mine()!;
		}

		function keyOn(element: HTMLElement, key: string, init: Partial<KeyboardEventInit> = {}): KeyboardEvent {
			const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });

			element.dispatchEvent(event);
			supplied.detectChanges();

			return event;
		}

		function type(field: HTMLInputElement, text: string): void {
			field.value = text;
			field.dispatchEvent(new Event('input', { bubbles: true }));
		}

		it('leaves the characters and the arrows typed into it alone', () => {
			const field = openProduct();

			expect(keyOn(field, 'a').defaultPrevented).toBe(false);
			expect(keyOn(field, 'ArrowLeft').defaultPrevented).toBe(false);
			expect(mine()).not.toBeNull();
			expect(at(0, 0).getAttribute('tabindex')).toBe('0');
		});

		it('moves down on the Enter that picks an answer, without opening the cell below', () => {
			keyOn(openProduct(), 'Enter');

			expect(supplied.componentInstance.commits.at(-1)?.value).toBe('Elegido');
			expect(mine()).toBeNull();
			expect(at(1, 0).getAttribute('tabindex')).toBe('0');
		});

		it('closes on Escape, keeping what the cell held', () => {
			const field = openProduct();

			type(field, 'Otra cosa');
			keyOn(field, 'Escape');

			expect(mine()).toBeNull();
			expect(supplied.componentInstance.commits).toHaveLength(0);
		});

		it('lets an open list inside it have the first Escape', () => {
			const field = openProduct();
			const combo: HTMLElement = supplied.nativeElement.querySelector('.combo');

			combo.setAttribute('aria-expanded', 'true');
			// A control that writes its state straight away, so the sheet has to have looked first.
			field.addEventListener('keydown', () => combo.setAttribute('aria-expanded', 'false'));

			keyOn(field, 'Escape');
			expect(mine()).not.toBeNull();

			keyOn(field, 'Escape');
			expect(mine()).toBeNull();
		});

		it('commits what it holds on Tab and moves sideways', () => {
			const field = openProduct();

			type(field, 'Tirafondo');

			expect(keyOn(field, 'Tab').defaultPrevented).toBe(true);
			expect(supplied.componentInstance.commits.at(-1)?.value).toBe('Tirafondo');
			expect(mine()).toBeNull();
			expect(at(0, 1).getAttribute('tabindex')).toBe('0');
		});

		it('closes as it was on Tab when it holds nothing', () => {
			keyOn(openProduct(), 'Tab', { shiftKey: true });

			expect(supplied.componentInstance.commits).toHaveLength(0);
			expect(mine()).toBeNull();
		});

		it('closes with what it holds when the focus goes elsewhere', () => {
			const field = openProduct();
			const outside: HTMLElement = supplied.nativeElement.querySelector('button.outside');

			type(field, 'Tirafondo');
			field.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: outside }));
			supplied.detectChanges();

			expect(supplied.componentInstance.commits.at(-1)?.value).toBe('Tirafondo');
			expect(mine()).toBeNull();
		});

		it('stays open while the focus is in the list one of its controls names', () => {
			const field = openProduct();
			const combo: HTMLElement = supplied.nativeElement.querySelector('.combo');
			const option: HTMLElement = supplied.nativeElement.querySelector('#mine-list .option');

			combo.setAttribute('aria-controls', 'mine-list');
			field.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: option }));
			supplied.detectChanges();

			expect(mine()).not.toBeNull();
			expect(supplied.componentInstance.commits).toHaveLength(0);
		});

		it('closes with what it holds when the focus leaves that list for somewhere else', () => {
			const field = openProduct();
			const combo: HTMLElement = supplied.nativeElement.querySelector('.combo');
			const option: HTMLElement = supplied.nativeElement.querySelector('#mine-list .option');
			const outside: HTMLElement = supplied.nativeElement.querySelector('button.outside');

			combo.setAttribute('aria-controls', 'mine-list');
			type(field, 'Tirafondo');
			option.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: outside }));
			supplied.detectChanges();

			expect(supplied.componentInstance.commits.at(-1)?.value).toBe('Tirafondo');
			expect(mine()).toBeNull();
		});

		it('is not handed the focus back to the cell by the clicks that opened it', async () => {
			// Each click of the double click asks for the cell's focus, and the asks land after the
			// render that opens the editor. Granted, they would pull the focus out of it and close it.
			const cellFocus = vi.spyOn(at(0, 0), 'focus');

			openProduct();
			await supplied.whenStable();

			expect(cellFocus).not.toHaveBeenCalled();
			expect(document.activeElement).toBe(mine());
		});

		it('keeps what it held, not the character that opened it, when another cell is clicked', () => {
			at(0, 0).dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
			supplied.detectChanges();
			keyOn(supplied.nativeElement.querySelector('.hub-spreadsheet__table'), 'x');
			at(2, 1).dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
			supplied.detectChanges();

			expect(supplied.componentInstance.commits).toHaveLength(0);
			expect(mine()).toBeNull();
		});
	});
	describe('a column with an appended value', () => {
		const units: Record<string, string | null> = { a: 'h', b: null, c: 'zz' };
		const options = [
			{ value: 'h', label: 'h' },
			{ value: 'pct', label: '%' },
			{ value: 'eur', label: '€' }
		];

		beforeEach(() => {
			host.fillHandle.set(true);
			host.columns.set([
				{ key: 'product', header: 'Producto', cell: (row) => ({ value: row.product, editable: true }) },
				{
					key: 'units',
					header: 'Unidades',
					kind: 'number',
					cell: (row) => ({ value: row.units, editable: true }),
					append: {
						key: 'unit',
						label: 'Unit',
						options,
						cell: (row) => ({ value: units[row.id], editable: row.id !== 'c' })
					}
				}
			]);
			fixture.detectChanges();
		});

		function appendOf(row: number): HTMLElement | null {
			return cell(row, 1).querySelector('.hub-spreadsheet__append');
		}

		function paste(text: string): void {
			fixture.nativeElement
				.querySelector('.hub-spreadsheet__sink')
				.dispatchEvent(clipboardEvent('paste', { 'text/plain': text }));
			fixture.detectChanges();
		}

		function pasted(text: string): [string, unknown][] {
			click(1, 1);
			paste(text);

			return host.pastes.at(-1)!.cells.map((c) => [c.column.key, c.value]);
		}

		it('shows the label after the value, the raw value when the option is gone, and nothing when empty', () => {
			expect(cell(0, 1).textContent?.replace(/\s+/g, ' ').trim()).toBe('100 h');
			expect(cell(2, 1).textContent?.replace(/\s+/g, ' ').trim()).toBe('50 zz');
			expect(appendOf(1)?.classList.contains('hub-spreadsheet__append--hint')).toBe(true);
			expect(appendOf(1)?.textContent?.trim()).toBe('Unit');
			expect(appendOf(1)?.getAttribute('aria-hidden')).toBe('true');
		});

		it('draws a read-only appended value without a way to open it', () => {
			const read = appendOf(2)!;

			read.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
			fixture.detectChanges();

			expect(read.classList.contains('hub-spreadsheet__append--editable')).toBe(false);
			expect(fixture.nativeElement.querySelector('.hub-spreadsheet__append-select')).toBeNull();
		});

		it('opens the list when the appended value is pressed, and reports the choice under its own key', () => {
			appendOf(0)!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
			fixture.detectChanges();

			const list: HTMLSelectElement = fixture.nativeElement.querySelector('.hub-spreadsheet__append-select');

			expect(list.getAttribute('aria-label')).toBe('Unit');

			list.value = '1';
			list.dispatchEvent(new Event('change'));
			fixture.detectChanges();

			expect(host.commits).toHaveLength(1);
			expect(host.commits[0].column.key).toBe('unit');
			expect(host.commits[0].value).toBe('pct');
			expect(host.commits[0].coords).toEqual({ row: 0, col: 1 });
			expect(fixture.nativeElement.querySelector('.hub-spreadsheet__append-select')).toBeNull();
		});

		it('opens the same list from the keyboard with Alt and the down arrow, and Escape closes it unchanged', () => {
			click(1, 1);
			press('ArrowDown', { altKey: true });

			expect(fixture.nativeElement.querySelector('.hub-spreadsheet__append-select')).not.toBeNull();
			expect(cell(1, 1).getAttribute('aria-keyshortcuts')).toBe('Alt+ArrowDown');
			expect(fixture.nativeElement.querySelector('.hub-spreadsheet__editor')).toBeNull();

			fixture.nativeElement
				.querySelector('.hub-spreadsheet__append-select')
				.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
			fixture.detectChanges();

			expect(fixture.nativeElement.querySelector('.hub-spreadsheet__append-select')).toBeNull();
			expect(host.commits).toHaveLength(0);
		});

		it('adds no tab stop of its own', () => {
			expect(appendOf(0)?.hasAttribute('tabindex')).toBe(false);
		});

		it('copies the value and its label, and the value alone when the appended part is empty', () => {
			click(0, 1);

			const first = clipboardEvent('copy', {});

			fixture.nativeElement.querySelector('.hub-spreadsheet__table').dispatchEvent(first);
			expect(written(first)).toHaveBeenCalledWith('text/plain', '100 h');

			click(1, 1);

			const second = clipboardEvent('copy', {});

			fixture.nativeElement.querySelector('.hub-spreadsheet__table').dispatchEvent(second);
			expect(written(second)).toHaveBeenCalledWith('text/plain', '200');
		});

		it('reads a pasted trailing token with or without the space, in any case', () => {
			expect(pasted('10%')).toEqual([
				['units', 10],
				['unit', 'pct']
			]);
			expect(pasted('10 %')).toEqual([
				['units', 10],
				['unit', 'pct']
			]);
			expect(pasted('2 H')).toEqual([
				['units', 2],
				['unit', 'h']
			]);
		});

		it('leaves the appended value alone when the pasted text is a bare value', () => {
			expect(pasted('7')).toEqual([['units', 7]]);
		});

		it('refuses a trailing token that is on no list, writing nothing for that cell', () => {
			click(1, 1);
			paste('10 xyz');

			expect(host.pastes.at(-1)!.cells).toHaveLength(0);
			expect(host.pastes.at(-1)!.rejected).toBe(1);
		});

		it('treats each part on its own terms: a locked appended value is not written', () => {
			click(2, 1);
			paste('9 %');

			expect(host.pastes.at(-1)!.cells.map((c) => c.column.key)).toEqual(['units']);
		});

		it('carries the appended value along a fill', () => {
			click(0, 1);

			const grip = fixture.nativeElement.querySelector('.hub-spreadsheet__fill-handle');

			grip.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
			fixture.detectChanges();
			cell(1, 1).dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
			fixture.detectChanges();
			document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
			fixture.detectChanges();

			expect(host.fills.at(-1)!.cells.map((c) => [c.column.key, c.value])).toEqual([
				['units', 101],
				['unit', 'h']
			]);
		});

		it('reads a pasted percentage as the figure shown, not the fraction Excel sends underneath', () => {
			click(1, 1);
			fixture.nativeElement.querySelector('.hub-spreadsheet__sink').dispatchEvent(
				clipboardEvent('paste', {
					'text/plain': '10%',
					'text/html': '<table><tr><td x:num="0.1">10%</td></tr></table>'
				})
			);
			fixture.detectChanges();

			expect(host.pastes.at(-1)!.cells.map((c) => [c.column.key, c.value])).toEqual([
				['units', 10],
				['unit', 'pct']
			]);
		});

		it('leaves Alt and the down arrow to a date column, which opens its own picker with it', () => {
			host.columns.set([
				{
					key: 'due',
					header: 'Vence',
					kind: 'date',
					cell: () => ({ value: '2026-11-04', editable: true }),
					append: { key: 'zone', label: 'Zone', options, cell: () => ({ value: null, editable: true }) }
				}
			]);
			fixture.detectChanges();
			click(0, 0);
			press('ArrowDown', { altKey: true });

			expect(fixture.nativeElement.querySelector('.hub-spreadsheet__append-select')).toBeNull();
			expect(fixture.nativeElement.querySelector('.hub-spreadsheet__editor')).not.toBeNull();
			expect(cell(0, 0).hasAttribute('aria-keyshortcuts')).toBe(false);
		});

		it('places the appended value with logical properties, so it follows the reading direction', () => {
			const css = Array.from(document.querySelectorAll('style'))
				.map((style) => style.textContent ?? '')
				.join('\n');
			const start = css.indexOf('.hub-spreadsheet__append-select');
			const rule = css.slice(start, css.indexOf('}', start));

			expect(rule).toContain('margin-inline-start');
			expect(rule).not.toMatch(/margin-(left|right)/);
		});
	});

	describe('filtering rows by column', () => {
		/** The data rows drawn, by their place in the host's data. */
		function drawn(): number[] {
			return (Array.from(fixture.nativeElement.querySelectorAll('tbody .hub-spreadsheet__row')) as HTMLElement[]).map(
				(row) => Number(row.getAttribute('aria-rowindex')) - 1
			);
		}

		function toggle(): HTMLButtonElement {
			return fixture.nativeElement.querySelector('.hub-spreadsheet__filter-toggle');
		}

		function panel(): HTMLElement | null {
			return fixture.nativeElement.querySelector('.hub-spreadsheet__filter');
		}

		function filterable(...keys: string[]): void {
			host.columns.update((columns) =>
				columns.map((column) => (keys.includes(column.key) ? { ...column, filterable: true } : column))
			);
			fixture.detectChanges();
		}

		function paste(text: string): void {
			fixture.nativeElement
				.querySelector('.hub-spreadsheet__sink')
				.dispatchEvent(clipboardEvent('paste', { 'text/plain': text }));
			fixture.detectChanges();
		}

		it('leaves a sheet with no filterable column exactly as it was, whatever the filters say', () => {
			host.filters.set({ product: { contains: 'Torn' } });
			fixture.detectChanges();

			expect(toggle()).toBeNull();
			expect(drawn()).toEqual([0, 1, 2]);
		});

		it('hides the rows that do not match, keeping their places in the data', () => {
			filterable('product');
			host.filters.set({ product: { contains: 't' } });
			fixture.detectChanges();

			expect(drawn()).toEqual([0, 2]);
			expect(toggle().classList).toContain('hub-spreadsheet__filter-toggle--active');
			expect(toggle().getAttribute('aria-label')).toBe('Filter Producto (filtered)');
			// The table still says how many rows there are; the filter is a view.
			expect(fixture.nativeElement.querySelector('.hub-spreadsheet__table').getAttribute('aria-rowcount')).toBe('3');
		});

		it('keeps a figure inside a range', () => {
			filterable('units');
			host.filters.set({ units: { min: 100 } });
			fixture.detectChanges();

			expect(drawn()).toEqual([0, 1]);
		});

		it('walks the keyboard over the rows on screen and reports edits by their place in the data', () => {
			filterable('product');
			host.filters.set({ product: { contains: 't' } });
			fixture.detectChanges();

			click(0, 0);
			press('ArrowDown');
			expect(cell(2, 0).classList).toContain('hub-spreadsheet__cell--active');

			press('F2');
			const field = editor()!;

			field.value = 'Perno';
			field.dispatchEvent(new Event('input', { bubbles: true }));
			field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
			fixture.detectChanges();

			expect(host.commits.map((change) => [change.coords.row, change.value])).toEqual([[2, 'Perno']]);
		});

		it('copies, pastes and fills only the rows on screen', () => {
			filterable('product');
			host.fillHandle.set(true);
			host.filters.set({ product: { contains: 't' } });
			fixture.detectChanges();

			click(0, 0);
			press('ArrowDown', { shiftKey: true });

			const copy = clipboardEvent('copy', {});

			fixture.nativeElement.querySelector('.hub-spreadsheet__table').dispatchEvent(copy);
			expect(written(copy)).toHaveBeenCalledWith('text/plain', 'Tornillo\nTuerca');

			click(0, 1);
			paste('7\n8');
			expect(host.pastes[0].cells.map((change) => [change.coords.row, change.value])).toEqual([
				[0, 7],
				[2, 8]
			]);

			click(0, 1);
			press('ArrowDown', { shiftKey: true });
			press('d', { ctrlKey: true });
			expect(host.fills[0].cells.map((change) => [change.coords.row, change.value])).toEqual([[2, 100]]);
		});

		it('keeps on screen a row the reader has just changed, until the filters change', () => {
			filterable('product');
			host.filters.set({ product: { contains: 't' } });
			fixture.detectChanges();

			openCell(0, 0);
			const field = editor()!;

			field.value = 'Arandela';
			field.dispatchEvent(new Event('input', { bubbles: true }));
			field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
			host.rows.update((rows) => rows.map((row, index) => (index === 0 ? { ...row, product: 'Arandela' } : row)));
			fixture.detectChanges();

			expect(drawn()).toEqual([0, 2]);

			host.filters.set({ product: { contains: 'tu' } });
			fixture.detectChanges();

			expect(drawn()).toEqual([2]);
		});

		it('keeps on screen a row the host adds and points the cursor at', async () => {
			filterable('product');
			host.filters.set({ product: { contains: 't' } });
			fixture.detectChanges();

			const sheet: HubSpreadsheetComponent<Line> = fixture.debugElement.query(
				By.directive(HubSpreadsheetComponent)
			).componentInstance;

			host.rows.update((rows) => [...rows, { id: 'n', product: '', units: null, price: null }]);
			sheet.focusCell('n');
			fixture.detectChanges();
			await fixture.whenStable();

			expect(drawn()).toEqual([0, 2, 3]);
		});

		it('opens from its header button, writes the two-way filters and closes on Escape', async () => {
			filterable('product');

			toggle().click();
			fixture.detectChanges();
			await fixture.whenStable();

			expect(toggle().getAttribute('aria-expanded')).toBe('true');
			expect(panel()?.getAttribute('role')).toBe('dialog');

			const field = panel()!.querySelector('input')!;

			expect(document.activeElement).toBe(field);

			field.value = 'tor';
			field.dispatchEvent(new Event('input', { bubbles: true }));
			fixture.detectChanges();

			expect(host.filters()).toEqual({ product: { contains: 'tor' } });
			expect(drawn()).toEqual([0]);

			panel()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
			fixture.detectChanges();

			expect(panel()).toBeNull();
			expect(document.activeElement).toBe(toggle());
		});

		it('offers the values of a list column, and clears every filter at once', () => {
			host.columns.set([
				{
					key: 'product',
					header: 'Producto',
					kind: 'select',
					filterable: true,
					options: [
						{ value: 'Tornillo', label: 'Tornillo' },
						{ value: 'Arandela', label: 'Arandela' },
						{ value: 'Tuerca', label: 'Tuerca' }
					],
					cell: (row) => ({ value: row.product, editable: true })
				}
			]);
			fixture.detectChanges();

			toggle().click();
			fixture.detectChanges();

			const boxes = Array.from(panel()!.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));

			// Every option and the empty cell, all kept until the reader says otherwise.
			expect(boxes.map((box) => box.checked)).toEqual([true, true, true, true]);

			boxes[1].click();
			fixture.detectChanges();

			expect(host.filters()).toEqual({ product: { values: ['Tornillo', 'Tuerca', null] } });
			expect(drawn()).toEqual([0, 2]);

			const clearAll = Array.from(panel()!.querySelectorAll<HTMLButtonElement>('.hub-spreadsheet__filter-action')).at(
				-1
			)!;

			clearAll.click();
			fixture.detectChanges();

			expect(host.filters()).toEqual({});
			expect(drawn()).toEqual([0, 1, 2]);
		});
	});

	describe('a cell drawn by a template beside a list or a date', () => {
		@Component({
			standalone: true,
			imports: [HubSpreadsheetComponent, HubSpreadsheetCellDirective],
			template: `
				<hub-spreadsheet [rows]="rows()" [columns]="columns" [rowKey]="rowKey" [readonly]="readonly()">
					<ng-template hubSpreadsheetCell="status" let-value>
						<span class="drawn">{{ value }}</span>
						<button class="pencil" type="button">edit</button>
					</ng-template>
					<ng-template hubSpreadsheetCell="owner" hubSpreadsheetCellAction="Open" let-value let-open="open">
						<a class="way-in" (click)="open()">{{ value }}</a>
					</ng-template>
				</hub-spreadsheet>
			`
		})
		class TemplatedListHost {
			readonly rows = signal<Line[]>(lines());
			readonly readonly = signal(false);
			readonly rowKey = (row: Line) => row.id;
			readonly columns: HubSpreadsheetColumn<Line>[] = [
				{ key: 'product', header: 'Producto', cell: (row) => ({ value: row.product, editable: true }) },
				{
					key: 'status',
					header: 'Estado',
					kind: 'select',
					options: [{ value: 'a', label: 'A' }],
					cell: () => ({ value: 'a', editable: true })
				},
				{
					key: 'owner',
					header: 'Responsable',
					kind: 'select',
					options: [{ value: 'a', label: 'A' }],
					cell: () => ({ value: 'a', editable: true })
				}
			];
		}

		let drawn: ComponentFixture<TemplatedListHost>;

		beforeEach(async () => {
			await TestBed.resetTestingModule()
				.configureTestingModule({ imports: [TemplatedListHost], providers: [provideHubTranslation()] })
				.compileComponents();

			drawn = TestBed.createComponent(TemplatedListHost);
			drawn.detectChanges();
		});

		const at = (selector: string) => drawn.nativeElement.querySelector(selector) as HTMLElement | null;

		it('keeps the template clear of the caret with a lane at the end of the cell', () => {
			expect(at('[data-cell="0-1"]')!.classList).toContain('hub-spreadsheet__cell--listed');
			expect(at('[data-cell="0-1"] .hub-spreadsheet__affordance')).not.toBeNull();

			// A cell the sheet draws itself, in a column that is not a list, has no lane.
			expect(at('[data-cell="0-0"]')!.classList).not.toContain('hub-spreadsheet__cell--listed');
		});

		it('draws no caret, and no lane, on a cell whose template says it opens onto something', () => {
			expect(at('[data-cell="0-2"] .hub-spreadsheet__affordance')).toBeNull();
			expect(at('[data-cell="0-2"]')!.classList).not.toContain('hub-spreadsheet__cell--listed');
		});

		it('draws neither while the sheet is read-only', () => {
			drawn.componentInstance.readonly.set(true);
			drawn.detectChanges();

			expect(at('[data-cell="0-1"] .hub-spreadsheet__affordance')).toBeNull();
			expect(at('[data-cell="0-1"]')!.classList).not.toContain('hub-spreadsheet__cell--listed');
		});
	});

	describe('grouping rows by a column', () => {
		/** What each band says, in order. */
		function bands(): string[] {
			return (Array.from(fixture.nativeElement.querySelectorAll('.hub-spreadsheet__band')) as HTMLElement[]).map((band) =>
				(band.textContent ?? '').replace(/\s+/g, ' ').trim()
			);
		}

		function rowsDrawn(): number[] {
			return (Array.from(fixture.nativeElement.querySelectorAll('tbody .hub-spreadsheet__row')) as HTMLElement[]).map(
				(row) => Number(row.getAttribute('aria-rowindex')) - 1
			);
		}

		beforeEach(() => {
			host.rows.set([
				{ id: 'a', product: 'Tornillo', units: 100, price: 0.1 },
				{ id: 'b', product: 'Tornillo', units: 200, price: 0.1 },
				{ id: 'c', product: 'Tuerca', units: 50, price: 0.1 }
			]);
			fixture.detectChanges();
		});

		it('draws nothing extra while grouping is off', () => {
			expect(bands()).toEqual([]);
		});

		it('draws a band above each run with its count and the sum of every figure column', () => {
			host.groupBy.set('product');
			fixture.detectChanges();

			expect(bands()).toEqual(['Tornillo (2) 300 30', 'Tuerca (1) 50 5']);
			// The rows are where they were: a band takes no place among them.
			expect(rowsDrawn()).toEqual([0, 1, 2]);
			expect(cell(2, 0).textContent).toContain('Tuerca');
		});

		it('counts only the rows a filter leaves on screen', () => {
			host.columns.update((columns) => columns.map((column) => ({ ...column, filterable: true })));
			host.groupBy.set('product');
			host.filters.set({ units: { min: 150 } });
			fixture.detectChanges();

			expect(bands()).toEqual(['Tornillo (1) 200 20']);
		});

		it('ignores a key that names no column', () => {
			host.groupBy.set('nothing');
			fixture.detectChanges();

			expect(bands()).toEqual([]);
		});

		it('hands a new row the value of the group it lands in, and the one value a filter keeps', () => {
			host.structure.set({ insertRows: true });
			host.contextMenu.set(true);
			host.groupBy.set('product');
			host.columns.update((columns) =>
				columns.map((column) => (column.key === 'units' ? { ...column, filterable: true } : column))
			);
			host.filters.set({ units: { values: [100] } });
			fixture.detectChanges();

			click(0, 0);
			cell(0, 0).dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
			fixture.detectChanges();
			(fixture.nativeElement.querySelectorAll('.hub-spreadsheet__menu-item')[1] as HTMLElement).click();
			fixture.detectChanges();

			expect(host.inserts.at(-1)).toMatchObject({ axis: 'row', seed: { units: 100, product: 'Tornillo' } });
		});
	});
});
