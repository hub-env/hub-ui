import {
	Children,
	cloneElement,
	forwardRef,
	isValidElement,
	useContext,
	useEffect,
	useImperativeHandle,
	useRef,
	useState,
	type ComponentPropsWithoutRef,
	type FocusEvent,
	type KeyboardEvent,
	type ReactElement,
	type ReactNode,
	type Ref
} from 'react';
import { HubHost, hubClassNames, useHubControlled, useHubEvent, useHubLayoutEffect } from 'react-hub-ui-utils';
import {
	canFloatLabel,
	fileNames,
	isCheckable,
	isNumeric,
	isTextLike,
	maskedValue,
	nativeType,
	numberOrNull,
	shownValue,
	stepDown,
	stepUp,
	strengthOf,
	type HubInputValue
} from '../../../../projects/forms/src/lib/components/input/input-value';
import {
	defaultHubColorConfig,
	type HubColorSwatchInput,
	type HubInputFormat
} from '../../../../projects/forms/src/lib/interfaces/input.interface';
import { HUB_FORMS_CONFIG } from '../shared/config';
import { useFieldValue, useHubFieldControl, type HubFieldProps } from '../shared/field-control';
import {
	Attached,
	FieldFeedback,
	FieldLabel,
	FieldText,
	Hint,
	isThere,
	LabelText,
	type HubFieldAddons
} from '../shared/field-parts';
import type { HubFieldHandle } from '../shared/form-control';
import { FormValues } from '../shared/form-values';
import { hostPropsOf } from '../shared/host-props';
import { HexField, SwatchGrid, useSwatches } from './input-color';

/** Type of the value of a {@link HubInput}, which depends on its `type`. */
export type HubInputValueOf<Format extends HubInputFormat> = Format extends 'checkbox' | 'switch'
	? boolean
	: Format extends 'number' | 'counter'
		? number | null
		: Format extends 'file'
			? File | FileList | null
			: string;

export interface HubInputProps<Format extends HubInputFormat = 'text'>
	extends HubFieldProps<HubInputValueOf<Format>>, HubFieldAddons {
	/** What the field is for: a kind of text, a number, a colour, a box, a switch, a counter or a file. @default 'text' */
	type?: Format;
	/** Hint shown while the field is empty. */
	placeholder?: string;
	/** What the browser may fill in, such as `current-password`. */
	autocomplete?: string;
	/** Lowest value, for a number and a counter. */
	min?: number;
	/** Highest value, for a number and a counter. */
	max?: number;
	/** How much the value goes up or down each time. @default 1 */
	step?: number;
	/** Lets the value be read and selected, but not changed. @default false */
	readonly?: boolean;
	/** Shows the value as plain text, without the box of a field. It cannot be changed. @default false */
	plaintext?: boolean;
	/** What goes inside the field before the text, such as an icon. The text leaves it room. */
	prefixContent?: ReactNode;
	/** What goes inside the field after the text. */
	suffixContent?: ReactNode;
	/** Shows a button that empties the field while it has something. @default false */
	clearable?: boolean;
	/** Neither on nor off, for the box that stands for several others. A switch has no such state. */
	indeterminate?: boolean;
	/** Whether it starts neither on nor off, when nobody controls `indeterminate`. @default false */
	defaultIndeterminate?: boolean;
	/** Called when somebody picks a side of a box that was neither on nor off. */
	onIndeterminateChange?: (indeterminate: boolean) => void;
	/** Whether the password can be read. */
	passwordRevealed?: boolean;
	/** Whether the password can be read at first, when nobody controls `passwordRevealed`. @default false */
	defaultPasswordRevealed?: boolean;
	/** Called when the password is shown and when it is hidden again. */
	onPasswordRevealedChange?: (revealed: boolean) => void;
	/** Shows the button that reveals the password. @default true */
	passwordToggle?: boolean;
	/** Hides the password again when the focus leaves the field. @default true */
	hideOnBlur?: boolean;
	/** Warns that Caps Lock is on while a password is typed. @default true */
	capsLockWarning?: boolean;
	/** Says how strong the password is, under the field. @default false */
	passwordStrength?: boolean;
	/**
	 * Pattern the text follows as it is typed: `0` is a digit, `A` a letter and `*` any of them. The
	 * rest is written by itself. A card is `0000 0000 0000 0000`.
	 */
	mask?: string;
	/** With a `mask`, the value is only what has been typed, without what the pattern adds. @default false */
	unmaskValue?: boolean;
	/** Milliseconds without typing to wait for before `onSearch`. @default 0 */
	debounceTime?: number;
	/**
	 * Colours to choose from in a colour field. By default, those of `HubFormsProvider`, and with an
	 * empty list the field takes any colour. What is not a colour is left out.
	 */
	swatches?: ReadonlyArray<HubColorSwatchInput> | null;
	/** Ends the palette with a cell that takes any other colour. @default true */
	allowCustomColor?: boolean;
	/** Name of that cell for a screen reader. By default, the one of `HubFormsProvider`. */
	customColorLabel?: string;
	/**
	 * Files it takes, such as `image/*,.pdf`. @default '*'
	 * @deprecated Use `HubFileInput`.
	 */
	accept?: string;
	/**
	 * Takes several files. @default false
	 * @deprecated Use `HubFileInput`.
	 */
	multiple?: boolean;
	/**
	 * Text of the button that opens the files. @default 'Choose file'
	 * @deprecated Use `HubFileInput`.
	 */
	buttonLabel?: string;
	/** Called with the value when somebody presses Enter in the field. */
	onEnter?: (value: HubInputValueOf<Format>) => void;
	/** Called with the text once somebody stops typing. See `debounceTime`. */
	onSearch?: (term: string) => void;
}

