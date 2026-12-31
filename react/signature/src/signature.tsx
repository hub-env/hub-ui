import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { useHubFieldControl, type HubFieldHandle, type HubFieldProps } from 'react-hub-ui-forms';
import { HubHost, hubClassNames, useHubEvent, useHubLayoutEffect, useHubTooltip } from 'react-hub-ui-utils';
/* Three helpers of the form fields that `react-hub-ui-forms` does not export. */
import { useFieldValue, useFormReset } from '../../forms/src/shared/field-control';
import { FormValues } from '../../forms/src/shared/form-values';
import { hostPropsOf } from '../../forms/src/shared/host-props';
import type { HubSignatureDrawEvent, HubSignatureStroke } from '../../../projects/signature/src/lib/models/signature.types';
import type { HubSignatureLabels } from '../../../projects/signature/src/lib/utils/signature-labels';
import {
	signatureCaretPlacement,
	SignaturePad,
	type SignatureCell,
	type SignatureCells,
	type SignaturePadHost
} from '../../../projects/signature/src/lib/utils/signature-pad';
import { useSignatureLabels } from './labels';

export interface HubSignatureProps extends HubFieldProps<string> {
	/** Logical height of the drawing surface, in CSS pixels. @default 160 */
	height?: number;
	/** Ink of the new strokes. `currentColor` is resolved before it is stored. @default 'currentColor' */
	strokeColor?: string;
	/** Base width of the new strokes, in CSS pixels. @default 2 */
	strokeWidth?: number;
	/** Refuses new strokes while the signature stays readable and focusable. @default false */
	readonly?: boolean;
	/** Shows the clear, undo and redo buttons. @default true */
	controls?: boolean;
	/**
	 * Name of a surface with no visible `label`; ignored when there is one. Left empty it comes from
	 * `labels`, the dictionary under `HUBUI.SIGNATURE.ARIA_LABEL` or English. @default ''
	 */
	ariaLabel?: string;
	/** Texts of this field: the three buttons, the keyboard instructions and the name of the surface. */
	labels?: Partial<HubSignatureLabels>;
	/** Called when a stroke begins, before any point is committed. */
	onDrawStart?: (event: HubSignatureDrawEvent) => void;
	/** Called when a stroke has been committed. A cancelled one never gets here. */
	onDrawEnd?: (event: HubSignatureDrawEvent) => void;
}

/** What the `ref` of a {@link HubSignature} holds. */
export interface HubSignatureHandle extends HubFieldHandle {
	/** Starts a stroke with an active pointer. */
	startStroke(event: PointerEvent): void;
	/** Adds a point to the stroke in progress and paints it. */
	moveStroke(event: PointerEvent): void;
	/** Commits the stroke in progress when the pointer is lifted. */
	finishStroke(event: PointerEvent): void;
	/** Throws away the stroke in progress without reporting it. */
	cancelStroke(event?: PointerEvent): void;
	/** Removes every stroke and reports the empty value. */
	clear(): void;
	/** Takes back the last committed stroke. */
	undo(): void;
	/** Brings back the last stroke taken back. */
	redo(): void;
	/** Whether no stroke has been committed. */
	isEmpty(): boolean;
	/** A copy of the committed strokes. */
	toStrokes(): HubSignatureStroke[];
	/** Replaces the drawing. It is not a change of the user, so `onValueChange` is not called. */
	fromStrokes(strokes: readonly HubSignatureStroke[]): void;
	/** The committed strokes as an SVG document, which is also the value of the field. */
	toSvg(): string;
	/** The bitmap of the canvas in a format the browser supports. PNG by default. */
	toDataUrl(type?: string): string;
	/** Measures the surface again and repaints it, after a change of its width. */
	resizeCanvas(): void;
}

/** What only the component can tell the drawing logic, as of the last render. */
type Live = Omit<SignaturePadHost, 'canvas' | 'canPaint'>;

/**
 * State of the surface for the shared drawing logic. It is read at once, between two events of the
 * pointer, and each change paints the component again.
 */
function useSignatureCells(): SignatureCells {
	const [, repaint] = useState(0);
	return useState<SignatureCells>(() => {
		const cell = <T,>(start: T): SignatureCell<T> => {
			let held = start;
			const read = () => held;
			read.set = (next: T) => {
				if (Object.is(next, held)) return;
				held = next;
				repaint((count) => count + 1);
			};
			return read;
		};
		return {
			strokes: cell<HubSignatureStroke[]>([]),
			undone: cell<HubSignatureStroke[]>([]),
			drawing: cell<HubSignatureStroke | null>(null),
			caret: cell<{ x: number; y: number } | null>(null),
			width: cell(320)
		};
	})[0];
}

