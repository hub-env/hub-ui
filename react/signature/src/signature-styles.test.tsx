import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { compileString } from 'sass';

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

	it('takes its field tokens from forms and lets the mixin write its own', () => {
		const names = rules.flatMap(({ body }) => body.match(/--hub-signature-[a-z-]+(?=\s*:)/g) ?? []);
		const styles = `${__dirname}/../../../projects/signature/src/lib/styles`;
		const { css } = compileString("@use 'index' as hub; .a { @include hub.hub-signature-theme($border-radius: 1px); }", {
			loadPaths: [styles]
		});

		expect(new Set(names).size).toBe(11);
		expect(rules.map(({ body }) => body).join('')).toContain('var(--hub-input-');
		expect(css).toContain('--hub-signature-border-radius: 1px');
	});
});
