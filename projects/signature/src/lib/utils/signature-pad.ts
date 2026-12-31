import { HubSignatureDrawEvent, HubSignaturePoint, HubSignatureStroke } from '../models/signature.types';
import { parseHubSignature } from './parse-signature-svg';
import { serializeHubSignature } from './signature-svg';

/** Where each arrow key carries the keyboard pen. */
const CARET_DIRECTIONS: Record<string, { x: number; y: number }> = {
	ArrowUp: { x: 0, y: -1 },
	ArrowDown: { x: 0, y: 1 },
	ArrowLeft: { x: -1, y: 0 },
	ArrowRight: { x: 1, y: 0 }
};

/** Pen travel per arrow press, in logical pixels. */
const CARET_STEP = 4;

/** Travel while Shift is held, so crossing the surface does not take fifty presses. */
const CARET_COARSE_STEP = 20;

/** Pressure reported for points no device sampled, matching the fallback of a pointer point. */
const SYNTHETIC_PRESSURE = 0.5;

/** Keeps the keyboard pen inside the drawing surface. */
function clamp(value: number, min: number, max: number): number {
	return Math.min(Math.max(value, min), max);
}

/** Copies strokes down to their points, so nobody outside can change the drawing. */
function copyStrokes(strokes: readonly HubSignatureStroke[]): HubSignatureStroke[] {
	return strokes.map((stroke) => ({ ...stroke, points: stroke.points.map((point) => ({ ...point })) }));
}

/** A piece of state that can be read and written; each framework brings its own. */
export interface SignatureCell<T> {
	(): T;
	set(value: T): void;
}

/** What a drawing surface remembers. */
export interface SignatureCells {
	strokes: SignatureCell<HubSignatureStroke[]>;
	undone: SignatureCell<HubSignatureStroke[]>;
	drawing: SignatureCell<HubSignatureStroke | null>;
	/** Keyboard pen position in logical coordinates; null until the surface is first focused. */
	caret: SignatureCell<{ x: number; y: number } | null>;
	/** Logical width of the surface, measured from the page. */
	width: SignatureCell<number>;
}

/** What the drawing logic asks of the component that owns the canvas. */
export interface SignaturePadHost {
	canvas(): HTMLCanvasElement;
	/** Whether there are pixels to paint on: false while rendering on a server. */
	canPaint(): boolean;
	height(): number;
	strokeColor(): string;
	strokeWidth(): number;
	/** Whether new strokes are refused. */
	isLocked(): boolean;
	/** A stroke has started. */
	started(event: HubSignatureDrawEvent): void;
	/** A stroke has been committed. */
	ended(event: HubSignatureDrawEvent): void;
	/** The user has changed the signature. */
	changed(value: string): void;
}

/** Where the pen marker goes, as percentages of the surface. */
export function signatureCaretPlacement(caret: { x: number; y: number } | null, width: number, height: number) {
	return caret && { left: (caret.x / width) * 100, top: (caret.y / height) * 100 };
}

/**
 * Everything a signature surface does that no framework is needed for: strokes, keyboard pen,
 * history, painting and export. Drawing coordinates are kept independently from canvas pixels so
 * DPR and responsive resizes never alter the signed stroke geometry.
 */
export class SignaturePad {
	constructor(
		private readonly host: SignaturePadHost,
		private readonly cells: SignatureCells
	) {}

	/** Starts a stroke for an active pointer: a finger, a pen or the main button of the mouse. */
	startStroke(event: PointerEvent): void {
		// The other buttons open menus or move the page, and the rubber of a pen does not write.
		if (this.host.isLocked() || event.button > 0) return;
		event.preventDefault();
		this.host.canvas().setPointerCapture(event.pointerId);
		this.beginStroke(this.getPoint(event), event);
	}

	/** Extends the active stroke and paints an immediate visual preview. */
	moveStroke(event: PointerEvent): void {
		const stroke = this.cells.drawing();
		if (!stroke) return;
		event.preventDefault();
		this.cells.drawing.set({ ...stroke, points: [...stroke.points, this.getPoint(event)] });
		this.redraw();
	}

	/** Commits the active stroke when the pointer is lifted. */
	finishStroke(event: PointerEvent): void {
		if (!this.cells.drawing()) return;
		this.releaseCapture(event);
		this.commitStroke(event);
	}

	/** Throws away the stroke in progress without reporting it. */
	cancelStroke(event?: PointerEvent): void {
		if (!this.cells.drawing()) return;
		if (event) this.releaseCapture(event);
		this.cells.drawing.set(null);
		this.redraw();
	}

