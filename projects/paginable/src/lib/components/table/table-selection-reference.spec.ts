import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HubTranslationService } from 'ng-hub-ui-utils';
import { Subject } from 'rxjs';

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
 * A multiple selection bound to a signal. The signal only notifies when it is set to a new
 * reference, so a table that edits and re-emits the array it was given leaves every computed
 * built on it stale.
 */
@Component({
	standalone: true,
	imports: [HubTableComponent, FormsModule],
	template: `<hub-table
		[headers]="headers"
		[data]="rows()"
		[selectable]="true"
		[multiple]="true"
		[perPage]="50"
		[(ngModel)]="picked"
	/>`
})
class Host {
	readonly headers = [{ title: 'Amount', property: 'amount' }];
	readonly rows = signal([
		{ id: 1, amount: 10 },
		{ id: 2, amount: 20 },
		{ id: 3, amount: 30 }
	]);
	readonly picked = signal<Array<{ id: number; amount: number }>>([]);
	readonly total = computed(() => this.picked().reduce((sum, row) => sum + row.amount, 0));
}

describe('table multiple selection bound to a signal', () => {
	let fixture: ComponentFixture<Host>;

	const boxes = () =>
		Array.from(fixture.nativeElement.querySelectorAll('tbody input[type="checkbox"]')) as HTMLInputElement[];
	const selectAll = () => fixture.nativeElement.querySelector('thead input[type="checkbox"]') as HTMLInputElement;
	const flush = async () => {
		fixture.detectChanges();
		await fixture.whenStable();
		fixture.detectChanges();
	};

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [Host, BrowserAnimationsModule],
			providers: [
				{ provide: HubTranslationService, useClass: MockHubTranslationService },
				{ provide: HubPaginableService, useClass: MockPaginableService },
				{ provide: PaginableConfigService, useValue: { language: 'en', mapping: {} } }
			]
		}).compileComponents();
		fixture = TestBed.createComponent(Host);
		await flush();
	});

	it('recomputes the total as rows are ticked and unticked', async () => {
		const host = fixture.componentInstance;

		boxes()[0].click();
		await flush();
		expect(host.total()).toBe(10);

		boxes()[2].click();
		await flush();
		expect(host.total()).toBe(40);

		boxes()[0].click();
		await flush();
		expect(host.total()).toBe(30);
	});

	it('emits a different array on every change', async () => {
		const host = fixture.componentInstance;
		const seen: unknown[] = [host.picked()];

		boxes()[0].click();
		await flush();
		seen.push(host.picked());
		boxes()[1].click();
		await flush();
		seen.push(host.picked());
		boxes()[1].click();
		await flush();
		seen.push(host.picked());

		expect(new Set(seen).size).toBe(seen.length);
	});

	it('recomputes on select-all and on clearing it', async () => {
		const host = fixture.componentInstance;

		selectAll().click();
		await flush();
		expect(host.total()).toBe(60);

		selectAll().click();
		await flush();
		expect(host.total()).toBe(0);
	});

	it('reads each record once to mark a selection written as copies of them', async () => {
		const host = fixture.componentInstance;
		let read = 0;
		const watched = <R extends object>(record: R) =>
			Object.defineProperty({ ...record }, 'toJSON', { value: () => (read++, record) }) as R;
		const rows = Array.from({ length: 40 }, (_, index) => ({ id: index + 1, amount: 1 }));
		host.rows.set(rows.map(watched));
		host.picked.set(rows.slice(0, 30).map(watched));
		await flush();

		expect(boxes().filter((box) => box.checked).length).toBe(30);
		/* Once for each row and each selected value, and not for each pair of them. */
		expect(read).toBeLessThan(500);
	});

	it('does not edit the array the consumer wrote in', async () => {
		const host = fixture.componentInstance;
		const written = [host.rows()[0]];
		host.picked.set(written);
		await flush();

		boxes()[1].click();
		await flush();

		expect(written).toEqual([host.rows()[0]]);
		expect(host.total()).toBe(30);
	});
});
