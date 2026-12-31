import { act, render } from '@testing-library/react';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { StrictMode, createRef } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { compileString } from 'sass';
import { HUB_SKELETON_DEFAULT_PRESETS, HubSkeleton, HubSkeletonPresetsProvider, type HubSkeletonPreset } from './index';

const nodes = (container: ParentNode, type: string) => [
	...container.querySelectorAll<HTMLElement>(`.hub-skeleton__node--${type}`)
];

const resize = (width: number) =>
	act(() => {
		window.innerWidth = width;
		window.dispatchEvent(new Event('resize'));
	});

afterEach(() => {
	window.innerWidth = 1024;
	vi.restoreAllMocks();
});

describe('HubSkeleton in React', () => {
	it('describes every bundled preset', () => {
		expect(HUB_SKELETON_DEFAULT_PRESETS.filter((preset) => !preset.description)).toEqual([]);
	});

	it.each(HUB_SKELETON_DEFAULT_PRESETS.map((preset) => preset.name))('paints the bundled preset %s', (name) => {
		const error = vi.spyOn(console, 'error');
		const { container } = render(<HubSkeleton preset={name} />);
		expect(container.querySelectorAll('.hub-skeleton__node--surface').length).toBeGreaterThan(0);
		expect(error).not.toHaveBeenCalled();
	});

	it('takes its tone and its shimmer from the props, and follows them while mounted', () => {
		const view = render(<HubSkeleton preset="card" />);
		const root = view.container.querySelector('.hub-skeleton') as HTMLElement;
		expect(root.className).toBe('hub-skeleton hub-skeleton--animated');
		view.rerender(<HubSkeleton preset="card" appearance="subtle" animated={false} />);
		expect(root.className).toBe('hub-skeleton hub-skeleton--subtle');
		view.rerender(<HubSkeleton preset="card" appearance="contrast" />);
		expect(root.className).toBe('hub-skeleton hub-skeleton--animated hub-skeleton--contrast');
	});

	it('draws the template of a definition object for the width of the viewport', () => {
		window.innerWidth = 400;
		const template = { dsl: 'line', responsive: { sm: 'line*2', md: 'line*3', lg: 'line*4', xl: 'line*5' } };
		const view = render(<HubSkeleton template={template} />);
		for (const [width, lines] of [
			[400, 1],
			[576, 2],
			[768, 3],
			[992, 4],
			[1280, 5]
		]) {
			resize(width);
			expect(nodes(view.container, 'line')).toHaveLength(lines);
		}
	});

	it('writes every modifier of a node as its own property', () => {
		const { container } = render(
			<HubSkeleton template="stack(gap:4,align:center,justify:flex-end,direction:row)>grid(columns:3)>circle(size:20,radius:5)+block(width:40%,height:9,grow)" />
		);
		const value = (type: string, name: string) =>
			nodes(container, type)[0].style.getPropertyValue(`--hub-skeleton-node-${name}`);
		expect([value('stack', 'gap'), value('stack', 'align'), value('stack', 'justify')]).toEqual([
			'4px',
			'center',
			'flex-end'
		]);
		expect(nodes(container, 'row')).toHaveLength(1);
		expect(value('grid', 'columns')).toBe('3');
		expect([value('circle', 'size'), value('circle', 'radius')]).toEqual(['20px', '5px']);
		expect([value('block', 'width'), value('block', 'height')]).toEqual(['40%', '9px']);
		expect(nodes(container, 'grow')).toHaveLength(1);
	});

	it('takes the variant of a preset from the prop', () => {
		for (const [preset, size] of [
			['card', 'height'],
			['list-item', 'size']
		]) {
			const first = (variant?: string) =>
				render(<HubSkeleton preset={preset} variant={variant} />)
					.container.querySelector<HTMLElement>('.hub-skeleton__node--surface')
					?.style.getPropertyValue(`--hub-skeleton-node-${size}`);
			expect(first('compact')).not.toBe(first());
		}
	});

	it.each([
		['neither preset nor template', {}, 'requires either'],
		['an unknown preset name', { preset: 'nothing' }, 'Unknown skeleton preset "nothing"']
	])('logs %s and keeps its status region', (_, props, message) => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		const { container } = render(<HubSkeleton {...props} />);
		expect(container.querySelector('[role="status"]')?.childElementCount).toBe(0);
		expect(String(error.mock.calls[0][0])).toContain(message);
	});

	it('keeps the last drawing when the template stops being readable', () => {
		vi.spyOn(console, 'error').mockImplementation(() => undefined);
		const view = render(<HubSkeleton template="line*2" />);
		view.rerender(<HubSkeleton template="line*" />);
		expect(nodes(view.container, 'line')).toHaveLength(2);
	});

	it('gives the other attributes and the ref to the root element', () => {
		const ref = createRef<HTMLElement>();
		const { container } = render(<HubSkeleton ref={ref} preset="card" id="a" className="on-dark" />);
		expect(ref.current).toBe(container.firstElementChild);
		expect([ref.current?.localName, ref.current?.id, ref.current?.className]).toEqual(['hub-skeleton', 'a', 'on-dark']);
	});

	it('listens to the viewport only while it is mounted, also under StrictMode', () => {
		const added = vi.spyOn(window, 'addEventListener');
		const removed = vi.spyOn(window, 'removeEventListener');
		render(
			<StrictMode>
				<HubSkeleton preset="card" />
			</StrictMode>
		).unmount();
		const resizes = (calls: unknown[][]) => calls.filter(([type]) => type === 'resize').length;
		expect(resizes(added.mock.calls)).toBeGreaterThan(0);
		expect(resizes(removed.mock.calls)).toBe(resizes(added.mock.calls));
	});

	it('paints the desktop layout on the server and hydrates it on a narrow screen', async () => {
		const tree = <HubSkeleton template={{ dsl: 'line', responsive: { lg: 'line*4' } }} />;
		vi.stubGlobal('window', undefined);
		const markup = renderToString(tree);
		vi.unstubAllGlobals();
		expect(markup.match(/hub-skeleton__node--line/g)).toHaveLength(4);

		window.innerWidth = 400;
		const error = vi.spyOn(console, 'error');
		const host = document.body.appendChild(document.createElement('div'));
		host.innerHTML = markup;
		const root = await act(async () => hydrateRoot(host, tree));
		expect(nodes(host, 'line')).toHaveLength(1);
		expect(error).not.toHaveBeenCalled();
		act(() => root.unmount());
		host.remove();
	});

	it('follows the presets of a provider, which override the bundled ones by name', () => {
		const own = (template: string): HubSkeletonPreset[] => [{ name: 'card', template }];
		const view = render(
			<HubSkeletonPresetsProvider presets={own('line')}>
				<HubSkeleton preset="card" />
			</HubSkeletonPresetsProvider>
		);
		expect(view.container.querySelectorAll('.hub-skeleton__node')).toHaveLength(1);
		view.rerender(
			<HubSkeletonPresetsProvider presets={own('circle*3')}>
				<HubSkeleton preset="card" />
			</HubSkeletonPresetsProvider>
		);
		expect(nodes(view.container, 'circle')).toHaveLength(3);
	});
});

