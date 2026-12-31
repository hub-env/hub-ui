import { render } from '@testing-library/react';
import { StrictMode, createRef } from 'react';
import { renderToString } from 'react-dom/server';
import { HubMeter, HubProgress, HubRing, HubSparkline } from './index';

/** Root element that a component renders. */
const root = (node: React.ReactElement) => render(node).container.firstElementChild as HTMLElement;

const aria = (element: Element, ...names: string[]) => names.map((name) => element.getAttribute(`aria-${name}`));

const style = (element: HTMLElement, name: string) => element.style.getPropertyValue(name);

describe('HubProgress in React', () => {
	it('scales the value against max and clamps it on both sides', () => {
		const half = root(<HubProgress value={5} max={10} />);
		expect(style(half, '--hub-progress-value')).toBe('50%');
		expect(aria(half, 'valuemin', 'valuemax', 'valuenow')).toEqual(['0', '10', '5']);
		expect(root(<HubProgress value={-4} />).getAttribute('aria-valuenow')).toBe('0');
		expect(root(<HubProgress value={140} />).getAttribute('aria-valuenow')).toBe('100');
	});

	it('loops while indeterminate, busy and without a current value or a percentage', () => {
		const element = root(<HubProgress value={40} indeterminate showValue />);
		expect(element.classList).toContain('hub-progress--indeterminate');
		expect(aria(element, 'busy', 'valuenow')).toEqual(['true', null]);
		expect(element.querySelector('.hub-progress__value')).toBeNull();
	});

	it('takes the size steps as a class of the root', () => {
		for (const size of ['sm', 'md', 'lg'] as const) {
			expect(root(<HubProgress size={size} />).classList).toContain(`hub-progress--${size}`);
		}
	});

	it('writes the accent of a name, a registered accent or a literal colour, and none without color', () => {
		const accent = (color?: string) => style(root(<HubProgress color={color} />), '--hub-progress-accent');
		expect(accent('success')).toContain('var(--hub-sys-color-success');
		expect(accent('brand')).toContain('brand');
		for (const literal of ['#ff0066', 'rgb(1, 2, 3)', 'oklch(0.7 0.1 200)', 'var(--mine)']) {
			expect(accent(literal)).toBe(literal);
		}
		expect(accent()).toBe('');
	});

	it('prints the label before the track and the rounded percentage after it, and names the bar', () => {
		const element = root(<HubProgress value={2} max={3} label="Upload" showValue />);
		expect([...element.children].map((child) => child.className)).toEqual([
			'hub-progress__label',
			'hub-progress__track',
			'hub-progress__value'
		]);
		expect(element.textContent).toBe('Upload67%');
		expect(element.getAttribute('role')).toBe('progressbar');
		expect(element.getAttribute('aria-label')).toBe('Upload');
		expect(element.querySelector('.hub-progress__track > .hub-progress__indicator')).not.toBeNull();
	});
});

describe('HubMeter in React', () => {
	it('places the value on the [min, max] scale', () => {
		const element = root(<HubMeter value={15} min={10} max={30} />);
		expect(style(element, '--hub-meter-value')).toBe('25%');
		expect(aria(element, 'valuemin', 'valuemax', 'valuenow', 'valuetext')).toEqual(['10', '30', '15', '25% (optimum)']);
		expect(element.getAttribute('role')).toBe('meter');
		expect(element.querySelector('.hub-meter__track > .hub-meter__indicator')).not.toBeNull();
	});

	it('takes min, max and the midpoint for the bounds that are left out', () => {
		expect(root(<HubMeter value={0} />).getAttribute('data-band')).toBe('optimum');
		expect(root(<HubMeter value={1} />).getAttribute('data-band')).toBe('optimum');
		/* Outside the plateau, the midpoint decides which side the value is on. */
		expect(root(<HubMeter value={0.4} low={0.45} />).getAttribute('data-band')).toBe('low');
		expect(root(<HubMeter value={0.6} high={0.55} />).getAttribute('data-band')).toBe('high');
	});

	it('clamps and reorders bounds that contradict each other', () => {
		const inverted = root(<HubMeter value={5} min={10} max={0} />);
		expect(aria(inverted, 'valuemin', 'valuemax', 'valuenow')).toEqual(['10', '10', '10']);
		expect(root(<HubMeter value={0.8} low={0.8} high={0.2} />).getAttribute('data-band')).toBe('optimum');
		expect(root(<HubMeter value={9} />).getAttribute('aria-valuenow')).toBe('1');
	});

	it('lets an outer aria-label name it when there is no label', () => {
		expect(root(<HubMeter aria-label="Disk" />).getAttribute('aria-label')).toBe('Disk');
		expect(root(<HubMeter label="Battery" aria-label="Disk" />).getAttribute('aria-label')).toBe('Battery');
	});
});

