import { act, createRef, useState } from 'react';
import { fireEvent, render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { HubTranslationAdapterProvider } from 'react-hub-ui-utils';
import { HubSignature, HubSignatureProvider, type HubSignatureHandle, type HubSignatureProps } from './index';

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

describe('HubSignature drawing', () => {
	const move = (x: number) =>
		({ pointerId: 1, preventDefault: () => {}, clientX: x, clientY: 20 }) as unknown as PointerEvent;

	it('draws with a pointer in the ink and width it was given', () => {
		const onDrawEnd = vi.fn();
		const onValueChange = vi.fn();
		const { canvas, signature } = mount({ strokeColor: 'rgb(1, 2, 3)', strokeWidth: 5, onDrawEnd, onValueChange });

		fireEvent.pointerDown(canvas, { pointerId: 1 });
		fireEvent.pointerMove(canvas, { pointerId: 1 });
		fireEvent.pointerUp(canvas, { pointerId: 1 });

		expect(signature().toStrokes()).toMatchObject([{ color: 'rgb(1, 2, 3)', width: 5 }]);
		expect(onDrawEnd).toHaveBeenCalledTimes(1);
		expect(onValueChange).toHaveBeenCalledWith(signature().toSvg());
	});

	it('resolves currentColor before it keeps the stroke', () => {
		const { canvas, signature } = mount();
		canvas.style.color = 'rgb(10, 20, 30)';

		act(() => signature().startStroke(move(10)));
		act(() => signature().finishStroke(move(30)));

		expect(signature().toStrokes()[0].color).toBe('rgb(10, 20, 30)');
	});

	it.each([['readonly'], ['disabled']] as const)('keeps the signature and refuses strokes when %s', (lock) => {
		const { canvas, signature, container } = mount({ [lock]: true, defaultValue: STORED });

		sign(canvas);

		expect(signature().toStrokes()).toHaveLength(1);
		expect(canvas.getAttribute(`aria-${lock}`)).toBe('true');
		expect(container.querySelector<HTMLButtonElement>('.hub-signature__action')!.disabled).toBe(true);
	});

	it('follows its height, on the surface and in the value', () => {
		const { canvas, signature, update } = mount({ height: 120 });
		expect(canvas.style.height).toBe('120px');

		update({ height: 200 });

		expect(canvas.style.height).toBe('200px');
		expect(signature().toSvg()).toContain('viewBox="0 0 320 200"');
	});

	it('clears, undoes and redoes from its buttons, which controls takes away', () => {
		const { signature, getByText, update, container } = mount({ defaultValue: STORED });

		fireEvent.click(getByText('Undo stroke'));
		expect(signature().isEmpty()).toBe(true);
		fireEvent.click(getByText('Redo stroke'));
		expect(signature().isEmpty()).toBe(false);
		fireEvent.click(getByText('Clear signature'));
		expect(signature().isEmpty()).toBe(true);

		update({ controls: false });
		expect(container.querySelector('button')).toBeNull();
	});

	it('gives the strokes back, takes them again and exports the bitmap', () => {
		const toDataUrl = vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,');
		const { signature } = mount({ defaultValue: STORED });
		const strokes = signature().toStrokes();

		act(() => signature().clear());
		act(() => signature().fromStrokes(strokes));

		expect(signature().toStrokes()).toEqual(strokes);
		expect(signature().toDataUrl()).toBe('data:image/png;base64,');
		expect(toDataUrl).toHaveBeenCalledWith('image/png');
	});

	it('paints on the server', () => {
		const html = renderToString(<HubSignature label="Sign" required defaultValue={STORED} name="signature" />);

		expect(html).toContain('<canvas');
		expect(html).toContain('type="hidden"');
	});
});

describe('HubSignature labelling and validation', () => {
	const alert = (container: HTMLElement) => container.querySelector('[role="alert"]');

	it('is named by its label, which focuses the surface, and described by the keyboard help', () => {
		const { canvas, container } = mount({ label: 'Consent', classlist: 'mine' });
		const label = container.querySelector('label')!;

		expect(canvas.getAttribute('aria-labelledby')).toBe(label.id);
		expect(canvas.hasAttribute('aria-label')).toBe(false);
		expect(document.getElementById(canvas.getAttribute('aria-describedby')!)!.textContent).toContain('arrow keys');
		fireEvent.click(label);
		expect(document.activeElement).toBe(canvas);
		expect(container.firstElementChild!.classList).toContain('mine');
	});

	it('takes the name and texts it is given when there is no label', () => {
		const { canvas, getByText } = mount({ ariaLabel: 'Initials', labels: { clear: 'Erase', keyboardHint: 'Arrows' } });

		expect(canvas.getAttribute('aria-label')).toBe('Initials');
		expect(getByText('Erase').tagName).toBe('BUTTON');
		expect(getByText('Arrows').id).toBe(canvas.getAttribute('aria-describedby'));
	});

	it('puts the label beside the surface and the help under it or behind a question mark', () => {
		const { container, update } = mount({ label: 'Consent', labelType: 'horizontal', formText: 'As in your card' });
		expect(container.querySelector('.hub-signature--horizontal')).not.toBeNull();
		expect(container.querySelector('.hub-field__form-text')!.textContent).toBe('As in your card');

		update({ label: 'Consent', formText: 'As in your card', formTextType: 'tooltip' });

		expect(container.querySelector('.hub-field__form-text')).toBeNull();
		expect(container.querySelector('.hub-field__hint')!.getAttribute('aria-label')).toBe('As in your card');
	});

	it('paints the help given as markup', () => {
		const { container } = mount({ formText: <a href="#terms">Terms</a> });

		expect(container.querySelector('.hub-field__form-text a')!.textContent).toBe('Terms');
	});

	it('shows the errors it is told, each with the message or the painting of the field', () => {
		const { canvas, container } = mount({
			errors: { short: 2, missing: true },
			touched: true,
			invalidFeedbackTemplateFn: (key) => `bad ${key}`,
			renderErrors: { short: ({ value }) => <em>{String(value)} strokes</em> }
		});

		expect(alert(container)!.textContent).toBe('bad missing2 strokes');
		expect(canvas.getAttribute('aria-invalid')).toBe('true');
		expect(container.querySelector('.hub-signature--invalid')).not.toBeNull();
	});

	it('shows its success state when it is asked to', () => {
		const { canvas, container } = mount({ showValid: true, validFeedback: 'Signed' });

		sign(canvas);
		fireEvent.focusOut(canvas);

		expect(container.querySelector('[role="status"]')!.textContent).toBe('Signed');
		expect(container.querySelector('.hub-signature--valid')).not.toBeNull();
	});

	it.each([
		['a value arrives', { required: true, value: STORED }],
		['it stops being required', { required: false }],
		['it is disabled', { required: true, disabled: true }]
	])('stops asking for a signature when %s', (_, next) => {
		const { canvas, container, update } = mount({ required: true });
		fireEvent.focusOut(canvas);
		expect(alert(container)).not.toBeNull();

		update(next);

		expect(alert(container)).toBeNull();
	});

	it('takes the labels of the provider around it', () => {
		const { getByText } = render(
			<HubSignatureProvider labels={{ undo: 'Back' }}>
				<HubSignature />
			</HubSignatureProvider>
		);

		expect(getByText('Back').tagName).toBe('BUTTON');
	});

	it('follows the shared dictionary of the application', () => {
		const dictionary = {
			subscribe: (next: (value: Record<string, unknown>) => void) => {
				next({ SIGNATURE: { ARIA_LABEL: 'Firma', ACTION: { CLEAR: 'Borrar' } } });
				return { unsubscribe: () => {} };
			}
		};
		const { getByText, container } = render(
			<HubTranslationAdapterProvider source={{ dictionary, namespace: 'HUBUI' }}>
				<HubSignature />
			</HubTranslationAdapterProvider>
		);

		expect(getByText('Borrar').tagName).toBe('BUTTON');
		expect(container.querySelector('canvas')!.getAttribute('aria-label')).toBe('Firma');
	});
});
