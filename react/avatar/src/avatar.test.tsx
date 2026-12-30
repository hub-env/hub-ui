import { act, cleanup, render } from '@testing-library/react';
import { contrastRatio } from 'react-hub-ui-utils';
import {
	AvatarSource,
	createHubAvatar,
	defaultColors,
	defaultDisableSrcCache,
	defaultSources,
	HubAvatar,
	HubAvatarProvider,
	type AvatarConfig,
	type HubAvatarProps,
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
