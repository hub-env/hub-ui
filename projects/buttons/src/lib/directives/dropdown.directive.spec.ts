import { Component, inject, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { OverlayRef } from 'ng-hub-ui-utils';
import { HubDropdownDirective } from './dropdown.directive';
import { DROPDOWN_CONTEXT } from '../tokens/dropdown.token';

@Component({
	standalone: true,
	imports: [HubDropdownDirective],
	template: `
		<button [hubDropdown]="tpl" #trigger="hubDropdown">Open</button>
		<ng-template #tpl><div class="panel">Panel content</div></ng-template>
	`
})
class TestHostComponent {}

describe('HubDropdownDirective', () => {
	let fixture: ComponentFixture<TestHostComponent>;
	let directive: HubDropdownDirective;

	beforeEach(async () => {
		await TestBed.configureTestingModule({ imports: [TestHostComponent] }).compileComponents();
		fixture = TestBed.createComponent(TestHostComponent);
		fixture.detectChanges();
		directive = fixture.debugElement.query(By.directive(HubDropdownDirective)).injector.get(HubDropdownDirective);
	});

	it('should create the directive', () => {
		expect(directive).toBeTruthy();
	});

	it('should be closed by default', () => {
		expect(directive.isOpen()).toBe(false);
	});

	it('should open on open()', () => {
		directive.open();
		expect(directive.isOpen()).toBe(true);
	});

	it('should close on close()', () => {
		directive.open();
		directive.close();
		expect(directive.isOpen()).toBe(false);
	});

	it('should toggle on toggle()', () => {
		directive.toggle();
		expect(directive.isOpen()).toBe(true);
		directive.toggle();
		expect(directive.isOpen()).toBe(false);
	});

	it('should emit opened output when opened', () => {
		const spy = vi.fn();
		directive.opened.subscribe(spy);
		directive.open();
		expect(spy).toHaveBeenCalledTimes(1);
	});

	/**
	 * The panel closes on Escape or an outside click — never on a backdrop, because
	 * there is none. The overlay is created without `hasBackdrop`, so nothing dims or blocks
	 * the page behind an open menu. Pinned here because the READMEs and the documentation site
	 * promised a backdrop close for eleven versions while the directive registered a handler
	 * the overlay could never call: with no backdrop element there is no backdrop click.
	 */
	describe('backdrop', () => {
		it('should mount no backdrop element while open', () => {
			directive.open();

			expect(document.querySelector('.hub-overlay-backdrop')).toBeNull();

			directive.close();
		});

		it('should register no backdrop-click handler', () => {
			const onBackdropClick = vi.spyOn(OverlayRef.prototype, 'onBackdropClick');

			directive.open();

			expect(onBackdropClick).not.toHaveBeenCalled();

			directive.close();
			onBackdropClick.mockRestore();
		});
	});
});

@Component({
	selector: 'app-closer',
	standalone: true,
	template: `<button type="button" class="closer" (click)="dropdown.close()">Done</button>`
})
class CloserComponent {
	readonly dropdown = inject(DROPDOWN_CONTEXT);
}

@Component({
	standalone: true,
	imports: [HubDropdownDirective, CloserComponent],
	template: `
		<button type="button" class="outside" (click)="open.set(true)">From outside</button>
		<button type="button" class="trigger" [hubDropdown]="tpl" [(isOpen)]="open" [closeOnSelect]="false">Menu</button>
		<ng-template #tpl>
			<div class="panel"><app-closer /></div>
		</ng-template>
	`
})
class BoundHostComponent {
	readonly open = signal(false);
}

describe('HubDropdownDirective with isOpen bound from outside', () => {
	let fixture: ComponentFixture<BoundHostComponent>;
	let directive: HubDropdownDirective;

	/** Panels on the page, orphaned ones included. */
	const panels = () => document.body.querySelectorAll('.panel').length;

	/** Writes the bound value and lets the page follow it. */
	async function bind(open: boolean): Promise<void> {
		fixture.componentInstance.open.set(open);
		fixture.detectChanges();
		await fixture.whenStable();
	}

	beforeEach(async () => {
		await TestBed.configureTestingModule({ imports: [BoundHostComponent] }).compileComponents();
		fixture = TestBed.createComponent(BoundHostComponent);
		fixture.detectChanges();
		directive = fixture.debugElement.query(By.directive(HubDropdownDirective)).injector.get(HubDropdownDirective);
	});

	afterEach(() => fixture.destroy());

	it('opens and closes the panel as the value changes', async () => {
		await bind(true);
		expect(panels()).toBe(1);

		await bind(false);
		expect(panels()).toBe(0);
	});

	it('leaves no panel behind after being closed from outside while open', async () => {
		directive.open();
		fixture.detectChanges();

		await bind(false);
		directive.open();
		fixture.detectChanges();

		expect(panels()).toBe(1);
	});

	it('closes on close() whatever isOpen says, and tells once the panel is gone', () => {
		const closed: number[] = [];
		directive.closed.subscribe(() => closed.push(panels()));
		directive.open();
		directive.isOpen.set(false);

		directive.close();

		expect(panels()).toBe(0);
		expect(closed).toEqual([0]);
	});

	it('stays open after the click of the control that opened it', async () => {
		(fixture.nativeElement.querySelector('.outside') as HTMLElement).addEventListener('click', () => {
			fixture.componentInstance.open.set(true);
			fixture.detectChanges();
		});

		(fixture.nativeElement.querySelector('.outside') as HTMLElement).click();
		await fixture.whenStable();

		expect(panels()).toBe(1);
	});

	it('provides DROPDOWN_CONTEXT to the content of its panel', async () => {
		await bind(true);

		(document.body.querySelector('.closer') as HTMLElement).click();
		fixture.detectChanges();

		expect(panels()).toBe(0);
		expect(fixture.componentInstance.open()).toBe(false);
	});
});
