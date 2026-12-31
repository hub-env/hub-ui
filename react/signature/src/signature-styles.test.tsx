import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

/* The Angular tests read the rules the component injects and look for its scope markers. React ships
 * a stylesheet built from the same source, where the scope is a class of the field. */

/** The `selector { … }` rules of the field in the stylesheet of the package. */
function shippedRules() {
	execFileSync('node', ['react/styles.mjs', 'signature'], { stdio: 'ignore' });
	const css = readFileSync('dist/react/signature/styles.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
	return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector: selector.trim(), body }));
}

describe('hub-signature stylesheet', () => {
	let rules: ReturnType<typeof shippedRules>;
	/* It starts a process of its own, which a busy machine may take long to attend. */
	beforeAll(() => {
		rules = shippedRules();
	}, 60_000);

	it('emits no rule that escapes into the application cascade', () => {
		expect(rules.length).toBeGreaterThan(0);
		expect(rules.filter(({ selector }) => !selector.includes('.hub-signature'))).toEqual([]);
	});

	it('keeps its token defaults at zero specificity', () => {
		const declaring = rules.filter(({ body }) => /--hub-signature-[a-z-]+\s*:/.test(body));

		expect(declaring.map(({ selector }) => selector)).toEqual([':where(.hub-signature)']);
	});

	it('still dresses the drawing surface it renders', () => {
		expect(rules.filter(({ selector }) => selector.includes('.hub-signature__canvas')).length).toBeGreaterThan(0);
	});
});