	/**
	 * Drives the keyboard drawing path.
	 *
	 * Arrows carry the pen, Space and Enter lower and lift it, Escape abandons the stroke.
	 * The gesture is deliberately modal rather than "hold a key to draw": a key repeat is
	 * throttled by the operating system, so a held-key design would sample points at an
	 * unpredictable rate, and holding one key while pressing another is beyond many of the
	 * motor abilities this path exists to serve.
	 *
	 * Chords carrying a modifier other than Shift are left to the browser so application and
	 * assistive-technology shortcuts keep working over the field.
	 */
	keydown(event: KeyboardEvent): void {
		if (this.host.isLocked() || event.altKey || event.ctrlKey || event.metaKey) return;

		if (CARET_DIRECTIONS[event.key]) {
			event.preventDefault();
			this.moveCaret(event);
			return;
		}

		if (event.key === ' ' || event.key === 'Enter') {
			event.preventDefault();
			if (this.cells.drawing()) {
				this.commitStroke(event);
				return;
			}
			const pen = this.penPosition();
			this.cells.caret.set(pen);
			this.beginStroke({ ...pen, pressure: SYNTHETIC_PRESSURE }, event);
			return;
		}

		if (event.key === 'Escape') {
			// Only claim the key when there is something to abandon; a dialog above may want it.
			if (!this.cells.drawing()) return;
			event.preventDefault();
			this.cancelStroke();
		}
	}

	/** Parks the pen in the middle of the surface so a keyboard user can see where drawing starts. */
	showCaret(): void {
		if (this.host.isLocked()) return;
		this.cells.caret.set(this.penPosition());
	}

	/** Removes every stroke and reports the empty value. */
	clear(): void {
		if (!this.cells.strokes().length) return;
		this.cells.strokes.set([]);
		this.cells.undone.set([]);
		this.redraw();
		this.notifyValueChange();
	}

	/** Reverts the most recently committed stroke. */
	undo(): void {
		const strokes = this.cells.strokes();
		const stroke = strokes.at(-1);
		if (!stroke) return;
		this.cells.strokes.set(strokes.slice(0, -1));
		this.cells.undone.set([...this.cells.undone(), stroke]);
		this.redraw();
		this.notifyValueChange();
	}

	/** Reapplies the most recently undone stroke. */
	redo(): void {
		const entries = this.cells.undone();
		const stroke = entries.at(-1);
		if (!stroke) return;
		this.cells.undone.set(entries.slice(0, -1));
		this.cells.strokes.set([...this.cells.strokes(), stroke]);
		this.redraw();
		this.notifyValueChange();
	}

	/** Whether no stroke has been committed. */
	isEmpty(): boolean {
		return this.cells.strokes().length === 0;
	}

	/** A copy of the committed strokes. */
	toStrokes(): HubSignatureStroke[] {
		return copyStrokes(this.cells.strokes());
	}

	/** Replaces the drawing without reporting a user change. */
	fromStrokes(strokes: readonly HubSignatureStroke[]): void {
		this.replace(copyStrokes(strokes));
	}

	/** Restores a stored SVG value without reporting a user change. */
	write(value: string | null): void {
		this.replace(value ? parseHubSignature(value) : []);
	}

	/** The committed strokes as an SVG document. */
	toSvg(): string {
		return serializeHubSignature(this.cells.strokes(), this.cells.width(), this.host.height());
	}

	/** The current canvas bitmap. */
	toDataUrl(type: string): string {
		return this.host.canvas().toDataURL(type);
	}

	/** Adjusts the device-pixel canvas without changing logical pointer geometry. */
	resizeCanvas(): void {
		const canvas = this.host.canvas();
		const rect = canvas.getBoundingClientRect();
		this.cells.width.set(Math.max(1, Math.round(rect.width || this.cells.width())));
		const scale = globalThis.devicePixelRatio || 1;
		canvas.width = this.cells.width() * scale;
		canvas.height = this.host.height() * scale;
		canvas.style.height = `${this.host.height()}px`;
		this.redraw();
	}

	/** Swaps the whole drawing, which also forgets what could be redone. */
	private replace(strokes: HubSignatureStroke[]): void {
		this.cells.strokes.set(strokes);
		this.cells.undone.set([]);
		this.redraw();
	}

	/**
	 * Opens a stroke, whatever produced the first point.
	 *
	 * Pointer and keyboard share this so a signed stroke carries no trace of the device that
	 * wrote it: same `HubSignatureStroke`, same serialization, same reported value.
	 */
	private beginStroke(point: HubSignaturePoint, event: HubSignatureDrawEvent): void {
		this.cells.drawing.set({ points: [point], color: this.resolveStrokeColor(), width: this.host.strokeWidth() });
		this.redraw();
		this.host.started(event);
	}

