import { render } from '@testing-library/react';
import postcss, { type Rule } from 'postcss';
import selectorParser from 'postcss-selector-parser';
import { compile, compileString } from 'sass';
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

describe('the stylesheets and mixins a consumer reaches', () => {
	const part = (name: string) => compile(`projects/buttons/src/lib/components/${name}.component.scss`).css;

	it('declares the tokens of each part with no specificity', () => {
		const tokens = {
			'btn/button': '--hub-button-padding-x',
			'fab/fab': '--hub-fab-offset',
			'speed-dial/speed-dial': '--hub-speed-dial-gap',
			'dropdown-panel/dropdown-panel': '--hub-dropdown-panel-min-width',
			'dropdown-item/dropdown-item': '--hub-dropdown-item-padding-x'
		};
		for (const [name, token] of Object.entries(tokens)) {
			const declared = postcss
				.parse(part(name))
				.nodes.filter((node): node is Rule => node.type === 'rule' && declares(node, token));
			expect(declared.length, token).toBeGreaterThan(0);
			expect(declared[0].selector, token).toMatch(/^:where\(/);
		}
	});

	it('places the FAB with logical properties, so it mirrors right to left', () => {
		const css = part('fab/fab');
		expect(css).toContain('inset-inline-start');
		expect(css).toContain('inset-block-end');
		expect(css).not.toMatch(/^\s*(left|right):/m);
	});

	it('emits the rules of every public mixin for a colour of the consumer', () => {
		const used = compileString(
			`@use 'index' as hub;
			.hub-btn { @include hub.hub-btn-color-rules('brand'); @include hub.hub-btn-variant-rules($bg: red); }
			.scope { @include hub.hub-btn-theme($accent: red, $border-radius: 1px, $padding-x: 2px, $padding-y: 3px, $font-size: 4px); }
			@include hub.hub-fab-color('brand');
			@include hub.hub-dropdown-panel-color('brand');
			@include hub.hub-dropdown-item-color('brand');
			.panel { @include hub.hub-dropdown-panel-color-rules('brand'); }
			.item { @include hub.hub-dropdown-item-color-rules('brand'); }`,
			{ loadPaths: ['projects/buttons/src/lib/styles'] }
		).css;
		for (const expected of [
			'.hub-btn.hub-btn-brand',
			'--hub-btn-accent: red',
			'--hub-button-border-radius: 1px',
			'.hub-fab-brand',
			'.hub-dropdown-panel-brand',
			'.hub-dropdown-item-brand',
			'.panel',
			'.item'
		])
			expect(used).toContain(expected);
	});
});
