import { act, render } from '@testing-library/react';
import { createRef, useRef, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { hubMergeRefs } from 'react-hub-ui-utils';
import type { HubNavItem } from '../../../projects/nav/src/models/nav-item.model';
import { HubNav, type HubNavHandle } from './nav';
import { useHubNavScrollSpy, useHubNavScrollSpySection, type HubNavScrollSpy } from './scroll-spy';

/** jsdom ships no `IntersectionObserver`; the spy builds one as soon as it finds sections. */
class IntersectionObserverStub {
	observe(): void {}
	unobserve(): void {}
	disconnect(): void {}
}

describe('hubNavScrollSpy — bound to a nav and to a scroll container', () => {
	const items: HubNavItem[] = [
		{ id: 'intro', label: 'Intro', type: 'link' },
		{ id: 'usage', label: 'Usage', type: 'link' },
		{ id: 'api', label: 'API', type: 'link' }
	];
	let spy: HubNavScrollSpy<HTMLDivElement>;

	function Section({ id }: { id: string }) {
		return <section id={id} {...useHubNavScrollSpySection(id)} />;
	}

	function Page() {
		const nav = createRef<HubNavHandle>();
		const [body, setBody] = useState<HTMLDivElement | null>(null);
		spy = useHubNavScrollSpy<HTMLDivElement>(true, { nav, offset: 0, scrollContainer: body, clickSettleMs: 60 });
		return (
			<>
				<HubNav ref={nav} items={items} />
				<div ref={hubMergeRefs<HTMLDivElement>(spy.ref, setBody)} className="page-body">
					<Section id="intro" />
					<Section id="usage" />
					<Section id="api" />
				</div>
			</>
		);
	}

	beforeEach(() => {
		window.matchMedia = vi
			.fn()
			.mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() });
		vi.stubGlobal('IntersectionObserver', IntersectionObserverStub);
		Element.prototype.scrollIntoView = vi.fn();
		Element.prototype.scrollTo = vi.fn();
	});

	afterEach(() => vi.unstubAllGlobals());

	/** The two animation frames the spy waits for before it reads the page. */
	const afterFrames = () =>
		act(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));

	it('marks the bound nav entry for the section under the reader, leaving the URL alone', async () => {
		const { container } = render(<Page />);
		await afterFrames();
		const before = window.location.href;

		act(() => void spy.scrollTo('usage', 'auto'));

		expect(container.querySelector('[data-item-id="usage"]')!.classList).toContain('hub-nav-item--active');
		expect(window.location.href).toBe(before);
	});

	it('holds the section a click chose while the settle period runs, then lets go', async () => {
		const { container } = render(<Page />);
		await afterFrames();
		const body = container.querySelector('.page-body')!;
		/* The reader moves: a wheel gesture and the scroll it causes. */
		const scroll = async () => {
			act(() => {
				window.dispatchEvent(new Event('wheel'));
				body.dispatchEvent(new Event('scroll'));
			});
			await afterFrames();
		};

		act(() => void spy.scrollTo('intro', 'auto'));
		await scroll();
		expect(spy.activeSectionId).toBe('intro');

		await act(() => new Promise<void>((resolve) => setTimeout(resolve, 90)));
		await scroll();
		expect(spy.activeSectionId).toBe('api');
	});

	it('binds to a nav that appears after the spy', () => {
		function Late({ shown }: { shown: boolean }) {
			const nav = useRef<HubNavHandle>(null);
			const late = useHubNavScrollSpy<HTMLDivElement>(true, { nav });
			return (
				<>
					{shown && <HubNav ref={nav} items={items} />}
					<div ref={late.ref}>
						<Section id="usage" />
					</div>
				</>
			);
		}
		window.scrollTo = vi.fn();
		const view = render(<Late shown={false} />);
		view.rerender(<Late shown />);
		act(() => view.container.querySelector<HTMLElement>('[data-item-id="usage"] .hub-nav-item__link')!.click());

		expect(window.scrollTo).toHaveBeenCalled();
		expect(view.container.querySelector('[data-item-id="usage"]')!.classList).toContain('hub-nav-item--active');
	});

	it('paints on the server without looking for a page', () => {
		const html = renderToString(<Page />);

		expect(html).toContain('data-hub-nav-scroll-spy-section="intro"');
		expect(spy.activeSectionId).toBeNull();
		expect(spy.scrollTo('intro')).toBe(false);
	});
});
