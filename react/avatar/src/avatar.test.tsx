import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { useState } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { compileString } from 'sass';
import { contrastRatio } from 'react-hub-ui-utils';
import {
	AvatarSource,
	createHubAvatar,
	defaultColors,
	defaultDisableSrcCache,
	defaultSources,
	HubAvatar,
	HubAvatarProvider,
	useHubAvatar,
	type AvatarConfig,
	type HubAvatarHandle,
	type HubAvatarProps,
	type HubAvatarService,
	type HubAvatarServiceOverride
} from './index';

const image = (container: HTMLElement) => container.querySelector<HTMLImageElement>('.avatar-container > img');

/** The avatar with a service that always answers GitHub the same way and never remembers a failure. */
function renderWith(changes: Partial<HubAvatarServiceOverride>, props: HubAvatarProps) {
	const service: HubAvatarServiceOverride = {
		...createHubAvatar(),
		sourceHasFailedBefore: () => false,
		markSourceAsFailed: () => undefined,
		fetchAvatar: (url) => ({
			subscribe: (next, error) => {
				if (url.endsWith('/github-username')) next({ avatar_url: 'https://mocked.url/foo.jpg' });
				else error?.(new Error(url));
				return { unsubscribe: () => undefined };
			}
		}),
		...changes
	};
	return render(
		<HubAvatarProvider service={service}>
			<HubAvatar {...props} />
		</HubAvatarProvider>
	);
}

describe('HubAvatarService', () => {
	it('follows the configuration given below the root, and leaves the one of the root alone', () => {
		const seen: Record<string, HubAvatarService> = {};
		const Read = ({ name }: { name: string }) => ((seen[name] = useHubAvatar()), null);

		render(
			<HubAvatarProvider>
				<Read name="root" />
				<HubAvatarProvider colors={['#abcdef']} sourcePriorityOrder={[AvatarSource.INITIALS]}>
					<Read name="below" />
				</HubAvatarProvider>
			</HubAvatarProvider>
		);

		expect(seen['below'].avatarColors).toEqual(['#abcdef']);
		expect(seen['below'].avatarSources[0]).toBe(AvatarSource.INITIALS);
		expect(seen['root'].avatarColors).not.toEqual(['#abcdef']);
		expect(seen['root'].avatarSources[0]).not.toBe(AvatarSource.INITIALS);
	});

	describe('Avatar service with default configuration', () => {
		describe('fetchAvatar', () => {
			it('should send get request and fetch avatar data from the given url', async () => {
				const data = { img: 'url-for-avatar-img' };
				const request = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(data)));

				await expect(createHubAvatar().fetchAvatar('dummy-avatar-url')).resolves.toEqual(data);
				expect(request).toHaveBeenCalledExactlyOnceWith('dummy-avatar-url');
				request.mockRestore();
			});
		});
	});
});

