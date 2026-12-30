import { render } from '@testing-library/react';
import postcss, { type Rule } from 'postcss';
import { compile } from 'sass';
import { HubSidePanel, HubSidePanelContainer } from './index';

/*
 * The stylesheet of the package is generated from this SCSS. `:host` is the root element of the
 * component, so reading the compiled rules shows what reaches it.
 */
const folder = 'projects/panels/src/lib/components/side-panel';

function rulesOf(file: string): Rule[] {
	const found: Rule[] = [];
	postcss.parse(compile(`${folder}/${file}.component.scss`).css).walkRules((rule) => void found.push(rule));
	return found;
}

const panel = rulesOf('side-panel');
const container = rulesOf('side-panel-container');

const onHost = (rules: Rule[]) => rules.filter((rule) => rule.selector.includes(':host'));

const declared = (rules: Rule[]) =>
	rules.flatMap((rule) =>
		rule.nodes.flatMap((node) => (node.type === 'decl' ? [[node.prop, node.value.replace(/\s+/g, ' ')] as const] : []))
	);

/** The declarations of the rule that selects exactly the given host state. */
const state = (selector: string) =>
	new Map(declared(panel.filter((rule) => rule.selector === selector && rule.parent?.type === 'root')));

const all = () => panel.map((rule) => rule.toString()).join('\n');

describe('hub-side-panel-container containing block', () => {
	it('declares nothing that makes it the containing block for a fixed descendant', () => {
		const creators =
			/^(container|container-type|contain|transform|translate|rotate|scale|perspective|filter|backdrop-filter|will-change)$/;
		const own = declared(onHost(container));

		expect(own.length).toBeGreaterThan(0);
		expect(own.filter(([property]) => creators.test(property))).toEqual([]);
	});
});

describe('hub-side-panel width cap', () => {
	it('caps the panel without a container-relative unit', () => {
		const own = declared(onHost(panel));

		expect(own.some(([property]) => property === 'inline-size')).toBe(true);
		expect(own.filter(([, value]) => /\d(?:\.\d+)?cq(?:i|b|w|h|min|max)\b/.test(value))).toEqual([]);
	});
});

describe('hub-side-panel shape tokens', () => {
	const RADIUS = 'var(--hub-side-panel-border-radius, 0px)';
	const INSET = 'var(--hub-side-panel-inset, 0px)';
	const FREE = `min(${RADIUS}, ${INSET})`;
	const WIDTH = 'var(--hub-side-panel-border-width, var(--hub-ref-border-width, 1px))';
	const EDGE = `min(${WIDTH}, ${INSET} * 1000)`;

	it('defaults both tokens to zero, so a panel that sets neither is square and flush as before', () => {
		const fallbacks = [...all().matchAll(/var\(--hub-side-panel-(?:border-radius|inset),([^)]*)\)/g)];

		expect(fallbacks.length).toBeGreaterThan(0);
		expect(fallbacks.filter((match) => match[1].trim() !== '0px')).toEqual([]);
		expect(state(':host(.hub-side-panel--open)').get('margin-inline')).toBe(INSET);
		expect(state(':host').get('margin-block')).toBe(INSET);
	});

	it('rounds the corners the position leaves free, from the one radius token', () => {
		const end = state(':host');
		const start = state(':host(.hub-side-panel--start)');
		const corners = ['start-start', 'end-start', 'start-end', 'end-end'].map((name) => `border-${name}-radius`);

		expect(corners.map((corner) => end.get(corner))).toEqual([RADIUS, RADIUS, FREE, FREE]);
		expect(corners.map((corner) => start.get(corner))).toEqual([FREE, FREE, RADIUS, RADIUS]);
	});

	it('draws the whole outline once the panel is held off the edge, and one line while flush', () => {
		const end = state(':host');
		const start = state(':host(.hub-side-panel--start)');

		expect(end.get('border')?.startsWith(`${EDGE} solid `)).toBe(true);
		expect(end.get('border-inline-start-width')).toBe(WIDTH);
		expect(start.get('border-inline-start-width')).toBe(EDGE);
		expect(start.get('border-inline-end-width')).toBe(WIDTH);
	});

	it('changes the rule once the tokens are given a value', () => {
		const end = state(':host');
		const start = state(':host(.hub-side-panel--start)');

		expect(end.get('border-start-end-radius')).toContain('--hub-side-panel-inset');
		expect(end.get('margin-inline-end')).toContain('--hub-side-panel-inset');
		expect(start.get('margin-inline-start')).toContain('--hub-side-panel-inset');
		expect(end.get('margin-inline-start')).toBe(INSET);
		expect(start.get('margin-inline-end')).toBe(INSET);
	});

	it('claims neither token on the host, so a value set on any ancestor reaches the panel', () => {
		const sheet = document.createElement('style');
		sheet.textContent = all()
			.replace(/:host\(([^)]*)\)/g, '.hub-side-panel$1')
			.replace(/:host/g, '.hub-side-panel');
		document.head.appendChild(sheet);
		const view = render(
			<div style={{ '--hub-side-panel-border-radius': '0.75rem', '--hub-side-panel-inset': '1rem' } as object}>
				<HubSidePanelContainer>
					<HubSidePanel />
				</HubSidePanelContainer>
			</div>
		);

		const computed = getComputedStyle(view.container.querySelector('hub-side-panel')!);

		expect(computed.getPropertyValue('--hub-side-panel-border-radius')).toBe('0.75rem');
		expect(computed.getPropertyValue('--hub-side-panel-inset')).toBe('1rem');
		sheet.remove();
	});
});
