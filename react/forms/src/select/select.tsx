import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type FocusEvent, type ReactNode } from 'react';
import { HubHost, hubClassNames, useHubEvent } from 'react-hub-ui-utils';
import type { HubSelectFormat } from '../../../../projects/forms/src/lib/interfaces/select.interface';
import type { AddTagFn } from '../../../../projects/forms/src/lib/select/engine/lib/select-engine/select-core';
import {
	boundOf,
	dropdownAnchorOf,
	isItemSelected,
	valueAfterToggle
} from '../../../../projects/forms/src/lib/select/inline-options';
import { isEmptyValue } from '../../../../projects/forms/src/lib/shared/native-validity';
import { ErrorFeedback } from '../shared/feedback';
import { useFieldValue, type HubFieldProps } from '../shared/field-control';
import { useRequiredFieldControl } from '../shared/missing-value';
import { Attached, FieldLabel, FieldText, LabelText, type HubFieldAddons } from '../shared/field-parts';
import type { HubFieldHandle } from '../shared/form-control';
import { FormValues } from '../shared/form-values';
import { hostPropsOf } from '../shared/host-props';
import type { HubSelectTypeahead, SelectBehaviour } from './behaviour';
import { useHubSelectConfig } from './config';
import { SelectEngine, type HubSelectTemplates } from './engine';

export interface HubSelectProps extends Omit<HubFieldProps<any>, 'onScroll' | 'onFocus'>, HubFieldAddons, HubSelectTemplates {
	/** What can be picked: objects, texts or numbers. Without it, the `HubOption` written as children. */
	items?: any[];
	/** Property with the text of an item, or its path with dots. */
	bindLabel?: string;
	/** Property that goes to the value. Without it, the value is the whole item. */
	bindValue?: string;
	/** Property the items are grouped by. */
	groupBy?: string;
	/** Tells whether an item matches what is being searched for, when its text is not enough. */
	searchFn?: (term: string, item: any) => boolean;
	/** Tells whether an item is the one of a value, for objects that are compared by one of their properties. */
	compareWith?: (item: any, value: any) => boolean;
	/** Hint shown while nothing is picked. By default, the one of `HubSelectConfigProvider`. */
	placeholder?: string;
	/** Lets several be picked. The value is then a list. @default false */
	multiple?: boolean;
	/** Lets the options be searched by typing. @default true */
	searchable?: boolean;
	/** Shows the button that empties the field. @default true */
	clearable?: boolean;
	/** Closes the list after a pick. @default true */
	closeOnSelect?: boolean;
	/** Empties the search after a pick. By default, when `closeOnSelect` closes the list. */
	clearSearchOnAdd?: boolean;
	/** Keeps the hint in sight with something picked. @default false */
	fixedPlaceholder?: boolean;
	/** Shows that the options are on their way. @default false */
	loading?: boolean;
	/** Shows the value but does not let it change. @default false */
	readonly?: boolean;
	/** Opens the list as soon as the field appears, for a field that is itself the answer to a click. @default false */
	autoOpen?: boolean;
	/** What is being searched for when the field appears. Only counts then. */
	initialSearchTerm?: string | null;
	/** Text for when nothing matches. By default, the one of `HubSelectConfigProvider`. */
	notFoundText?: string;
	/**
	 * Selector of the element the list is painted in. On the body no container cuts it. With `null`
	 * it is painted next to the control. @default 'body'
	 */
	appendTo?: string | null;
	/**
	 * Lets what has been typed be added as another option. A function makes the item, now or in a
	 * promise. @default false
	 */
	addTag?: boolean | AddTagFn;
	/** Text of the row that adds what has been typed. By default, the one of `HubSelectConfigProvider`. */
	addTagText?: string;
	/** Letters needed to start searching. @default 0 */
	minTermLength?: number;
	/**
	 * Gets what is typed, to search outside: a function, or anything with `next`. The field stops
	 * searching by itself, and shows whatever comes in `items`. It gets `null` when the search is emptied.
	 */
	typeahead?: HubSelectTypeahead;
	/**
	 * How the options are shown. Only `'dropdown'` will remain: for the others use `HubSegmented`.
	 * @default 'dropdown'
	 */
	format?: HubSelectFormat;
	/** Stacks the options of the formats that show them all. @default false */
	vertical?: boolean;
	/** The options, as `HubOption`, when there are no `items`. */
	children?: ReactNode;

	/** Called with the items picked, whole, when somebody changes them. `onValueChange` gets what the form keeps. */
	onChange?: (items: any) => void;
	/** Called when the focus enters the field. */
	onFocus?: (event: FocusEvent<HTMLElement>) => void;
	/** Called when the list opens. */
	onOpen?: () => void;
	/** Called when the list closes. */
	onClose?: () => void;
	/** Called when the field is emptied with its button. */
	onClear?: () => void;
	/** Called with what is being searched for and the items that match. */
	onSearch?: (search: { term: string; items: any[] }) => void;
	/** Called with an item that has just been picked. */
	onAdd?: (item: any) => void;
	/** Called with an item that has just been taken out. */
	onRemove?: (item: any) => void;
	/** Called while the list scrolls, with the options in view. */
	onScroll?: (range: { start: number; end: number }) => void;
	/** Called when the list reaches its end, to bring more. */
	onScrollToEnd?: () => void;
}

