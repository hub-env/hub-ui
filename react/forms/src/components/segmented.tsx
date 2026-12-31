import {
	forwardRef,
	useEffect,
	useImperativeHandle,
	useRef,
	type CSSProperties,
	type KeyboardEvent,
	type ReactNode
} from 'react';
import { HubHost, hubClassNames, resolveHubAccent, useHubEvent, useHubLayoutEffect } from 'react-hub-ui-utils';
import { placeIndicator, watchBarLayout } from '../../../../projects/forms/src/lib/components/segmented/segmented-indicator';
import {
	isOptionSelected,
	optionForKey,
	rovingOption,
	toggleOption,
	type HubSegmentedOption,
	type HubSegmentedSize
} from '../../../../projects/forms/src/lib/components/segmented/segmented-options';
import { isEmptyValue } from '../../../../projects/forms/src/lib/shared/native-validity';
import { useFieldValue, type HubFieldProps } from '../shared/field-control';
import { useRequiredFieldControl } from '../shared/missing-value';
import { FieldFeedback, FieldLabel, FieldText } from '../shared/field-parts';
import type { HubFieldHandle } from '../shared/form-control';
import { FormValues } from '../shared/form-values';
import { hostPropsOf } from '../shared/host-props';

export type {
	HubSegmentedOption,
	HubSegmentedSize
} from '../../../../projects/forms/src/lib/components/segmented/segmented-options';

/** What `renderOption` gets to paint an option. */
export interface HubSegmentedOptionContext {
	/** The option. */
	$implicit: HubSegmentedOption;
	/** Whether it is chosen. */
	selected: boolean;
	/** Its place in the bar. */
	index: number;
}

export interface HubSegmentedProps extends HubFieldProps<unknown> {
	/** What can be chosen, in order. */
	options?: HubSegmentedOption[];
	/** Paints the content of each option instead of its label. */
	renderOption?: (context: HubSegmentedOptionContext) => ReactNode;
	/** Size of the bar. @default 'md' */
	size?: HubSegmentedSize;
	/**
	 * Accent of the chosen option: a semantic name such as `primary`, a registered accent or any
	 * CSS colour. Without it the option is white. @default ''
	 */
	color?: string;
	/** Lets several options be chosen. The value is then a list. @default false */
	multiple?: boolean;
	/** Stacks the options instead of putting them in a row. @default false */
	vertical?: boolean;
	/** Shows the value but does not let it change. The bar can still be reached with the keyboard. @default false */
	readonly?: boolean;
}

/** What the `ref` of a {@link HubSegmented} holds. */
export interface HubSegmentedHandle extends HubFieldHandle {
	/** Chooses an option, or takes it out when several may be chosen and it was one of them. */
	select(option: HubSegmentedOption): void;
}

/**
 * A few options side by side, to choose one or several.
 *
 * With one, the arrow keys choose, as in a group of radio buttons. With several they only move the
 * focus, and Space or Enter choose. In a form, each value goes under the name of the field.
 *
 * ```tsx
 * <HubSegmented name="view" options={[{ value: 'list', label: 'List' }, { value: 'grid', label: 'Grid' }]} />
 * ```
 */
export const HubSegmented = forwardRef<HubSegmentedHandle, HubSegmentedProps>(function HubSegmented(
	{ options = [], renderOption, size = 'md', color = '', multiple = false, vertical = false, readonly = false, ...props },
	ref
) {
	const { label, labelType = 'stacked', disabled = false, name } = props;
	const { field, useReportMissing } = useRequiredFieldControl(props);
	const [value, change] = useFieldValue<unknown>(props, undefined, field);
	useReportMissing(!readonly && isEmptyValue(value));
	const bar = useRef<HTMLDivElement | null>(null);
	const isSelected = (option: HubSegmentedOption) => isOptionSelected(option, value, multiple);
	const roving = rovingOption(options, value, multiple);
	const buttonAt = (index: number) => bar.current?.querySelectorAll<HTMLButtonElement>('.hub-segmented__option')[index];

	const select = useHubEvent((option: HubSegmentedOption) => {
		if (disabled || readonly || option.disabled || (!multiple && isSelected(option))) return;
		change(multiple ? toggleOption(option, value) : option.value);
	});
	const onKeyDown = (event: KeyboardEvent) => {
		const target = disabled ? null : optionForKey(options, roving, event.key);
		if (target === null) return;
		event.preventDefault();
		if (!multiple) select(options[target]);
		buttonAt(target)?.focus();
	};
	useImperativeHandle(ref, () => ({ ...field.handle, select }), [field.handle, select]);

	const place = useHubEvent(() => {
		if (bar.current) placeIndicator(bar.current, buttonAt(multiple ? -1 : options.findIndex(isSelected)));
	});
	useHubLayoutEffect(place);
	useEffect(() => (bar.current ? watchBarLayout(bar.current, place) : undefined), [place]);

	const isHorizontal =
		(label && labelType === 'horizontal') || ((!label || labelType === 'visually-hidden') && field.showsFormTextTooltip);
	const sent = multiple ? (Array.isArray(value) ? value : []) : [value];
	return (
		<HubHost as="hub-segmented" {...hostPropsOf(props, field, 'hub-segmented-host')}>
			<div
				className={hubClassNames(
					'hub-field hub-segmented-field',
					isHorizontal && 'hub-field--horizontal',
					disabled && 'hub-field--disabled',
					field.isInvalid && 'hub-field--invalid',
					field.showsValid && 'hub-field--valid'
				)}
			>
				<FieldLabel field={field} label={label} labelType={labelType} htmlFor={field.id} />
				<div className="hub-field__body">
					<div
						ref={bar}
						id={field.id}
						className={hubClassNames(
							'hub-segmented',
							size === 'sm' && 'hub-segmented--sm',
							size === 'lg' && 'hub-segmented--lg',
							vertical && 'hub-segmented--vertical',
							multiple && 'hub-segmented--multiple',
							disabled && 'hub-segmented--disabled',
							readonly && 'hub-segmented--readonly'
						)}
						data-variant={color || undefined}
						style={{ '--hub-segmented-accent': resolveHubAccent(color) ?? undefined } as CSSProperties}
						role={multiple ? 'group' : 'radiogroup'}
						aria-label={label || undefined}
						aria-required={(!multiple && field.required) || undefined}
						aria-disabled={disabled || undefined}
						aria-readonly={(!multiple && readonly) || undefined}
						onKeyDown={onKeyDown}
					>
						{!multiple && <span className="hub-segmented__indicator" aria-hidden="true" />}
						{options.map((option, index) => {
							const selected = isSelected(option);
							return (
								<button
									key={index}
									type="button"
									className={hubClassNames(
										'hub-segmented__option',
										selected && 'hub-segmented__option--selected'
									)}
									role={multiple ? undefined : 'radio'}
									aria-checked={multiple ? undefined : selected}
									aria-pressed={multiple ? selected : undefined}
									disabled={disabled || option.disabled}
									tabIndex={roving === index ? 0 : -1}
									onClick={() => select(option)}
								>
									{renderOption ? renderOption({ $implicit: option, selected, index }) : option.label}
								</button>
							);
						})}
					</div>
				</div>
				<FormValues name={name} disabled={disabled} values={sent} />
				<FieldText field={field} />
				<FieldFeedback field={field} />
			</div>
		</HubHost>
	);
});
