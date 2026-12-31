import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { HubChip, HubChipSet } from './index';

/* Angular reads the rules it injects and looks for its own scope markers. React ships a stylesheet
 * built from the same source, where the scope is the class of the root: the same is asked of it. */

(globalThis as Record<string, unknown>)['IS_REACT_ACT_ENVIRONMENT'] = true;

/** The `selector { … }` rules of the set in the stylesheet of the package. */
function shippedRules() {
	execFileSync('node', ['react/styles.mjs', 'badges'], { stdio: 'ignore' });
	const sheet = readFileSync('dist/react/badges/styles.css', 'utf8');
	const own = sheet.split('/* hub-chip-set */')[1].split(/\/\* hub-[\w-]+ \*\//)[0];
	return [...own.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector: selector.trim(), body }));
}

describe('hub-chip-set stylesheet', () => {
	let rules: ReturnType<typeof shippedRules>;
	/* It starts a process of its own, which a busy machine may take long to attend. */
	beforeAll(() => {
		rules = shippedRules();
	}, 60_000);

	it('emits no rule that escapes into the application cascade', () => {
		expect(rules.length).toBeGreaterThan(0);
		expect(rules.filter(({ selector }) => !selector.includes('.hub-chip-set'))).toEqual([]);
	});

	it('declares its gap token on the host at zero specificity', () => {
		const declaring = rules.filter(({ body }) => /--hub-chip-set-gap\s*:/.test(body));

		expect(declaring.map(({ selector }) => selector)).toEqual([':where(.hub-chip-set)']);
	});

	it('lays the projected chips out without reaching into them', async () => {
		const host = document.body.appendChild(document.createElement('div'));
		const root = createRoot(host);
		await act(async () =>
			root.render(
				<HubChipSet>
					<HubChip value="a">A</HubChip>
					<HubChip value="b">B</HubChip>
				</HubChipSet>
			)
		);

		expect(rules.filter(({ selector }) => /\.hub-chip(?![\w-])/.test(selector))).toEqual([]);
		expect(host.querySelectorAll('hub-chip-set hub-chip').length).toBe(2);

		await act(async () => root.unmount());
		host.remove();
	});
});
