import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import * as sass from 'sass';
import {
	classPack,
	createHubIconRegistry,
	defaultHubIconsConfig,
	HUB_ICONS_CONFIG,
	HubIcon,
	HubIconsProvider,
	ligaturePack,
	svgPack,
	useHubIcon,
	type UseHubIconOptions
} from './index';

(globalThis as Record<string, unknown>)['IS_REACT_ACT_ENVIRONMENT'] = true;

const packs = {
	my: classPack({ template: (name, variant) => `my-${variant}-${name}`, defaultVariant: 'line' }),
	other: classPack({ template: (name) => `other-${name}` }),
	font: ligaturePack({ baseClass: 'my-font' })
};

let host: HTMLElement;
let root: Root;
const render = (node: ReactNode) => act(async () => root.render(node));
const find = (selector: string) => host.querySelector<HTMLElement>(selector)!;

beforeEach(() => {
	host = document.body.appendChild(document.createElement('div'));
	root = createRoot(host);
});
afterEach(async () => {
	await act(async () => root.unmount());
	host.remove();
});

function Own({ reference, ...options }: UseHubIconOptions & { reference?: string }) {
	const icon = useHubIcon(reference, options);
	return <i {...icon} className={`mine ${icon.className}`} data-kept="yes" />;
}

describe('features of the icons', () => {
	it('prefers the name option of the hook over its first argument', async () => {
		await render(
			<HubIconsProvider defaultPack="my" packs={packs}>
				<Own reference="first" name="second" />
			</HubIconsProvider>
		);
		expect([...find('i').classList]).toEqual(['mine', 'hub-icon', 'my-line-second']);
	});

	it('reads the shorthand in the hook, and keeps the attributes of the element', async () => {
		await render(
			<HubIconsProvider defaultPack="my" packs={packs}>
				<Own reference="other:any:home" />
			</HubIconsProvider>
		);
		expect([...find('i').classList]).toEqual(['mine', 'hub-icon', 'other-home']);
		expect(find('i').getAttribute('data-kept')).toBe('yes');
	});

	it('draws the sprite and the image through the hook', async () => {
		const drawn = {
			sprite: { resolve: (name: string) => ({ kind: 'use' as const, href: `#${name}` }) },
			flag: { resolve: (name: string) => ({ kind: 'img' as const, src: `${name}.svg`, alt: `${name} flag` }) }
		};
		await render(
			<HubIconsProvider packs={drawn}>
				<Own reference="sprite:home" />
			</HubIconsProvider>
		);
		expect(find('i svg.hub-icon__svg use').getAttribute('href')).toBe('#home');
		await render(
			<HubIconsProvider packs={drawn}>
				<Own reference="flag:es" />
			</HubIconsProvider>
		);
		expect(find('i img.hub-icon__img').getAttribute('alt')).toBe('es flag');
		expect(find('i svg')).toBeNull();
	});

	it('takes the packs from the context when it is given directly', async () => {
		expect(defaultHubIconsConfig).toEqual({ packs: {} });
		await render(
			<HUB_ICONS_CONFIG.Provider value={{ ...defaultHubIconsConfig, packs, defaultPack: 'font' }}>
				<HubIcon name="home" />
			</HUB_ICONS_CONFIG.Provider>
		);
		expect(find('i').className).toBe('hub-icon__glyph my-font');
		expect(find('i').textContent).toBe('home');
	});

	it('draws what the resolver of an svg pack gives', async () => {
		const drawn = svgPack({ resolve: (name) => `<svg data-name="${name}"></svg>` });
		await render(
			<HubIconsProvider defaultPack="drawn" packs={{ drawn }}>
				<HubIcon name="logo" />
			</HubIconsProvider>
		);
		expect(find('.hub-icon__svg svg').getAttribute('data-name')).toBe('logo');
	});

	it('resolves outside a component, and says what to fix when it cannot', () => {
		expect(createHubIconRegistry({ packs, defaultPack: 'my' }).resolve('home', undefined, 'bold')).toEqual({
			kind: 'classes',
			classes: 'my-bold-home'
		});
		expect(() => createHubIconRegistry({ packs }).resolve('home')).toThrow('pass a `pack`');
		expect(() => createHubIconRegistry({ packs }).resolve('gone:home')).toThrow('Registered packs: my, other, font');
	});

	it('keeps the error handler of an outer provider when a nested one only adds packs', async () => {
		const outer = vi.fn();
		const inner = vi.fn();
		await render(
			<HubIconsProvider packs={{}} onError={outer}>
				<HubIconsProvider packs={packs}>
					<HubIcon name="gone:home" />
					<Own reference="gone:home" />
				</HubIconsProvider>
				<HubIconsProvider packs={packs} onError={inner}>
					<HubIcon name="lost:home" />
				</HubIconsProvider>
			</HubIconsProvider>
		);
		expect(outer).toHaveBeenCalledTimes(2);
		expect(inner).toHaveBeenCalledOnce();
	});
});

describe('the variables of the stylesheet', () => {
	let folder: string;
	let sheet: string;
	beforeAll(() => {
		folder = mkdtempSync(path.join(tmpdir(), 'hub-icons-'));
		execFileSync('node', ['react/styles.mjs', 'icons'], { stdio: 'ignore', env: { ...process.env, OUT: folder } });
		sheet = readFileSync(path.join(folder, 'react/icons/styles.css'), 'utf8');
	}, 60_000);
	afterAll(() => rmSync(folder, { recursive: true, force: true }));

	it('hands the grade and optical size to the variable font', () => {
		expect(sheet).toContain('"GRAD" var(--hub-icon-grade), "opsz" var(--hub-icon-optical-size)');
	});
});

describe('the Sass entry points', () => {
	const compile = (source: string) =>
		sass.compileString(source, { loadPaths: ['projects/icons/src/lib/styles'], style: 'compressed' }).css;

	it('give the base rules, and the theme mixin from the index', () => {
		expect(compile("@use 'icon';")).toContain(':where(.hub-icon)');
		const css = compile("@use 'index' as hub; .bar { @include hub.hub-icon-theme($size: 2rem, $grade: 25); }");
		expect(css).toContain(':where(.hub-icon)');
		expect(css).toContain('.bar{--hub-icon-size: 2rem;--hub-icon-grade: 25}');
	});
});