let sheet = '';

// The sheet is built by another process, which takes a while on a busy machine.
beforeAll(() => {
	execFileSync('node', ['react/styles.mjs', 'skeleton'], { stdio: 'ignore' });
	sheet = readFileSync('dist/react/skeleton/styles.css', 'utf8');
}, 60_000);

describe('the stylesheet of the skeleton', () => {
	it.each(['bg', 'highlight', 'radius', 'gap', 'animation-duration'])('leaves to the page --hub-skeleton-%s', (token) => {
		expect(sheet).toMatch(new RegExp(`var\\(--hub-skeleton-${token},`));
		expect(sheet).not.toMatch(new RegExp(`--hub-skeleton-${token}\\s*:`));
	});

	it('writes only the tokens it is given with the theming mixin', () => {
		const { css } = compileString("@use 'index' as *; .dark { @include hub-skeleton-theme($bg: red, $radius: 1px); }", {
			loadPaths: ['dist/react/skeleton/styles']
		});
		expect(css).toContain('--hub-skeleton-bg: red');
		expect(css).toContain('--hub-skeleton-radius: 1px');
		expect(css).not.toContain('--hub-skeleton-gap');
	});
});

describe('HubSkeletonComponent drawing', () => {
	it('leaves its variables for the page to set, in every tone', () => {
		expect(sheet).toContain('.hub-skeleton--contrast');
		expect(sheet).not.toMatch(/--hub-skeleton-(bg|highlight|radius|gap|animation-duration)\s*:/);
	});
});