describe('HubAvatarComponent', () => {
	it('paints an avatar that arrives after the change detection pass', async () => {
		let answer: (response: unknown) => void = () => undefined;
		const view = renderWith(
			{ fetchAvatar: () => new Promise((resolve) => (answer = resolve)) },
			{ githubId: 'github-username' }
		);
		expect(image(view.container)).toBeNull();

		await act(async () => answer({ avatar_url: 'https://mocked.url/foo.jpg' }));

		expect(image(view.container)?.src).toContain('https://mocked.url/foo.jpg');
	});

	it('should fall back to the next source when an async source fails', () => {
		const view = renderWith({}, { githubId: 'unknown-user', src: 'https://fallback.example/avatar.png' });

		expect(image(view.container)?.src).toBe('https://fallback.example/avatar.png');
	});

	describe('autoColor', () => {
		const initials = (container: HTMLElement) => container.querySelector<HTMLElement>('.avatar-container > div')!;

		it('applies the hash background colour inline by default', () => {
			const view = renderWith({ getRandomColor: () => 'rgb(1, 2, 3)' }, { name: 'John Doe' });

			expect(initials(view.container).style.backgroundColor).toBe('rgb(1, 2, 3)');
		});

		it('omits the inline background colour when [autoColor]="false" so the token can theme it', () => {
			const hash = vi.fn(() => 'rgb(1, 2, 3)');
			const view = renderWith({ getRandomColor: hash }, { name: 'John Doe', autoColor: false });

			expect(initials(view.container).style.backgroundColor).toBe('');
			expect(hash).not.toHaveBeenCalled();
		});
	});

	it('gives the key of its image to React without a warning', () => {
		const error = vi.spyOn(console, 'error');

		render(<HubAvatar src="https://mocked.url/foo.jpg" />);

		expect(error).not.toHaveBeenCalled();
		error.mockRestore();
	});

	describe('image alt', () => {
		const src = 'https://images.example/john-doe.png';

		it('names the image after `name` when no alt is given', () => {
			const view = renderWith({}, { name: 'John Doe', src });

			expect(image(view.container)?.getAttribute('alt')).toBe('John Doe');
		});

		it('leaves the alt empty instead of announcing the source URL', () => {
			const view = renderWith({}, { src });

			expect(image(view.container)?.getAttribute('alt')).toBe('');
		});

		it('honours an explicit alt over the name', () => {
			const view = renderWith({}, { name: 'John Doe', alt: 'Portrait of John Doe', src });

			expect(image(view.container)?.getAttribute('alt')).toBe('Portrait of John Doe');
		});

		it('names an asynchronously resolved image too', () => {
			const view = renderWith({}, { githubId: 'github-username', name: 'John Doe' });

			expect(image(view.container)?.src).toContain('https://mocked.url/foo.jpg');
			expect(image(view.container)?.getAttribute('alt')).toBe('John Doe');
		});
	});
});

describe('automatic avatar colours reach WCAG AA against their initials', () => {
	/* The palette is indexed by the sum of the character codes, so consecutive letters cover every slot. */
	function measure(palette: string[], config: AvatarConfig = {}): void {
		palette.forEach((_, slot) => {
			const name = String.fromCharCode('a'.charCodeAt(0) + slot);
			const expected = palette[name.charCodeAt(0) % palette.length];
			const { container } = render(
				<HubAvatarProvider {...config}>
					<HubAvatar name={name} />
				</HubAvatarProvider>
			);
			const painted = container.querySelector<HTMLElement>('.avatar-content')!;
			/* White is what the stylesheet writes when the avatar picks no ink. */
			const ink = painted.style.color || '#ffffff';
			const background = painted.style.backgroundColor;

			expect(contrastRatio(background, expected)).toBeCloseTo(1, 6);
			expect(contrastRatio(ink, background), `${expected} with ${ink} initials`).toBeGreaterThanOrEqual(4.5);
			cleanup();
		});
	}

	it('holds for every colour of the built-in palette', () => {
		measure(defaultColors);
	});

	it('holds for a palette supplied through AVATAR_CONFIG', () => {
		const palette = ['#ff9900', '#cccccc', '#004080', '#7f7f7f', '#00ffcc', '#990000', '#ffffff', '#111111'];
		measure(palette, { colors: palette });
	});
});

describe('AvatarConfigService', () => {
	describe('AvatarSources', () => {
		const sourcesFor = (config: AvatarConfig) => createHubAvatar(config).avatarSources;

		it('should return the list of sources with the default order when the user provides an empty list of sources', () => {
			expect(sourcesFor({ sourcePriorityOrder: [] })).toEqual(defaultSources);
		});

		it('should return the list of sources with the default order when the user does not provide a custom avatar configuration', () => {
			expect(sourcesFor({})).toEqual(defaultSources);
		});

		it('should return the list of sources with the default order when the user provides an unknown list of sources', () => {
			expect(sourcesFor({ sourcePriorityOrder: ['UNKNOWN_SOURCE' as AvatarSource] })).toEqual(defaultSources);
		});

		it('should override the source priority order when the user provides a valid list of sources', () => {
			const order = [AvatarSource.INITIALS, AvatarSource.GRAVATAR];
			const rest = [AvatarSource.FACEBOOK, AvatarSource.GITHUB, AvatarSource.CUSTOM, AvatarSource.VALUE];

			expect(sourcesFor({ sourcePriorityOrder: order })).toEqual([...order, ...rest]);
		});

		it('should ignore redundant sources', () => {
			const sources = sourcesFor({ sourcePriorityOrder: [AvatarSource.INITIALS, AvatarSource.INITIALS] });

			expect(sources[0]).toBe(AvatarSource.INITIALS);
			expect(sources).toHaveLength(defaultSources.length);
			expect(new Set(sources)).toEqual(new Set(defaultSources));
		});
	});

	describe('AvatarColors', () => {
		it("should return the user's list of colors when provided in the avatar configuration", () => {
			const colors = ['#ccc', '#fff'];

			expect(createHubAvatar({ colors }).avatarColors).toBe(colors);
		});

		it('should return the default colors when no colors are provided in the avatar configuration', () => {
			expect(createHubAvatar().avatarColors).toBe(defaultColors);
		});
	});
});

