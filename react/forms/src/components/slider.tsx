import { forwardRef, useImperativeHandle, type CSSProperties, useState } from 'react';
import { HubHost, hubClassNames, useHubEvent } from 'react-hub-ui-utils';
import {
	percentBetween,
	toSliderValue,
	withLower,
	withUpper,
	type HubSliderValue
} from '../../../../projects/forms/src/lib/components/slider/slider-value';
import { useFieldValue, useHubFieldControl, type HubFieldProps } from '../shared/field-control';
import { FieldFeedback, FieldLabel, FieldText } from '../shared/field-parts';
import type { HubFieldHandle } from '../shared/form-control';
import { hostPropsOf } from '../shared/host-props';

export type { HubSliderValue } from '../../../../projects/forms/src/lib/components/slider/slider-value';

export interface HubSliderProps extends HubFieldProps<HubSliderValue> {
	/** Two thumbs instead of one. The value is then a pair, `[lower, upper]`. @default false */
	range?: boolean;
	/** Least value. @default 0 */
	min?: number;
	/** Greatest value. @default 100 */
	max?: number;
	/** Distance between two values. @default 1 */
	step?: number;
	/** Shows the value in a bubble over each thumb. @default true */
	showValue?: boolean;
}

/** What the `ref` of a {@link HubSlider} holds. */
export interface HubSliderHandle extends HubFieldHandle {
	/** Moves the thumb, when there is only one. */
	setValue(value: string | number): void;
	/** Moves the lower thumb, as far as the upper one. */
	setLower(value: string | number): void;
	/** Moves the upper thumb, as far as the lower one. */
	setUpper(value: string | number): void;
}

/**
 * A number, or a range between two, chosen by dragging.
 *
 * In a form, a range sends its two values under the same name.
 *
 * ```tsx
 * <HubSlider name="price" label="Price" range max={1000} defaultValue={[100, 400]} />
 * ```
 */
export const HubSlider = forwardRef<HubSliderHandle, HubSliderProps>(function HubSlider(
	{ range = false, min = 0, max = 100, step = 1, showValue = true, ...props },
	ref
) {
	const { label, labelType = 'stacked', disabled = false, name } = props;
	const field = useHubFieldControl(props);
	const [given, change] = useFieldValue<HubSliderValue>(props, 0, field);
	const value = toSliderValue(given, range, min, max);
	const single = Array.isArray(value) ? value[0] : value;
	const [lower, upper] = Array.isArray(value) ? value : [min, max];
	const percent = (one: number) => percentBetween(one, min, max);

	/*
	 * A thumb pushed past the other one stays where it was left when its value does not change, and
	 * goes back to it as soon as the value does.
	 */
	const [loose, setLoose] = useState<Array<{ value: number; text: string } | null>>([null, null]);
	const textOf = (index: number, current: number) => {
		const left = loose[index];
		return left && left.value === current ? left.text : current;
	};
	if (loose.some((left, index) => left && left.value !== [lower, upper][index]))
		setLoose(loose.map((left, index) => (left && left.value === [lower, upper][index] ? left : null)));

	const setValue = useHubEvent((next: string | number) => change(+next));
	const move = (index: 0 | 1, next: string | number) => {
		const pair = index === 0 ? withLower(next, upper) : withUpper(next, lower);
		const current = index === 0 ? lower : upper;
		setLoose((all) =>
			all.map((left, i) => (i !== index ? left : pair[index] === current ? { value: current, text: `${next}` } : null))
		);
		change(pair);
	};
	const setLower = useHubEvent((next: string | number) => move(0, next));
	const setUpper = useHubEvent((next: string | number) => move(1, next));
	useImperativeHandle(ref, () => ({ ...field.handle, setValue, setLower, setUpper }), [
		field.handle,
		setValue,
		setLower,
		setUpper
	]);

	const track = (current: number, set: (value: string) => void, text: number | string = current) => ({
		type: 'range',
		name,
		min,
		max,
		step,
		value: text,
		disabled,
		'aria-valuetext': `${current}`,
		onChange: (event: { target: { value: string } }) => set(event.target.value)
	});
	const isHorizontal =
		(label && labelType === 'horizontal') || ((!label || labelType === 'visually-hidden') && field.showsFormTextTooltip);
	return (
		<HubHost as="hub-slider" {...hostPropsOf(props, field, 'hub-slider-host')}>
			<div
				className={hubClassNames(
					'hub-field hub-slider',
					isHorizontal && 'hub-field--horizontal',
					disabled && 'hub-field--disabled',
					field.isInvalid && 'hub-field--invalid',
					field.showsValid && 'hub-field--valid'
				)}
				style={
					{
						'--hub-slider-percent': percent(single),
						'--hub-slider-from': percent(lower),
						'--hub-slider-to': percent(upper)
					} as CSSProperties
				}
			>
				<FieldLabel field={field} label={label} labelType={labelType} htmlFor={field.id} />
				<div
					className={hubClassNames(
						'hub-field__body hub-slider__range',
						range && 'hub-slider__range--dual',
						!showValue && 'hub-slider__range--flush'
					)}
				>
					{range ? (
						<>
							<div className="hub-slider__rail" aria-hidden="true" />
							<input
								{...track(lower, setLower, textOf(0, lower))}
								id={field.id}
								className="hub-slider__track hub-slider__track--lower"
								aria-label="Range start"
							/>
							<input
								{...track(upper, setUpper, textOf(1, upper))}
								className="hub-slider__track hub-slider__track--upper"
								aria-label="Range end"
							/>
							{showValue && (
								<>
									<span className="hub-slider__bubble hub-slider__bubble--lower" aria-hidden="true">
										{lower}
									</span>
									<span className="hub-slider__bubble hub-slider__bubble--upper" aria-hidden="true">
										{upper}
									</span>
								</>
							)}
						</>
					) : (
						<>
							<input
								{...track(single, setValue)}
								id={field.id}
								className="hub-slider__track"
								required={field.required}
							/>
							{showValue && (
								<span className="hub-slider__bubble" aria-hidden="true">
									{single}
								</span>
							)}
						</>
					)}
				</div>
				<FieldText field={field} />
				<FieldFeedback field={field} />
			</div>
		</HubHost>
	);
});
