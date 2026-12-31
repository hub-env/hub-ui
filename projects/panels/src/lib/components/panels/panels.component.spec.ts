import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import type { PanelChangeEvent, PanelsType } from '../../models/panels.types';
import { HubPanelComponent } from '../panel/panel.component';
import { HubPanelsComponent } from './panels.component';

@Component({
	standalone: true,
	imports: [HubPanelsComponent, HubPanelComponent],
	template: `
		<hub-panels [type]="type" [multiple]="multiple" (panelChange)="onPanelChange($event)">
			<hub-panel heading="One" value="one">Uno</hub-panel>
			<hub-panel heading="Two" value="two" [disabled]="twoDisabled">Dos</hub-panel>
			<hub-panel heading="Three" value="three" removable>Tres</hub-panel>
		</hub-panels>
	`
})
class HostComponent {
	type: PanelsType = 'tabs';
	multiple = false;
	twoDisabled = false;
	readonly changes: PanelChangeEvent[] = [];

	onPanelChange(event: PanelChangeEvent): void {
		this.changes.push(event);
	}
}

@Component({
	standalone: true,
	imports: [HubPanelsComponent, HubPanelComponent],
	template: `
		<hub-panels type="accordion">
			<hub-panel heading="Outer one" [active]="true">
				<hub-panels type="accordion">
					<hub-panel heading="Inner one">a</hub-panel>
					<hub-panel heading="Inner two">b</hub-panel>
				</hub-panels>
			</hub-panel>
			<hub-panel heading="Outer two">c</hub-panel>
		</hub-panels>
	`
})
class NestedHostComponent {}

/** Inputs that change on a rendered container, and a strip where every panel can be removed. */
@Component({
	standalone: true,
	imports: [HubPanelsComponent, HubPanelComponent],
	template: `
		<hub-panels [multiple]="multiple()" [scrollable]="scrollable()">
			<hub-panel heading="One" removable>Uno</hub-panel>
			<hub-panel heading="Two" removable>Dos</hub-panel>
			<hub-panel heading="Three" removable>Tres</hub-panel>
			<hub-panel heading="Four" removable>Cuatro</hub-panel>
		</hub-panels>
	`
})
class ChangingHostComponent {
	readonly multiple = signal(false);
	readonly scrollable = signal(false);
}

/** Settles `afterNextRender` + `queueMicrotask` housekeeping. */
async function settle(fixture: ComponentFixture<HostComponent>): Promise<void> {
	fixture.detectChanges();
	await fixture.whenStable();
	fixture.detectChanges();
}

