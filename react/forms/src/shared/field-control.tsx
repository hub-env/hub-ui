import {
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
	type FocusEvent,
	type HTMLAttributes,
	type ReactNode,
	type RefCallback,
	type RefObject
} from 'react';
import {
	HUB_FIELD_FEEDBACK,
	HubTooltipController,
	hubClassNames,
	useHubControlled,
	useHubEvent,
	useHubId,
	useHubLayoutEffect
} from 'react-hub-ui-utils';
import type { FormTextType, HubLabelType } from '../../../../projects/forms/src/lib/interfaces/common.interface';
import { hasNativeValidity, nativeErrorsOf } from '../../../../projects/forms/src/lib/shared/native-validity';
import { HUB_FORMS_CONFIG } from './config';
import type { HubErrorRenderers } from './feedback';
import { useHubFormControl, type HubFieldHandle, type HubFormControl } from './form-control';
import { GroupContext, type HubFieldErrors } from './group-context';

/** What every field takes, whatever the type of its value. */
export interface HubFieldControlOptions {
	/** Name of the field in its form. */
	name?: string;
	/** Disables the field. @default false */
	disabled?: boolean;
	/** Marks the field with an asterisk and asks for a value. @default false */
	required?: boolean | null;
	/**
	 * Errors of the field by key, `null` when it has none. Without `errors` nor `invalid` the field
	 * asks the browser whether its value is right.
	 */
	errors?: HubFieldErrors | null;
	/** Whether the value is wrong. By default, when there are `errors`. */
	invalid?: boolean;
	/** Whether somebody has been in the field. Errors wait for it. */
	touched?: boolean;
	/** Whether it starts as touched, when nobody controls `touched`. @default false */
	defaultTouched?: boolean;
	/** Called when the field becomes touched, and when a `reset` of its form takes that back. */
	onTouchedChange?: (touched: boolean) => void;
	/** Help for whoever fills in the field. */
	formText?: ReactNode;
	/**
	 * Where the help goes: under the field, or behind a question mark next to the label. The
	 * question mark takes only text, so anything else stays under the field. @default 'bottom'
	 */
	formTextType?: FormTextType;
	/** Shows the success state when the field is touched and valid. @default false */
	showValid?: boolean;
	/** Message of the success state. */
	validFeedback?: string | null;
	/** Builds the messages of the errors of this field. HTML is allowed. */
	invalidFeedbackTemplateFn?: ((key: string, value: any) => string) | null;
	/** Paints some errors in another way, by key. */
	renderErrors?: HubErrorRenderers;
	/** Called when the focus leaves the field, or goes from one part of it to another. */
	onBlur?: (event: FocusEvent<HTMLElement>) => void;
}

/** Props that all the fields have. */
export interface HubFieldProps<Value>
	extends HubFieldControlOptions, Omit<HTMLAttributes<HTMLElement>, 'defaultValue' | 'onBlur' | 'onChange' | 'children'> {
	/** Value of the field. Without it the field keeps its own. */
	value?: Value;
	/** Value to start with, and the one a `reset` of the form goes back to. */
	defaultValue?: Value;
	/** Called with the new value when somebody changes it. */
	onValueChange?: (value: Value) => void;
	/** Text of the label. */
	label?: string;
	/** Where the label goes. `'visually-hidden'` leaves it only for screen readers. @default 'stacked' */
	labelType?: HubLabelType;
	/** More classes for the root element. */
	classlist?: string;
}

/** What {@link useHubFieldControl} gives. */
export interface HubFieldControl extends HubFormControl {
	/** Identifier for the control and for the `htmlFor` of its label. */
	id: string;
	/** Whether the errors are on screen: the field is touched and its value is wrong. */
	isInvalid: boolean;
	/** Whether the field is touched and its value is right. */
	isValid: boolean;
	/** Whether the success state is on screen. */
	showsValid: boolean;
	/** Current errors, given or found by the browser. */
	errors: HubFieldErrors | null;
	/** Whether the help goes behind the question mark. */
	showsFormTextTooltip: boolean;
	/** Props for the root element, to spread on it. */
	hostProps: {
		ref: RefCallback<HTMLElement>;
		className: string | undefined;
		onBlur: (event: FocusEvent<HTMLElement>) => void;
	};
	/** Root element. */
	element: RefObject<HTMLElement | null>;
	/** `show`, `hide`, `toggle` and `element`, for the `ref` of the field. */
	handle: HubFieldHandle;
	/** Marks the field as touched, as leaving it does. */
	touch(): void;
	/** Asks the browser again. Call it after a change, with the control that has the value. */
	updateNativeErrors(target?: EventTarget | null): void;
	/** Message of an error: the one of the field, of the configuration or of the library. */
	getInvalidFeedbackTemplate(key: string, value: any): string;
	/** The options it was given. */
	options: HubFieldControlOptions;
}

/** Runs something when the form around an element is reset. */
export function useFormReset(element: RefObject<HTMLElement | null>, reset: () => void): void {
	const run = useHubEvent(reset);
	useEffect(() => {
		const form = element.current?.closest('form');
		if (!form) return;
		/* Heard at the top of the page, after the handlers of the application, which may cancel it. */
		const top = form.getRootNode();
		const hear = (event: Event) => {
			if (event.target === form && !event.defaultPrevented) run();
		};
		top.addEventListener('reset', hear);
		return () => top.removeEventListener('reset', hear);
	}, [element, run]);
}

