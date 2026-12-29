import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HubTranslationService } from 'ng-hub-ui-utils';
import { Subject } from 'rxjs';

import { provideHubPaginableActions } from '../../actions/actions.provider';
import { HubPaginableActionsConfig, HubPaginableActionsHandle } from '../../actions/actions.types';
import { HubTableLayoutTrigger } from '../../constants/table-layout';
import { HubPaginableTableCellDirective } from '../../directives/paginable-table-cell.directive';
import { HubTableCardDirective } from '../../directives/table-card.directive';
import { HubPaginableService } from '../../services/paginable.service';
import { PaginableConfigService } from '../../services/paginate-config.service';
import { HubTableComponent } from './table.component';

class MockHubTranslationService {
	translationObserver = new Subject<any>().asObservable();
	getTranslation(key: string) {
		return key;
	}
	setTranslations() {}
	initialize() {}
}

class MockPaginableService {
	config = { language: 'en', mapping: {} };
	get mapping() {
		return this.config.mapping;
	}
	initialize() {}
}

/**
 * jsdom lays nothing out, so the width the table reacts to is whatever the test says it is.
 * The stub records every observer the table creates and lets the test deliver a measurement.
 */
class FakeResizeObserver {
	static instances: FakeResizeObserver[] = [];
	constructor(private readonly callback: ResizeObserverCallback) {
		FakeResizeObserver.instances.push(this);
	}
	observe() {}
	unobserve() {}
	disconnect() {}
	deliver(width: number) {
		this.callback([{ contentRect: { width } } as ResizeObserverEntry], this as unknown as ResizeObserver);
	}
}

const headers = [
	{ title: 'Name', property: 'name', sortable: true },
	{ title: 'City', property: 'city' },
	{ buttons: [{ label: 'Edit', handler: () => {} }] }
] as any[];

const rows = [
	{ id: 1, name: 'Ada', city: 'London' },
	{ id: 2, name: 'Grace', city: 'New York' }
];

/** The automatic cards: no template, a custom cell for one column to prove it survives. */
@Component({
	standalone: true,
	imports: [HubTableComponent, HubPaginableTableCellDirective],
	template: `
		<hub-table
			[headers]="headers"
			[data]="rows"
			[list]="list()"
			[grid]="grid()"
			[actionsMenu]="actionsMenu()"
			[selectable]="true"
			[multiple]="true"
			[clickFn]="onRowClick"
		>
			<ng-template cellTpt header="city" let-property="property">
				<strong class="custom-city">{{ property }}!</strong>
			</ng-template>
		</hub-table>
	`
})
class Host {
	readonly list = signal<HubTableLayoutTrigger>('sm');
	readonly grid = signal<HubTableLayoutTrigger>(false);
	readonly actionsMenu = signal<HubTableLayoutTrigger>(false);
	readonly onRowClick = vi.fn();
	readonly headers = headers;
	readonly rows = rows;
}

/** The consumer composes the card. */
@Component({
	standalone: true,
	imports: [HubTableComponent, HubTableCardDirective],
	template: `
		<hub-table [headers]="headers" [data]="rows" [list]="list()" [selectable]="true" [clickFn]="onRowClick">
			<ng-template hubTableCard let-row let-index="index">
				<span class="my-card">{{ index }}:{{ row.name }}</span>
			</ng-template>
		</hub-table>
	`
})
class CardHost {
	readonly list = signal<HubTableLayoutTrigger>('sm');
	readonly onRowClick = vi.fn();
	readonly headers = headers;
	readonly rows = rows;
}

/** Row actions and batch actions drawn through an adapter, so the table can ask for them folded. */
@Component({
	standalone: true,
	imports: [HubTableComponent],
	template: `
		<hub-table
			[headers]="headers"
			[data]="rows"
			[actionsMenu]="actionsMenu()"
			[selectable]="true"
			[multiple]="true"
			[batchActions]="batchActions"
		></hub-table>
	`
})
class ActionsHost {
	readonly actionsMenu = signal<HubTableLayoutTrigger>('sm');
	readonly archive = vi.fn();
	readonly headers = [
		{ title: 'Name', property: 'name' },
		{
			buttons: [
				{ label: 'Edit', handler: () => {} },
				{ label: 'Delete', handler: () => {} }
			]
		}
	] as any[];
	readonly rows = rows;
	readonly batchActions = [
		{ label: 'Archive', handler: this.archive },
		{ label: 'Export', handler: () => {} }
	] as any[];
}

