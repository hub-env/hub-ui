import { ComponentFixture, TestBed } from '@angular/core/testing';
import { compile } from 'sass';
import { HubDropdownComponent } from './dropdown/dropdown.component';

/**
 * The two dropdown panels of the table float (an overlay and a body-level absolute box), so they
 * follow the ds glass layer with a blur. Opaque fallbacks keep them unchanged when the layer is off.
 */
describe('paginable dropdown glass layer', () => {
	function rule(css: string, selector: string): string {
		return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
			.filter(([, sel]) =>
				sel
					.split(';')
					.pop()!
					.split(',')
					.some((s) => s.trim() === selector)
			)
			.map(([, , body]) => body)
			.join('\n');
	}

	const dir = 'projects/paginable/src/lib/components';
	const cases: [string, string, string][] = [
		['dropdown', `${dir}/dropdown/dropdown.component.scss`, '.hub-dropdown__menu'],
		[
			'table dropdown',
			`${dir}/paginable-table-dropdown/paginable-table-dropdown.component.scss`,
			'.hub-table-dropdown__menu'
		]
	];

	for (const [name, path, selector] of cases) {
		it(`tints and blurs the ${name} panel with neutral fallbacks`, () => {
			const declarations = rule(compile(path).css, selector);

			expect(declarations).toContain('var(--hub-sys-glass-opacity, 100%)');
			expect(declarations).toContain('var(--hub-sys-glass-sheen, none)');
			expect(declarations).toContain('var(--hub-sys-glass-filter, none)');
			expect(declarations).toContain('var(--hub-sys-glass-rim');
		});
	}

	it('marks the dropdown panel as a glass surface', async () => {
		await TestBed.configureTestingModule({ imports: [HubDropdownComponent] }).compileComponents();
		const fixture: ComponentFixture<HubDropdownComponent> = TestBed.createComponent(HubDropdownComponent);
		fixture.detectChanges();

		const view = fixture.componentInstance.dropdownContent().createEmbeddedView({});
		view.detectChanges();
		const menu = (view.rootNodes as HTMLElement[]).find((n) => n.classList?.contains('hub-dropdown__menu'));

		expect(menu!.classList).toContain('hub-glass-surface');
		view.destroy();
	});
});
