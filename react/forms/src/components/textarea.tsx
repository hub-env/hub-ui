import { forwardRef, useImperativeHandle, useRef } from 'react';
import { HubHost, hubClassNames, hubMergeProps, useHubEvent } from 'react-hub-ui-utils';
import { counterText } from '../../../../projects/forms/src/lib/components/textarea/counter-text';
import { useFieldValue, useHubFieldControl, type HubFieldProps } from '../shared/field-control';
import { Attached, FieldFeedback, FieldLabel, FieldText, type HubFieldAddons } from '../shared/field-parts';
import type { HubFieldHandle } from '../shared/form-control';
import { hostPropsOf } from '../shared/host-props';
import { useHubAutoresize } from '../tools/autoresize';

export interface HubTextareaProps extends HubFieldProps<string>, HubFieldAddons {
	/** Hint shown while the field is empty. */
	placeholder?: string;
	/** Visible lines of text. */
	rows?: number;
	/** Visible columns. With it the field no longer takes the whole width. */
	cols?: number;
	/** Most characters it takes. The counter shows it too. */
	maxlength?: number;
	/** Makes the field as tall as its text. @default false */
	autoresize?: boolean;
	/** Shows how many characters there are. @default false */
	counter?: boolean;
	/** Lets the text be read and selected, but not changed. @default false */
	readonly?: boolean;
	/** Shows the value as plain text, without the box of a field. It cannot be changed. @default false */
	plaintext?: boolean;
}

/** What the `ref` of a {@link HubTextarea} holds. */
export interface HubTextareaHandle extends HubFieldHandle {
	/** Changes the text as if somebody had typed it. */
	setValue(value: string): void;
}

/**
 * Text of several lines, with a counter and a height that can follow the text.
 *
 * ```tsx
 * <HubTextarea name="bio" label="Biography" rows={4} maxlength={280} counter />
 * ```
 */
export const HubTextarea = forwardRef<HubTextareaHandle, HubTextareaProps>(function HubTextarea(
	{
		placeholder = '',
		rows,
		cols,
		maxlength,
		autoresize = false,
		counter = false,
		readonly = false,
		plaintext = false,
		prepend,
		append,
		prependContent,
		appendContent,
		...props
	},
	ref
) {
	const { label, labelType = 'stacked', disabled = false, name } = props;
	const field = useHubFieldControl(props);
	const [given, change] = useFieldValue(props, '', field);
	const value = given ?? '';
	const control = useRef<HTMLTextAreaElement | null>(null);
	const sized = useHubAutoresize(autoresize);

	const setValue = useHubEvent((next: string) => {
		field.updateNativeErrors(control.current);
		change(next);
	});
	useImperativeHandle(ref, () => ({ ...field.handle, setValue }), [field.handle, setValue]);

	const isHorizontal =
		labelType === 'horizontal' ||
		(!label && field.required) ||
		((!label || labelType === 'visually-hidden') && field.showsFormTextTooltip);
	return (
		<HubHost as="hub-textarea" {...hostPropsOf(props, field, 'hub-textarea-host')}>
			<div
				className={hubClassNames(
					'hub-field hub-textarea',
					isHorizontal && 'hub-field--horizontal',
					disabled && 'hub-field--disabled',
					readonly && !plaintext && 'hub-field--readonly',
					plaintext && 'hub-field--plaintext',
					field.isInvalid && 'hub-field--invalid',
					field.showsValid && 'hub-field--valid'
				)}
			>
				<FieldLabel field={field} label={label} labelType={labelType} htmlFor={field.id} />
				<div className="hub-field__body">
					<Attached block="hub-textarea" {...{ prepend, append, prependContent, appendContent }}>
						<textarea
							{...hubMergeProps({ ref: control }, sized.props)}
							className={hubClassNames(
								'hub-field__control hub-textarea__control',
								field.isInvalid && 'hub-field__control--invalid',
								field.showsValid && 'hub-field__control--valid'
							)}
							id={field.id}
							name={name}
							value={value}
							onChange={(event) => setValue(event.target.value)}
							rows={rows}
							cols={cols}
							maxLength={maxlength}
							placeholder={placeholder}
							disabled={disabled}
							readOnly={readonly || plaintext}
							required={field.required}
							aria-invalid={field.isInvalid}
							style={{ width: cols ? 'auto' : '100%' }}
						/>
					</Attached>
				</div>
				{/* The counter says how much more can be typed, and plain text takes no typing. */}
				{counter && !plaintext && (
					<div className={hubClassNames('hub-textarea__counter', disabled && 'hub-field__form-text--disabled')}>
						{counterText(value, maxlength)}
					</div>
				)}
				<FieldText field={field} />
				<FieldFeedback field={field} />
			</div>
		</HubHost>
	);
});
