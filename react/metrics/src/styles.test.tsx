import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

/* Angular reads the rules it injects and looks for its own scope markers. React ships a stylesheet
 * built from the same source, where the scope is the class of the root: the same is asked of it. */

/** A keyframe step is a rule, but not one that selects an element. */
const KEYFRAME_STEP = /^(from|to|\d+(\.\d+)?%)(\s*,\s*(from|to|\d+(\.\d+)?%))*$/;

let sheet = '';
// The sheet is built by another process, which takes a while on a busy machine.
beforeAll(() => {
	execFileSync('node', ['react/styles.mjs', 'metrics'], { stdio: 'ignore' });
	sheet = readFileSync('dist/react/metrics/styles.css', 'utf8');
}, 60_000);

/** The `selector { … }` rules that the stylesheet of the package has for one component. */
function shippedRules(prefix: string) {
	const own = sheet.split(`/* ${prefix} */`)[1].split(/\/\* hub-[\w-]+ \*\//)[0];
	return [...own.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
		.map(([, selector, body]) => ({ selector: selector.trim(), body }))
		.filter(({ selector }) => !KEYFRAME_STEP.test(selector));
}

describe.each(['hub-progress', 'hub-meter', 'hub-ring', 'hub-sparkline'])('%s stylesheet', (prefix) => {
	it('emits no rule that escapes into the application cascade', () => {
		const rules = shippedRules(prefix);

		expect(rules.length).toBeGreaterThan(0);
		expect(rules.filter(({ selector }) => !selector.includes(`.${prefix}`))).toEqual([]);
	});

	it('declares its tokens on the host at zero specificity', () => {
		const declaring = shippedRules(prefix).filter(
			(rule) => new RegExp(`--${prefix}-[a-z-]+\\s*:`).test(rule.body) && !rule.selector.includes(`${prefix}--`)
		);

		expect(declaring.length).toBeGreaterThan(0);
		for (const rule of declaring) {
			expect(rule.selector).toBe(`:where(.${prefix})`);
		}
	});

	it('applies its modifier blocks to the host', () => {
		const modifiers = shippedRules(prefix).filter((rule) => rule.selector.includes(`.${prefix}--`));

		expect(modifiers.length).toBeGreaterThan(0);
		for (const rule of modifiers) {
			expect(rule.selector).toMatch(new RegExp(`^\\.${prefix}\\.${prefix}--[a-z-]+`));
		}
	});
});

describe('hub-progress host modifiers', () => {
	it('matches the size modifiers on the host, not on a descendant', () => {
		const sizes = shippedRules('hub-progress').filter((rule) => /hub-progress--(sm|md|lg)/.test(rule.selector));

		expect(sizes.length).toBe(3);
		for (const rule of sizes) {
			expect(rule.selector).toMatch(/^\.hub-progress\.hub-progress--(sm|md|lg)$/);
		}
	});

	it('reaches the indicator from the indeterminate host', () => {
		const indeterminate = shippedRules('hub-progress').filter((rule) =>
			rule.selector.includes('hub-progress--indeterminate')
		);

		expect(indeterminate.length).toBeGreaterThan(0);
		for (const rule of indeterminate) {
			expect(rule.selector).toMatch(
				/^\.hub-progress\.hub-progress--indeterminate \.hub-progress__indicator(\.hub-progress__indicator)?$/
			);
		}
	});
});
