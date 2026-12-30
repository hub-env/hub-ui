import { act } from 'react';

const flags = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };

/** Does something and waits for React to finish painting what it changes. */
export function settle<T>(work: () => T): T {
	const before = flags.IS_REACT_ACT_ENVIRONMENT;
	let result!: T;
	flags.IS_REACT_ACT_ENVIRONMENT = true;
	try {
		act(() => {
			result = work();
		});
	} finally {
		flags.IS_REACT_ACT_ENVIRONMENT = before;
	}
	return result;
}

/** Events that go up the page in every browser. Many tests make them without saying so. */
const RISES =
	/^(input|change|submit|reset|click|key(down|up|press)|focus(in|out)|paste|copy|cut|drop|drag\w*|touch\w+|(mouse|pointer)(down|up|move|over|out))$/;

/**
 * Leaves an event that a test has made by hand as the browser would send it. React listens at the top
 * of the page, and it ignores a field whose text is the one it already knows.
 */
function asInBrowser(target: any, event: Event): void {
	if (!event.bubbles && RISES.test(event.type)) event.initEvent(event.type, true, event.cancelable);
	if (event.type === 'input') target._valueTracker?.setValue(`${target.value}\0`);
}

/** What the browser sends next to an event, and React listens to instead of it. */
function sendTwin(target: any, event: Event): void {
	const twin = ({ blur: 'focusout', focus: 'focusin' } as Record<string, string>)[event.type];
	if (twin && target instanceof Element)
		target.dispatchEvent(new FocusEvent(twin, { bubbles: true, relatedTarget: (event as FocusEvent).relatedTarget }));
	const [, pointer, way] = /^(mouse|pointer)(enter|leave)$/.exec(event.type) ?? [];
	if (pointer && target instanceof Element) {
		/* Leaving is told by where the pointer goes: without it, it would be out of everything around too. */
		const relatedTarget = way === 'leave' ? target.parentElement : null;
		target.dispatchEvent(new MouseEvent(`${pointer}${way === 'leave' ? 'out' : 'over'}`, { bubbles: true, relatedTarget }));
	}
	if (event.type === 'change' && target instanceof HTMLInputElement && /^(checkbox|radio)$/.test(target.type)) {
		(target as any)._valueTracker?.setValue(String(!target.checked));
		target.dispatchEvent(new Event('click', { bubbles: true }));
	}
}

/**
 * An Angular test reads the page right after a click, because Angular has already painted. React
 * paints a little later, so each event the test sends waits for it.
 */
for (const [prototype, names] of [
	[EventTarget.prototype, ['dispatchEvent']],
	[HTMLElement.prototype, ['click', 'focus', 'blur']],
	[HTMLFormElement.prototype, ['requestSubmit', 'reset']]
] as Array<[any, string[]]>)
	for (const name of names) {
		const original = prototype[name];
		if (!original || original.settles) continue;
		const settled = function (this: any, ...args: any[]) {
			/* React sends events of its own to handle errors, and they cannot wait for themselves. */
			if (flags.IS_REACT_ACT_ENVIRONMENT) return original.apply(this, args);
			if (name === 'dispatchEvent') asInBrowser(this, args[0]);
			return settle(() => {
				const result = original.apply(this, args);
				if (name === 'dispatchEvent') sendTwin(this, args[0]);
				return result;
			});
		};
		prototype[name] = Object.assign(settled, { settles: true });
	}
