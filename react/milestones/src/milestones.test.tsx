import { act, render } from '@testing-library/react';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { StrictMode, useContext, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { compileString } from 'sass';
import { HUB_MILESTONES_CONFIG, HubMilestone, HubMilestones, HubMilestonesProvider, type HubMilestoneHandle } from './index';

/** An observer that reports the timeline as seen only when the test says so. */
function fakeObserver() {
	const watching = new Set<() => void>();
	vi.stubGlobal(
		'IntersectionObserver',
		class {
			private report: () => void;
			constructor(callback: (entries: Array<{ isIntersecting: boolean }>) => void) {
				this.report = () => callback([{ isIntersecting: true }]);
			}
			observe = () => void watching.add(this.report);
			disconnect = () => void watching.delete(this.report);
		}
	);
	return { watching, enter: () => act(() => [...watching].forEach((report) => report())) };
}

afterEach(() => vi.unstubAllGlobals());

const timeline = (container: HTMLElement) => container.querySelector('hub-milestones')!;

describe('HubMilestones', () => {
	it('is a list of items, with the body of each step next to its node', () => {
		const { container } = render(
			<HubMilestones>
				<HubMilestone>
					<h4>Kickoff</h4>
				</HubMilestone>
			</HubMilestones>
		);

		expect(timeline(container).getAttribute('role')).toBe('list');
		expect(container.querySelector('hub-milestone')!.getAttribute('role')).toBe('listitem');
		expect(container.querySelector('.hub-milestone__body h4')!.textContent).toBe('Kickoff');
	});

	it('empties the trail and fills it when the timeline is first seen, in StrictMode too', () => {
		const observer = fakeObserver();
		const view = render(
			<StrictMode>
				<HubMilestones>
					<HubMilestone state="active" />
				</HubMilestones>
			</StrictMode>
		);

		expect(timeline(view.container).classList).toContain('hub-milestones--reveal');
		expect(timeline(view.container).classList).not.toContain('hub-milestones--revealed');
		expect(observer.watching.size).toBe(1);
		observer.enter();
		expect(timeline(view.container).classList).toContain('hub-milestones--revealed');
		view.unmount();
		expect(observer.watching.size).toBe(0);
	});

	it('takes reveal from its prop, then from the provider', () => {
		fakeObserver();
		let seen: boolean | undefined;
		function Reader() {
			seen = useContext(HUB_MILESTONES_CONFIG)?.reveal;
			return null;
		}
		const armed = (reveal?: boolean) => {
			const { container, unmount } = render(
				<HubMilestonesProvider reveal={false}>
					<HubMilestones reveal={reveal} />
					<Reader />
				</HubMilestonesProvider>
			);
			const found = timeline(container).classList.contains('hub-milestones--reveal');
			unmount();
			return found;
		};

		expect([armed(), armed(true)]).toEqual([false, true]);
		expect(seen).toBe(false);
	});

	it('is painted full by the server', () => {
		const html = renderToString(
			<HubMilestones>
				<HubMilestone state="complete" />
				<HubMilestone state="active" />
			</HubMilestones>
		);

		expect(html).toContain('hub-milestones--vertical');
		expect(html).not.toContain('hub-milestones--reveal');
		expect(html).toContain('>2</span>');
	});

	it('numbers a node when its own content is a false condition', () => {
		const done = false;
		const { container } = render(
			<HubMilestones>
				<HubMilestone node={done && '✓'} />
				<HubMilestone node={done && '✓'} label="B" />
			</HubMilestones>
		);

		expect([...container.querySelectorAll('.hub-milestone__node')].map((node) => node.textContent)).toEqual(['1', 'B']);
	});

	it('can keep the handle of a step in the state of a parent that writes the ref inline', () => {
		function Parent() {
			const [handle, setHandle] = useState<HubMilestoneHandle | null>(null);
			return (
				<>
					<HubMilestone ref={(next) => setHandle(next)} />
					<button type="button" onClick={() => handle!.setAutoIndex(6)}>
						{handle?.element.tagName}
					</button>
				</>
			);
		}
		const { container } = render(<Parent />);
		const button = container.querySelector('button')!;

		expect(button.textContent).toBe('HUB-MILESTONE');
		act(() => button.click());
		expect(container.querySelector('.hub-milestone__node')!.textContent).toBe('7');
	});
});

describe('the styles of a timeline', () => {
	let sheet = '';
	// The sheet is built by another process, which takes a while on a busy machine.
	beforeAll(() => {
		execFileSync('node', ['react/styles.mjs', 'milestones'], { stdio: 'ignore' });
		sheet = readFileSync('dist/react/milestones/styles.css', 'utf8');
	}, 60_000);

	it('stops the pulse and the fill for whoever asks for less motion', () => {
		expect(sheet.match(/@media \(prefers-reduced-motion:\s*reduce\)/g)!.length).toBeGreaterThanOrEqual(2);
	});

	it('fills a horizontal trail from the right under dir="rtl"', () => {
		expect(sheet).toMatch(/\[dir=.?rtl.?\][^{]*hub-milestones--horizontal/);
		expect(sheet).toContain('hub-milestone-fill-h-rtl');
	});

	it('reads the pulse and the reveal timings from their custom properties', () => {
		for (const name of ['pulse-color', 'pulse-duration', 'pulse-spread', 'reveal-duration', 'reveal-stagger']) {
			expect(sheet).toContain(`var(--hub-milestone-${name}`);
		}
	});

	it('writes only the tokens given to the hub-milestones-theme mixin', () => {
		const { css } = compileString(
			"@use 'milestones-theme' as *; .a { @include hub-milestones-theme($node-size: 3rem, $gap: 2rem); }",
			{ loadPaths: ['projects/milestones/src/lib/styles'] }
		);

		expect(css).toContain('--hub-milestone-node-size: 3rem;');
		expect(css).toContain('--hub-milestone-gap: 2rem;');
		expect(css).not.toContain('--hub-milestone-spacing');
	});
});