describe('AvatarDisableCache', () => {
	const addressWith = (config: AvatarConfig) =>
		image(
			render(
				<HubAvatarProvider {...config}>
					<HubAvatar src="https://images.example/a.png" />
				</HubAvatarProvider>
			).container
		)!.src;

	it("should return the user's disable custom source cache settings when provided in the avatar configuration", () => {
		expect(addressWith({ disableSrcCache: true })).toMatch(/a\.png\?_=/);
	});

	it('should return the default disable custom source cache settings when no settings are provided in the avatar configuration', () => {
		expect(defaultDisableSrcCache).toBe(false);
		expect(addressWith({})).toBe('https://images.example/a.png');
	});
});

describe('HubAvatar props', () => {
	const paint = (props: HubAvatarProps) => render(<HubAvatar {...props} />).container;
	const host = (container: HTMLElement) => container.querySelector<HTMLElement>('hub-avatar')!;
	const box = (container: HTMLElement) => container.querySelector<HTMLElement>('.avatar-container')!;
	const painted = (container: HTMLElement) => container.querySelector<HTMLElement>('.avatar-content')!;

	it('asks Facebook for the picture of a facebookId', () => {
		expect(image(paint({ facebookId: '1234' }))!.src).toContain('graph.facebook.com/1234/picture');
	});

	it('asks Gravatar for the hash of a gravatarId', () => {
		expect(image(paint({ gravatarId: 'someone@example.com' }))!.src).toMatch(/gravatar\.com\/avatar\/[a-f0-9]{32}\?/);
	});

	it('paints a value as it is, and shortens a name to initialsSize letters', () => {
		expect(paint({ value: '+25' }).textContent).toBe('+25');
		expect(paint({ name: 'Ada Byron King', initialsSize: 2 }).textContent).toBe('AB');
	});

	it('sends the referrerpolicy with the picture', () => {
		const picture = image(paint({ src: '/a.png', referrerpolicy: 'no-referrer' }))!;
		expect(picture.getAttribute('referrerpolicy')).toBe('no-referrer');
	});

	it('shows projected content instead of any source', () => {
		const container = paint({ name: 'Ada', children: <i className="icon" /> });
		expect(box(container).classList).toContain('hub-avatar--custom');
		expect(container.querySelector('.icon')).not.toBeNull();
		expect(painted(container)).toBeNull();
	});

	it('paints the placeholder when nothing else can be, and drops it if it fails', () => {
		const container = paint({ placeholder: '/nobody.png' });
		expect(image(container)!.getAttribute('src')).toBe('/nobody.png');
		fireEvent.error(image(container)!);
		expect(image(container)).toBeNull();
	});

	it('moves to the next source when a picture fails to load', () => {
		const container = paint({ src: '/broken-once.png', name: 'Ada Byron' });
		fireEvent.error(image(container)!);
		expect(container.textContent).toBe('AB');
	});

	it('shapes the box with size, round and cornerRadius, and the initials with textSizeRatio', () => {
		const square = paint({ name: 'Ada', size: 90, round: false, cornerRadius: 8, textSizeRatio: 2 });
		expect(box(square).style.width).toBe('90px');
		expect(box(square).style.borderRadius).toBe('8px');
		expect(painted(square).style.fontSize).toBe('45px');
		expect(box(paint({ name: 'Ada' })).style.borderRadius).toBe('50%');
	});

	it('paints the initials with bgColor, fgColor and borderColor', () => {
		const style = painted(paint({ name: 'Ada', bgColor: '#000000', fgColor: '#ff0000', borderColor: '#00ff00' })).style;
		expect([style.backgroundColor, style.color, style.borderColor]).toEqual([
			'rgb(0, 0, 0)',
			'rgb(255, 0, 0)',
			'rgb(0, 255, 0)'
		]);
	});

	it('gives the painted element the style as React reads it, or as CSS text', () => {
		const object = painted(paint({ name: 'Ada', style: { marginTop: 8, letterSpacing: 2, lineHeight: 2 } })).style;
		expect([object.marginTop, object.letterSpacing, object.lineHeight]).toEqual(['8px', '2px', '2']);
		expect(painted(paint({ name: 'Ada', style: 'margin-top: 3px' })).style.marginTop).toBe('3px');
	});

	it('keeps the class of a colour variant on the root', () => {
		expect(host(paint({ name: 'Ada', className: 'hub-avatar--success' })).classList).toContain('hub-avatar--success');
	});

	it('is a button that answers to a click, Enter and Space only when interactive', () => {
		const onClickOnAvatar = vi.fn();
		const container = paint({ name: 'Ada', interactive: true, onClickOnAvatar });
		const button = box(container);
		expect([button.getAttribute('role'), button.tabIndex]).toEqual(['button', 0]);
		fireEvent.click(button);
		fireEvent.keyDown(button, { key: 'Enter' });
		expect(fireEvent.keyDown(button, { key: ' ' })).toBe(false);
		fireEvent.keyDown(button, { key: 'Enter', ctrlKey: true });
		expect(onClickOnAvatar).toHaveBeenCalledTimes(3);
		expect(onClickOnAvatar.mock.calls[0][0].sourceId).toBe('Ada');
		expect(box(paint({ name: 'Ada' })).hasAttribute('role')).toBe(false);
	});

	it('paints a dot hidden from screen readers, or a labelled badge, in its colour', () => {
		const dot = paint({ name: 'Ada', badge: true, badgeColor: 'success' });
		expect(dot.querySelector('.hub-avatar__badge--dot')!.getAttribute('aria-hidden')).toBe('true');
		expect(host(dot).getAttribute('data-badge-color')).toBe('success');
		expect(paint({ name: 'Ada', badge: '4k' }).querySelector('.hub-avatar__badge--label')!.textContent).toBe('4k');
	});

	it('takes the colours and the priority of the sources from its provider', () => {
		const { container } = render(
			<HubAvatarProvider colors={['#123456']} sourcePriorityOrder={[AvatarSource.INITIALS]}>
				<HubAvatar src="/a.png" name="Ada" />
			</HubAvatarProvider>
		);
		expect(image(container)).toBeNull();
		expect(painted(container).style.backgroundColor).toBe('rgb(18, 52, 86)');
	});

	it('can keep its handle in the state of a parent that writes the ref inline', () => {
		function Parent() {
			const [handle, setHandle] = useState<HubAvatarHandle | null>(null);
			return (
				<>
					<HubAvatar name="Ada" ref={(next) => setHandle(next)} />
					<output>{handle?.element.tagName}</output>
				</>
			);
		}
		expect(render(<Parent />).container.querySelector('output')!.textContent).toBe('HUB-AVATAR');
	});

	it('hydrates a picture whose address is another in the browser without a mismatch', async () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		const avatar = (
			<HubAvatarProvider disableSrcCache>
				<HubAvatar src="/a.png" />
			</HubAvatarProvider>
		);
		const container = document.body.appendChild(document.createElement('div'));
		container.innerHTML = renderToString(avatar);
		/* React 18 complains of layout effects here, where `window` exists; only hydration counts. */
		error.mockClear();
		const root = await act(async () => hydrateRoot(container, avatar));
		expect(error).not.toHaveBeenCalled();
		act(() => root.unmount());
		container.remove();
		error.mockRestore();
	});
});

describe('the Sass theming of an avatar', () => {
	it('writes a rule for each colour variant asked for', () => {
		const { css } = compileString(
			"@use 'avatar-theme' as avatar; @include avatar.hub-avatar-color-variants(('brand': #00d4aa));",
			{ loadPaths: ['projects/avatar/src/lib/styles/mixins'] }
		);

		expect(css).toContain('hub-avatar.hub-avatar--brand');
		expect(css).toContain('--hub-avatar-accent: #00d4aa;');
	});
});
