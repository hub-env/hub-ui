import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HubTranslationService } from 'ng-hub-ui-utils';
import { Subject } from 'rxjs';

import { HubPaginableTableCellDirective } from '../../directives/paginable-table-cell.directive';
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

/**
 * Narrower than `listBelow` turns each record into a stack of "title: value" lines. The feature
 * is opt-in: a table that never sets the input must come out exactly as it did.
 */
@Component({
	standalone: true,
	imports: [HubTableComponent, HubPaginableTableCellDirective],
	template: `
		<hub-table
			[headers]="headers"
			[data]="rows"
			[listBelow]="listBelow()"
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
	readonly listBelow = signal<string | null>('576px');
	readonly onRowClick = vi.fn();
	readonly headers = [
		{ title: 'Name', property: 'name', sortable: true },
		{ title: 'City', property: 'city' },
		{ buttons: [{ label: 'Edit', handler: () => {} }] }
	] as any[];
	readonly rows = [
		{ id: 1, name: 'Ada', city: 'London' },
		{ id: 2, name: 'Grace', city: 'New York' }
	];
}

describe('table list mode', () => {
	let fixture: ComponentFixture<Host>;
	const el = () => fixture.nativeElement as HTMLElement;
	const table = () => el().querySelector('table') as HTMLElement;
	const labels = () => Array.from(el().querySelectorAll('.hub-table__cell-label')).map((l) => l.textContent?.trim());
	const widthIs = (width: number) => {
		// The sticky-columns directive observes the grid with its own observer; it ignores the entries.
		FakeResizeObserver.instances.forEach((observer) => observer.deliver(width));
		fixture.detectChanges();
	};

	beforeEach(async () => {
		FakeResizeObserver.instances = [];
		vi.stubGlobal('ResizeObserver', FakeResizeObserver);
		await TestBed.configureTestingModule({
			imports: [Host, BrowserAnimationsModule],
			providers: [
				{ provide: HubTranslationService, useClass: MockHubTranslationService },
				{ provide: HubPaginableService, useClass: MockPaginableService },
				{ provide: PaginableConfigService, useValue: { language: 'en', mapping: {} } }
			]
		}).compileComponents();
		fixture = TestBed.createComponent(Host);
		fixture.detectChanges();
	});

	afterEach(() => vi.unstubAllGlobals());

	it('is off by default: no observer, no list class, no labels, no roles', () => {
		FakeResizeObserver.instances = [];
		const plain = TestBed.createComponent(HubTableComponent);
		plain.componentRef.setInput('headers', [{ title: 'Name', property: 'name' }]);
		plain.componentRef.setInput('data', [{ name: 'Ada' }]);
		plain.detectChanges();

		const host = plain.nativeElement as HTMLElement;
		expect(FakeResizeObserver.instances.length).toBe(0);
		expect(host.classList.contains('hub-table--list')).toBe(false);
		expect(host.querySelector('.hub-table__cell-label')).toBeNull();
		expect(host.querySelector('table')?.hasAttribute('role')).toBe(false);
	});

	it('stays a table while the container is wider than listBelow', () => {
		widthIs(800);

		expect(el().querySelector('hub-table')?.classList.contains('hub-table--list')).toBe(false);
		expect(labels()).toEqual([]);
		expect(table().hasAttribute('role')).toBe(false);
	});

	it('draws each record as "title: value" lines once the container is narrower', () => {
		widthIs(400);

		expect(el().querySelector('hub-table')?.classList.contains('hub-table--list')).toBe(true);
		// Only columns with a title are named: the actions column has none.
		expect(labels()).toEqual(['Name:', 'City:', 'Name:', 'City:']);
		const firstRow = el().querySelector('tr.hub-table__body-row--record') as HTMLElement;
		expect(firstRow.textContent).toContain('Ada');
	});

	it('keeps table semantics with explicit roles once the elements stop being table parts', () => {
		widthIs(400);

		expect(table().getAttribute('role')).toBe('table');
		expect(el().querySelector('tbody')?.getAttribute('role')).toBe('rowgroup');
		const row = el().querySelector('tr.hub-table__body-row--record') as HTMLElement;
		expect(row.getAttribute('role')).toBe('row');
		expect(Array.from(row.querySelectorAll('td')).every((td) => td.getAttribute('role') === 'cell')).toBe(true);
		expect(el().querySelector('thead th[data-col="name"]')?.getAttribute('role')).toBe('columnheader');
	});

	it('keeps the custom cell template, the row actions and the selection box in the record', () => {
		widthIs(400);

		const firstRow = el().querySelector('tr.hub-table__body-row--record') as HTMLElement;
		expect(firstRow.querySelector('.custom-city')?.textContent).toBe('London!');
		expect(firstRow.querySelector('.hub-table__cell-btn')).not.toBeNull();
		expect(firstRow.querySelector('input[type="checkbox"]')).not.toBeNull();
	});

	it('still runs the row click', () => {
		widthIs(400);

		(el().querySelector('tr.hub-table__body-row--record') as HTMLElement).click();

		expect(fixture.componentInstance.onRowClick).toHaveBeenCalledTimes(1);
	});

	it('goes back to the table when the container grows again', () => {
		widthIs(400);
		widthIs(900);

		expect(el().querySelector('hub-table')?.classList.contains('hub-table--list')).toBe(false);
		expect(labels()).toEqual([]);
	});

	it('does nothing with a value that is not a CSS length', () => {
		fixture.componentInstance.listBelow.set('not-a-width');
		fixture.detectChanges();
		widthIs(10);

		expect(el().querySelector('hub-table')?.classList.contains('hub-table--list')).toBe(false);
	});

	it('switches off when the input is cleared', () => {
		widthIs(400);
		fixture.componentInstance.listBelow.set(null);
		fixture.detectChanges();

		expect(el().querySelector('hub-table')?.classList.contains('hub-table--list')).toBe(false);
	});
});