/**
 * A handwritten signature, drawn with a pointer or with the keyboard. Its value is an SVG document,
 * and it travels in a `<form>` under its `name`.
 *
 * ```tsx
 * <HubSignature name="signature" label="Signature" onValueChange={setSignature} />
 * ```
 */
export const HubSignature = forwardRef<HubSignatureHandle, HubSignatureProps>(function HubSignature(
	{
		height = 160,
		strokeColor = 'currentColor',
		strokeWidth = 2,
		readonly = false,
		controls = true,
		ariaLabel = '',
		labels = {},
		onDrawStart,
		onDrawEnd,
		...props
	},
	ref
) {
	const { label, labelType = 'stacked', disabled = false, name, value: given, defaultValue = '' } = props;

	/* The value the strokes stand for, ahead of the one of the last render while the user draws. */
	const held = useRef('');
	const field = useHubFieldControl(props, () => (props.required && !disabled && !held.current ? { required: true } : null));
	const [value = '', change] = useFieldValue<string>(props, '', field);
	const texts = useSignatureLabels(labels, ariaLabel);
	const canvas = useRef<HTMLCanvasElement | null>(null);
	const cells = useSignatureCells();

	const live = useRef<Live>(null as unknown as Live);
	useHubLayoutEffect(() => {
		live.current = {
			height: () => height,
			strokeColor: () => strokeColor,
			strokeWidth: () => strokeWidth,
			isLocked: () => disabled || readonly,
			started: (event) => onDrawStart?.(event),
			ended: (event) => onDrawEnd?.(event),
			changed: (next) => {
				held.current = next;
				change(next);
				/* Signing touches a field whose state somebody follows. A field on its own waits to be left. */
				const followed = [props.errors, props.invalid, props.touched, props.onTouchedChange];
				if (followed.some((one) => one !== undefined)) field.touch();
				else field.updateNativeErrors();
			}
		};
	});
	const [pad] = useState(
		() =>
			new SignaturePad(
				{
					canvas: () => canvas.current!,
					canPaint: () => Boolean(canvas.current),
					height: () => live.current.height(),
					strokeColor: () => live.current.strokeColor(),
					strokeWidth: () => live.current.strokeWidth(),
					isLocked: () => live.current.isLocked(),
					started: (event) => live.current.started(event),
					ended: (event) => live.current.ended(event),
					changed: (next) => live.current.changed(next)
				},
				cells
			)
	);

	useHubLayoutEffect(() => pad.resizeCanvas(), [pad, height]);

	/* A value that did not come from the surface is drawn; the one it has just reported is already there. */
	const seen = useRef<string | null>(null);
	useHubLayoutEffect(() => {
		if (value === seen.current) return;
		seen.current = value;
		if (value === held.current) return;
		held.current = value ?? '';
		pad.write(value);
	}, [pad, value]);

	/* What is missing is asked again when it changes without the user, as the validators of a form are. */
	useHubLayoutEffect(() => field.updateNativeErrors(null), [value, props.required, disabled]);

	/* A reset also forgets what `fromStrokes` drew, which never was part of the value. */
	useFormReset(field.element, () => {
		if (given !== undefined) return;
		held.current = defaultValue;
		pad.write(defaultValue);
	});

	/* A `pointercancel` made by hand does not bubble, and React only hears the ones that do. */
	const cancel = useHubEvent((event: PointerEvent) => pad.cancelStroke(event));
	useEffect(() => {
		const surface = canvas.current!;
		surface.addEventListener('pointercancel', cancel);
		return () => surface.removeEventListener('pointercancel', cancel);
	}, [cancel]);

	const methods = useMemo(
		() => ({
			startStroke: (event: PointerEvent) => pad.startStroke(event),
			moveStroke: (event: PointerEvent) => pad.moveStroke(event),
			finishStroke: (event: PointerEvent) => pad.finishStroke(event),
			cancelStroke: (event?: PointerEvent) => pad.cancelStroke(event),
			clear: () => pad.clear(),
			undo: () => pad.undo(),
			redo: () => pad.redo(),
			isEmpty: () => pad.isEmpty(),
			toStrokes: () => pad.toStrokes(),
			fromStrokes: (strokes: readonly HubSignatureStroke[]) => pad.fromStrokes(strokes),
			toSvg: () => pad.toSvg(),
			toDataUrl: (type = 'image/png') => pad.toDataUrl(type),
			resizeCanvas: () => pad.resizeCanvas()
		}),
		[pad]
	);
	/* `element` is a getter, so the handle of the field is extended instead of spread. */
	useImperativeHandle(
		ref,
		() => Object.create(field.handle, Object.getOwnPropertyDescriptors(methods)) as HubSignatureHandle,
		[field.handle, methods]
	);

	const labelId = `${field.id}-label`;
	const hintId = `${field.id}-keyboard`;
	const locked = disabled || readonly;
	const pen = signatureCaretPlacement(cells.caret(), cells.width(), height);
	const tooltip = useHubTooltip<HTMLButtonElement>(field.showsFormTextTooltip ? (props.formText as string) : '', {
		placement: 'top'
	});
	const caption = (label || field.required) && (
		<label id={labelId} className="hub-signature__label" onClick={() => canvas.current!.focus()}>
			{label}{' '}
			{field.required && (
				<span className="hub-signature__required" aria-hidden="true">
					*
				</span>
			)}
		</label>
	);
	const actions = [
		['clear', methods.clear],
		['undo', methods.undo],
		['redo', methods.redo]
	] as const;

	return (
		<HubHost as="hub-signature" {...hostPropsOf(props, field, 'hub-signature-host')}>
			<div
				className={hubClassNames(
					'hub-field hub-signature',
					label && labelType === 'horizontal' && 'hub-signature--horizontal',
					readonly && 'hub-signature--readonly',
					disabled && 'hub-signature--disabled',
					field.isInvalid && 'hub-signature--invalid',
					field.showsValid && 'hub-signature--valid'
				)}
			>
				{field.showsFormTextTooltip ? (
					<div className="hub-field__label-row">
						{caption}
						<button type="button" className="hub-field__hint" aria-label={props.formText as string} {...tooltip} />
					</div>
				) : (
					caption
				)}

				{/* The arrow keys are the drawing interaction, so screen readers have to hand them over. */}
				<div className="hub-signature__surface">
					<canvas
						ref={canvas}
						id={field.id}
						className="hub-signature__canvas"
						tabIndex={0}
						role="application"
						aria-labelledby={label ? labelId : undefined}
						aria-label={label ? undefined : texts.ariaLabel}
						aria-describedby={hintId}
						aria-required={field.required || undefined}
						aria-invalid={field.isInvalid}
						aria-readonly={readonly || undefined}
						aria-disabled={disabled || undefined}
						onPointerDown={(event) => pad.startStroke(event.nativeEvent)}
						onPointerMove={(event) => pad.moveStroke(event.nativeEvent)}
						onPointerUp={(event) => pad.finishStroke(event.nativeEvent)}
						onKeyDown={(event) => pad.keydown(event.nativeEvent)}
						onFocus={() => pad.showCaret()}
						onBlur={() => pad.cancelStroke()}
					/>
					{pen && (
						<span
							className={hubClassNames('hub-signature__caret', cells.drawing() && 'hub-signature__caret--down')}
							style={{ left: `${pen.left}%`, top: `${pen.top}%` }}
							aria-hidden="true"
						/>
					)}
				</div>

				<p id={hintId} className="hub-signature__instructions">
					{texts.keyboardHint}
				</p>

				{controls && (
					<div className="hub-signature__actions">
						{actions.map(([key, run]) => (
							<button key={key} className="hub-signature__action" type="button" disabled={locked} onClick={run}>
								{texts[key]}
							</button>
						))}
					</div>
				)}

				{!field.showsFormTextTooltip && props.formText && (
					<div className={hubClassNames('hub-field__form-text', disabled && 'hub-field__form-text--disabled')}>
						{props.formText}
					</div>
				)}

				{field.isInvalid && (
					<div className="hub-field__feedback" role="alert">
						<ul>
							{Object.keys(field.errors ?? {})
								.sort()
								.map((key) => {
									const error = field.errors![key];
									const render = props.renderErrors?.[key];
									return (
										<li key={key}>
											{render ? (
												render({ $implicit: error, value: error })
											) : (
												<span className="hub-field__feedback-text">
													{field.getInvalidFeedbackTemplate(key, error)}
												</span>
											)}
										</li>
									);
								})}
						</ul>
					</div>
				)}

				{field.showsValid && props.validFeedback && (
					<div className="hub-field__feedback hub-field__feedback--valid" role="status">
						<span className="hub-field__feedback-text">{props.validFeedback}</span>
					</div>
				)}
			</div>
			<FormValues name={name} disabled={disabled} values={[value]} />
		</HubHost>
	);
});
