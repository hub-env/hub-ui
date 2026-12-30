import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

/* Angular reads the rules it injects in the document. React ships a stylesheet built from the same
 * source, so the rules are read from that file. */

let rules: Array<{ selector: string; body: string }> = [];
// The sheet is built by another process, which takes a while on a busy machine.
beforeAll(() => {
	execFileSync('node', ['react/styles.mjs', 'milestones'], { stdio: 'ignore' });
	const sheet = readFileSync('dist/react/milestones/styles.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
	rules = [...sheet.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector: selector.trim(), body }));
}, 60_000);

describe('milestones token cascade', () => {
	it('ships every `--hub-milestone-*` default at zero specificity', () => {
		const declaring = rules.filter((rule) => /--hub-milestone-[a-z-]+\s*:/.test(rule.body));

		expect(declaring.length).toBeGreaterThan(0);
		for (const rule of declaring) {
			expect(rule.selector, `${rule.selector} declares tokens above zero specificity`).toMatch(/^:where\(/);
		}
	});

	it('declares the whole token family in that one zero-specificity block', () => {
		const [block] = rules.filter((rule) => rule.selector === ':where(:root)');
		const declared = [...block.body.matchAll(/(--hub-milestone-[a-z-]+)\s*:/g)].map((match) => match[1]);

		expect(declared).toEqual(
			expect.arrayContaining(
				[
					'node-size',
					'node-font-size',
					'node-color',
					'pending-bg',
					'pending-color',
					'pending-border',
					'error-bg',
					'connector-thickness',
					'connector-pending-bg',
					'gap',
					'spacing',
					'body-color',
					'body-muted'
				].map((name) => `--hub-milestone-${name}`)
			)
		);
	});

	it('lets the trail follow a per-node accent, which is what the READMEs promise', () => {
		const [connector] = rules.filter((rule) => rule.selector.includes('hub-milestone__connector'));

		expect(connector, 'the connector rule reaches the document').toBeTruthy();
		expect(connector.body, 'the connector reads the accent where it paints, with the token first').toMatch(
			/background:\s*var\(--hub-milestone-connector-bg,\s*var\(--hub-milestone-node-color\)\)/
		);

		const declaring = rules.filter((rule) => /--hub-milestone-connector-bg\s*:/.test(rule.body));
		expect(declaring, 'nothing declares the token upstream, or the fallback would resolve there').toEqual([]);
	});

	it('keeps the node ink derived at the node, with the override hook first', () => {
		const [node] = rules.filter((rule) => rule.selector === '.hub-milestone__node');

		expect(node, 'the node rule reaches the document').toBeTruthy();
		expect(node.body, 'the node reads its ink where it paints, with the token first').toMatch(
			/color:\s*var\(--hub-milestone-node-text,\s*oklch\(from var\(--hub-milestone-node-color\)/
		);

		const declaring = rules.filter((rule) => /--hub-milestone-node-text\s*:/.test(rule.body));
		expect(declaring, 'nothing declares the token upstream, or the fallback would resolve there').toEqual([]);
	});
});
