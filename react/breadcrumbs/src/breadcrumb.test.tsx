import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { compileString } from 'sass';
import { act, createRef, StrictMode, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import {
	HubBreadcrumb,
	HubBreadcrumbsProvider,
	HubBreadcrumbTooltipProvider,
	useHubBreadcrumbLabel,
	type HubBreadcrumbMatch,
	type HubBreadcrumbProps
} from './index';

/* The Angular tests replace the service that reads the router. Here the trail comes from matches, so
 * the same cases are driven with them. */

(globalThis as Record<string, unknown>)['IS_REACT_ACT_ENVIRONMENT'] = true;

let host: HTMLElement;
let root: Root;
const render = (node: ReactNode) => act(async () => root.render(node));
const matches = (...names: string[]): HubBreadcrumbMatch[] =>
	names.map((name) => ({ pathname: `/${name.toLowerCase()}`, handle: { breadcrumb: name } }));
const routed = (names: string[], props: HubBreadcrumbProps = {}) =>
	render(
		<HubBreadcrumbsProvider matches={matches(...names)}>
			<HubBreadcrumb {...props} />
		</HubBreadcrumbsProvider>
	);
const labels = () =>
	[...host.querySelectorAll('.hub-breadcrumb__link, .hub-breadcrumb__text')].map((el) => el.textContent!.trim());
const indicator = () => host.querySelector<HTMLButtonElement>('.hub-breadcrumb__collapsed');
const press = () => act(async () => indicator()!.click());
const SIX = ['One', 'Two', 'Three', 'Four', 'Five', 'Six'];

beforeEach(() => {
	host = document.body.appendChild(document.createElement('div'));
	root = createRoot(host);
});
afterEach(async () => {
	await act(async () => root.unmount());
	host.remove();
});

describe('HubBreadcrumbItemDirective', () => {
	it('should create an instance', async () => {
		await render(
			<HubBreadcrumb
				items={[{ label: 'Home' }]}
				renderItem={({ $implicit, isLast }) => <b className="custom">{`${$implicit.label} ${isLast}`}</b>}
			/>
		);

		expect(host.querySelector('.custom')!.textContent).toBe('Home true');
	});
});

describe('HubBreadcrumbComponent', () => {
	it('does not re-export the service stream', async () => {
		const ref = createRef<HTMLElement>();
		await render(<HubBreadcrumb ref={ref} />);

		expect((ref.current as unknown as Record<string, unknown>)['breadcrumbs$']).toBeUndefined();
	});

	it('renders the trail published by the service', async () => {
		await routed(['Home', 'Products', 'Detail']);

		expect(labels()).toEqual(['Home', 'Products', 'Detail']);
	});

	it('keeps a space around the label of a link, which sets it apart from the divider', async () => {
		await routed(['Home', 'Detail']);

		expect(host.querySelector('a')!.textContent).toBe(' Home ');
	});

	describe('manual items', () => {
		it('falls back to the router trail when [items] is null', async () => {
			await routed(['Home', 'Products'], { items: null });

			expect(labels()).toEqual(['Home', 'Products']);
		});
	});

	describe('collapsing', () => {
		it('shows every crumb when maxItems is not set', async () => {
			await routed(SIX);

			expect(labels().length).toBe(6);
			expect(indicator()).toBeNull();
		});

		it('shows every crumb when the trail fits within maxItems', async () => {
			await routed(SIX, { maxItems: 6 });

			expect(labels().length).toBe(6);
			expect(indicator()).toBeNull();
		});

		it('keeps the first and last crumb around the indicator by default', async () => {
			await routed(SIX, { maxItems: 4 });

			expect(labels()).toEqual(['One', 'Six']);
			expect(indicator()).not.toBeNull();
		});

		it('honours itemsBeforeCollapse and itemsAfterCollapse', async () => {
			await routed(SIX, { maxItems: 4, itemsBeforeCollapse: 2, itemsAfterCollapse: 2 });

			expect(labels()).toEqual(['One', 'Two', 'Five', 'Six']);
		});

		it('does not collapse when the retained ends already cover the trail', async () => {
			await routed(SIX, { maxItems: 2, itemsBeforeCollapse: 4, itemsAfterCollapse: 4 });

			expect(labels().length).toBe(6);
			expect(indicator()).toBeNull();
		});

		it('exposes the indicator as a button with a configurable accessible name', async () => {
			await routed(SIX, { maxItems: 4, collapsedAriaLabel: 'Mostrar todas las migas' });

			const button = indicator()!;
			expect(button.tagName).toBe('BUTTON');
			expect(button.type).toBe('button');
			expect(button.getAttribute('aria-label')).toBe('Mostrar todas las migas');
			expect(button.getAttribute('aria-expanded')).toBe('false');
		});

		it('expands in place and emits collapsedClick when the indicator is clicked', async () => {
			let emitted = 0;
			await routed(SIX, { maxItems: 4, onCollapsedClick: () => emitted++ });

			await press();

			expect(emitted).toBe(1);
			expect(labels().length).toBe(6);
			expect(indicator()).toBeNull();
		});

		it('hands focus to the first revealed crumb instead of dropping it on the body', async () => {
			await routed(SIX, { maxItems: 4 });
			indicator()!.focus();

			await press();

			const revealed = host.querySelectorAll<HTMLElement>('.hub-breadcrumb__link')[1];
			expect(revealed.textContent!.trim()).toBe('Two');
			expect(document.activeElement).toBe(revealed);
		});

		it('focuses the crumb that itemsBeforeCollapse leaves first in the hidden range', async () => {
			await routed(SIX, { maxItems: 4, itemsBeforeCollapse: 3 });

			await press();

			expect(document.activeElement!.textContent!.trim()).toBe('Four');
		});

		it('collapses again when a new trail arrives', async () => {
			await routed(SIX, { maxItems: 4 });
			await press();

			await routed(['A', 'B', 'C', 'D', 'E'], { maxItems: 4 });

			expect(indicator()).not.toBeNull();
			expect(labels()).toEqual(['A', 'E']);
		});

		it('stays open when the same trail is written again', async () => {
			const items = () => SIX.map((label) => ({ label }));
			await render(<HubBreadcrumb items={items()} maxItems={4} />);
			await press();

			await render(<HubBreadcrumb items={items()} maxItems={4} />);

			expect(labels().length).toBe(6);
		});
	});

	describe('truncation with a custom template', () => {
		const custom = () =>
			render(
				<HubBreadcrumb
					truncateItems
					items={['Home', 'A very long products section label', 'Detail'].map((label) => ({ label }))}
					renderItem={({ $implicit }) => <a className="custom-crumb">{$implicit.label}</a>}
				/>
			);

		it('clips that box exactly as it clips a built-in label', () => {
			execFileSync('node', ['react/styles.mjs', 'breadcrumbs'], { stdio: 'ignore' });
			const rules = readFileSync('dist/react/breadcrumbs/styles.css', 'utf8').replace(/\s+/g, '').split('}');
			const ruleFor = (selector: string) =>
				rules.find((rule) => rule.includes('hub-breadcrumb--truncate') && rule.includes(selector));

			const builtIn = ruleFor('.hub-breadcrumb__link');
			const projected = ruleFor('.hub-breadcrumb__custom');

			expect(builtIn, 'the built-in label is clipped').toBeDefined();
			expect(projected, 'the projected-content box is clipped by the same rule').toBe(builtIn);
			expect(projected, 'with the same max width').toContain(
				'max-inline-size:var(--hub-breadcrumb-max-item-width,12rem)'
			);
			expect(projected, 'and with an ellipsis').toContain('text-overflow:ellipsis');
			/* Compiling the stylesheet takes longer than a test is given on a busy machine. */
		}, 60_000);

		it('gives the projected label the overflow tooltip the built-in one gets', async () => {
			const cut = (width: 'scrollWidth' | 'clientWidth', value: number) =>
				Object.defineProperty(HTMLElement.prototype, width, { configurable: true, get: () => value });
			cut('scrollWidth', 200);
			cut('clientWidth', 100);

			await custom();

			expect(host.querySelector('.hub-breadcrumb__custom')!.getAttribute('title')).toBe('Home');
			delete (HTMLElement.prototype as { scrollWidth?: number }).scrollWidth;
			delete (HTMLElement.prototype as { clientWidth?: number }).clientWidth;
		});
	});
});

describe('the tooltip adapter', () => {
	it('gets the text of a label, keeps it up to date and lets it go, in StrictMode too', async () => {
		const shown = new Set<{ text: string }>();
		const adapter = {
			attach: (_: HTMLElement, text: string) => {
				const tooltip = { text };
				shown.add(tooltip);
				return {
					update: (next: string) => void (tooltip.text = next),
					destroy: () => void shown.delete(tooltip)
				};
			}
		};
		function Path({ path }: { path: string }) {
			return <span {...useHubBreadcrumbLabel(path)}>docs</span>;
		}
		const paint = (path: string) =>
			render(
				<StrictMode>
					<HubBreadcrumbTooltipProvider adapter={adapter}>
						<Path path={path} />
					</HubBreadcrumbTooltipProvider>
				</StrictMode>
			);
		const texts = () => [...shown].map((tooltip) => tooltip.text);

		await paint('/a/docs');
		expect(texts()).toEqual(['/a/docs']);
		await paint('/b/docs');
		expect(texts()).toEqual(['/b/docs']);
		expect(host.querySelector('[title]')).toBeNull();

		await render(null);
		expect(texts()).toEqual([]);
	});
});

describe('the theming of a breadcrumb', () => {
	const styles = 'projects/breadcrumbs/src/lib/styles/mixins';

	it('reads its colours from the custom properties of the breadcrumb', () => {
		execFileSync('node', ['react/styles.mjs', 'breadcrumbs'], { stdio: 'ignore' });
		const sheet = readFileSync('dist/react/breadcrumbs/styles.css', 'utf8');

		for (const name of ['color', 'bg', 'accent']) expect(sheet).toContain(`var(--hub-breadcrumb-${name}`);
		/* Compiling the stylesheet takes longer than a test is given on a busy machine. */
	}, 60_000);

	it('writes only the properties given to the hub-breadcrumb-theme mixin', () => {
		const { css } = compileString(
			"@use 'breadcrumb-theme' as *; .docs { @include hub-breadcrumb-theme($bg: #f8fafc, $accent: red); }",
			{ loadPaths: [styles] }
		);

		expect(css).toContain('--hub-breadcrumb-bg: #f8fafc;');
		expect(css).toContain('--hub-breadcrumb-accent: red;');
		expect(css).not.toContain('--hub-breadcrumb-color');
	});
});
