import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { hubClassNames, readableOn, useHubLayoutEffect } from 'react-hub-ui-utils';
import {
	checkedCell,
	hexOf,
	nextCell,
	normalizeHexText,
	openColorPicker,
	pickerHex,
	resolveSwatches,
	swatchCells,
	SwatchWrapWatch,
	type HubResolvedSwatch
} from '../../../../projects/forms/src/lib/components/input/color-swatches';
import type { HubColorSwatchInput } from '../../../../projects/forms/src/lib/interfaces/input.interface';
import { inDevelopment } from '../shared/development';
import type { HubFieldControl } from '../shared/field-control';

interface ColorProps {
	field: HubFieldControl;
	/** What the field holds, a colour or not. */
	value: unknown;
	disabled: boolean;
	/** Whether the value can only be looked at. */
	locked: boolean;
	/** Called with the chosen colour. */
	onPick: (color: string) => void;
}

const painted = (color: string | undefined, ink?: string): CSSProperties =>
	({ '--hub-input-swatch-color': color, '--hub-input-swatch-ink': ink }) as CSSProperties;

/**
 * Prepares the palette of a colour field. What is not a colour is left out and, in development, said
 * once: a palette written in place is a new list in each paint.
 */
export function useSwatches(given: ReadonlyArray<HubColorSwatchInput>): HubResolvedSwatch[] {
	const { swatches, rejected } = useMemo(() => {
		const rejected: string[] = [];
		return { swatches: resolveSwatches(given, (entry) => rejected.push(JSON.stringify(entry))), rejected };
	}, [given]);
	const wrong = rejected.join('\n');
	useEffect(() => {
		if (!wrong || !inDevelopment()) return;
		for (const entry of wrong.split('\n'))
			console.warn(`[react-hub-ui-forms] HubInput: ignoring swatch ${entry}, which is not a CSS colour.`);
	}, [wrong]);
	return swatches;
}

interface SwatchGridProps extends ColorProps {
	swatches: HubResolvedSwatch[];
	/** Text of the label, which names the group when there is one. */
	label: string | undefined;
	allowCustom: boolean;
	customLabel: string;
}

/**
 * One colour out of a palette: a radio group, with one Tab stop and arrows to move. The box is the
 * one of any other field, so a row of swatches reads as one more field in the form. It drops the box
 * once the cells take several rows.
 */
