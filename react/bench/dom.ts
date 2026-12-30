/** How what a template writes on an element is said in React. */
import type { CSSProperties } from 'react';

const BOOLEAN =
	/^(allowfullscreen|async|autofocus|autoplay|checked|controls|default|defer|disabled|formnovalidate|hidden|inert|loop|multiple|muted|novalidate|open|playsinline|readonly|required|reversed|selected)$/i;
const NAMES: Record<string, string> = {
	class: 'className',
	for: 'htmlFor',
	...Object.fromEntries(
		[
			'accessKey allowFullScreen autoCapitalize autoComplete autoFocus autoPlay cellPadding cellSpacing colSpan contentEditable crossOrigin',
			'dateTime encType enterKeyHint formAction formNoValidate frameBorder hrefLang httpEquiv inputMode maxLength minLength noValidate',
			'playsInline readOnly referrerPolicy rowSpan spellCheck srcDoc srcLang srcSet tabIndex useMap viewBox',
			'clipPath clipRule fillOpacity fillRule strokeDasharray strokeDashoffset strokeLinecap strokeLinejoin strokeOpacity strokeWidth textAnchor'
		]
			.join(' ')
			.split(' ')
			.flatMap((name) => [
				[name.toLowerCase(), name],
				[name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`), name]
			])
	)
};

/** The prop React has for an attribute, with the value it wants for it. */
export function attribute(name: string, value: any): [string, any] {
	const prop = NAMES[name] ?? NAMES[name.toLowerCase()] ?? name;
	if (value === null || value === undefined) return [prop, undefined];
	if (BOOLEAN.test(name)) return [prop, value !== false && value !== 'false'];
	if (prop === 'style') return [prop, parseStyle(String(value))];
	return [prop, typeof value === 'string' ? value : String(value)];
}

const styleName = (name: string) =>
	name.startsWith('--') ? name : name.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
export const parseStyle = (text: string): CSSProperties =>
	Object.fromEntries(
		text
			.split(/;(?![^(]*\))/)
			.map((rule) => [rule.slice(0, rule.indexOf(':')).trim(), rule.slice(rule.indexOf(':') + 1).trim()])
			.filter(([name]) => name)
			.map(([name, value]) => [styleName(name), value])
	);
export function toStyle(value: any): CSSProperties {
	if (!value) return {};
	if (typeof value === 'string') return parseStyle(value);
	return Object.fromEntries(
		Object.entries(value).map(([key, one]) => {
			const [name, unit] = key.split('.');
			return [styleName(name), unit && one != null ? `${one}${unit}` : one];
		})
	);
}
export const styleProperty = (name: string, value: any, unit?: string | null): CSSProperties =>
	value === null || value === undefined || value === false
		? {}
		: { [styleName(name)]: unit ? `${value}${unit}` : String(value) };

export function toClasses(value: any): string[] {
	if (!value) return [];
	if (typeof value === 'string') return value.split(/\s+/).filter(Boolean);
	if (Array.isArray(value) || value instanceof Set) return [...value].flatMap(toClasses);
	return Object.entries(value).flatMap(([name, on]) => (on ? toClasses(name) : []));
}

/* Events React names by itself. Of the rest, `change` among them, only the browser knows. */
const EVENTS =
	'click dblclick:DoubleClick contextmenu:ContextMenu keydown:KeyDown keyup:KeyUp keypress:KeyPress mousedown:MouseDown mouseup:MouseUp mousemove:MouseMove mouseenter:MouseEnter mouseleave:MouseLeave mouseover:MouseOver mouseout:MouseOut pointerdown:PointerDown pointerup:PointerUp pointermove:PointerMove pointerenter:PointerEnter pointerleave:PointerLeave pointerover:PointerOver pointerout:PointerOut pointercancel:PointerCancel focus blur focusin:Focus focusout:Blur submit reset input dragstart:DragStart dragend:DragEnd dragenter:DragEnter dragleave:DragLeave dragover:DragOver drop drag touchstart:TouchStart touchmove:TouchMove touchend:TouchEnd wheel scroll paste copy cut'
		.split(' ')
		.map((entry) => entry.split(':'))
		.reduce<Record<string, string>>(
			(map, [name, prop]) => ({ ...map, [name]: `on${prop ?? name[0].toUpperCase() + name.slice(1)}` }),
			{}
		);

const KEYS: Record<string, string> = {
	esc: 'escape',
	space: ' ',
	up: 'arrowup',
	down: 'arrowdown',
	left: 'arrowleft',
	right: 'arrowright',
	del: 'delete'
};
/** Splits `keydown.shift.enter` into its event and the test its keys have to pass. */
export function eventOf(name: string): { type: string; matches: (event: any) => boolean } {
	const [type, ...keys] = name.split('.');
	if (!keys.length || !type.startsWith('key')) return { type: name, matches: () => true };
	const modifiers = ['alt', 'control', 'meta', 'shift'];
	const wanted = keys.filter((key) => !modifiers.includes(key)).join('.');
	return {
		type,
		matches: (event) =>
			event.key?.toLowerCase() === (KEYS[wanted] ?? wanted) &&
			modifiers.every((one) => Boolean(event[one === 'control' ? 'ctrlKey' : `${one}Key`]) === keys.includes(one))
	};
}

/** The prop for a browser event, or nothing when it has to be listened to on the element. */
export function eventProp(type: string, handler: (event: any) => void): [string, (event: any) => void] | null {
	const prop = EVENTS[type];
	if (!prop) return null;
	return [
		prop,
		(event) => {
			/* These two do not bubble in the browser, and in React they do. */
			if ((type === 'focus' || type === 'blur') && event.target !== event.currentTarget) return;
			const native = event?.nativeEvent ?? event;
			handler(native);
			if (native?.cancelBubble) event.stopPropagation?.();
		}
	];
}