/** What the `ref` of a {@link HubSelect} holds. */
export interface HubSelectHandle extends HubFieldHandle {
	/** Changes the value and tells about it, as picking an option does. */
	setValue(value: any): void;
	/** Opens the list. Does nothing when the field is disabled or there is nothing to pick from. */
	open(): void;
	/** Closes the list and keeps what was picked. */
	close(): void;
	/** Puts the keyboard in the field without opening the list. */
	focus(): void;
	/** Searches for something, as typing it does. An empty text empties the search. */
	search(term: string): void;
}

const NO_ITEMS: any[] = [];

/** Whether a field with this value has something in it. */
const isFilled = (value: unknown) =>
	Array.isArray(value) ? value.length > 0 : value !== null && value !== undefined && value !== '';

/**
 * Takes the name of the native options out of what the form sends. They need one to be a group, and
 * the value of the field already goes under its own.
 */
function useUnsentName(host: { current: HTMLElement | null }, name: string, isUsed: boolean): void {
	useEffect(() => {
		const form = isUsed ? host.current?.closest('form') : null;
		if (!form) return;
		const forget = (event: FormDataEvent) => event.formData.delete(name);
		form.addEventListener('formdata', forget);
		return () => form.removeEventListener('formdata', forget);
	}, [host, name, isUsed]);
}

/**
 * A list to pick from, with search, several values, groups, options that are created on the spot and
 * options that come from a server.
 *
 * ```tsx
 * <HubSelect name="country" label="Country" items={countries} bindLabel="name" bindValue="code" />
 * ```
 */
