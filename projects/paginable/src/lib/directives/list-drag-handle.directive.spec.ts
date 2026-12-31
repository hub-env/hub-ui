import { Component, ElementRef, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HubTranslationService } from 'ng-hub-ui-utils';
import { Subject } from 'rxjs';
import { HubListDragHandleDirective } from './list-drag-handle.directive';
import { HubPaginableListItemDirective } from './paginable-list-item.directive';
import { HubListComponent } from '../components/list/paginable-list/list.component';

/**
 * Test host for HubListDragHandleDirective.
 */
@Component({
	template: `<span hubListDragHandle #el>::</span>`,
	imports: [HubListDragHandleDirective]
})
class TestHandleHostComponent {
	readonly directive = viewChild.required(HubListDragHandleDirective);
	readonly el = viewChild.required('el', { read: ElementRef });
}

describe('HubListDragHandleDirective', () => {
	let fixture: ComponentFixture<TestHandleHostComponent>;
	let component: TestHandleHostComponent;

	beforeEach(() => {
		TestBed.configureTestingModule({
			imports: [TestHandleHostComponent, HubListDragHandleDirective]
		});
		fixture = TestBed.createComponent(TestHandleHostComponent);
		component = fixture.componentInstance;
		fixture.detectChanges();
	});

	it('should create an instance', () => {
		expect(component.directive()).toBeTruthy();
	});

	it('should tag its host with the drag-handle marker class', () => {
		const host = component.el().nativeElement as HTMLElement;
		expect(host.classList.contains('hub-list__drag-handle')).toBe(true);
	});

	it('should not opt the host out of native dragging', () => {
		const host = component.el().nativeElement as HTMLElement;
		// A `draggable="false"` handle would block the native drag from starting on it.
		expect(host.getAttribute('draggable')).not.toBe('false');
	});
});

@Component({
	imports: [HubListComponent, HubPaginableListItemDirective, HubListDragHandleDirective],
	template: `
		<hub-list [items]="items" [sortable]="true">
			<ng-template listItemTpt let-item="data">
				<span hubListDragHandle>::</span>
				{{ item.label }}
			</ng-template>
		</hub-list>
	`
})
class TestHandleInListComponent {
	readonly items = [{ id: 1, label: 'One' }];
}

describe('a drag handle inside a list', () => {
	it('is dressed by the list, although its markup belongs to whoever uses it', () => {
		TestBed.configureTestingModule({
			providers: [
				{
					provide: HubTranslationService,
					useValue: { getTranslation: (key: string) => key, translationObserver: new Subject() }
				}
			]
		});
		const fixture = TestBed.createComponent(TestHandleInListComponent);
		fixture.detectChanges();

		const style = getComputedStyle(fixture.nativeElement.querySelector('.hub-list__drag-handle'));

		expect(style.cursor).toContain('grab');
		expect(style.display).toBe('inline-flex');
	});
});
