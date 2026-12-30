import {
	afterNextRender,
	booleanAttribute,
	ChangeDetectionStrategy,
	Component,
	computed,
	effect,
	ElementRef,
	inject,
	input,
	numberAttribute,
	output,
	PLATFORM_ID,
	signal,
	untracked,
	viewChild
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { isPlatformBrowser, KeyValuePipe, NgTemplateOutlet } from '@angular/common';
import { HubTooltipDirective } from 'ng-hub-ui-utils';
import { HubLabelType, HubLabelTypes } from 'ng-hub-ui-forms';
import { HubFieldControl } from 'ng-hub-ui-forms';
import { HubTranslationService } from 'ng-hub-ui-utils';
import { HubSignatureDrawEvent, HubSignatureStroke } from '../../models/signature.types';
import {
	isSignatureLabelSource,
	mergeSignatureLabels,
	SIGNATURE_LABEL_KEYS,
	staticSignatureLabel
} from '../../utils/signature-labels';
import { signatureCaretPlacement, SignatureCells, SignaturePad } from '../../utils/signature-pad';
import {
	defaultHubSignatureLabels,
	HUB_SIGNATURE_CONFIG,
	HubSignatureLabels,
	HubSignatureResolvedLabels
} from '../../signature-config';

/**
 * Freehand-signature form field whose value is a portable SVG document.
 * Drawing coordinates are retained independently from canvas pixels so DPR and
 * responsive resizes never alter the signed stroke geometry.
 */
@Component({
	selector: 'hub-signature',
	standalone: true,
	imports: [NgTemplateOutlet, KeyValuePipe, HubTooltipDirective],
	changeDetection: ChangeDetectionStrategy.OnPush,
	templateUrl: './signature.component.html',
	styleUrl: './signature.component.scss',
	host: { '[class]': 'classlist()', '[class.hub-signature-host]': 'true' }
})
export class HubSignatureComponent extends HubFieldControl {
	protected readonly _labelTypes = HubLabelTypes;
	private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
	private readonly config = inject(HUB_SIGNATURE_CONFIG);
	private readonly translationSvc = inject(HubTranslationService, { optional: true });
	private readonly translationSnapshot = this.translationSvc
		? toSignal(this.translationSvc.translationObserver, { initialValue: {} })
		: signal<Record<string, unknown>>({});
	private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
	private readonly cells = {
		strokes: signal<HubSignatureStroke[]>([]),
		undone: signal<HubSignatureStroke[]>([]),
		drawing: signal<HubSignatureStroke | null>(null),
		caret: signal<{ x: number; y: number } | null>(null),
		width: signal(320)
	} satisfies SignatureCells;

	/** Whether the surface exists yet, so the height effect stays quiet until there is one to resize. */
	private readonly canvasRendered = signal(false);

	/** Strokes, keyboard pen, history, painting and export, shared with other frameworks. */
	private readonly pad = new SignaturePad(
		{
			canvas: () => this.canvas()?.nativeElement,
			canPaint: () => this.isBrowser,
			height: () => this.height(),
			strokeColor: () => this.strokeColor(),
			strokeWidth: () => this.strokeWidth(),
			isLocked: () => this.disabled() || this.readonly(),
			started: (event) => this.drawStart.emit(event),
			ended: (event) => this.drawEnd.emit(event),
			changed: (value) => {
				this.onChange(value);
				this.onTouched();
				this.valueChange.emit(value);
			}
		},
		this.cells
	);

	/** Links the surface to its keyboard instructions through `aria-describedby`. */
	protected readonly keyboardHintId = `${this.id}-keyboard`;

	/** Links the surface to its visible label through `aria-labelledby`. */
	protected readonly labelId = `${this.id}-label`;

	/**
	 * Pen marker placement, as percentages of the surface.
	 *
	 * Drawn as a DOM element rather than onto the canvas on purpose: the bitmap is what
	 * `toDataUrl()` exports, and a cursor has no business ending up in an exported signature.
	 */
	protected readonly caretMarker = computed(() =>
		signatureCaretPlacement(this.cells.caret(), this.cells.width(), this.height())
	);

	/** Whether a stroke is being written, which the pen marker reflects. */
	protected readonly penDown = computed(() => this.cells.drawing() !== null);

	/** Label text rendered with the same contract as the other form fields. */
	readonly label = input<string>('');

	/**
	 * Label placement, from the shared forms vocabulary: `stacked` or `horizontal`.
	 *
	 * `floating` falls back to `stacked`, as it does on the family's other non-text fields.
	 * A floating label reuses the space an empty text control's value would occupy, driven by
	 * `:placeholder-shown` — a canvas has neither, and a label parked inside the box would sit
	 * on top of the ink the moment anyone signed.
	 */
	readonly labelType = input<HubLabelType>(this._labelTypes.Stacked);

	/** Logical drawing height in CSS pixels. */
	readonly height = input(160, { transform: numberAttribute });

	/** Stroke colour saved into each SVG path. */
	readonly strokeColor = input<string>('currentColor');

	/** Base stroke width in CSS pixels. */
	readonly strokeWidth = input(2, { transform: numberAttribute });

	/** Prevents drawing while preserving focusable, readable content. */
	readonly readonly = input(false, { transform: booleanAttribute });

	/** Shows the built-in clear / undo / redo action row. */
	readonly controls = input(true, { transform: booleanAttribute });

	/**
	 * Accessible name for a surface with no visible {@link label}.
	 *
	 * A field that has a visible label takes its name from that label, so the two cannot
	 * disagree and this input is not consulted. Left empty it resolves like every other piece of
	 * text the component owns: through `[labels]`, then the application dictionary under
	 * `HUBUI.SIGNATURE.ARIA_LABEL`, then the English fallback.
	 */
	readonly ariaLabel = input<string>('');

	/** Per-instance overrides for the built-in action labels. */
	readonly labels = input<Partial<HubSignatureLabels>>({});

	/** Resolved action text, updated when a reactive translation source emits a new value. */
	protected readonly actionLabels = signal<HubSignatureResolvedLabels>({ ...defaultHubSignatureLabels });

	/** Extra CSS classes applied to the host. */
	readonly classlist = input<string>('');

	/** Emits the canonical SVG after a user-originated change. */
	readonly valueChange = output<string>();

	/** Emits when the user starts a stroke, before any point is committed. */
	readonly drawStart = output<HubSignatureDrawEvent>();

	/** Emits when the user ends a stroke and it has been committed; a cancelled stroke never emits. */
	readonly drawEnd = output<HubSignatureDrawEvent>();

	constructor() {
		super();
		effect((onCleanup) => {
			this.translationSnapshot();
			const labels = mergeSignatureLabels(this.config.labels, this.labels(), this.ariaLabel());
			const translate = this.translationSvc && ((key: string) => this.translationSvc!.getTranslation(key));
			const resolved = { ...defaultHubSignatureLabels } as HubSignatureResolvedLabels;
			for (const key of SIGNATURE_LABEL_KEYS) resolved[key] = staticSignatureLabel(labels, key, translate ?? undefined);
			this.actionLabels.set(resolved);

			const subscriptions = SIGNATURE_LABEL_KEYS.flatMap((key) => {
				const source = labels[key];
				if (!isSignatureLabelSource(source)) return [];
				return source.subscribe((value) => {
					this.actionLabels.update((current) => ({ ...current, [key]: value }));
				});
			});
			onCleanup(() => subscriptions.forEach((subscription) => subscription.unsubscribe()));
		});
		// The bitmap geometry lives in JavaScript, so nothing repaints the surface when [height]
		// changes: without this the canvas keeps its old pixels while toSvg() already reports the
		// new viewBox, and the stored signature comes back stretched. The flag is read untracked
		// because the first paint belongs to afterNextRender below, not to this effect.
		effect(() => {
			this.height();
			if (untracked(this.canvasRendered)) this.resizeCanvas();
		});
		afterNextRender(() => {
			this.canvasRendered.set(true);
			this.resizeCanvas();
		});
	}

	/** Restores form state without reporting it as a user change. */
	writeValue(value: string | null): void {
		this.pad.write(value);
	}

	/** Starts a stroke for an active pointer. */
	startStroke(event: PointerEvent): void {
		this.pad.startStroke(event);
	}

	/** Extends the active stroke and paints an immediate visual preview. */
	moveStroke(event: PointerEvent): void {
		this.pad.moveStroke(event);
	}

	/** Commits the active stroke when the pointer is lifted. */
	finishStroke(event: PointerEvent): void {
		this.pad.finishStroke(event);
	}

	/**
	 * Throws away the stroke in progress without reporting it.
	 *
	 * `pointercancel` means the interaction did not happen — an OS gesture took over, a scroll
	 * claimed the pointer, palm rejection fired — so treating it as a pen-up would commit a
	 * partial mark to the form value that the user never intended to make. Also the path taken
	 * when the keyboard user presses Escape, or focus leaves the surface mid-stroke.
	 *
	 * @param event - The originating pointer event, when the cancellation came from a pointer.
	 */
	cancelStroke(event?: PointerEvent): void {
		this.pad.cancelStroke(event);
	}

	/**
	 * Drives the keyboard drawing path: arrows carry the pen, Space and Enter lower and lift it,
	 * Escape abandons the stroke.
	 *
	 * @param event - The originating keyboard event.
	 */
	protected handleKeydown(event: KeyboardEvent): void {
		this.pad.keydown(event);
	}

	/**
	 * Gives the drawing surface focus, which is what clicking a label is supposed to do.
	 *
	 * `<label for>` cannot deliver it: `for` associates only with labelable elements and a
	 * `<canvas>` is not one, so the attribute would sit in the markup doing nothing.
	 */
	protected focusSurface(): void {
		this.canvas().nativeElement.focus();
	}

	/** Parks the pen in the middle of the surface so a keyboard user can see where drawing starts. */
	protected showCaret(): void {
		this.pad.showCaret();
	}

	/** Removes every stroke and propagates the empty form value. */
	clear(): void {
		this.pad.clear();
	}

	/** Reverts the most recently committed stroke. */
	undo(): void {
		this.pad.undo();
	}

	/** Reapplies the most recently undone stroke. */
	redo(): void {
		this.pad.redo();
	}

	/**
	 * Reports whether the field holds no signature, so a form can validate it
	 * without parsing the serialized value.
	 *
	 * @returns Whether no stroke has been committed.
	 */
	isEmpty(): boolean {
		return this.pad.isEmpty();
	}

	/**
	 * Returns the committed strokes as structured data.
	 *
	 * Prefer {@link toSvg} to persist a signature: it is the canonical form value
	 * and survives a change of internal representation. This exists for callers
	 * that need the geometry itself — replaying a signature, or migrating from a
	 * library that stored point groups.
	 *
	 * Deliberately NOT named `toData`, which is what angular2-signaturepad calls
	 * its equivalent: that one returns `Array<Array<{x, y, time}>>` while this
	 * returns `{points: [{x, y, pressure}], color, width}[]`. Reusing the name
	 * would let a migration compile and fail silently wherever the value is
	 * typed `any`.
	 *
	 * @returns A copy of the committed strokes.
	 */
	toStrokes(): HubSignatureStroke[] {
		return this.pad.toStrokes();
	}

	/**
	 * Replaces the signature with structured stroke data.
	 *
	 * Treated as a programmatic write, like {@link writeValue}: it repaints and
	 * clears the redo stack but never reports a user change to Angular forms.
	 *
	 * @param strokes Strokes to draw.
	 */
	fromStrokes(strokes: readonly HubSignatureStroke[]): void {
		this.pad.fromStrokes(strokes);
	}

	/** Returns a lossless, scalable serialization suitable for form persistence. */
	toSvg(): string {
		return this.pad.toSvg();
	}

	/** Exports the current canvas bitmap in a browser-supported image format. */
	toDataUrl(type = 'image/png'): string {
		return this.pad.toDataUrl(type);
	}

	/** Adjusts the device-pixel canvas without changing logical pointer geometry. */
	resizeCanvas(): void {
		this.pad.resizeCanvas();
	}
}
