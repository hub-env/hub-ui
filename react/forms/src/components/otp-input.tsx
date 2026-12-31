import {
	forwardRef,
	Fragment,
	useImperativeHandle,
	useRef,
	type ClipboardEvent,
	type FocusEvent,
	type KeyboardEvent
} from 'react';
import { HubHost, hubClassNames, useHubEvent } from 'react-hub-ui-utils';
import {
	cellPrefix,
	cellsOf,
	distributeCode,
	pressInCell,
	sanitizeCode,
	toCode,
	typeInCell,
	type HubOtpMode,
	type OtpStep
} from '../../../../projects/forms/src/lib/components/otp/otp-code';
import { useFieldValue, type HubFieldProps } from '../shared/field-control';
import { useRequiredFieldControl } from '../shared/missing-value';
import { FieldFeedback, FieldLabel, FieldText } from '../shared/field-parts';
import type { HubFieldHandle } from '../shared/form-control';
import { FormValues } from '../shared/form-values';
import { hostPropsOf } from '../shared/host-props';

export type { HubOtpMode } from '../../../../projects/forms/src/lib/components/otp/otp-code';

export interface HubOtpInputProps extends HubFieldProps<string> {
	/** Characters of the code, each one in its cell. @default 6 */
	length?: number;
	/** Characters it takes. @default 'numeric' */
	mode?: HubOtpMode;
	/** Hides the characters, as in a password. @default false */
	secret?: boolean;
	/** Shows the code but does not let it change. @default false */
	readonly?: boolean;
	/** Puts the separator every so many cells. With 0 there is none. @default 0 */
	separatorEvery?: number;
	/** What goes between two groups of cells. @default '-' */
	separator?: string;
	/** Name of each cell for a screen reader, from its position, which starts at 1. @default `Digit 1`, `Character 1` */
	cellLabel?: ((position: number) => string) | null;
	/**
	 * Paints the cells as wrong, whether somebody has been in the field or not. The messages come
	 * from `errors`. @default false
	 */
	invalid?: boolean;
	/** Called with the code when its last cell is filled in. */
	onCompleted?: (code: string) => void;
}

/** What the `ref` of a {@link HubOtpInput} holds. */
export interface HubOtpInputHandle extends HubFieldHandle {
	/** Goes to the first empty cell, or to the first one when the code is complete. */
	focus(): void;
}

/**
 * A code of one use, with a cell for each character. The whole code can be pasted in any of them.
 *
 * ```tsx
 * <HubOtpInput name="code" label="Verification code" onCompleted={verify} />
 * ```
 */
export const HubOtpInput = forwardRef<HubOtpInputHandle, HubOtpInputProps>(function HubOtpInput(
	{
		length = 6,
		mode = 'numeric',
		secret = false,
		readonly = false,
		separatorEvery = 0,
		separator = '-',
		cellLabel,
		invalid = false,
		onCompleted,
		...props
	},
	ref
) {
	const { label, labelType = 'stacked', disabled = false, name } = props;
	const { field, useReportMissing } = useRequiredFieldControl(props);
	const [given, change] = useFieldValue(props, '', field);
	const code = toCode(given, mode, length);
	useReportMissing(!readonly && !code);
	const chars = cellsOf(code, length);
	const cells = useRef<Array<HTMLInputElement | null>>([]);
	const showsInvalid = invalid || field.isInvalid;

	const focus = useHubEvent(() => {
		const empty = chars.findIndex((char) => !char);
		cells.current[empty === -1 ? 0 : empty]?.focus();
	});
	useImperativeHandle(ref, () => ({ ...field.handle, focus }), [field.handle, focus]);

	const apply = ({ chars: next, focus: cell }: Partial<OtpStep>) => {
		if (next) {
			const written = next.join('').slice(0, length);
			change(written);
			if (written.length === length) onCompleted?.(written);
		}
		if (cell !== undefined) cells.current[cell]?.focus();
	};
	const onKeyDown = (index: number, event: KeyboardEvent) => {
		const step = pressInCell(chars, index, event.key, length);
		if (!step) return;
		apply(step);
		event.preventDefault();
	};
	const onPaste = (index: number, event: ClipboardEvent) => {
		event.preventDefault();
		const pasted = sanitizeCode(event.clipboardData?.getData('text') ?? '', mode);
		if (pasted) apply(distributeCode(chars, index, pasted, length));
	};

	return (
		<HubHost as="hub-otp-input" {...hostPropsOf(props, field, 'hub-otp-host')}>
			<div
				className={hubClassNames(
					'hub-field hub-otp',
					(labelType === 'horizontal' || (!label && field.showsFormTextTooltip)) && 'hub-field--horizontal',
					disabled && 'hub-field--disabled',
					showsInvalid && 'hub-field--invalid',
					field.showsValid && 'hub-field--valid'
				)}
			>
				<FieldLabel field={field} label={label} labelType={labelType} />
				<div className="hub-field__body">
					<div className="hub-otp__cells" role="group" aria-label={label || undefined}>
						{chars.map((char, index) => (
							<Fragment key={index}>
								{separatorEvery > 0 && index > 0 && index % separatorEvery === 0 && (
									<span className="hub-otp__separator" aria-hidden="true">
										{separator}
									</span>
								)}
								<input
									ref={(node) => void (cells.current[index] = node)}
									className={hubClassNames(
										'hub-field__control hub-otp__cell',
										showsInvalid && 'hub-field__control--invalid',
										field.showsValid && 'hub-field__control--valid'
									)}
									type={secret ? 'password' : 'text'}
									inputMode={mode === 'numeric' ? 'numeric' : 'text'}
									autoComplete={index === 0 ? 'one-time-code' : 'off'}
									aria-required={field.required || undefined}
									aria-label={cellLabel?.(index + 1) ?? `${cellPrefix(mode)} ${index + 1}`}
									aria-invalid={showsInvalid || undefined}
									value={char}
									disabled={disabled || readonly}
									onChange={(event) => apply(typeInCell(chars, index, event.target.value, mode, length))}
									onKeyDown={(event) => onKeyDown(index, event)}
									onPaste={(event) => onPaste(index, event)}
									onFocus={(event: FocusEvent<HTMLInputElement>) => event.target.select()}
								/>
							</Fragment>
						))}
					</div>
					<FormValues name={name} disabled={disabled} values={[code]} />
					<FieldText field={field} />
					<FieldFeedback field={field} plain />
				</div>
			</div>
		</HubHost>
	);
});