export function SwatchGrid({
	field,
	value,
	disabled,
	locked,
	onPick,
	swatches,
	label,
	allowCustom,
	customLabel
}: SwatchGridProps) {
	const list = useRef<HTMLDivElement | null>(null);
	const picker = useRef<HTMLInputElement | null>(null);
	const [wrapped, setWrapped] = useState(false);
	const [watch] = useState(() => new SwatchWrapWatch(setWrapped));
	useHubLayoutEffect(() => watch.watch(list.current));
	useHubLayoutEffect(() => () => watch.stop(), [watch]);

	const custom = swatches.length;
	const checked = checkedCell(value, swatches, allowCustom);
	const customValue = allowCustom && checked === custom ? String(value) : '';
	const customName = customValue ? `${customLabel} ${customValue}` : customLabel;

	const activate = (index: number) => {
		if (disabled || locked) return;
		if (swatches[index]) onPick(swatches[index].value);
		else if (allowCustom) openColorPicker(picker.current);
	};
	const onKeyDown = (event: KeyboardEvent<HTMLElement>, index: number) => {
		if (event.key === ' ' || event.key === 'Enter') {
			/* Enter does nothing on a colour of the palette, as on any radio. */
			if (event.key === 'Enter' && index !== custom) return;
			event.preventDefault();
			activate(index);
			return;
		}
		const isRtl = getComputedStyle(event.currentTarget).direction === 'rtl';
		const target = nextCell(event.key, index, custom + (allowCustom ? 1 : 0), isRtl);
		if (target === null) return;
		event.preventDefault();
		swatchCells(list.current)[target]?.focus();
		/* The last cell only takes the focus: opening a dialog on the way would trap whoever goes past. */
		if (target < custom) activate(target);
	};
	const cell = (index: number, name: string) => ({
		role: 'radio',
		'aria-checked': checked === index,
		'aria-label': name,
		'aria-disabled': disabled || undefined,
		title: name,
		tabIndex: disabled ? undefined : Math.max(checked, 0) === index ? 0 : -1,
		onClick: () => activate(index),
		onKeyDown: (event: KeyboardEvent<HTMLElement>) => onKeyDown(event, index)
	});

	return (
		<div
			ref={list}
			className={hubClassNames(
				'hub-field__control hub-input__swatches',
				wrapped && 'hub-input__swatches--wrapped',
				field.isInvalid && 'hub-field__control--invalid',
				field.showsValid && 'hub-field__control--valid'
			)}
			role="radiogroup"
			id={field.id}
			aria-labelledby={label ? `${field.id}-label` : undefined}
			aria-required={field.required || undefined}
			aria-disabled={disabled || undefined}
			aria-readonly={locked || undefined}
			aria-invalid={field.isInvalid}
		>
			{swatches.map((swatch, index) => (
				<span
					key={index}
					className="hub-input__swatch"
					style={painted(swatch.value, swatch.ink)}
					{...cell(index, swatch.label)}
				/>
			))}
			{allowCustom && (
				<span
					className="hub-input__swatch hub-input__swatch--custom"
					style={painted(customValue || undefined, customValue ? readableOn(customValue) : undefined)}
					{...cell(custom, customName)}
				>
					{/* Out of the tab order and the accessibility tree: the cell is the control, this only holds the picker. */}
					<input
						ref={picker}
						type="color"
						className="hub-input__swatch-native"
						tabIndex={-1}
						aria-hidden="true"
						value={pickerHex(customValue)}
						disabled={disabled || locked}
						onChange={(event) => onPick(event.target.value)}
						onClick={(event) => event.stopPropagation()}
					/>
				</span>
			)}
		</div>
	);
}

interface HexFieldProps extends ColorProps {
	placeholder: string;
	/** Name of the square that opens the picker. */
	pickerLabel: string;
}

/**
 * A colour without a palette: a text field for its code, with the colour in a square at its start.
 * The square opens the picker of the browser, which is hidden under it so that it opens there.
 */
export function HexField({ field, value, disabled, locked, onPick, placeholder, pickerLabel }: HexFieldProps) {
	const picker = useRef<HTMLInputElement | null>(null);
	const hex = hexOf(value);
	/* What is typed stays as it is while it says the colour of the field, or none: `#abc` is `#aabbcc`. */
	const [draft, setDraft] = useState<{ text: string; hex: string } | null>(null);
	const type = (text: string) => {
		const typed = normalizeHexText(text);
		setDraft({ text, hex: typed ?? hex });
		if (typed && typed !== value) onPick(typed);
	};
	return (
		<div className="hub-input__color">
			<button
				type="button"
				className="hub-input__color-swatch"
				style={painted(hex || undefined)}
				aria-label={pickerLabel}
				aria-disabled={locked || undefined}
				disabled={disabled}
				onClick={() => {
					if (!locked) openColorPicker(picker.current);
				}}
			/>
			<input
				ref={picker}
				type="color"
				className="hub-input__color-native"
				tabIndex={-1}
				aria-hidden="true"
				value={hex || '#000000'}
				disabled={disabled || locked}
				onChange={(event) => onPick(event.target.value)}
			/>
			<input
				type="text"
				className={hubClassNames(
					'hub-field__control hub-input__control--color',
					field.isInvalid && 'hub-field__control--invalid',
					field.showsValid && 'hub-field__control--valid'
				)}
				id={field.id}
				value={draft?.hex === hex ? draft.text : hex}
				onChange={(event) => type(event.target.value)}
				onBlur={() => setDraft(null)}
				placeholder={placeholder}
				maxLength={7}
				spellCheck={false}
				autoComplete="off"
				disabled={disabled}
				readOnly={locked}
				required={field.required}
				aria-invalid={field.isInvalid}
			/>
		</div>
	);
}
