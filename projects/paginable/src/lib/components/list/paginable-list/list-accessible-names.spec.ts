import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HubTranslationService } from 'ng-hub-ui-utils';
import { Subject } from 'rxjs';

import { HubListComponent } from './list.component';

/**
 * Every control the list draws on its own has a name a screen reader can say.
 *
 * The search button, the expand chevron, the row's checkbox and the rows-per-page select
 * carry no visible text, so without an `aria-label` they were announced as "button" or
 * "combo box" and nothing more. The names come from the translation keys, which the mock
 * hands back untouched, so the test can tell a named control from an empty one.
 */

interface TestListItem {
	id: number;
	label?: string;
	children?: TestListItem[];
}

class MockHubTranslationService {
	readonly translationObserver = new Subject<any>().asObservable();
	getTranslation(key: string) {
		return key;
	}
	setTranslations() {}
	initialize() {}
}

describe('list accessible names', () => {
	let fixture: ComponentFixture<HubListComponent<TestListItem>>;

	function nameOf(selector: string): string | null {
		const element = fixture.nativeElement.querySelector(selector) as HTMLElement | null;
		expect(element, `no element matched "${selector}"`).not.toBeNull();
		return element!.getAttribute('aria-label');
	}

	beforeEach(() => {
		TestBed.configureTestingModule({
			imports: [HubListComponent],
			providers: [{ provide: HubTranslationService, useClass: MockHubTranslationService }]
		});

		fixture = TestBed.createComponent(HubListComponent<TestListItem>);
		fixture.componentRef.setInput('options', { searchable: true });
		fixture.componentRef.setInput('paginate', true);
		fixture.componentRef.setInput('selectable', 'multiple');
		fixture.componentRef.setInput('items', [
			{ id: 1, label: 'Parent', children: [{ id: 2, label: 'Child' }] },
			{ id: 3 }
		] as TestListItem[]);
		fixture.detectChanges();
	});

	it('names the search button', () => {
		expect(nameOf('.hub-list__search-btn')).toBeTruthy();
	});

	it('names the expand chevron', () => {
		expect(nameOf('.hub-list__chevron')).toBeTruthy();
	});

	it('names the rows-per-page select', () => {
		expect(nameOf('.hub-paginator__select')).toBeTruthy();
	});

	it('names a row checkbox after the row when it has a label', () => {
		expect(nameOf('input[type="checkbox"]')).toBe('Parent');
	});

	it('falls back to a generic name for a row without a label', () => {
		const boxes = fixture.nativeElement.querySelectorAll('input[type="checkbox"]') as NodeListOf<HTMLElement>;
		const unlabelled = boxes[boxes.length - 1];

		expect(unlabelled.getAttribute('aria-label')).toBeTruthy();
		expect(unlabelled.getAttribute('aria-label')).not.toBe('Parent');
	});
});
