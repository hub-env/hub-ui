import { forwardRef, useImperativeHandle } from 'react';
import { HubHost, hubClassNames } from 'react-hub-ui-utils';
import { timeOf, typedTime } from '../../../../projects/forms/src/lib/components/timepicker/time-text';
import { useFieldValue, type HubFieldProps } from '../shared/field-control';
import { useRequiredFieldControl } from '../shared/missing-value';
import { Attached, FieldFeedback, FieldLabel, FieldText, type HubFieldAddons } from '../shared/field-parts';
import type { HubFieldHandle } from '../shared/form-control';
import { hostPropsOf } from '../shared/host-props';

export interface HubTimepickerProps extends HubFieldProps<string | null>, HubFieldAddons {
	/** Earliest time it takes, as `HH:MM`. */
	min?: string;
	/** Latest time it takes, as `HH:MM`. */
	max?: string;
	/** Seconds between two times: `900` for quarters of an hour. Without it, any minute. @default 0 */
	step?: number;
	/** Shows the time but does not let it change. @default false */
	readonly?: boolean;
}

/**
 * A time of day. Its value is always `HH:MM`, whether the reader sees 12 or 24 hours, and `null`
 * while there is none.
 *
 * ```tsx
 * <HubTimepicker name="opensAt" label="Opens at" step={900} min="08:00" max="22:00" />
 * ```
 */
export const HubTimepicker = forwardRef<HubFieldHandle, HubTimepickerProps>(function HubTimepicker(
	{ min = '', max = '', step = 0, readonly = false, prepend, append, prependContent, appendContent, ...props },
	ref
) {
	const { label, labelType = 'stacked', disabled = false, name } = props;
	const { field, useReportMissing } = useRequiredFieldControl(props);
	const [given, change] = useFieldValue<string | null>(props, null, field);
	useReportMissing(!readonly && !timeOf(given));
	useImperativeHandle(ref, () => field.handle, [field.handle]);
	return (
		<HubHost as="hub-timepicker" {...hostPropsOf(props, field, 'hub-timepicker-host')}>
			<div
				className={hubClassNames(
					'hub-field hub-timepicker',
					(labelType === 'horizontal' || (!label && field.showsFormTextTooltip)) && 'hub-field--horizontal',
					disabled && 'hub-field--disabled',
					field.isInvalid && 'hub-field--invalid',
					field.showsValid && 'hub-field--valid'
				)}
			>
				<FieldLabel field={field} label={label} labelType={labelType} htmlFor={field.id} />
				<div className="hub-field__body">
					<Attached block="hub-timepicker" {...{ prepend, append, prependContent, appendContent }}>
						<input
							type="time"
							className={hubClassNames(
								'hub-field__control hub-timepicker__control',
								field.isInvalid && 'hub-field__control--invalid',
								field.showsValid && 'hub-field__control--valid'
							)}
							id={field.id}
							name={name}
							value={timeOf(given) ?? ''}
							min={min || undefined}
							max={max || undefined}
							step={step || undefined}
							aria-required={field.required || undefined}
							aria-invalid={field.isInvalid || undefined}
							disabled={disabled}
							readOnly={readonly}
							onChange={(event) => change(typedTime(event.target.value))}
						/>
					</Attached>
					<FieldText field={field} />
					<FieldFeedback field={field} plain />
				</div>
			</div>
		</HubHost>
	);
});
