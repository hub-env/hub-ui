import { Component, TemplateRef, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HubTranslationService } from 'ng-hub-ui-utils';
import { Subject } from 'rxjs';

import { PaginableTableOrdination } from '../../interfaces';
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

@Component({
	standalone: true,
	imports: [HubTableComponent],
	template: `
		<ng-template #tools><button class="own-tool">Filters</button></ng-template>
		<hub-table
			[headers]="headers"
			[data]="rows"
			list="sm"
			[searchable]="true"
			[selectable]="true"
			[multiple]="true"
			[toolbar]="withToolbar() ? tools : null"
			[(ordination)]="ordination"
		></hub-table>
	`
})
class Host {
	readonly tools = viewChild.required<TemplateRef<unknown>>('tools');
	readonly withToolbar = signal(true);
	readonly ordination = signal<PaginableTableOrdination | undefined>(undefined);
	readonly headers = [
		{ title: 'Name', property: 'name', sortable: true },
		{ title: 'City', property: 'city' },
		{ title: 'Born', property: 'person:born', sortable: true },
		{ title: 'Secret', property: 'secret', sortable: true, hidden: true }
	] as any[];
	readonly rows = [{ id: 1, name: 'Ada', city: 'London' }];
}

/**
 * In cards there is no header row, so sorting, the host's own buttons and choosing every record
 * move to a toolbar above. None of it may show while the table is a table.
 */
describe('table cards: the toolbar', () => {
	let fixture: ComponentFixture<Host>;
	const el = () => fixture.nativeElement as HTMLElement;
	const select = () => el().querySelector('.hub-table__sort-select-control') as HTMLSelectElement;
	const widthIs = (width: number) => {
		FakeResizeObserver.instances.forEach((observer) => observer.deliver(width));
		fixture.detectChanges();
	};
	const choose = (value: string) => {
		select().value = value;
		select().dispatchEvent(new Event('change'));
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
		widthIs(400);
	});

	afterEach(() => vi.unstubAllGlobals());

	it('offers each visible sortable column in both directions', () => {
		expect(Array.from(select().options).map((option) => option.value)).toEqual([
			'',
			'name:ASC',
			'name:DESC',
			'person:born:ASC',
			'person:born:DESC'
		]);
		expect(select().getAttribute('aria-label')).toContain('SORT');
	});

	it('sorts by the option chosen, also when the property holds a colon', () => {
		choose('name:DESC');
		expect(fixture.componentInstance.ordination()).toEqual({ property: 'name', direction: 'DESC' });

		choose('person:born:ASC');
		expect(fixture.componentInstance.ordination()).toEqual({ property: 'person:born', direction: 'ASC' });
	});

	it('shows the sort in force, and the placeholder for one it does not offer', () => {
		fixture.componentInstance.ordination.set({ property: 'name', direction: 'desc' });
		fixture.detectChanges();
		expect(select().value).toBe('name:DESC');

		fixture.componentInstance.ordination.set({ property: 'createdAt', direction: 'DESC' });
		fixture.detectChanges();
		expect(select().value).toBe('');
	});

	it('draws the toolbar of the host beside the search only in cards', () => {
		expect(el().querySelector('.hub-table__top-bar .own-tool')).not.toBeNull();

		fixture.componentInstance.withToolbar.set(false);
		fixture.detectChanges();
		expect(el().querySelector('.own-tool')).toBeNull();

		fixture.componentInstance.withToolbar.set(true);
		widthIs(900);
		expect(el().querySelector('.own-tool')).toBeNull();
	});

	it('leaves the headings to the table: no sort buttons in cards and no select in the table', () => {
		expect(el().querySelector('.hub-table__sort-btn')).toBeNull();

		widthIs(900);

		expect(el().querySelectorAll('.hub-table__sort-btn').length).toBe(2);
		expect(select()).toBeNull();
	});

	it('chooses every record from the line under the toolbar', async () => {
		(el().querySelector('.hub-table__selection-bar input') as HTMLInputElement).click();
		fixture.detectChanges();
		await fixture.whenStable();
		fixture.detectChanges();

		expect(el().querySelector<HTMLInputElement>('tbody input[type="checkbox"]')?.checked).toBe(true);
	});
});
