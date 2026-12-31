import { RendererFactory2, RendererStyleFlags2 } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StepperThemeService } from './stepper-theme-service';

/** Without it the renderer assigns the property to `style`, which drops custom properties. */
const DASH_CASE = RendererStyleFlags2.DashCase;

describe('StepperThemeService', () => {
	let setStyle: ReturnType<typeof vi.fn>;
	let service: StepperThemeService;

	beforeEach(() => {
		setStyle = vi.fn();
		TestBed.configureTestingModule({
			providers: [
				{
					provide: RendererFactory2,
					useValue: { createRenderer: () => ({ setStyle }) }
				}
			]
		});

		service = TestBed.inject(StepperThemeService);
	});

	it('namespaces every token under --hub-stepper- on the document element', () => {
		service.setTheme({ accent: 'rebeccapurple', 'nav-gap': '1.5rem' });

		expect(setStyle).toHaveBeenCalledTimes(2);
		expect(setStyle).toHaveBeenCalledWith(document.documentElement, '--hub-stepper-accent', 'rebeccapurple', DASH_CASE);
		expect(setStyle).toHaveBeenCalledWith(document.documentElement, '--hub-stepper-nav-gap', '1.5rem', DASH_CASE);
	});

	it('writes nothing when the theme map is empty', () => {
		service.setTheme({});

		expect(setStyle).not.toHaveBeenCalled();
	});
});
