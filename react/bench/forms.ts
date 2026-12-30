/**
 * What the tests get for `@angular/forms`: its controls, which work without a component, and the way
 * to join one to a field of React, which takes a value, its errors and what to call when they change.
 */
import '@angular/compiler';
import { useLayoutEffect, useState, type RefObject } from 'react';
import {
	FormControl,
	FormGroup,
	Validators,
	type AbstractControl,
	type ValidationErrors,
	type ValidatorFn
} from '@angular/forms';

export * from '@angular/forms';

/** A control and what the template asks to be told of it. */
export interface Bound {
	control: AbstractControl;
	/** Its validators say whether the field is required. With `ngModel` the template does. */
	reactive: boolean;
	/** Handler of `(ngModelChange)`. */
	tell?: (value: any) => void;
	/** Paints the element again. */
	repaint: () => void;
	/** Takes the errors that the field finds by itself. */
	judge: (own: ValidationErrors | null) => void;
}

type Values = Map<string, any>;
interface Memory {
	model?: FormControl;
	/** Last value that `[ngModel]` had. The field keeps its own while this one does not change. */
	given?: any;
	joined?: AbstractControl;
	limits: Array<[string, any]>;
	/** What the field finds wrong by itself, which in Angular is one more validator of the control. */
	own?: ValidationErrors | null;
	judged?: AbstractControl;
}

const isOn = (value: any) => value != null && `${value}` !== 'false';
/** The validators Angular takes from the attributes of a field. */
const LIMITS: Record<string, (value: any) => ValidatorFn | null> = {
	required: (value) => (isOn(value) ? Validators.required : null),
	email: (value) => (isOn(value) ? Validators.email : null),
	minlength: (value) => (value == null ? null : Validators.minLength(Number(value))),
	maxlength: (value) => (value == null ? null : Validators.maxLength(Number(value))),
	pattern: (value) => (value ? Validators.pattern(value) : null)
};

function limit(memory: Memory, control: AbstractControl, values: Values): void {
	const limits = Object.keys(LIMITS)
		.filter((name) => values.has(name))
		.map((name) => [name, values.get(name)] as [string, any]);
	const isSame = String(limits) === String(memory.limits);
	memory.limits = limits;
	if (memory.joined !== control) {
		memory.joined = control;
		if (!limits.length) return;
		control.addValidators((one): ValidationErrors | null =>
			memory.limits.reduce<ValidationErrors | null>((errors, [name, value]) => {
				const wrong = LIMITS[name](value)?.(one);
				return wrong ? { ...errors, ...wrong } : errors;
			}, null)
		);
	} else if (isSame) return;
	control.updateValueAndValidity({ emitEvent: false });
}

/** Finds or makes the control of an element. Paints the element again when something happens to it. */
export function useControl(values: Values, handlers: Map<string, (value: any) => void>, group: any): Bound | null {
	const [memory] = useState<Memory>(() => ({ limits: [] }));
	const [, repaint] = useState(0);
	let control: AbstractControl | null = null;
	const isModel = values.has('ngModel') || handlers.has('ngModelChange');
	if (values.get('formControl')) control = values.get('formControl');
	else if (values.get('formControlName') != null) {
		const name = values.get('formControlName');
		control = group?.get([name]) ?? null;
		if (!control) throw new Error(`Cannot find control with name: '${name}'`);
	} else if (isModel) {
		memory.model ??= new FormControl(null, { updateOn: values.get('ngModelOptions')?.updateOn });
		const given = values.get('ngModel');
		if (!Object.is(given, memory.given)) memory.model.setValue(given ?? null, { emitEvent: false });
		memory.given = given;
		control = memory.model;
	}
	if (control) limit(memory, control, values);
	useLayoutEffect(() => {
		const listening = control?.events.subscribe(() => repaint((count) => count + 1));
		return () => listening?.unsubscribe();
	}, [control]);
	const judge = (own: ValidationErrors | null) => {
		memory.own = own;
		if (memory.judged !== control) {
			memory.judged = control!;
			control!.addValidators(() => memory.own ?? null);
		}
		control!.updateValueAndValidity({ emitEvent: false });
	};
	return (
		control && {
			control,
			reactive: control !== memory.model,
			tell: handlers.get('ngModelChange'),
			repaint: () => repaint((count) => count + 1),
			judge
		}
	);
}

/** What has been picked in a field that only tells its control when it loses the focus. */
const waiting = new WeakMap<AbstractControl, { value: any }>();

function touch(bound: Bound): void {
	const { control } = bound;
	const last = waiting.get(control);
	waiting.delete(control);
	if (last) commit(bound, last.value);
	control.markAsTouched();
}

function change(bound: Bound, value: any): void {
	if (bound.control.updateOn === 'blur') {
		waiting.set(bound.control, { value });
		bound.repaint();
	} else commit(bound, value);
}

function commit({ control, tell }: Bound, value: any): void {
	control.markAsDirty();
	control.setValue(value);
	tell?.(value);
}

/**
 * The props of one of our components for a control. `states` is for a field, which also shows its
 * errors, and `'own'` for one that finds some by itself.
 */
export function fieldProps(bound: Bound, states: boolean | 'own' = false): Record<string, any> {
	const { control, reactive } = bound;
	return {
		value: (waiting.get(control) ?? control).value,
		...(control.disabled ? { disabled: true } : {}),
		onValueChange: (value: any) => change(bound, value),
		...(states
			? {
					errors: control.errors,
					touched: control.touched,
					...(states === 'own' ? { onErrorsChange: bound.judge } : {}),
					onTouchedChange: (touched: boolean) => (touched ? touch(bound) : control.markAsUntouched()),
					...(reactive ? { required: control.hasValidator(Validators.required) } : {})
				}
			: {}),
		onBlur: () => touch(bound)
	};
}

/** The same for a field of the browser. */
export function nativeFieldProps(bound: Bound, element: RefObject<HTMLElement | null>, type?: string) {
	const { control } = bound;
	const isBox = type === 'checkbox';
	const read = () => {
		const node = element.current as HTMLInputElement;
		change(bound, isBox ? node.checked : node.value);
	};
	return {
		properties: [isBox ? ['checked', Boolean(control.value)] : ['value', control.value ?? '']] as Array<[string, any]>,
		listeners: [
			[isBox ? 'change' : 'input', read],
			['blur', () => control.markAsTouched()]
		] as Array<[string, (event: any) => void]>,
		disabled: control.disabled
	};
}

/** What a container of React takes from a group of Angular. */
export function groupOf(group: AbstractControl | null | undefined): Record<string, any> | null {
	if (!group) return null;
	const inside = group instanceof FormGroup ? Object.entries(group.controls) : [];
	return {
		errors: group.errors,
		touched: group.touched,
		groups: Object.fromEntries(
			inside.filter(([, one]) => one instanceof FormGroup).map(([name, one]) => [name, groupOf(one)])
		)
	};
}