/** What the `ref` of a {@link HubInput} holds. */
export interface HubInputHandle<Format extends HubInputFormat = 'text'> extends HubFieldHandle {
	/** Changes the value as if somebody had written it. */
	setValue(value: HubInputValueOf<Format>): void;
}

const SEGMENTS = [1, 2, 3, 4] as const;

/** What a text box writes for a value. */
const textOf = (value: HubInputValue): string => (value === null || value === undefined ? '' : String(value));

/** Gives the class of an affix to each element of a slot, which is how its icons take the size of the field. */
const affixed = (content: ReactNode): ReactNode =>
	Children.map(content, (one) =>
		isValidElement<{ className?: string }>(one)
			? cloneElement(one, { className: hubClassNames(one.props.className, 'hub-input__affix-content') })
			: one
	);

/** What somebody has written, while the field still holds the value it left. */
interface Typed {
	value: HubInputValue | undefined;
	shown: HubInputValue;
	text: string;
}

function HubInputInner<Format extends HubInputFormat>(given: HubInputProps<Format>, ref: Ref<HubInputHandle<Format>>) {
	const {
		type = 'text',
		placeholder = '',
		autocomplete,
		min,
		max,
		step = 1,
		readonly = false,
		plaintext = false,
		prefixContent,
		suffixContent,
		clearable = false,
		indeterminate: givenIndeterminate,
		defaultIndeterminate = false,
		onIndeterminateChange,
		passwordRevealed,
		defaultPasswordRevealed = false,
		onPasswordRevealedChange,
		passwordToggle = true,
		hideOnBlur = true,
		capsLockWarning = true,
		passwordStrength = false,
		mask = '',
		unmaskValue = false,
		debounceTime = 0,
		swatches: givenSwatches,
		allowCustomColor = true,
		customColorLabel,
		accept = '*',
		multiple = false,
		buttonLabel = 'Choose file',
		onEnter,
		onSearch,
		prepend,
		append,
		prependContent,
		appendContent,
		...props
	} = given as unknown as HubInputProps<HubInputFormat>;
	const { label, labelType = 'stacked', disabled = false, name } = props;
	const config = useContext(HUB_FORMS_CONFIG);
	const color = { ...defaultHubColorConfig, ...config.color };
	const swatches = useSwatches(type === 'color' ? (givenSwatches ?? color.swatches) : defaultHubColorConfig.swatches);
	const showsSwatches = swatches.length > 0;

	/* A palette is not a control of the browser, so it says by itself that a colour is missing. */
	const held = useRef<HubInputValue | undefined>('');
	const field = useHubFieldControl(props, (found) =>
		!showsSwatches ? found : props.required && textOf(held.current ?? null) === '' ? { required: true } : null
	);
	const [value, change] = useFieldValue<HubInputValue>(props as HubFieldProps<HubInputValue>, '', field);
	useHubLayoutEffect(() => void (held.current = value), [value]);

	/* The box shows what was written while the value stays as it was: `1.50` is still `1.5`. */
	const [written, setWritten] = useState<Typed | null>(null);
	if (written && !Object.is(written.value, value)) setWritten(null);
	const typed = written && Object.is(written.value, value) ? written : null;
	const shown = typed ? typed.shown : shownValue(value, type, mask);
	const text = typed ? typed.text : textOf(shown);

	const [indeterminate, setIndeterminate] = useHubControlled(givenIndeterminate, defaultIndeterminate, onIndeterminateChange);
	const [revealed, setRevealed] = useHubControlled(passwordRevealed, defaultPasswordRevealed, onPasswordRevealedChange);
	const [capsLock, setCapsLock] = useState(false);
	const control = useRef<HTMLInputElement | null>(null);
	const isLocked = readonly || plaintext;
	const isPassword = type === 'password';
	const isBox = isCheckable(type);

	const searching = useRef<{ timer?: ReturnType<typeof setTimeout>; last: string | null }>({ last: null });
	const search = useHubEvent(onSearch);
	useEffect(() => {
		const { current } = searching;
		return () => clearTimeout(current.timer);
	}, []);
	const searchLater = (term: string) => {
		clearTimeout(searching.current.timer);
		searching.current.timer = setTimeout(() => {
			if (term === searching.current.last) return;
			searching.current.last = term;
			search(term);
		}, debounceTime);
	};

	const setValue = useHubEvent((raw: HubInputValue) => {
		const read = isBox ? Boolean(raw) : isNumeric(type) ? numberOrNull(raw) : raw;
		const formatted = maskedValue(read, mask, unmaskValue);
		const next = formatted ? formatted.value : read;
		const nextShown = formatted ? formatted.shown : read;
		if (isBox && indeterminate) setIndeterminate(false);
		/* A pattern decides the text. A number keeps what was typed while it stays the same one. */
		const typedText = !formatted && Object.is(nextShown, shown) ? raw : nextShown;
		setWritten({ value: next, shown: nextShown, text: textOf(typedText) });
		held.current = next;
		field.updateNativeErrors(control.current);
		change(next);
		if (isTextLike(type)) searchLater(textOf(nextShown));
	});
	useImperativeHandle(ref, () => ({ ...field.handle, setValue: setValue as unknown as HubInputHandle<Format>['setValue'] }), [
		field.handle,
		setValue
	]);

	const isMixed = indeterminate && type === 'checkbox';
	useHubLayoutEffect(() => {
		/* The browser keeps this state only in the element, and drops it on each click. */
		if (isBox && control.current) control.current.indeterminate = isMixed;
	});

	const clear = () => {
		clearTimeout(searching.current.timer);
		change(isNumeric(type) ? null : '');
		search('');
	};
	const watchCapsLock = (event: KeyboardEvent) => {
		if (isPassword && capsLockWarning) setCapsLock(event.nativeEvent.getModifierState?.('CapsLock') ?? false);
	};
	/* Going to the button that shows the password is not leaving, or it would hide it just before the click. */
	const onGroupBlur = (event: FocusEvent<HTMLElement>) => {
		if (!isPassword || event.currentTarget.contains(event.relatedTarget)) return;
		setCapsLock(false);
		if (hideOnBlur && revealed) setRevealed(false);
	};

	const states = hubClassNames(
		field.isInvalid && 'hub-field__control--invalid',
		field.showsValid && 'hub-field__control--valid'
	);
	/** What a box where somebody writes needs, whatever the format. */
	const writing: ComponentPropsWithoutRef<'input'> = {
		id: field.id,
		value: text,
		onChange: ({ target, nativeEvent }) => {
			/* An accent or an ideogram that is still being put together is not a value yet. */
			if ((nativeEvent as InputEvent).isComposing) setWritten({ value, shown, text: target.value });
			else setValue(target.value);
		},
		onCompositionEnd: (event) => setValue(event.currentTarget.value),
		min,
		max,
		step,
		disabled,
		readOnly: isLocked,
		required: field.required,
		'aria-invalid': field.isInvalid
	};

	const box = () => {
		const isSwitch = type === 'switch';
		return (
			<label className={hubClassNames('hub-input__check', isSwitch && 'hub-input__check--switch')}>
				<input
					ref={control}
					type="checkbox"
					className={hubClassNames(
						'hub-input__check-input',
						isSwitch && 'hub-input__check-input--switch',
						field.isInvalid && 'hub-input__check-input--invalid'
					)}
					role={isSwitch ? 'switch' : undefined}
					id={field.id}
					name={name}
					checked={Boolean(shown)}
					onChange={(event) => setValue(event.target.checked)}
					disabled={disabled || isLocked}
					required={field.required}
					aria-invalid={field.isInvalid}
				/>
				{(label || field.required) && (
					<span
						className={hubClassNames(
							'hub-input__check-label',
							labelType === 'visually-hidden' && 'hub-field__label--visually-hidden'
						)}
					>
						<LabelText field={field} label={label} />
					</span>
				)}
			</label>
		);
	};

	const counter = () => (
		<div className="hub-input__group hub-input__counter">
			<button
				type="button"
				className="hub-input__counter-btn"
				disabled={disabled || isLocked || (min !== undefined && Number(shown) <= min)}
				aria-label="Decrease"
				onClick={() => setValue(stepDown(Number(shown ?? max ?? 0), step, min))}
			>
				&minus;
			</button>
			<input
				{...writing}
				ref={control}
				type="number"
				className={hubClassNames('hub-field__control hub-input__control--counter', states)}
				name={name}
			/>
			<button
				type="button"
				className="hub-input__counter-btn"
				disabled={disabled || isLocked || (max !== undefined && Number(shown) >= max)}
				aria-label="Increase"
				onClick={() => setValue(stepUp(Number(shown ?? min ?? 0), step, max))}
			>
				+
			</button>
		</div>
	);

	const colorField = () => {
		const shared = { field, value, disabled, locked: isLocked, onPick: setValue };
		return (
			<>
				{showsSwatches ? (
					<SwatchGrid
						{...shared}
						swatches={swatches}
						label={label}
						allowCustom={allowCustomColor}
						customLabel={customColorLabel || color.customColorLabel}
					/>
				) : (
					<HexField {...shared} placeholder={placeholder} pickerLabel={color.pickerLabel} />
				)}
				<FormValues name={name} disabled={disabled} values={[value]} />
			</>
		);
	};

	const files = () => {
		const chosen = fileNames(shown);
		return (
			<div className={hubClassNames('hub-input__file', field.isInvalid && 'hub-input__file--invalid')}>
				<input
					ref={control}
					type="file"
					className="hub-input__file-native"
					id={field.id}
					name={name}
					accept={accept}
					multiple={multiple}
					disabled={disabled}
					required={field.required}
					aria-invalid={field.isInvalid}
					onChange={({ target: { files } }) => change(!files?.length ? null : multiple ? files : files.item(0))}
				/>
				<button
					type="button"
					className="hub-input__file-button"
					disabled={disabled || isLocked}
					onClick={() => control.current?.click()}
				>
					{buttonLabel}
				</button>
				<span className="hub-input__file-name">{chosen || placeholder}</span>
				{chosen && !disabled && !isLocked && (
					<button
						type="button"
						className="hub-input__file-clear"
						aria-label="Clear"
						onClick={() => {
							if (control.current) control.current.value = '';
							change(null);
						}}
					>
						&times;
					</button>
				)}
			</div>
		);
	};

	const isFloating = labelType === 'floating' && canFloatLabel(type);
	const showsClear = clearable && !disabled && !isLocked && text !== '';
	const showsToggle = isPassword && passwordToggle;
	/* What the form gets is the value, and with a pattern that is not always what the box shows. */
	const sendsText = !(unmaskValue && maskedValue('', mask, true));
	const line = () => (
		<Attached
			block="hub-input"
			className={hubClassNames(
				isFloating && 'hub-input__group--floating',
				isThere(prefixContent) && 'hub-input__group--has-prefix',
				(isThere(suffixContent) || showsClear) && 'hub-input__group--has-suffix',
				showsToggle && 'hub-input__group--has-toggle'
			)}
			onBlur={onGroupBlur}
			{...{ prepend, append, prependContent, appendContent }}
			over={
				<>
					{showsToggle && (
						<button
							type="button"
							className="hub-input__password-toggle"
							disabled={disabled}
							aria-label={revealed ? config.password.hidePasswordLabel : config.password.showPasswordLabel}
							aria-pressed={revealed}
							onClick={() => setRevealed(!revealed)}
						>
							<span
								className={hubClassNames(
									'hub-input__password-icon',
									revealed && 'hub-input__password-icon--visible'
								)}
							/>
						</button>
					)}
					{isFloating && (label || field.required) && (
						<label htmlFor={field.id} className="hub-field__label hub-input__label--floating">
							<LabelText field={field} label={label} />
						</label>
					)}
				</>
			}
		>
			<span className="hub-input__affix hub-input__affix--prefix">{affixed(prefixContent)}</span>
			<input
				{...writing}
				ref={control}
				className={hubClassNames('hub-field__control', states)}
				type={nativeType(type, revealed, readonly)}
				name={sendsText ? name : undefined}
				onKeyDown={watchCapsLock}
				onKeyUp={(event) => {
					const { altKey, ctrlKey, metaKey, shiftKey } = event;
					if (event.key === 'Enter' && !altKey && !ctrlKey && !metaKey && !shiftKey) onEnter?.(shown as never);
					watchCapsLock(event);
				}}
				placeholder={isFloating ? placeholder || ' ' : placeholder}
				autoComplete={autocomplete || undefined}
			/>
			{showsClear && <button type="button" className="hub-input__clear" aria-label="Clear" onClick={clear} />}
			<span className="hub-input__affix hub-input__affix--suffix">{affixed(suffixContent)}</span>
			{!sendsText && <FormValues name={name} disabled={disabled} values={[value]} />}
		</Attached>
	);

	const body = () => {
		if (type === 'counter') return counter();
		if (type === 'color') return colorField();
		return type === 'file' ? files() : line();
	};
	const isHorizontal =
		labelType === 'horizontal' ||
		(!label && field.required) ||
		((!label || labelType === 'visually-hidden') && field.showsFormTextTooltip);
	const strength = strengthOf(shown, config.password.strengthFn);

	return (
		<HubHost as="hub-input" {...hostPropsOf(props, field, 'hub-input-host')}>
			<div
				className={hubClassNames(
					'hub-field hub-input',
					!isBox && isHorizontal && 'hub-field--horizontal',
					isBox && 'hub-input--checkable',
					disabled && 'hub-field--disabled',
					readonly && !plaintext && 'hub-field--readonly',
					plaintext && 'hub-field--plaintext',
					field.isInvalid && 'hub-field--invalid',
					field.showsValid && 'hub-field--valid'
				)}
			>
				{isBox ? (
					field.showsFormTextTooltip ? (
						/* Inside the label, which wraps the control, the question mark would turn it on and off. */
						<div className="hub-field__label-row">
							{box()}
							<Hint text={props.formText as string} />
						</div>
					) : (
						box()
					)
				) : (
					<>
						{/* A group of colours cannot be labelled with `htmlFor`: it takes its name from the label. */}
						<FieldLabel
							field={field}
							label={label}
							labelType={labelType}
							htmlFor={showsSwatches ? undefined : field.id}
							id={`${field.id}-label`}
							markOnly={isFloating}
						/>
						<div className="hub-field__body hub-input__row">{body()}</div>
					</>
				)}
				{isPassword && capsLockWarning && capsLock && (
					<div className="hub-field__form-text hub-input__capslock" role="status">
						{config.password.capsLockWarning}
					</div>
				)}
				{isPassword && passwordStrength && text !== '' && (
					<div className="hub-input__strength" data-level={strength}>
						<div className="hub-input__strength-bar" role="presentation">
							{SEGMENTS.map((segment) => (
								<span
									key={segment}
									className={hubClassNames(
										'hub-input__strength-segment',
										strength >= segment && 'hub-input__strength-segment--active'
									)}
								/>
							))}
						</div>
						<span className="hub-input__strength-label" aria-live="polite">
							{config.password.strengthLabels[Math.max(strength, 1) - 1]}
						</span>
					</div>
				)}
				<FieldText field={field} />
				<FieldFeedback field={field} />
			</div>
		</HubHost>
	);
}

/**
 * A field for a value: text, number, password, colour, a box to tick, a switch, a counter… The type
 * of its value follows its `type`.
 *
 * ```tsx
 * <HubInput type="email" name="email" label="Email" value={email} onValueChange={setEmail} />
 * <HubInput type="switch" name="terms" label="I accept the terms" />
 * <HubInput type="counter" name="guests" label="Guests" min={1} max={9} defaultValue={2} />
 * ```
 */
export const HubInput = forwardRef(HubInputInner) as <Format extends HubInputFormat = 'text'>(
	props: HubInputProps<Format> & { ref?: Ref<HubInputHandle<Format>> }
) => ReactElement;
