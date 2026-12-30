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
			return settle(() => original.apply(this, args));
		};
		prototype[name] = Object.assign(settled, { settles: true });
	}