describe('HubRing in React', () => {
	it('scores a figure against max and draws nothing for a max that is not positive', () => {
		const element = root(<HubRing value={45} max={60} />);
		expect(aria(element, 'valuemin', 'valuemax', 'valuenow', 'valuetext')).toEqual(['0', '60', '45', '75%']);
		expect(element.getAttribute('role')).toBe('meter');
		expect(root(<HubRing value={1} max={-1} />).textContent).toBe('0%');
	});

	it('shows its children under the percentage, and alone without it', () => {
		const both = root(<HubRing value={0.5}>Score</HubRing>);
		expect(both.querySelector('.hub-ring__caption')?.textContent).toBe('50%Score');
		const caption = root(
			<HubRing value={0.5} showValue={false}>
				Score
			</HubRing>
		);
		expect(caption.querySelector('.hub-ring__caption')?.textContent).toBe('Score');
		expect(caption.getAttribute('aria-valuetext')).toBe('50%');
	});

	it('hides its drawing and takes its name from label', () => {
		const element = root(<HubRing label="Score" />);
		expect(element.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
		expect(element.querySelector('svg')?.getAttribute('focusable')).toBe('false');
		expect(element.getAttribute('aria-label')).toBe('Score');
	});
});

describe('HubSparkline in React', () => {
	it('formats the figures in the locale of the prop and follows the props that change', () => {
		const view = render(<HubSparkline values={[1000.5, 2001]} locale="de-DE" />);
		const element = view.container.firstElementChild as HTMLElement;
		expect(element.getAttribute('aria-label')).toMatch(/^Trend: from 1\.000,5 to 2\.001, \+100\s%$/);
		view.rerender(<HubSparkline values={[]} type="bar" />);
		expect(element.getAttribute('aria-label')).toBeNull();
		expect(element.getAttribute('role')).toBeNull();
		expect(element.classList).toContain('hub-sparkline--bar');
		expect(element.querySelectorAll('rect, path')).toHaveLength(0);
	});

	it('hides its drawing from assistive technology and marks the last bar', () => {
		const element = root(<HubSparkline values={[1, 2]} type="bar" />);
		expect(element.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
		expect(element.querySelectorAll('.hub-sparkline__bar--last')).toHaveLength(1);
	});
});

describe('the root of every metric in React', () => {
	const components = [
		['hub-progress', HubProgress],
		['hub-meter', HubMeter],
		['hub-ring', HubRing],
		['hub-sparkline', HubSparkline]
	] as const;

	it.each(components)('%s takes the attributes, the styles, the events and the ref of its user', (tag, Component) => {
		const ref = createRef<HTMLElement>();
		const clicked = vi.fn();
		const element = root(
			<Component ref={ref} id="a" data-x="1" className="mine" style={{ margin: 4 }} onClick={clicked} />
		);
		element.click();
		expect(element.localName).toBe(tag);
		expect(ref.current).toBe(element);
		expect([element.id, element.getAttribute('data-x'), element.style.margin]).toEqual(['a', '1', '4px']);
		expect(element.classList).toContain(tag);
		expect(element.classList).toContain('mine');
		expect(clicked).toHaveBeenCalledOnce();
	});

	it('renders on the server and under StrictMode without a warning', () => {
		const error = vi.spyOn(console, 'error');
		const tree = (
			<StrictMode>
				<HubProgress value={1} label="a" />
				<HubMeter />
				<HubRing />
				<HubSparkline values={[1, 2]} labels={['Mon', 'Tue']} showChange />
			</StrictMode>
		);
		const markup = renderToString(tree);
		render(tree);
		expect(markup).toContain('<title>Mon: 1</title>');
		expect(error).not.toHaveBeenCalled();
		error.mockRestore();
	});
});
