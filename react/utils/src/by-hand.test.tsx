import { act, render, renderHook } from '@testing-library/react';
import { Subject } from 'rxjs';
import type { ReactNode } from 'react';
import {
	createHubScrollBar,
	createHubTranslation,
	HUB_TOOLTIP_ADAPTER,
	hubMergeProps,
	hubRunTransition,
	HubTranslationProvider,
	OverlayRef,
	useHubOverflowTooltip,
	useHubTranslation,
	useHubUnwrapAsync,
	type HubTooltipAdapter
} from './index';

/* The Angular tests that look at something only Angular has: the zone, the injected document, a
 * member of a pipe. They ask the same of what React has in its place. */

const viewlessDocument = () => document.implementation.createHTMLDocument('viewless');

describe('SSR safety of the DOM helpers', () => {
	it('runs a transition straight to its end on an element with no view', () => {
		const doc = viewlessDocument();
		const element = doc.body.appendChild(doc.createElement('div'));
		const ended = vi.fn();
		const completed = vi.fn();

		hubRunTransition(element, () => ended, { animation: true, runningTransition: 'continue' }).subscribe(
			undefined,
			completed
		);

		expect(ended).toHaveBeenCalledTimes(1);
		expect(completed).toHaveBeenCalledTimes(1);
	});

	it('hides the scrollbar as a no-op when the document has no view', () => {
		const doc = viewlessDocument();
		const revert = createHubScrollBar(doc).hide();

		expect(doc.body.style.overflow).toBe('');
		expect(doc.body.style.paddingRight).toBe('');
		expect(() => revert()).not.toThrow();
	});

	it('builds the overlay into the injected document, not the global one', () => {
		const doc = viewlessDocument();
		const overlay = new OverlayRef({ hasBackdrop: true }, { document: doc });
		act(() => void overlay.attach(<span>overlay content</span>));

		expect(doc.querySelector('.hub-overlay-container')?.textContent).toBe('overlay content');
		expect(doc.querySelector('.hub-overlay-backdrop')).not.toBeNull();
		expect(document.body.querySelector('.hub-overlay-container')).toBeNull();

		act(() => overlay.dispose());
		expect(doc.querySelector('.hub-overlay-container')).toBeNull();
	});
});

describe('HubTranslationService getTranslation', () => {
	const service = createHubTranslation();

	it('should get simple translation key', () => {
		service.setTranslations({ simple: { key: 'Simple Value' } });
		expect(service.getTranslation('simple.key')).toBe('Simple Value');
	});

	it('should handle nested key paths', () => {
		service.setTranslations({ app: { title: 'My App' } });
		expect(service.getTranslation('app.title')).toBe('My App');
	});
});

describe('TranslatePipe', () => {
	/** A component with one label, over a store that the test changes from outside. */
	const labelled = (dictionary: Record<string, unknown>, key: string) => {
		const store = createHubTranslation();
		store.setTranslations(dictionary);
		const wrapper = ({ children }: { children: ReactNode }) => (
			<HubTranslationProvider store={store}>{children}</HubTranslationProvider>
		);
		const hook = renderHook(({ name }) => useHubTranslation().translate(name), { wrapper, initialProps: { name: key } });
		return { store, ...hook };
	};

	it('updateValue should update value and mark for check', () => {
		const { store, result } = labelled({ greeting: 'Before' }, 'greeting');
		act(() => store.setTranslations({ greeting: 'Updated' }));
		expect(result.current).toBe('Updated');
	});

	it('updateValue should use key as value if translation returns undefined', () => {
		/* As in Angular, a key without a label paints nothing. */
		expect(labelled({}, 'fallback.key').result.current).toBe('');
	});

	it('transform should update on translation observer emission', () => {
		const { store, result } = labelled({ key: 'Initial' }, 'key');
		expect(result.current).toBe('Initial');
		act(() => store.setTranslations({ key: 'Updated' }));
		expect(result.current).toBe('Updated');
	});

	it('transform should unsubscribe from previous translation observer', () => {
		const first = createHubTranslation();
		const second = createHubTranslation();
		first.setTranslations({ key: 'First' });
		second.setTranslations({ key: 'Second' });
		const renders = vi.fn();
		const Label = () => {
			renders();
			return <i>{useHubTranslation().translate('key')}</i>;
		};
		const { container, rerender } = render(
			<HubTranslationProvider store={first}>
				<Label />
			</HubTranslationProvider>
		);
		rerender(
			<HubTranslationProvider store={second}>
				<Label />
			</HubTranslationProvider>
		);
		expect(container.textContent).toBe('Second');

		renders.mockClear();
		act(() => first.setTranslations({ key: 'Late' }));
		expect(renders).not.toHaveBeenCalled();
		expect(container.textContent).toBe('Second');
	});

	it('ngOnDestroy should unsubscribe from translation observer', () => {
		const store = createHubTranslation();
		const stop = vi.fn();
		const subscribe = vi.spyOn(store, 'subscribe').mockReturnValue(stop);
		const { unmount } = renderHook(() => useHubTranslation(), {
			wrapper: ({ children }) => <HubTranslationProvider store={store}>{children}</HubTranslationProvider>
		});
		expect(subscribe).toHaveBeenCalled();
		expect(stop).not.toHaveBeenCalled();
		unmount();
		expect(stop).toHaveBeenCalledTimes(subscribe.mock.calls.length);
	});
});

