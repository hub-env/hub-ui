import { render } from '@testing-library/react';
import postcss, { type Rule } from 'postcss';
import selectorParser from 'postcss-selector-parser';
import { compile } from 'sass';
import { HubFab, HubSpeedDial } from './index';

/* The stylesheet of the package is generated from this SCSS, and these rules reach it as they are. */

const rules: Rule[] = [];
postcss.parse(compile('projects/buttons/src/lib/components/fab/fab.component.scss').css).walkRules((rule) => {
	rules.push(rule);
});
const declares = (rule: Rule, property: string) => rule.some((node) => node.type === 'decl' && node.prop === property);

describe('the hub-fab stylesheet exception', () => {
	it('dresses the speed dial trigger, which lives in another component view', () => {
		const { container } = render(
			<>
				<HubFab icon="+" />
				<HubSpeedDial triggerContent="+" />
			</>
		);
		const base = rules.find((rule) => rule.selector === '.hub-fab')!;

		expect(container.querySelector('hub-speed-dial > button')!.matches(base.selector)).toBe(true);
		expect(declares(base, 'box-shadow')).toBe(true);
	});

	it('emits the built-in colours on the same plain selector the public mixin does', () => {
		const colours = ['primary', 'secondary', 'success', 'danger', 'warning', 'info'];

		for (const colour of colours) {
			const rule = rules.find((one) => one.selector === `.hub-fab-${colour}`)!;
			expect(declares(rule, 'background'), colour).toBe(true);
		}
	});

	it('namespaces every selector it publishes under the library own classes', () => {
		const foreign: string[] = [];
		const classes: string[] = [];
		for (const rule of rules)
			selectorParser((list) => {
				list.walkTags((tag) => void foreign.push(tag.value));
				list.walkClasses((name) => void classes.push(name.value));
			}).processSync(rule.selector);

		expect(foreign).toEqual([]);
		expect(classes.length).toBeGreaterThan(0);
		expect(classes.filter((name) => !/^hub-(fab|speed-dial)/.test(name))).toEqual([]);
	});
});
