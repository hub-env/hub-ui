import { act, render } from '@testing-library/react';
import type { HubNavItem } from '../../../projects/nav/src/models/nav-item.model';
import { HubNav } from './nav';

describe('HubNavComponent outOfViewHint', () => {
	const items: HubNavItem[] = [
		{
			id: 'docs',
			label: 'Docs',
			type: 'dropdown',
			children: [{ id: 'start', label: 'Getting started', type: 'link', route: '/docs/start' }]
		}
	];

	const box = (top: number, height: number) =>
		({ top, bottom: top + height, left: 0, right: 100, width: 100, height, x: 0, y: top }) as DOMRect;

	beforeEach(() => {
		window.matchMedia = vi
			.fn()
			.mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() });
		/* A list of 200px with its active rows below it, which is when the pill names one. */
		const active = (element: Element) => element.classList.contains('hub-nav-item--active');
		vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
			return active(this) ? box(400, 40) : box(0, 200);
		});
		vi.spyOn(Element.prototype, 'getClientRects').mockImplementation(function (this: Element) {
			return [this.getBoundingClientRect()] as unknown as DOMRectList;
		});
	});

	afterEach(() => vi.restoreAllMocks());

	it.each([
		['panel', false],
		['accordion', true]
	] as const)('in %s mode the root pill descends: %s', async (verticalExpandMode, descends) => {
		const { container } = render(
			<HubNav
				items={items}
				activeItemId="start"
				config={{ orientation: 'vertical', collapseBreakpoint: 0, outOfViewHint: 'always', verticalExpandMode }}
			/>
		);
		await act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));

		const button = container.querySelector('.hub-nav__primary-column .hub-nav-active-hint__button');
		expect(button?.getAttribute('aria-label')).toBe(descends ? 'Scroll to Getting started' : 'Scroll to Docs');
	});
});