describe('table layouts', () => {
	let fixture: ComponentFixture<Host>;
	const el = () => fixture.nativeElement as HTMLElement;
	const hostEl = () => el().querySelector('hub-table') as HTMLElement;
	const layoutOf = (host: HTMLElement) => ({
		cards: host.classList.contains('hub-table--cards'),
		list: host.classList.contains('hub-table--list'),
		grid: host.classList.contains('hub-table--grid')
	});
	const labels = () => Array.from(el().querySelectorAll('.hub-table__cell-label')).map((l) => l.textContent?.trim());
	const widthIs = (width: number) => {
		// The sticky-columns directive observes the grid with its own observer; it ignores the entries.
		FakeResizeObserver.instances.forEach((observer) => observer.deliver(width));
		fixture.detectChanges();
	};
	const set = (values: { list?: HubTableLayoutTrigger; grid?: HubTableLayoutTrigger }) => {
		if (values.list !== undefined) {
			fixture.componentInstance.list.set(values.list);
		}
		if (values.grid !== undefined) {
			fixture.componentInstance.grid.set(values.grid);
		}
		fixture.detectChanges();
	};

	const providers = [
		{ provide: HubTranslationService, useClass: MockHubTranslationService },
		{ provide: HubPaginableService, useClass: MockPaginableService },
		{ provide: PaginableConfigService, useValue: { language: 'en', mapping: {} } }
	];

	beforeEach(async () => {
		FakeResizeObserver.instances = [];
		vi.stubGlobal('ResizeObserver', FakeResizeObserver);
		await TestBed.configureTestingModule({
			imports: [Host, CardHost, ActionsHost, BrowserAnimationsModule],
			providers
		}).compileComponents();
		fixture = TestBed.createComponent(Host);
		fixture.detectChanges();
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	describe('which layout applies', () => {
		it('is off by default: no observer, no card classes, no labels, no roles', () => {
			FakeResizeObserver.instances = [];
			const plain = TestBed.createComponent(HubTableComponent);
			plain.componentRef.setInput('headers', [{ title: 'Name', property: 'name' }]);
			plain.componentRef.setInput('data', [{ name: 'Ada' }]);
			plain.detectChanges();

			const host = plain.nativeElement as HTMLElement;
			expect(FakeResizeObserver.instances.length).toBe(0);
			expect(layoutOf(host)).toEqual({ cards: false, list: false, grid: false });
			expect(host.querySelector('.hub-table__cell-label')).toBeNull();
			expect(host.querySelector('table')?.hasAttribute('role')).toBe(false);
		});

		it('stays a table while the container is wider than a breakpoint name', () => {
			widthIs(800);

			expect(layoutOf(hostEl())).toEqual({ cards: false, list: false, grid: false });
			expect(labels()).toEqual([]);
			expect(el().querySelector('table')?.hasAttribute('role')).toBe(false);
		});

		it('draws a list once the container is narrower than a breakpoint name', () => {
			widthIs(400);

			expect(layoutOf(hostEl())).toEqual({ cards: true, list: true, grid: false });
			// Only columns with a title are named: the actions column has none.
			expect(labels()).toEqual(['Name:', 'City:', 'Name:', 'City:']);
		});

		it.each([
			['sm', 575, true],
			['sm', 576, false],
			['md', 767, true],
			['md', 768, false],
			['lg', 991, true],
			['lg', 992, false],
			['xl', 1199, true],
			['xl', 1200, false],
			['xxl', 1399, true],
			['xxl', 1400, false]
		] as const)('reads "%s" as a width: %i px is cards = %s', (name, width, cards) => {
			set({ list: name });
			widthIs(width);

			expect(layoutOf(hostEl()).cards).toBe(cards);
		});

		it('reads a pixel value', () => {
			set({ list: '700px' });
			widthIs(699);
			expect(layoutOf(hostEl()).list).toBe(true);

			widthIs(701);
			expect(layoutOf(hostEl()).list).toBe(false);
		});

		it('resolves any other CSS length through the browser', () => {
			// jsdom lays nothing out, so the probe the table measures reports whatever the test says.
			vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: 576 } as DOMRect);
			set({ list: '36rem' });

			widthIs(500);
			expect(layoutOf(hostEl()).list).toBe(true);

			widthIs(600);
			expect(layoutOf(hostEl()).list).toBe(false);
		});

		it('applies `true` before any measurement, with no observer to wait for', () => {
			FakeResizeObserver.instances = [];
			const only = TestBed.createComponent(HubTableComponent);
			only.componentRef.setInput('headers', [{ title: 'Name', property: 'name' }]);
			only.componentRef.setInput('data', [{ name: 'Ada' }]);
			only.componentRef.setInput('grid', true);
			only.detectChanges();

			expect(layoutOf(only.nativeElement)).toEqual({ cards: true, list: false, grid: true });
			expect(FakeResizeObserver.instances.length).toBe(0);
		});

		it('does not apply a width before it has been measured', () => {
			expect(layoutOf(hostEl()).cards).toBe(false);
		});

		it('turns off when the input goes back to false', () => {
			widthIs(400);
			set({ list: false });

			expect(layoutOf(hostEl()).cards).toBe(false);
			expect(labels()).toEqual([]);
		});

		it('goes back to the table when the container grows again', () => {
			widthIs(400);
			widthIs(900);

			expect(layoutOf(hostEl()).cards).toBe(false);
			expect(labels()).toEqual([]);
		});
	});

	describe('priority between list and grid', () => {
		it('lets the narrower trigger win: a table, then a grid, then a list', () => {
			set({ grid: 'lg', list: 'sm' });

			widthIs(1100);
			expect(layoutOf(hostEl())).toEqual({ cards: false, list: false, grid: false });

			widthIs(800);
			expect(layoutOf(hostEl())).toEqual({ cards: true, list: false, grid: true });

			widthIs(500);
			expect(layoutOf(hostEl())).toEqual({ cards: true, list: true, grid: false });
		});

		it('keeps the grid always on and hands over to the list below its own width', () => {
			set({ grid: true, list: 'sm' });

			expect(layoutOf(hostEl()).grid).toBe(true);

			widthIs(800);
			expect(layoutOf(hostEl()).grid).toBe(true);

			widthIs(500);
			expect(layoutOf(hostEl()).list).toBe(true);
		});

		it('gives a tie to the list', () => {
			set({ grid: 'md', list: 'md' });
			widthIs(500);

			expect(layoutOf(hostEl())).toEqual({ cards: true, list: true, grid: false });
		});

		it('gives a tie between two `true` triggers to the list', () => {
			set({ grid: true, list: true });

			expect(layoutOf(hostEl()).list).toBe(true);
			expect(layoutOf(hostEl()).grid).toBe(false);
		});
	});

	describe('invalid values', () => {
		it('stays off and warns once in development', () => {
			const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

			set({ list: 'not-a-width' });
			widthIs(10);
			set({ grid: false });
			widthIs(20);

			expect(layoutOf(hostEl()).cards).toBe(false);
			expect(warn).toHaveBeenCalledTimes(1);
			expect(String(warn.mock.calls[0][0])).toContain('not-a-width');
		});
	});

	describe('the observer', () => {
		/** Observers a bare table creates for the given inputs, the sticky-columns one included. */
		const observersFor = (inputs: Record<string, unknown>) => {
			FakeResizeObserver.instances = [];
			const table = TestBed.createComponent(HubTableComponent);
			table.componentRef.setInput('headers', [{ title: 'Name', property: 'name' }]);
			table.componentRef.setInput('data', [{ name: 'Ada' }]);
			Object.entries(inputs).forEach(([name, value]) => table.componentRef.setInput(name, value));
			table.detectChanges();
			return FakeResizeObserver.instances.length;
		};

		it('is not created for a table whose triggers are all false', () => {
			const baseline = observersFor({});

			expect(observersFor({ list: false, grid: false, actionsMenu: false })).toBe(baseline);
		});

		it('is not created when every active trigger is `true`, which needs no measurement', () => {
			const baseline = observersFor({});

			expect(observersFor({ list: true })).toBe(baseline);
			expect(observersFor({ list: true, grid: true })).toBe(baseline);
		});

		it('is one for the table, however many triggers depend on the width', () => {
			const baseline = observersFor({});

			expect(observersFor({ list: 'sm' })).toBe(baseline + 1);
			expect(observersFor({ list: 'sm', grid: 'lg' })).toBe(baseline + 1);
			expect(observersFor({ list: 'sm', grid: 'lg', actionsMenu: 'md' })).toBe(baseline + 1);
		});

		it('is created as soon as one trigger depends on the width, next to a `true` one', () => {
			const baseline = observersFor({});

			expect(observersFor({ grid: true, list: 'sm' })).toBe(baseline + 1);
		});
	});

	describe('automatic cards', () => {
		beforeEach(() => widthIs(400));

		it('keeps table semantics with explicit roles once the elements stop being table parts', () => {
			expect(el().querySelector('table')?.getAttribute('role')).toBe('table');
			expect(el().querySelector('tbody')?.getAttribute('role')).toBe('rowgroup');
			const row = el().querySelector('tr.hub-table__body-row--record') as HTMLElement;
			expect(row.getAttribute('role')).toBe('row');
			expect(Array.from(row.querySelectorAll('td')).every((td) => td.getAttribute('role') === 'cell')).toBe(true);
			expect(el().querySelector('thead th[data-col="name"]')?.getAttribute('role')).toBe('columnheader');
		});

		it('keeps the custom cell template, the row actions and the selection box in the record', () => {
			const firstRow = el().querySelector('tr.hub-table__body-row--record') as HTMLElement;

			expect(firstRow.textContent).toContain('Ada');
			expect(firstRow.querySelector('.custom-city')?.textContent).toBe('London!');
			expect(firstRow.querySelector('.hub-table__cell-btn')).not.toBeNull();
			expect(firstRow.querySelector('input[type="checkbox"]')).not.toBeNull();
		});

		it('still runs the row click', () => {
			(el().querySelector('tr.hub-table__body-row--record') as HTMLElement).click();

			expect(fixture.componentInstance.onRowClick).toHaveBeenCalledTimes(1);
		});

		it('draws the same cards in the grid layout', () => {
			set({ list: false, grid: 'sm' });
			widthIs(400);

			expect(layoutOf(hostEl()).grid).toBe(true);
			expect(labels()).toEqual(['Name:', 'City:', 'Name:', 'City:']);
		});

		it('marks the actions cell so the stylesheet can place it at the end of the card', () => {
			const cells = Array.from(el().querySelectorAll('tr.hub-table__body-row--record')[0].querySelectorAll('td'));

			expect(cells.filter((td) => td.classList.contains('hub-table__cell--actions')).length).toBe(1);
			expect(
				cells.find((td) => td.classList.contains('hub-table__cell--actions'))?.querySelector('.hub-table__cell-btn')
			).not.toBeNull();
			expect(cells[0].classList.contains('hub-table__cell--select')).toBe(true);
		});

		it("lets the actions cell take its own width in a card instead of the table column's zero", () => {
			const actions = el().querySelector('tr.hub-table__body-row--record td.hub-table__cell--actions') as HTMLElement;

			expect(actions.style.width).toBe('');
		});

		it('gives the actions column no "title: value" line even when the column has a title', () => {
			const actionsHeader = headers[2];
			actionsHeader.title = 'Actions';
			try {
				fixture = TestBed.createComponent(Host);
				fixture.detectChanges();
				widthIs(400);

				expect(labels()).toEqual(['Name:', 'City:', 'Name:', 'City:']);
			} finally {
				delete actionsHeader.title;
			}
		});

		it('names the select-all box with visible text in the bar above the cards', () => {
			const label = el().querySelector('.hub-table__selection-bar .hub-table__select-hit') as HTMLElement;

			expect(el().querySelector('thead input[type="checkbox"]')).toBeNull();
			expect(label.querySelector('.hub-table__select-all-label')?.textContent?.trim()).toContain('SELECT_ALL_ROWS');
			expect(label.querySelector('input[type="checkbox"]')?.getAttribute('aria-label')).toContain('SELECT_ALL_ROWS');
		});

		it('draws no select-all text while the table is a table', () => {
			widthIs(900);

			expect(el().querySelector('.hub-table__select-all-label')).toBeNull();
			expect(el().querySelector('thead input[type="checkbox"]')).not.toBeNull();
		});
	});

	describe('card template', () => {
		let cardFixture: ComponentFixture<CardHost>;
		const card = () => cardFixture.nativeElement as HTMLElement;

		beforeEach(() => {
			cardFixture = TestBed.createComponent(CardHost);
			cardFixture.detectChanges();
		});

		const cardWidth = (width: number) => {
			FakeResizeObserver.instances.forEach((observer) => observer.deliver(width));
			cardFixture.detectChanges();
		};

		it('draws the template once per record with the row and its index', () => {
			cardWidth(400);

			expect(Array.from(card().querySelectorAll('.my-card')).map((c) => c.textContent)).toEqual(['0:Ada', '1:Grace']);
			expect(card().querySelectorAll('td.hub-table__card-body').length).toBe(2);
		});

		it('replaces the per-column cells but keeps the selection box and the actions', () => {
			cardWidth(400);

			const firstRow = card().querySelector('tr.hub-table__body-row--record') as HTMLElement;
			expect(firstRow.querySelector('td[data-col="name"]')).toBeNull();
			expect(firstRow.querySelector('td[data-col="city"]')).toBeNull();
			expect(firstRow.querySelector('input[type="checkbox"], input[type="radio"]')).not.toBeNull();
			expect(firstRow.querySelector('.hub-table__cell-btn')).not.toBeNull();
			expect(firstRow.querySelector('td.hub-table__card-body')?.getAttribute('role')).toBe('cell');
		});

		it('keeps the selection box and the actions as separate cells around the card body', () => {
			cardWidth(400);

			const cells = Array.from(card().querySelectorAll('tr.hub-table__body-row--record')[0].children);
			expect(cells.map((cell) => cell.getAttribute('data-col') ?? cell.className)).toEqual([
				'__hub_select',
				'__hub_card',
				expect.any(String)
			]);
			expect(cells[2].classList.contains('hub-table__cell--actions')).toBe(true);
		});

		it('keeps the row click', () => {
			cardWidth(400);

			(card().querySelector('tr.hub-table__body-row--record') as HTMLElement).click();

			expect(cardFixture.componentInstance.onRowClick).toHaveBeenCalledTimes(1);
		});

		it('is not used while the table is drawn as a table', () => {
			cardWidth(900);

			expect(card().querySelector('.my-card')).toBeNull();
			expect(card().querySelector('td[data-col="name"]')).not.toBeNull();
		});

		it('is not used by a table with the same markup but no template', () => {
			widthIs(400);

			expect(el().querySelector('.hub-table__card-body')).toBeNull();
			expect(labels()).toEqual(['Name:', 'City:', 'Name:', 'City:']);
		});
	});
});