/**
 * What the fields of this package share: when their errors are shown, which message each one has, and
 * their place in the form. Use it to write a field of your own that looks and behaves like them.
 *
 * ```tsx
 * const field = useHubFieldControl(props);
 * return <div {...field.hostProps}><input id={field.id} aria-invalid={field.isInvalid} /></div>;
 * ```
 *
 * @param check What the field finds wrong by itself, for the ones whose value the browser cannot
 * check. It gets what the browser has found.
 */
export function useHubFieldControl(
	options: HubFieldControlOptions,
	check?: (found: HubFieldErrors | null) => HubFieldErrors | null
): HubFieldControl {
	const config = useContext(HUB_FORMS_CONFIG);
	const group = useContext(GroupContext);
	const placement = useContext(HUB_FIELD_FEEDBACK);
	const control = useHubFormControl(options);
	const id = useHubId('hub-field');
	const element = useRef<HTMLElement | null>(null);
	const [touched, setTouched] = useHubControlled(options.touched, options.defaultTouched ?? false, options.onTouchedChange);
	const [nativeErrors, setNativeErrors] = useState<HubFieldErrors | null>(null);

	const isTold = options.errors !== undefined || options.invalid !== undefined;
	const told = options.errors && Object.keys(options.errors).length ? options.errors : null;
	const errors = isTold ? told : nativeErrors;
	const isWrong = isTold ? (options.invalid ?? Boolean(told)) : Boolean(nativeErrors);
	/* A disabled field is not part of what is being validated, so nobody can say it is wrong or right. */
	const counts = touched && !(isTold && options.disabled);
	const isInvalid = counts && isWrong;
	const isValid = counts && !isWrong;

	const updateNativeErrors = useHubEvent((target?: EventTarget | null) => {
		if (isTold) return;
		const own = hasNativeValidity(target) ? target : element.current?.querySelector(`[id="${id}"]`);
		const found = hasNativeValidity(own) ? nativeErrorsOf(own) : null;
		setNativeErrors(check ? check(found) : found);
	});
	const touch = useHubEvent(() => {
		updateNativeErrors(null);
		if (!touched) setTouched(true);
	});
	useEffect(() => group?.register({ touched, touch }), [group, touched, touch]);
	useFormReset(element, () => {
		setNativeErrors(null);
		if (touched) setTouched(false);
	});

	const onBlur = (event: FocusEvent<HTMLElement>) => {
		/* What a field opens on the body is inside it for React, and leaving it is not leaving the field. */
		if (event.currentTarget.contains(event.target)) {
			updateNativeErrors(event.target);
			if (!touched) setTouched(true);
		}
		options.onBlur?.(event);
	};

	const asTooltip = placement === 'tooltip';
	const tooltip = useRef<HubTooltipController | null>(null);
	/* The text is read from the page, so what `renderErrors` paints is told as it is seen. */
	useHubLayoutEffect(() => {
		const host = element.current;
		const alert = asTooltip && isInvalid ? host?.querySelector('.hub-field__feedback[role="alert"]') : null;
		const text = (alert?.textContent ?? '').replace(/\s+/g, ' ').trim();
		if (host && text) tooltip.current ??= new HubTooltipController(host);
		tooltip.current?.setText(text);
	});
	useHubLayoutEffect(
		() => () => {
			tooltip.current?.destroy();
			tooltip.current = null;
		},
		[]
	);

	const attach = useCallback((node: HTMLElement | null) => void (element.current = node), []);
	const { show, hide, toggle } = control;
	const handle = useMemo<HubFieldHandle>(
		() => ({
			get element() {
				return element.current;
			},
			show,
			hide,
			toggle
		}),
		[show, hide, toggle]
	);

	return {
		...control,
		id,
		isInvalid,
		isValid,
		showsValid: (options.showValid ?? config.showValid) && isValid,
		errors,
		showsFormTextTooltip: options.formTextType === 'tooltip' && typeof options.formText === 'string' && !!options.formText,
		hostProps: {
			ref: attach,
			className: hubClassNames(control.className, asTooltip && 'hub-field-host--feedback-tooltip'),
			onBlur
		},
		element,
		handle,
		touch,
		updateNativeErrors,
		getInvalidFeedbackTemplate: options.invalidFeedbackTemplateFn ?? config.invalidFeedbackTemplateFn,
		options
	};
}

interface FieldValueOptions<Value> {
	value?: Value;
	defaultValue?: Value;
	onValueChange?: (value: Value) => void;
}

/**
 * Value of a field: the one it is given, or its own, which goes back to the start when the form is
 * reset. As in the controls of the browser, a reset tells nobody.
 *
 * @param empty What the field holds when nobody has said anything.
 */
export function useFieldValue<Value>(
	{ value, defaultValue, onValueChange }: FieldValueOptions<Value>,
	empty: Value,
	field: Pick<HubFieldControl, 'element'>
): [Value, (value: Value) => void] {
	const initial = defaultValue === undefined ? empty : defaultValue;
	const [own, setOwn] = useState<Value>(initial);
	const isControlled = value !== undefined;
	const notify = useHubEvent(onValueChange);
	useFormReset(field.element, () => setOwn(() => initial));
	const change = useCallback(
		(next: Value) => {
			if (!isControlled) setOwn(() => next);
			notify(next);
		},
		[isControlled, notify]
	);
	return [isControlled ? value : own, change];
}
