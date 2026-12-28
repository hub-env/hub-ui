import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HubTranslationService } from 'ng-hub-ui-utils';
import { of, Subject } from 'rxjs';

import { HubTableLayoutTrigger } from '../../constants/table-layout';
import { HubPaginableTableCellDirective } from '../../directives/paginable-table-cell.directive';
import { HubTableCardDirective } from '../../directives/table-card.directive';
import { HubPaginableService } from '../../services/paginable.service';
import { PaginableConfigService } from '../../services/paginate-config.service';
import { HubTableComponent } from './table.component';

/** Knows the library's keys only, like a product's dictionary: any other text translates to nothing. */
class MockHubTranslationService {
	translationObserver = new Subject<any>().asObservable();
	getTranslation(key: string) {
		return /^[A-Z_]+$/.test(key) ? key : '';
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

@Component({
	standalone: true,
	imports: [HubTableComponent, HubPaginableTableCellDirective],
	template: `
		<hub-table [headers]="headers" [data]="rows" [list]="list()">
			<ng-template cellTpt header="note" let-property="property">
				<span class="note">{{ property }}</span>
			</ng-template>
			<ng-template cellTpt header="late">{{ late() }}</ng-template>
			<ng-template cellTpt header="flag"><i class="flag-icon"></i></ng-template>
			<ng-template cellTpt header="menu"><button class="own-menu" type="button"></button></ng-template>
		</hub-table>
	`
})
class Host {
	readonly list = signal<HubTableLayoutTrigger>(true);
	readonly late = signal('');
	readonly headers = [
		{ title: of('Issued on'), property: 'issueDate', sortable: true, filter: { type: 'text' } },
		{ title: 'Phone', property: 'phone' },
		{ title: 'Count', property: 'count' },
		{ title: 'Note', property: 'note' },
		{ title: 'Late', property: 'late' },
		{ title: 'Flag', property: 'flag' },
		{ title: 'Active', property: 'active', filter: { type: 'boolean', placeholder: 'Any state' } },
		{ title: 'Menu', property: 'menu', onlyButtons: true }
	] as any[];
	readonly rows = [{ issueDate: '2026-01-02', phone: null, count: 0, note: '', active: false }];
}

@Component({
	standalone: true,
	imports: [HubTableComponent, HubTableCardDirective, HubPaginableTableCellDirective],
	template: `
		<hub-table [headers]="headers" [data]="rows" [list]="true">
			<ng-template hubTableCard let-row>{{ row.name }}</ng-template>
			<ng-template cellTpt header="menu"><button class="own-menu" type="button"></button></ng-template>
		</hub-table>
	`
})
class CardHost {
	readonly headers = [
		{ title: 'Name', property: 'name' },
		{ property: 'menu', onlyButtons: true }
	] as any[];
	readonly rows = [{ name: 'Ada' }];
}

describe('table cards: the details of a record', () => {
	let fixture: ComponentFixture<Host>;
	const el = () => fixture.nativeElement as HTMLElement;
	const cell = (property: string) => el().querySelector(`tbody td[data-col="${property}"]`) as HTMLElement;
	const isBlank = (property: string) => cell(property).classList.contains('hub-table__cell--blank');

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [Host, CardHost, BrowserAnimationsModule],
			providers: [
				{ provide: HubTranslationService, useClass: MockHubTranslationService },
				{ provide: HubPaginableService, useClass: MockPaginableService },
				{ provide: PaginableConfigService, useValue: { language: 'en', mapping: {} } }
			]
		}).compileComponents();
		fixture = TestBed.createComponent(Host);
		fixture.detectChanges();
		await fixture.whenStable();
		fixture.detectChanges();
	});

	describe('empty values', () => {
		it('marks a line with no value, from the default cell and from a template', () => {
			expect(isBlank('phone')).toBe(true);
			expect(isBlank('note')).toBe(true);
		});

		it('leaves a zero, a false, a text and an icon alone', () => {
			expect(isBlank('count')).toBe(false);
			expect(isBlank('active')).toBe(false);
			expect(isBlank('issueDate')).toBe(false);
			expect(isBlank('flag')).toBe(false);
		});

		it('takes the mark off when a template fills its text in later', async () => {
			expect(isBlank('late')).toBe(true);

			fixture.componentInstance.late.set('Ready');
			fixture.detectChanges();
			await vi.waitFor(() => expect(isBlank('late')).toBe(false));
		});

		it('marks nothing while the table is a table', async () => {
			fixture.componentInstance.list.set(false);
			fixture.detectChanges();
			await fixture.whenStable();

			expect(el().querySelector('.hub-table__cell--blank')).toBeNull();
		});
	});

	describe('a column marked onlyButtons', () => {
		it('is placed as the actions of the card, with no title line and no dash', () => {
			expect(cell('menu').classList.contains('hub-table__cell--actions')).toBe(true);
			expect(cell('menu').querySelector('.hub-table__cell-label')).toBeNull();
			expect(isBlank('menu')).toBe(false);
		});

		it('stays next to a card template', () => {
			const card = TestBed.createComponent(CardHost);
			card.detectChanges();

			expect((card.nativeElement as HTMLElement).querySelector('td.hub-table__cell--actions .own-menu')).not.toBeNull();
		});
	});

	describe('column filters', () => {
		const toggle = () => el().querySelector('.hub-table__filters-toggle') as HTMLButtonElement;
		const unfold = () => {
			toggle().click();
			fixture.detectChanges();
		};

		it('wait behind a button in cards', () => {
			expect(el().querySelector('.hub-table__filter-row')).toBeNull();
			expect(toggle().getAttribute('aria-expanded')).toBe('false');

			unfold();

			expect(el().querySelector('.hub-table__filter-row')).not.toBeNull();
			expect(toggle().getAttribute('aria-expanded')).toBe('true');
		});

		it('leave no empty header behind: the group goes while folded, the title row when no menu filters', () => {
			const head = () => el().querySelector('thead') as HTMLElement;
			const titles = () => el().querySelector('.hub-table__head-row') as HTMLElement;
			expect(head().classList).toContain('hub-table__head--idle');

			unfold();
			expect(head().classList).not.toContain('hub-table__head--idle');
			expect(titles().classList).toContain('hub-table__head-row--idle');

			fixture.componentInstance.list.set(false);
			fixture.detectChanges();
			expect(titles().classList).not.toContain('hub-table__head-row--idle');
		});

		it('are always in view in the table, with no button', () => {
			fixture.componentInstance.list.set(false);
			fixture.detectChanges();

			expect(toggle()).toBeNull();
			expect(el().querySelector('.hub-table__filter-row')).not.toBeNull();
		});

		it('count on the button how many are set, and offer to clean them once unfolded', () => {
			const component = fixture.debugElement.children[0].componentInstance as HubTableComponent;
			expect(toggle().querySelector('.hub-table__filter-count')).toBeNull();

			component.filterControls()['issueDate'].setValue('2026');
			fixture.detectChanges();
			expect(toggle().querySelector('.hub-table__filter-count')?.textContent?.trim()).toBe('1');
			expect(el().querySelector('.hub-table__delete-filters')).toBeNull();

			unfold();
			expect(el().querySelector('.hub-table__delete-filters')).not.toBeNull();
		});

		it('show the column title in cards and not in the table', () => {
			const titles = () =>
				Array.from(el().querySelectorAll('.hub-table__filter-label')).map((label) => label.textContent?.trim());
			unfold();
			expect(titles()).toEqual(['Issued on', 'Active']);

			fixture.componentInstance.list.set(false);
			fixture.detectChanges();
			expect(titles()).toEqual([]);
		});

		it('writes the placeholder of a boolean filter as given', () => {
			unfold();
			const option = el().querySelector('.hub-table__filter-cell select option') as HTMLOptionElement;

			expect(option.textContent?.trim()).toBe('Any state');
		});
	});

	it('hands the controls the title of an observable column instead of its property', () => {
		const component = fixture.debugElement.children[0].componentInstance as HubTableComponent;
		const header = fixture.componentInstance.headers[0];

		expect(component.columnName(header, 'Issued on')).toBe('Issued on');
		expect(component.columnName(header)).toBe('issueDate');
	});
});
