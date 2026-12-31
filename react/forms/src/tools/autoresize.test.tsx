import { fireEvent, render } from '@testing-library/react';
import { HubTextarea, useHubAutoresize } from '../index';

function Sized({ value }: { value?: string }) {
	return <textarea {...useHubAutoresize().props} value={value} readOnly />;
}

/** Height of the text, which the browser of the tests does not work out. */
let height = 40;
beforeEach(() => {
	height = 40;
	vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(() => height);
});
afterEach(() => vi.restoreAllMocks());

const box = (container: HTMLElement) => container.querySelector('textarea')!;

describe('HubAutoresizeDirective', () => {
	it('defers the initial resize via setTimeout when content has scroll height', () => {
		vi.useFakeTimers();
		try {
			const { container } = render(<Sized />);
			expect(box(container).style.height).toBe('');

			vi.advanceTimersByTime(1);

			expect(box(container).style.height).toMatch(/^\d+px$/);
		} finally {
			vi.useRealTimers();
		}
	});
});

describe('HubAutoresizeDirective with a form control', () => {
	it('measures again when the control is set or reset from code', () => {
		const { container, rerender } = render(<Sized value="" />);

		height = 90;
		rerender(<Sized value={'A long message\nover\nseveral lines'} />);
		const tall = parseInt(box(container).style.height);
		expect(tall).toBeGreaterThanOrEqual(90);

		height = 40;
		rerender(<Sized value="" />);
		expect(parseInt(box(container).style.height)).toBe(tall - 50);
	});

	it('measures again inside hub-textarea when the form writes its value', () => {
		const { container, rerender } = render(<HubTextarea label="Message" autoresize value="" />);

		height = 90;
		rerender(<HubTextarea label="Message" autoresize value="A long message" />);
		const tall = parseInt(box(container).style.height);
		expect(tall).toBeGreaterThanOrEqual(90);

		height = 40;
		rerender(<HubTextarea label="Message" autoresize value="" />);
		expect(parseInt(box(container).style.height)).toBe(tall - 50);
	});
});

describe('useHubAutoresize turned on later', () => {
	it('waits for the next keystroke or focus instead of measuring at once', () => {
		vi.useFakeTimers();
		try {
			const { container, rerender } = render(<HubTextarea label="Message" value="" />);
			rerender(<HubTextarea label="Message" autoresize value="" />);
			vi.advanceTimersByTime(1);
			expect(box(container).style.height).toBe('');

			fireEvent.focus(box(container));
			expect(box(container).style.height).toMatch(/^\d+px$/);
		} finally {
			vi.useRealTimers();
		}
	});
});

describe('useHubAutoresize with a textarea painted later', () => {
	function Late({ ready }: { ready: boolean }) {
		const { props } = useHubAutoresize();
		return ready ? <textarea {...props} defaultValue="text" /> : <p>Loading</p>;
	}

	it('measures it when it arrives', () => {
		vi.useFakeTimers();
		try {
			const view = render(<Late ready={false} />);
			view.rerender(<Late ready />);
			vi.advanceTimersByTime(1);
			expect(box(view.container).style.height).toMatch(/^\d+px$/);
		} finally {
			vi.useRealTimers();
		}
	});
});