describe('UnwrapAsyncPipe', () => {
	const unwrapped = (source: unknown) =>
		renderHook(({ from }) => useHubUnwrapAsync(from), { initialProps: { from: source } });

	it('transform should unsubscribe from previous Observable when new Observable is provided', () => {
		const first = new Subject<string>();
		const second = new Subject<string>();
		const { result, rerender } = unwrapped(first);
		expect(first.observed).toBe(true);

		rerender({ from: second });
		expect(first.observed).toBe(false);
		expect(second.observed).toBe(true);

		act(() => {
			first.next('should not update');
			second.next('should update');
		});
		expect(result.current).toBe('should update');
	});

	it('transform should handle switching from Observable to non-Observable value', () => {
		const subject = new Subject<string>();
		const { result, rerender } = unwrapped(subject);
		act(() => subject.next('observable value'));
		expect(result.current).toBe('observable value');

		rerender({ from: 'direct value' as never });
		expect(result.current).toBe('direct value');
		expect(subject.observed).toBe(false);
	});

	it('ngOnDestroy should unsubscribe from Observable on destroy', () => {
		const subject = new Subject<string>();
		const { unmount } = unwrapped(subject);
		expect(subject.observed).toBe(true);
		unmount();
		expect(subject.observed).toBe(false);
	});
});

/** Fakes the layout jsdom does not do, for the elements a selector matches: content over box. */
function stubWidths(widths: Record<string, [content: number, box: number]>): void {
	const read = (element: Element, index: 0 | 1) =>
		Object.entries(widths).find(([selector]) => element.matches(selector))?.[1][index] ?? 0;
	vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (this: Element) {
		return read(this, 0);
	});
	vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(function (this: Element) {
		return read(this, 1);
	});
}

describe('HubOverflowTooltipDirective — where it measures', () => {
	afterEach(() => vi.restoreAllMocks());

	/** Mounts the chip of the Angular test and gives the last label its tooltip was told. */
	const labelOf = (measure?: string): string => {
		const labels: string[] = [];
		const adapter: HubTooltipAdapter = {
			attach: (_, text) => {
				labels.push(text);
				return { update: (next) => labels.push(next), destroy: () => undefined };
			}
		};
		const Chip = () => (
			<div className="chip" {...useHubOverflowTooltip('Quarterly planning review', { measure })}>
				<span className="chip__title">Quarterly planning review</span>
			</div>
		);
		render(
			<HUB_TOOLTIP_ADAPTER.Provider value={adapter}>
				<Chip />
			</HUB_TOOLTIP_ADAPTER.Provider>
		);
		return labels.at(-1) ?? '';
	};

	it('speaks when the measured box is truncated, even though the host is not', () => {
		stubWidths({ '.chip': [200, 200], '.chip__title': [400, 120] });
		expect(labelOf('.chip__title')).toBe('Quarterly planning review');
	});

	it('stays quiet when the measured box fits, even though the host overflows', () => {
		stubWidths({ '.chip': [400, 120], '.chip__title': [100, 100] });
		expect(labelOf('.chip__title')).toBe('');
	});

	it('measures the host when no selector is given, as it always has', () => {
		stubWidths({ '.chip': [400, 120], '.chip__title': [100, 100] });
		expect(labelOf()).toBe('Quarterly planning review');
	});

	it('falls back to the host when the selector matches nothing', () => {
		stubWidths({ '.chip': [400, 120], '.chip__title': [100, 100] });
		expect(labelOf('.not-here')).toBe('Quarterly planning review');
	});
});

describe('Tooltip accessibility [hubOverflowTooltip]', () => {
	afterEach(() => vi.restoreAllMocks());

	it('describes the truncated label it stands in for', () => {
		stubWidths({ span: [320, 80] });
		const Label = () => <span {...useHubOverflowTooltip('Products and services')}>Products and services</span>;
		const { container } = render(<Label />);
		const label = container.querySelector('span')!;

		act(() => void label.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true })));

		const bubble = document.querySelector('.hub-tooltip')!;
		expect(bubble.getAttribute('role')).toBe('tooltip');
		expect(label.getAttribute('aria-describedby')).toBe(bubble.id);
	});
});

describe('what the hooks promise to who uses them', () => {
	it('keeps a tooltip on screen while its element is painted again', () => {
		stubWidths({ button: [320, 80] });
		const own = { current: null as HTMLElement | null };
		const Button = ({ count }: { count: number }) => {
			const tooltip = useHubOverflowTooltip('Save');
			return <button {...hubMergeProps(tooltip, { ref: own })}>{count}</button>;
		};
		const { container, rerender } = render(<Button count={1} />);
		const button = container.querySelector('button')!;
		act(() => void button.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true })));
		const bubble = document.querySelector('.hub-tooltip');
		expect(bubble).not.toBeNull();

		rerender(<Button count={2} />);
		expect(document.querySelector('.hub-tooltip')).toBe(bubble);
		expect(own.current).toBe(button);
		vi.restoreAllMocks();
	});
});