	/**
	 * Commits the stroke in progress and reports the new value.
	 *
	 * A single-point stroke is padded rather than dropped, so a deliberate dot still leaves a
	 * mark — which also means a stray tap counts as a signature. Validate beyond `required` if
	 * the field is a legal gate.
	 */
	private commitStroke(event: HubSignatureDrawEvent): void {
		const stroke = this.cells.drawing()!;
		this.cells.drawing.set(null);
		if (stroke.points.length === 1) {
			stroke.points.push({ ...stroke.points[0], x: stroke.points[0].x + 0.01 });
		}
		this.cells.strokes.set([...this.cells.strokes(), stroke]);
		this.cells.undone.set([]);
		this.notifyValueChange();
		this.host.ended(event);
	}

	/** Current pen position, defaulting to the centre of the surface. */
	private penPosition(): { x: number; y: number } {
		return this.cells.caret() ?? { x: this.cells.width() / 2, y: this.host.height() / 2 };
	}

	/** Moves the pen, extending the stroke when it is down so travel and drawing are one gesture. */
	private moveCaret(event: KeyboardEvent): void {
		const direction = CARET_DIRECTIONS[event.key];
		const step = event.shiftKey ? CARET_COARSE_STEP : CARET_STEP;
		const from = this.penPosition();
		const to = {
			x: clamp(from.x + direction.x * step, 0, this.cells.width()),
			y: clamp(from.y + direction.y * step, 0, this.host.height())
		};
		this.cells.caret.set(to);

		const stroke = this.cells.drawing();
		if (!stroke) return;
		this.cells.drawing.set({ ...stroke, points: [...stroke.points, { ...to, pressure: SYNTHETIC_PRESSURE }] });
		this.redraw();
	}

	/**
	 * Resolves the ink actually used, so `currentColor` never reaches the canvas or the archive.
	 *
	 * The 2D context cannot parse CSS-context keywords — the assignment is dropped and the ink
	 * falls back to black — and the same string is written verbatim into the stored SVG, leaving
	 * an archived signature with no fixed colour at all. Resolving it here is also what makes
	 * `hub-signature-theme($color: …)` reach the ink, as its documentation claims.
	 */
	private resolveStrokeColor(): string {
		const color = this.host.strokeColor();
		if (color.trim().toLowerCase() !== 'currentcolor') return color;
		return getComputedStyle(this.host.canvas()).color || '#000000';
	}

	/** Releases pointer capture only when this element still holds it, as cancellation may have. */
	private releaseCapture(event: PointerEvent): void {
		const canvas = this.host.canvas();
		if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
	}

	/** Reports only user changes; model writes must never come back as one. */
	private notifyValueChange(): void {
		this.host.changed(this.cells.strokes().length ? this.toSvg() : '');
	}

	/** Maps page coordinates onto the canvas logical coordinate system. */
	private getPoint(event: PointerEvent): HubSignaturePoint {
		const rect = this.host.canvas().getBoundingClientRect();
		return {
			x: ((event.clientX - rect.left) * this.cells.width()) / Math.max(1, rect.width),
			y: ((event.clientY - rect.top) * this.host.height()) / Math.max(1, rect.height),
			pressure: event.pressure || SYNTHETIC_PRESSURE
		};
	}

	/**
	 * Replays retained geometry so rendering is independent from interaction history.
	 *
	 * Painting is skipped outside the browser. Writing a value can happen during server-side
	 * rendering, and a server DOM shim may throw from `getContext` rather than return null.
	 */
	private redraw(): void {
		if (!this.host.canPaint()) return;
		const canvas = this.host.canvas();
		const context = canvas?.getContext('2d');
		if (!canvas || !context) return;
		const scale = globalThis.devicePixelRatio || 1;
		context.setTransform(scale, 0, 0, scale, 0, 0);
		context.clearRect(0, 0, this.cells.width(), this.host.height());
		const drawing = this.cells.drawing();
		[...this.cells.strokes(), ...(drawing ? [drawing] : [])].forEach((stroke) => {
			context.beginPath();
			context.strokeStyle = stroke.color;
			context.lineWidth = stroke.width;
			context.lineCap = 'round';
			context.lineJoin = 'round';
			stroke.points.forEach((point, index) =>
				index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y)
			);
			context.stroke();
		});
	}
}