describe('HubPanelsComponent', () => {
	let fixture: ComponentFixture<HostComponent>;
	let host: HostComponent;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [HostComponent],
			providers: [provideRouter([])]
		}).compileComponents();

		fixture = TestBed.createComponent(HostComponent);
		host = fixture.componentInstance;
	});

	function navLinks(): HTMLButtonElement[] {
		return Array.from(fixture.nativeElement.querySelectorAll('.hub-panels__nav-link'));
	}

	function headerGroups(): HTMLElement[] {
		return Array.from(fixture.nativeElement.querySelectorAll('.hub-panels__multiple-block .hub-panels__nav'));
	}

	it('scrolls the strip, and only the strip, until the active tab is inside', async () => {
		await settle(fixture);
		const scroller = fixture.nativeElement.querySelector('.hub-panels__nav-scroller') as HTMLElement;
		const tabs = Array.from(fixture.nativeElement.querySelectorAll('.hub-panels__nav-item')) as HTMLElement[];
		Object.defineProperties(scroller, {
			clientWidth: { value: 100 },
			scrollWidth: { value: 240 },
			scrollLeft: { value: 0, writable: true }
		});
		scroller.getBoundingClientRect = () => ({ left: 0, right: 100, width: 100 }) as DOMRect;
		tabs[2].getBoundingClientRect = () => ({ left: 160, right: 240, width: 80 }) as DOMRect;

		navLinks()[2].click();
		await settle(fixture);

		expect(scroller.scrollLeft).toBe(140);
	});

	describe('a rendered strip', () => {
		let changing: ComponentFixture<ChangingHostComponent>;

		const all = (selector: string) => Array.from(changing.nativeElement.querySelectorAll(selector)) as HTMLElement[];
		const repaint = async () => {
			changing.detectChanges();
			await changing.whenStable();
			changing.detectChanges();
		};

		beforeEach(async () => {
			changing = TestBed.createComponent(ChangingHostComponent);
			await repaint();
		});

		it('hands the focus to the tab after the removed one, and before it from the last', async () => {
			const focused = () => document.activeElement?.textContent?.trim();
			const remove = async (index: number) => {
				all('.hub-panels__remove-btn')[index].click();
				await repaint();
			};

			await remove(1);
			expect(focused()).toBe('Three');
			await remove(0);
			expect(focused()).toBe('Three');
			await remove(1);
			expect(focused()).toBe('Three');
		});

		it('keeps the panels painted when `multiple` changes', async () => {
			const shown = () => all('.hub-panels__panel--active').map((panel) => panel.textContent?.trim());

			changing.componentInstance.multiple.set(true);
			await repaint();
			await vi.waitFor(() => expect(all('.hub-panels__multiple-pane-host .hub-panels__panel').length).toBe(1));
			all('.hub-panels__nav-link')[2].click();
			await repaint();
			expect(shown()).toEqual(['Uno', 'Tres']);

			changing.componentInstance.multiple.set(false);
			await repaint();
			await vi.waitFor(() => expect(shown()).toEqual(['Uno']));
			expect(all('.hub-panels__nav-link[aria-selected="true"]').length).toBe(1);
		});

		it('offers to scroll forward only when there is something to scroll', async () => {
			const scroller = all('.hub-panels__nav-scroller')[0];
			Object.defineProperties(scroller, { offsetWidth: { value: 300 }, scrollWidth: { value: 300 } });
			// jsdom leaves both empty, and the measure of the frame subtracts them.
			scroller.style.padding = '0px';
			scroller.style.border = '0px solid';

			changing.componentInstance.scrollable.set(true);
			await repaint();
			await repaint();

			expect(all('.hub-panels__scroll-btn').length).toBe(0);
		});

		it('scrolls a strip written from right to left, where the browser counts down from zero', async () => {
			const scroller = all('.hub-panels__nav-scroller')[0];
			Object.defineProperties(scroller, { offsetWidth: { value: 100 }, scrollWidth: { value: 300 } });
			scroller.style.cssText = 'padding: 0px; border: 0px solid; direction: rtl';
			let position = 0;
			Object.defineProperty(scroller, 'scrollLeft', { get: () => position, set: (value) => (position = value) });
			const press = async (way: string) => {
				const button = all(`.hub-panels__scroll-btn--${way}`)[0];
				button.style.cssText = 'padding: 0px; border: 0px solid';
				button.click();
				scroller.dispatchEvent(new Event('scroll'));
				await repaint();
			};
			const offered = () => all('.hub-panels__scroll-btn').map((button) => button.className.split('--')[1]);

			changing.componentInstance.scrollable.set(true);
			await repaint();
			await repaint();
			expect(offered()).toEqual(['forward']);

			await press('forward');
			expect(position).toBe(-100);
			expect(offered()).toEqual(['backward', 'forward']);

			await press('forward');
			expect(position).toBe(-200);
			expect(offered()).toEqual(['backward']);

			await press('backward');
			expect(position).toBe(-100);
		});
	});

	function multipleBlocks(): HTMLElement[] {
		return Array.from(fixture.nativeElement.querySelectorAll('.hub-panels__multiple-block'));
	}

	it('counts only the headers of its own accordion with the arrows, Home and End', async () => {
		const nested = TestBed.createComponent(NestedHostComponent);
		nested.detectChanges();
		await nested.whenStable();
		nested.detectChanges();
		const header = (name: string) =>
			(Array.from(nested.nativeElement.querySelectorAll('.hub-panels__accordion-btn')) as HTMLButtonElement[]).find(
				(button) => button.textContent?.trim() === name
			)!;
		const press = (from: string, key: string) => {
			header(from).focus();
			header(from).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
			return document.activeElement?.textContent?.trim();
		};

		expect(press('Outer one', 'ArrowDown')).toBe('Outer two');
		expect(press('Outer two', 'ArrowUp')).toBe('Outer one');
		expect(press('Outer one', 'End')).toBe('Outer two');
		expect(press('Outer two', 'Home')).toBe('Outer one');
		expect(press('Inner one', 'ArrowDown')).toBe('Inner two');
		expect(press('Inner two', 'ArrowDown')).toBe('Inner one');
		expect(press('Inner one', 'End')).toBe('Inner two');
		expect(press('Inner two', 'Home')).toBe('Inner one');
	});

	it('leaves the panels of an accordion written inside one of its own alone', async () => {
		const nested = TestBed.createComponent(NestedHostComponent);
		const repaint = async () => {
			nested.detectChanges();
			await nested.whenStable();
			nested.detectChanges();
		};
		await repaint();
		const header = (name: string) =>
			(Array.from(nested.nativeElement.querySelectorAll('.hub-panels__accordion-btn')) as HTMLButtonElement[]).find(
				(button) => button.textContent?.trim() === name
			)!;

		header('Inner one').click();
		await repaint();
		header('Outer two').click();
		await repaint();

		expect(header('Inner one').getAttribute('aria-expanded')).toBe('true');
		expect(header('Outer one').getAttribute('aria-expanded')).toBe('false');
	});

	it('renders one nav link per panel in tabs view', async () => {
		await settle(fixture);
		expect(navLinks().length).toBe(3);
		expect(fixture.nativeElement.querySelector('.hub-panels__nav--tabs')).toBeTruthy();
	});

	it('activates the first enabled panel by default', async () => {
		await settle(fixture);
		expect(navLinks()[0].classList).toContain('hub-panels__nav-link--active');
	});

	it('activates a panel on click and emits panelChange', async () => {
		await settle(fixture);
		navLinks()[2].click();
		await settle(fixture);

		expect(navLinks()[2].classList).toContain('hub-panels__nav-link--active');
		expect(navLinks()[0].classList).not.toContain('hub-panels__nav-link--active');
		expect(host.changes.at(-1)?.current.heading()).toBe('Three');
	});

	it('does not activate a disabled panel', async () => {
		host.twoDisabled = true;
		await settle(fixture);

		const before = host.changes.length;
		navLinks()[1].click();
		await settle(fixture);

		expect(navLinks()[1].classList).not.toContain('hub-panels__nav-link--active');
		expect(host.changes.length).toBe(before);
	});

	it('applies the pills modifier when type is pills', async () => {
		host.type = 'pills';
		await settle(fixture);
		expect(fixture.nativeElement.querySelector('.hub-panels__nav--pills')).toBeTruthy();
	});

	describe('semantic-or-literal strip accent', () => {
		it('resolves a semantic variant to its sys token with a raw fallback', () => {
			const accentFixture = TestBed.createComponent(HubPanelsComponent);
			accentFixture.componentRef.setInput('variant', 'primary');
			accentFixture.detectChanges();

			expect(accentFixture.nativeElement.style.getPropertyValue('--hub-panels-accent')).toBe(
				'var(--hub-sys-color-primary, primary)'
			);
		});

		it('passes a literal colour through unchanged', () => {
			const accentFixture = TestBed.createComponent(HubPanelsComponent);
			accentFixture.componentRef.setInput('variant', '#ff0000');
			accentFixture.detectChanges();

			expect(accentFixture.nativeElement.style.getPropertyValue('--hub-panels-accent')).toBe('#ff0000');
		});
	});

	describe('multiple selection (tabs)', () => {
		beforeEach(() => {
			host.multiple = true;
		});

		it('starts with no open pane when no form value is bound', async () => {
			await settle(fixture);

			const open = fixture.nativeElement.querySelectorAll('.hub-panels__panel--active');
			expect(open.length).toBe(0);
			expect(multipleBlocks().length).toBe(1);
		});

		it('splits the strip into header groups started by active tabs', async () => {
			await settle(fixture);
			navLinks()[0].click();
			navLinks()[2].click();
			await settle(fixture);

			expect(multipleBlocks().length).toBe(2);
			expect(headerGroups()[0].textContent?.replace(/\s+/g, ' ').trim()).toBe('One Two');
			expect(headerGroups()[1].textContent?.replace(/\s+/g, ' ').trim()).toBe('Three ×');
		});

		it('includes leading inactive tabs in the first active block', async () => {
			await settle(fixture);
			navLinks()[1].click();
			await settle(fixture);

			expect(multipleBlocks().length).toBe(1);
			expect(headerGroups()[0].textContent?.replace(/\s+/g, ' ').trim()).toBe('One Two Three ×');
			expect(navLinks()[1].classList).toContain('hub-panels__nav-link--active');
			expect(navLinks()[0].classList).not.toContain('hub-panels__nav-link--active');
		});

		it('toggles an active block closed and merges its headers into the previous block', async () => {
			await settle(fixture);
			navLinks()[0].click();
			navLinks()[2].click();
			await settle(fixture);

			navLinks()[2].click();
			await settle(fixture);

			expect(multipleBlocks().length).toBe(1);
			expect(headerGroups()[0].textContent?.replace(/\s+/g, ' ').trim()).toBe('One Two Three ×');
			expect(navLinks()[2].classList).not.toContain('hub-panels__nav-link--active');
		});

		it('applies the minimum block width to each visible multiple block', async () => {
			await settle(fixture);
			navLinks()[0].click();
			navLinks()[2].click();
			await settle(fixture);

			const firstBlock = multipleBlocks()[0];
			expect(getComputedStyle(firstBlock).minWidth).toBe('var(--hub-panels-pane-min-width)');
		});
	});

	describe('removable ✕ button (strip)', () => {
		function removeButtons(): HTMLButtonElement[] {
			return Array.from(fixture.nativeElement.querySelectorAll('.hub-panels__remove-btn'));
		}

		it('renders a real, labelled button — never nested inside the tab button', async () => {
			await settle(fixture);

			const removeBtn = removeButtons()[0];
			expect(removeBtn).toBeTruthy();
			expect(removeBtn.tagName).toBe('BUTTON');
			expect(removeBtn.type).toBe('button');
			expect(removeBtn.getAttribute('aria-label')).toBe('Remove panel');
			expect(removeBtn.hasAttribute('aria-hidden')).toBe(false);
			// Sibling of the tab button inside the same nav item: a control nested
			// in another control is invalid HTML and unreachable by keyboard.
			expect(removeBtn.closest('.hub-panels__nav-link')).toBeNull();
			expect(removeBtn.closest('.hub-panels__nav-item')).not.toBeNull();
		});

		it('removes the panel on click without selecting it', async () => {
			await settle(fixture);
			expect(navLinks().length).toBe(3);

			removeButtons()[0].click();
			await settle(fixture);

			expect(navLinks().length).toBe(2);
			expect(navLinks()[0].classList).toContain('hub-panels__nav-link--active');
			// Removing never activates the removed tab: no panelChange fired.
			expect(host.changes.length).toBe(0);
		});

		it('is focusable and activates with Enter like any native button', async () => {
			await settle(fixture);

			const removeBtn = removeButtons()[0];
			removeBtn.focus();
			expect(document.activeElement).toBe(removeBtn);

			// A native <button> turns Enter into a click through UA behaviour that
			// synthetic events cannot trigger: assert no handler swallows the key,
			// then fire the click the browser would produce.
			const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
			removeBtn.dispatchEvent(enter);
			expect(enter.defaultPrevented).toBe(false);
			removeBtn.click();
			await settle(fixture);

			expect(navLinks().length).toBe(2);
		});

		it('leaves the tablist roving tabindex untouched', async () => {
			await settle(fixture);

			// Roving pattern intact: only the active tab is tabbable.
			expect(navLinks()[0].hasAttribute('tabindex')).toBe(false);
			expect(navLinks()[1].getAttribute('tabindex')).toBe('-1');
			expect(navLinks()[2].getAttribute('tabindex')).toBe('-1');
			// The ✕ is not a tab and never joins the roving order.
			expect(removeButtons()[0].hasAttribute('role')).toBe(false);
			expect(removeButtons()[0].hasAttribute('tabindex')).toBe(false);
		});

		it('hands focus to the closest remaining header after removal', async () => {
			await settle(fixture);
			removeButtons()[0].click();
			await settle(fixture);

			expect(document.activeElement).toBe(navLinks().at(-1));
		});
	});

	describe('accordion view', () => {
		beforeEach(() => {
			host.type = 'accordion';
		});

		function accordionButtons(): HTMLButtonElement[] {
			return Array.from(fixture.nativeElement.querySelectorAll('.hub-panels__accordion-btn'));
		}

		it('renders disclosure headers and no tablist', async () => {
			await settle(fixture);
			expect(accordionButtons().length).toBe(3);
			expect(fixture.nativeElement.querySelector('.hub-panels__nav')).toBeNull();
		});

		it('starts with every panel collapsed', async () => {
			await settle(fixture);
			for (const button of accordionButtons()) {
				expect(button.classList).toContain('hub-panels__accordion-btn--collapsed');
			}
		});

		it('opens a single panel at a time by default', async () => {
			await settle(fixture);
			accordionButtons()[0].click();
			await settle(fixture);
			accordionButtons()[2].click();
			await settle(fixture);

			expect(accordionButtons()[0].classList).toContain('hub-panels__accordion-btn--collapsed');
			expect(accordionButtons()[2].classList).not.toContain('hub-panels__accordion-btn--collapsed');
		});

		it('keeps several panels open with multiple', async () => {
			host.multiple = true;
			await settle(fixture);
			accordionButtons()[0].click();
			accordionButtons()[1].click();
			await settle(fixture);

			expect(accordionButtons()[0].classList).not.toContain('hub-panels__accordion-btn--collapsed');
			expect(accordionButtons()[1].classList).not.toContain('hub-panels__accordion-btn--collapsed');
		});
	});
});
