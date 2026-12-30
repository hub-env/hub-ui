import { act, fireEvent, render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { useHubTooltip } from 'react-hub-ui-utils';
import { HubButton, HubButtonBar, HubDropdownItem } from './index';

/* The bar is folded the way a narrow window folds it: the test says how wide the row and the group are. */

let resize: () => void;
const ran: string[] = [];
const run = (name: string) => () => void ran.push(name);

beforeEach(() => {
	ran.length = 0;
	vi.stubGlobal(
		'ResizeObserver',
		class {
			constructor(callback: () => void) {
				resize = callback;
			}
			observe() {}
			disconnect() {}
		}
	);
});
afterEach(() => vi.unstubAllGlobals());

function Header() {
	return (
		<HubButtonBar
			options={<HubDropdownItem onItemClick={run('option')}>Option</HubDropdownItem>}
			menu={<HubDropdownItem onItemClick={run('archive')}>Archive</HubDropdownItem>}
		>
			<HubButton as="button" variant="outline" onClick={run('export')}>
				<i className="bi bi-download" /> Export
			</HubButton>
			<HubButton as="button" onClick={run('main')}>
				Main
			</HubButton>
			<HubButton as="button" variant="outline" color="danger" onClick={run('delete')}>
				Delete
			</HubButton>
			<HubButton as="button" variant="outline" disabled onClick={run('locked')}>
				Locked
			</HubButton>
			<HubButton as="a" variant="outline" href="#/target">
				Go
			</HubButton>
		</HubButtonBar>
	);
}

function IconOnly() {
	const print = useHubTooltip('Print');
	const archive = useHubTooltip('Tooltip loses');
	return (
		<HubButtonBar>
			<HubButton as="button">Main</HubButton>
			<HubButton as="button" variant="outline" aria-label="History">
				<span className="hub-icon">
					<i className="hub-icon__glyph ph ph-clock" aria-hidden="true">
						clock
					</i>
				</span>
			</HubButton>
			<HubButton as="button" variant="outline" {...print}>
				<i className="ph ph-printer" />
			</HubButton>
			<HubButton as="button" variant="outline" aria-label="Archive" {...archive} />
			<HubButton as="button" variant="outline">
				Plain <i className="ph ph-star">star</i>
			</HubButton>
		</HubButtonBar>
	);
}

function mount(tree: ReactNode = <Header />) {
	const { container } = render(tree);
	const bar = container.querySelector<HTMLElement>('hub-button-bar')!;
	const fold = () => {
		Object.defineProperty(bar.parentElement!, 'clientWidth', { configurable: true, get: () => 700 });
		Object.defineProperty(bar.querySelector('.hub-button-bar__group')!, 'offsetWidth', {
			configurable: true,
			get: () => 600
		});
		act(() => resize());
	};
	return { bar, fold };
}

const texts = (elements: Iterable<Element>) => [...elements].map((el) => (el.textContent ?? '').trim());
const visible = (bar: HTMLElement) => texts(bar.querySelectorAll('[data-hub-button-bar-id]:not(.hub-button-bar__folded)'));
const more = (bar: HTMLElement) => bar.querySelector<HTMLElement>('[data-hub-button-bar-more]')!;
const caret = (bar: HTMLElement) => bar.querySelector<HTMLElement>('.hub-button-bar__caret');

function open(trigger: HTMLElement): HTMLElement[] {
	fireEvent.click(trigger);
	return [...document.body.querySelectorAll<HTMLElement>('hub-dropdown-item')];
}
const entry = (items: HTMLElement[], text: string) => items.find((el) => el.textContent?.trim() === text)!;
const choose = (items: HTMLElement[], text: string) => fireEvent.click(entry(items, text).querySelector('button')!);

describe('HubButtonBarComponent', () => {
	describe('wide', () => {
		it('opens the options from the caret', () => {
			const { bar } = mount();

			expect(texts(open(caret(bar)!))).toEqual(['Option']);
		});

		it('lists only the menu template in the menu', () => {
			const { bar } = mount();

			expect(texts(open(more(bar)))).toEqual(['Archive']);
		});
	});

	describe('folded', () => {
		it('keeps only the main button and lists options, folded buttons and the menu, in that order', () => {
			const { bar, fold } = mount();
			fold();

			expect(visible(bar)).toEqual(['Main']);
			expect(caret(bar)).toBeNull();
			expect(texts(open(more(bar)))).toEqual(['Option', 'Export', 'Delete', 'Locked', 'Go', 'Archive']);
		});

		it("takes each entry's icon and colour from its button", () => {
			const { bar, fold } = mount();
			fold();
			const items = open(more(bar));

			expect(entry(items, 'Export').querySelector('i')?.className).toContain('bi-download');
			expect(entry(items, 'Delete').className).toContain('danger');
		});

		it('names an icon-only button by its aria-label, then by its tooltip, and keeps its icon', () => {
			const { bar, fold } = mount(<IconOnly />);
			fold();
			const items = open(more(bar));

			expect(texts(items)).toEqual(['History', 'Print', 'Archive', 'Plain']);
			expect(items[0].querySelector('i')?.className).toBe('ph ph-clock');
			expect(items[1].querySelector('i')?.className).toBe('ph ph-printer');
			expect(items[2].querySelector('i')).toBeNull();
		});

		it('draws a hold-to-confirm button as a refused entry, since a click cannot hold', () => {
			const { bar, fold } = mount(
				<HubButtonBar>
					<HubButton as="button">Main</HubButton>
					<HubButton as="button" variant="outline" color="danger" holdToConfirm>
						Delete
					</HubButton>
				</HubButtonBar>
			);
			fold();
			const items = open(more(bar));

			expect(texts(items)).toEqual(['Delete']);
			expect(items[0].querySelector('button')!.disabled).toBe(true);
		});

		it("runs the button's own click handler from its entry", () => {
			const { bar, fold } = mount();
			fold();
			choose(open(more(bar)), 'Export');

			expect(ran).toEqual(['export']);
		});

		it('keeps a disabled button inert from the menu', () => {
			const { bar, fold } = mount();
			fold();
			choose(open(more(bar)), 'Locked');

			expect(ran).toEqual([]);
		});

		it("follows a folded routerLink through the button's own link", async () => {
			const { bar, fold } = mount();
			fold();
			choose(open(more(bar)), 'Go');
			await vi.waitFor(() => expect(window.location.hash).toBe('#/target'));
		});

		it('survives the FLIP path when the Web Animations API is missing', () => {
			const original = Element.prototype.animate;
			(Element.prototype as any).animate = undefined;
			try {
				const { bar, fold } = mount();
				fold();

				expect(visible(bar)).toEqual(['Main']);
			} finally {
				Element.prototype.animate = original;
			}
		});
	});

	it('folds every button, options included, when none is solid', () => {
		const { bar, fold } = mount(
			<HubButtonBar options={<HubDropdownItem>Option</HubDropdownItem>}>
				<HubButton as="button" variant="outline">
					A
				</HubButton>
				<HubButton as="button" variant="ghost">
					B
				</HubButton>
			</HubButtonBar>
		);

		expect(caret(bar)).toBeNull();
		fold();

		expect(visible(bar)).toEqual([]);
		expect(texts(open(more(bar)))).toEqual(['Option', 'A', 'B']);
	});
});
