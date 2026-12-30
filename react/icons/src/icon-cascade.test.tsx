import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { compile } from 'sass';
import { faPack, HubIcon, HubIconsProvider, useHubIcon } from './index';

/* Angular puts the stylesheet of the library in the document by itself. Here the test does it, after
 * the sheet of the application, which is the order in which a utility class used to lose. */

(globalThis as Record<string, unknown>)['IS_REACT_ACT_ENVIRONMENT'] = true;

const packs = { fa: faPack() };

function Decorated() {
	const icon = useHubIcon('house');
	return <i {...icon} className={`${icon.className} text-danger`} />;
}

describe('a consumer colour utility on an icon', () => {
	let host: HTMLElement;
	let root: Root;
	const sheets: HTMLStyleElement[] = [];
	const addSheet = (css: string) => {
		const sheet = document.head.appendChild(document.createElement('style'));
		sheet.textContent = css;
		sheets.push(sheet);
	};
	const colorOf = (selector: string): string => getComputedStyle(host.querySelector(selector) as HTMLElement).color;

	beforeAll(() => {
		addSheet('.text-danger { color: rgb(220, 53, 69); } .brand-ink { color: rgb(0, 128, 96); }');
		addSheet(compile('projects/icons/src/lib/components/icon/icon.component.scss').css);
	});
	afterAll(() => sheets.splice(0).forEach((sheet) => sheet.remove()));
	beforeEach(async () => {
		host = document.body.appendChild(document.createElement('div'));
		root = createRoot(host);
		await act(async () =>
			root.render(
				<HubIconsProvider defaultPack="fa" packs={packs}>
					<HubIcon className="text-danger" name="house" />
					<HubIcon className="brand-ink" name="house" />
					<HubIcon className="text-danger" data-own="" name="house" color="rgb(1, 2, 3)" />
					<HubIcon className="undressed" name="house" />
					<Decorated />
				</HubIconsProvider>
			)
		);
	});
	afterEach(async () => {
		await act(async () => root.unmount());
		host.remove();
	});

	it('wins over the primitive, which is the whole point of writing it', () => {
		expect(colorOf('hub-icon.text-danger:not([data-own])')).toBe('rgb(220, 53, 69)');
	});

	it('wins even when the library has never heard of the class', () => {
		expect(colorOf('hub-icon.brand-ink')).toBe('rgb(0, 128, 96)');
	});

	it('wins on the directive form too, which dresses the consumer own element', () => {
		expect(colorOf('i.hub-icon.text-danger')).toBe('rgb(220, 53, 69)');
	});

	it('loses to the color input, which was written for this icon and no other', () => {
		expect(colorOf('hub-icon[data-own]')).toBe('rgb(1, 2, 3)');
	});

	it('leaves the token in charge of an icon nobody dressed', () => {
		expect(colorOf('hub-icon.undressed')).toBe('var(--hub-icon-color)');
	});
});
