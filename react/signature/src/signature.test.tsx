import { act, createRef, useState } from 'react';
import { fireEvent, render } from '@testing-library/react';
import { HubSignature, type HubSignatureHandle, type HubSignatureProps } from './index';

const PATH = 'd="M 12 16 L 42 34"';
const STORED = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 120"><path ${PATH} fill="none" stroke="#123456" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" /></svg>`;

/** A pointer event with no more than the component reads: jsdom has no pointer capture. */
const pointer = () => ({ pointerId: 1, preventDefault: () => {}, clientX: 10, clientY: 10 }) as unknown as PointerEvent;

function mount(props: HubSignatureProps = {}) {
	const ref = createRef<HubSignatureHandle>();
	const view = render(<HubSignature ref={ref} {...props} />);
	const canvas = view.container.querySelector('canvas')!;
	return {
		...view,
		canvas,
		signature: () => ref.current!,
		update: (next: HubSignatureProps) => view.rerender(<HubSignature ref={ref} {...next} />)
	};
}

/** One stroke of the keyboard: down, to the right and up. */
function sign(canvas: HTMLCanvasElement) {
	for (const key of [' ', 'ArrowRight', ' ']) fireEvent.keyDown(canvas, { key });
}

beforeEach(() => {
	vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
	HTMLCanvasElement.prototype.setPointerCapture = () => {};
	HTMLCanvasElement.prototype.releasePointerCapture = () => {};
	HTMLCanvasElement.prototype.hasPointerCapture = () => true;
});

describe('HubSignatureComponent', () => {
	it('restores a form SVG value as drawable signature data', () => {
		const { signature, update } = mount({ value: '' });

		update({ value: STORED });

		expect(signature().toSvg()).toContain(PATH);
	});

	it('does not report a model write as a user form change', () => {
		const onValueChange = vi.fn();
		const { update } = mount({ value: '', onValueChange });

		update({ value: STORED, onValueChange });

		expect(onValueChange).not.toHaveBeenCalled();
	});

	it('propagates undo and redo as the current SVG value', () => {
		const onValueChange = vi.fn();
		const { signature } = mount({ defaultValue: STORED, onValueChange });

		act(() => signature().undo());
		act(() => signature().redo());

		expect(onValueChange).toHaveBeenNthCalledWith(1, '');
		expect(onValueChange).toHaveBeenNthCalledWith(2, expect.stringContaining(PATH));
	});

	it('reports emptiness so a form can validate the field', () => {
		const { signature, update } = mount({ value: '' });
		expect(signature().isEmpty()).toBe(true);

		update({ value: STORED });

		expect(signature().isEmpty()).toBe(false);
	});

	it('does not report a fromStrokes write as a user form change', () => {
		const onValueChange = vi.fn();
		const { signature } = mount({ onValueChange });

		act(() => signature().fromStrokes([{ points: [{ x: 1, y: 2, pressure: 0.5 }], color: '#000', width: 2 }]));

		expect(onValueChange).not.toHaveBeenCalled();
	});

	it('discards the keyboard stroke in progress when Escape is pressed', () => {
		const onValueChange = vi.fn();
		const onDrawStart = vi.fn();
		const onDrawEnd = vi.fn();
		const { canvas, signature } = mount({ onValueChange, onDrawStart, onDrawEnd });

		for (const key of [' ', 'ArrowRight', 'Escape']) fireEvent.keyDown(canvas, { key });

		expect(onDrawStart).toHaveBeenCalledTimes(1);
		expect(signature().isEmpty()).toBe(true);
		expect(onDrawEnd).not.toHaveBeenCalled();
		expect(onValueChange).not.toHaveBeenCalled();
	});

	it('discards the stroke in progress when the pointer is cancelled', () => {
		const onValueChange = vi.fn();
		const onDrawEnd = vi.fn();
		const { canvas, signature } = mount({ onValueChange, onDrawEnd });

		act(() => signature().startStroke(pointer()));
		act(() => void canvas.dispatchEvent(new Event('pointercancel')));

		expect(signature().isEmpty()).toBe(true);
		expect(onDrawEnd).not.toHaveBeenCalled();
		expect(onValueChange).not.toHaveBeenCalled();
	});
});

describe('HubSignature in a form', () => {
	const submitted = (form: HTMLFormElement) => new FormData(form).get('signature');

	it('sends its SVG under its name and empties itself on reset', () => {
		const ref = createRef<HubSignatureHandle>();
		const { container } = render(
			<form>
				<HubSignature ref={ref} name="signature" />
			</form>
		);
		const form = container.querySelector('form')!;

		sign(container.querySelector('canvas')!);
		expect(submitted(form)).toBe(ref.current!.toSvg());

		act(() => form.reset());

		expect(submitted(form)).toBe('');
		expect(ref.current!.isEmpty()).toBe(true);
	});

	it('keeps what is drawn while the value comes back to it, and follows one that does not', () => {
		const ref = createRef<HubSignatureHandle>();
		function Controlled() {
			const [value, setValue] = useState('');
			return (
				<>
					<HubSignature ref={ref} value={value} onValueChange={setValue} />
					<button type="button" id="empty" onClick={() => setValue('')}>
						Empty
					</button>
				</>
			);
		}
		const { container } = render(<Controlled />);

		sign(container.querySelector('canvas')!);
		act(() => ref.current!.undo());
		act(() => ref.current!.redo());
		expect(ref.current!.isEmpty()).toBe(false);

		fireEvent.click(container.querySelector('#empty')!);

		expect(ref.current!.isEmpty()).toBe(true);
	});

	it('asks for a signature when it is required, until there is one', () => {
		const { canvas, container } = mount({ required: true });

		fireEvent.focusOut(canvas);
		expect(container.querySelector('[role="alert"]')).not.toBeNull();

		sign(canvas);

		expect(container.querySelector('[role="alert"]')).toBeNull();
		expect(canvas.getAttribute('aria-invalid')).toBe('false');
	});

	it('keeps the methods of every field in its ref', () => {
		const { signature, container } = mount();

		act(() => signature().hide());

		expect(signature().element).toBe(container.querySelector('hub-signature'));
		expect(signature().element!.classList).toContain('hidden-control');
	});
});