export const HubSelect = forwardRef<HubSelectHandle, HubSelectProps>(function HubSelect(
	{
		items,
		bindLabel: ownBindLabel,
		bindValue: ownBindValue,
		groupBy,
		searchFn,
		compareWith,
		placeholder,
		multiple = false,
		searchable = true,
		clearable = true,
		closeOnSelect = true,
		clearSearchOnAdd,
		fixedPlaceholder = false,
		loading = false,
		readonly = false,
		autoOpen = false,
		initialSearchTerm,
		notFoundText,
		appendTo = 'body',
		addTag = false,
		addTagText,
		minTermLength = 0,
		typeahead,
		format = 'dropdown',
		vertical = false,
		prepend,
		append,
		prependContent,
		appendContent,
		renderOption,
		renderOptgroup,
		renderLabel,
		renderMultiLabel,
		renderHeader,
		renderFooter,
		renderNotFound,
		renderTypeToSearch,
		renderLoadingText,
		renderLoadingSpinner,
		renderTag,
		renderClearButton,
		children,
		onChange,
		onFocus,
		onOpen,
		onClose,
		onClear,
		onSearch,
		onAdd,
		onRemove,
		onScroll,
		onScrollToEnd,
		...props
	},
	ref
) {
	const { label, labelType = 'stacked', disabled = false, name } = props;
	const shared = useHubSelectConfig();
	const bindLabel = ownBindLabel ?? shared.bindLabel;
	const bindValue = ownBindValue ?? shared.bindValue;
	const { field, useReportMissing } = useRequiredFieldControl(props);
	const { id } = field;
	const [value, change] = useFieldValue<any>(props, null, field);
	useReportMissing(!readonly && isEmptyValue(value));
	const [isFocused, setFocused] = useState(false);
	const engine = useRef<SelectBehaviour | null>(null);

	const isDropdown = format === 'dropdown';
	const isMulti = format === 'checkbox' || (format !== 'radio' && multiple);
	const selection = { bindValue, multiple: isMulti, clearable };
	const isSelected = (item: any, among = value) => isItemSelected(item, among, selection);
	const isFixed = disabled || readonly;

	const setValue = useHubEvent((next: any) => change(next));
	const toggle = (item: any) => {
		if (isFixed) return;
		const next = valueAfterToggle(item, value, selection);
		setValue(next);
		const picked = (items ?? []).filter((one) => isSelected(one, next));
		onChange?.(isMulti ? picked : picked[0]);
	};
	useImperativeHandle(
		ref,
		() => ({
			...field.handle,
			setValue,
			open: () => engine.current?.open(),
			close: () => engine.current?.close(),
			focus: () => engine.current?.focus(),
			search: (term) => engine.current?.filter(term)
		}),
		[field.handle, setValue]
	);
	const hasArrived = useRef(false);
	useEffect(() => {
		/* Once: StrictMode runs this twice, and whoever searches outside would be asked twice. */
		if (hasArrived.current) return;
		hasArrived.current = true;
		/* Before opening, so that the list comes up already narrowed. */
		if (initialSearchTerm && searchable) engine.current?.filter(initialSearchTerm);
		if (autoOpen) engine.current?.open();
	}, []);
	useUnsentName(field.element, id, format === 'radio' || format === 'checkbox');

	const isFloating = labelType === 'floating' && isDropdown && Boolean(label || field.required);
	const isUnlabelled = !label || labelType === 'visually-hidden';
	const optionProps = (item: any) => ({ disabled: isFixed, 'aria-pressed': isSelected(item), onClick: () => toggle(item) });
	return (
		<HubHost as="hub-select" {...hostPropsOf(props, field, 'hub-select-host')} onFocus={isDropdown ? undefined : onFocus}>
			<div
				className={hubClassNames(
					'hub-field hub-select',
					(labelType === 'horizontal' ||
						(!label && field.required) ||
						(isUnlabelled && field.showsFormTextTooltip)) &&
						'hub-field--horizontal',
					disabled && 'hub-field--disabled',
					readonly && 'hub-field--readonly',
					field.isInvalid && 'hub-field--invalid'
				)}
			>
				<FieldLabel field={field} label={label} labelType={labelType} htmlFor={id} markOnly={isFloating} />
				<div className="hub-field__body">
					{isDropdown && (
						<Attached
							block="hub-select"
							className={hubClassNames(
								isFloating && 'hub-select__group--floating',
								isFloating && (isFocused || isFilled(value)) && 'hub-select__group--raised'
							)}
							{...{ prepend, append, prependContent, appendContent }}
						>
							{isFloating && (
								<span className="hub-select__label-anchor">
									<label htmlFor={id} className="hub-field__label hub-select__label--floating">
										<LabelText field={field} label={label} />
									</label>
								</span>
							)}
							<SelectEngine
								ref={engine}
								className={hubClassNames(
									'hub-select__control',
									field.isInvalid && 'hub-select__control--invalid'
								)}
								panelClass="hub-glass-surface hub-select__panel"
								labelForId={id}
								items={items ?? (children ? undefined : NO_ITEMS)}
								inputAttrs={field.required ? { 'aria-required': 'true' } : undefined}
								dropdownAnchor={(control) => {
									/* Asked from the control: the ref of this root may not be attached yet. */
									const host = control.closest<HTMLElement>('hub-select')!;
									return dropdownAnchorOf(host, host.querySelector('.hub-select__group'));
								}}
								{...{ bindLabel, bindValue, groupBy, searchFn, compareWith, placeholder, multiple, searchable }}
								{...{
									clearable,
									closeOnSelect,
									clearSearchOnAdd,
									fixedPlaceholder,
									loading,
									readonly,
									disabled
								}}
								{...{ notFoundText, appendTo, addTag, addTagText, minTermLength, typeahead, value }}
								{...{ renderOption, renderOptgroup, renderLabel, renderMultiLabel, renderHeader, renderFooter }}
								{...{ renderNotFound, renderTypeToSearch, renderLoadingText, renderLoadingSpinner, renderTag }}
								{...{
									renderClearButton,
									onChange,
									onOpen,
									onClose,
									onClear,
									onSearch,
									onAdd,
									onRemove,
									onScroll
								}}
								onScrollToEnd={onScrollToEnd}
								onValueChange={setValue}
								onFocus={(event) => {
									setFocused(true);
									onFocus?.(event);
								}}
								onBlur={() => setFocused(false)}
							>
								{children}
							</SelectEngine>
						</Attached>
					)}
					{format === 'buttons' && (
						<div
							className={hubClassNames('hub-select__buttons', vertical && 'hub-select__buttons--vertical')}
							role="group"
							aria-label={label || undefined}
						>
							{items?.map((item, index) => (
								<button
									key={index}
									type="button"
									className={hubClassNames(
										'hub-select__button',
										isSelected(item) && 'hub-select__button--selected'
									)}
									{...optionProps(item)}
								>
									{boundOf(item, bindLabel)}
								</button>
							))}
						</div>
					)}
					{(format === 'radio' || format === 'checkbox') && (
						<div
							className={hubClassNames('hub-select__options', vertical && 'hub-select__options--vertical')}
							role={format === 'radio' ? 'radiogroup' : 'group'}
							aria-label={label || undefined}
						>
							{items?.map((item, index) => (
								<label key={index} className="hub-select__option">
									<input
										className="hub-select__option-input"
										type={format}
										name={id}
										checked={isSelected(item)}
										disabled={isFixed}
										onChange={() => toggle(item)}
									/>
									<span className="hub-select__option-label">{boundOf(item, bindLabel)}</span>
								</label>
							))}
						</div>
					)}
				</div>
				<FormValues name={name} disabled={disabled} values={isMulti && Array.isArray(value) ? value : [value]} />
				<FieldText field={field} />
				<ErrorFeedback
					shown={field.isInvalid}
					errors={field.errors}
					renderErrors={props.renderErrors}
					messageOf={field.getInvalidFeedbackTemplate}
				/>
			</div>
		</HubHost>
	);
});