/**
 * The folded actions menu is asked of the adapter, never drawn by the table, so what is checked
 * is the description the adapter receives.
 */
describe('table actions menu', () => {
	let seen: HubPaginableActionsConfig[];
	let fixture: ComponentFixture<ActionsHost>;

	const recorder = {
		create(_container: unknown, config: HubPaginableActionsConfig): HubPaginableActionsHandle {
			seen.push(config);
			return { update: (next: HubPaginableActionsConfig) => seen.push(next), destroy: () => undefined };
		}
	};

	const labelsOf = (config: HubPaginableActionsConfig) => config.actions.map((action) => action.label);
	/** The last description handed for the actions that carry the given first label. */
	const latestFor = (first: string) => [...seen].reverse().find((config) => labelsOf(config)[0] === first);

	const widthIs = (width: number) => {
		FakeResizeObserver.instances.forEach((observer) => observer.deliver(width));
		fixture.detectChanges();
	};
	const settle = async () => {
		fixture.detectChanges();
		await fixture.whenStable();
		fixture.detectChanges();
	};

	beforeEach(async () => {
		seen = [];
		FakeResizeObserver.instances = [];
		vi.stubGlobal('ResizeObserver', FakeResizeObserver);
		await TestBed.configureTestingModule({
			imports: [ActionsHost, BrowserAnimationsModule],
			providers: [
				{ provide: HubTranslationService, useClass: MockHubTranslationService },
				{ provide: HubPaginableService, useClass: MockPaginableService },
				{ provide: PaginableConfigService, useValue: { language: 'en', mapping: {} } },
				provideHubPaginableActions(recorder)
			]
		}).compileComponents();
		fixture = TestBed.createComponent(ActionsHost);
		await settle();
	});

	afterEach(() => vi.unstubAllGlobals());

	it('does not fold anything while it is off', async () => {
		fixture.componentInstance.actionsMenu.set(false);
		await settle();
		widthIs(300);
		await settle();

		expect(latestFor('Edit')?.collapsed).toBe(false);
		expect(latestFor('Archive')).toBeUndefined();
	});

	it('does not fold the actions of a table wider than the trigger', async () => {
		widthIs(800);
		await settle();

		expect(latestFor('Edit')?.collapsed).toBe(false);
	});

	it('asks the adapter to fold a row with more than one action once the table is narrower', async () => {
		widthIs(400);
		await settle();

		expect(latestFor('Edit')?.collapsed).toBe(true);
		expect(latestFor('Edit')?.moreLabel).toContain('ROW_ACTIONS_MENU');
	});

	it('keeps a row with a single action in view', async () => {
		fixture.destroy();
		fixture = TestBed.createComponent(ActionsHost);
		fixture.componentInstance.headers[1].buttons = [{ label: 'Only', handler: () => {} }];
		await settle();
		widthIs(400);
		await settle();

		expect(latestFor('Only')?.collapsed).toBe(false);
	});

	it('folds the batch actions behind one trigger, refused while nothing is selected', async () => {
		widthIs(400);
		await settle();

		const batch = latestFor('Archive');
		expect(batch?.collapsed).toBe(true);
		expect(batch?.moreLabel).toContain('BATCH_ACTIONS');
		expect(batch?.actions.every((action) => action.kind === 'button' && action.disabled)).toBe(true);
	});

	it('opens the folded batch menu towards the end of the bar, away from the start edge', async () => {
		widthIs(400);
		await settle();

		expect(latestFor('Archive')?.placement).toBe('bottom-start');
	});

	it('leaves the placement of a row menu to the adapter', async () => {
		widthIs(400);
		await settle();

		expect(latestFor('Edit')?.placement).toBeUndefined();
	});

	it('runs the batch handler on the selected records once something is selected', async () => {
		widthIs(400);
		await settle();

		(fixture.nativeElement.querySelector('tbody input[type="checkbox"]') as HTMLInputElement).click();
		await settle();

		const batch = latestFor('Archive');
		const archive = batch?.actions[0] as any;
		expect(archive.disabled).toBe(false);

		archive.onSelect();

		expect(fixture.componentInstance.archive).toHaveBeenCalledTimes(1);
		expect(fixture.componentInstance.archive.mock.calls[0][0]).toEqual([expect.objectContaining({ name: 'Ada' })]);
	});
});
