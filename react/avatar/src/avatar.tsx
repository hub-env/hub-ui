import {
	forwardRef,
	useEffect,
	useMemo,
	useRef,
	useState,
	Children,
	type CSSProperties,
	type HTMLAttributeReferrerPolicy,
	type HTMLAttributes,
	type KeyboardEvent,
	type ReactNode
} from 'react';
import { HubHost, hubClassNames, resolveHubAccent, useHubEvent, useHubHandle, useHubLayoutEffect } from 'react-hub-ui-utils';
import { DEFAULT_AVATAR_PIXELS, resolveAvatarSize } from '../../../projects/avatar/src/lib/avatar-size';
import { configuredDisableSrcCache } from '../../../projects/avatar/src/lib/avatar-settings';
import { defaultDisableSrcCache } from '../../../projects/avatar/src/lib/avatar-defaults';
import {
	avatarContainerStyle,
	avatarCustomContentStyle,
	avatarImageStyle,
	avatarInitialsStyle,
	type AvatarLook,
	type HubAvatarBadgeColor,
	type StyleObject
} from '../../../projects/avatar/src/lib/avatar-view';
import {
	nextUsableSource,
	avatarSourceChain,
	hasMeaningfulContent,
	watchAvatarContent,
	hasAvatarBadge,
	avatarBadgeText
} from '../../../projects/avatar/src/lib/avatar-view';
import { AsyncSource } from '../../../projects/avatar/src/lib/sources/async-source';
import { AvatarSource } from '../../../projects/avatar/src/lib/sources/avatar-source.enum';
import type { Source } from '../../../projects/avatar/src/lib/sources/source';
import { sourceCreators } from '../../../projects/avatar/src/lib/sources/source.creators';
import { useHubAvatarSetup } from './service';

export interface HubAvatarProps extends Omit<HTMLAttributes<HTMLElement>, 'style' | 'placeholder'> {
	/** Your own content (an icon, an image…), shown instead of any source. */
	children?: ReactNode;
	/** Draws a circle. @default true */
	round?: boolean;
	/** Side of the box: a number is pixels, a text with units is used as written. @default 50 */
	size?: string | number;
	/** Makes the avatar a button that answers to Enter and Space. @default false */
	interactive?: boolean;
	/** The initials are this fraction of the size. @default 3 */
	textSizeRatio?: number;
	/** Background of the initials and of your content. */
	bgColor?: string;
	/** Colour of the initials. Without it, black or white is picked by contrast. */
	fgColor?: string;
	/** Colour of a one pixel border. */
	borderColor?: string;
	/** Gives the initials a background taken from the name. @default true */
	autoColor?: boolean;
	/** Declarations for the painted element, not for the root: an object or a CSS text. @default {} */
	style?: CSSProperties | string;
	/** Corner radius in pixels when the avatar is not round. @default 0 */
	cornerRadius?: string | number;
	/** Facebook user to take the picture from. */
	facebookId?: string | null;
	/** Gravatar email, or its MD5 hash. */
	gravatarId?: string | null;
	/** GitHub user to take the picture from. */
	githubId?: string | null;
	/** Address of a picture. */
	src?: string | null;
	/** Text alternative of the picture. Without it, `name` is used. */
	alt?: string | null;
	/** Name of the person, shown as initials. */
	name?: string | null;
	/** Text shown as it is. */
	value?: string | null;
	/** Referrer policy of the picture. */
	referrerpolicy?: HTMLAttributeReferrerPolicy | null;
	/** Picture painted when nothing else can be. */
	placeholder?: string;
	/** Largest number of initials; 0 keeps them all. @default 0 */
	initialsSize?: string | number;
	/** `true` or an empty text is a dot, any other value is a label. @default null */
	badge?: string | number | boolean | null;
	/** A semantic name or any CSS colour. @default null */
	badgeColor?: HubAvatarBadgeColor | (string & {}) | null;
	/** Called on a click, or on Enter and Space when interactive, with the source on screen. */
	onClickOnAvatar?: (source: Source | null) => void;
}

/** What the `ref` of an avatar gives. */
export interface HubAvatarHandle {
	/** The root element. */
	element: HTMLElement;
	/** Gives up on the current source and moves to the next one. */
	fetchAvatarSource(): void;
}

const NO_STYLE: CSSProperties = {};

/* The styles may carry names written as in CSS, which React does not read. Numbers stay as React reads them. */
const toReactStyle = (style: StyleObject): CSSProperties =>
	Object.fromEntries(
		Object.entries(style).map(([name, value]) => [
			name.startsWith('--') ? name : name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase()),
			value
		])
	) as CSSProperties;

const idOf = (value: unknown): string | null => (value == null ? null : String(value));

/** Whether what was passed will show something, the best guess before there is an element to look at. */
const looksFilled = (children: ReactNode) => Children.toArray(children).some((child) => String(child).trim() !== '');

/**
 * A picture or the initials of a person, taken from the first source that answers. When one fails
 * the next one is tried.
 */
export const HubAvatar = forwardRef<HubAvatarHandle, HubAvatarProps>(function HubAvatar(
	{
		children,
		round = true,
		size = DEFAULT_AVATAR_PIXELS,
		interactive = false,
		textSizeRatio = 3,
		bgColor,
		fgColor,
		borderColor,
		autoColor = true,
		style = NO_STYLE,
		cornerRadius = 0,
		facebookId,
		gravatarId,
		githubId,
		src,
		alt,
		name,
		value,
		referrerpolicy,
		placeholder,
		initialsSize = 0,
		badge = null,
		badgeColor = null,
		onClickOnAvatar,
		className,
		...rest
	},
	ref
) {
	const { config, service } = useHubAvatarSetup();
	const host = useRef<HTMLElement>(null);
	const slot = useRef<HTMLSpanElement>(null);
	const [custom, setCustom] = useState(() => looksFilled(children));
	useHubLayoutEffect(() => setCustom(hasMeaningfulContent(slot.current!)));
	/* What a component inside paints by itself does not paint the avatar again. */
	useHubLayoutEffect(() => watchAvatarContent(slot.current!, setCustom), []);

	const sources = useMemo(() => {
		const creators = sourceCreators(configuredDisableSrcCache(config, defaultDisableSrcCache));
		return avatarSourceChain(
			[
				[AvatarSource.FACEBOOK, facebookId],
				[AvatarSource.GRAVATAR, gravatarId],
				[AvatarSource.GITHUB, githubId],
				[AvatarSource.CUSTOM, src],
				[AvatarSource.INITIALS, name],
				[AvatarSource.VALUE, value]
			],
			service,
			idOf,
			(type, id) => new creators[type](id)
		);
	}, [config, service, facebookId, gravatarId, githubId, src, name, value]);

	/* Where the chain stands. It starts again with each new chain. */
	const [cursor, setCursor] = useState(() => ({ sources, index: nextUsableSource(sources, 0, service) }));
	if (cursor.sources !== sources) setCursor({ sources, index: nextUsableSource(sources, 0, service) });
	const current = sources[cursor.index] ?? null;

	const fetchAvatarSource = useHubEvent(() => {
		if (current) service.markSourceAsFailed(current);
		setCursor({ sources, index: nextUsableSource(sources, cursor.index + 1, service) });
	});

	const resolvedSize = resolveAvatarSize(size);
	const pixels = resolvedSize.pixels ?? DEFAULT_AVATAR_PIXELS;
	const textual = current !== null && service.isTextAvatar(current.sourceType);

	const [fetched, setFetched] = useState<{ source: Source; url: string | null } | null>(null);
	const request = useHubEvent((source: AsyncSource) => {
		let listening = true;
		let subscription: { unsubscribe(): void } | undefined;
		const receive = (response: unknown) => {
			if (listening) setFetched({ source, url: source.processResponse(response, pixels) });
		};
		const fail = () => {
			if (listening) fetchAvatarSource();
		};
		if (!service.sourceHasFailedBefore(source)) {
			const answer = service.fetchAvatar(source.getAvatar(pixels));
			if ('subscribe' in answer) subscription = answer.subscribe(receive, fail);
			else answer.then(receive).catch(fail);
		}
		return () => {
			listening = false;
			subscription?.unsubscribe();
		};
	});
	useEffect(() => {
		setFetched(null);
		if (current instanceof AsyncSource) return request(current);
		return undefined;
	}, [current, request]);

	/* Kept between renders: an address with the cache turned off is new every time it is asked for. */
	const direct = useMemo(
		() => (current && !textual && !(current instanceof AsyncSource) ? current.getAvatar(pixels) : null),
		[current, textual, pixels]
	);
	const picture = current instanceof AsyncSource && !textual && fetched?.source === current ? fetched.url : direct;
	const text = current && textual ? current.getAvatar(+initialsSize) : null;

	const [broken, setBroken] = useState({ url: placeholder, failed: false });
	if (broken.url !== placeholder) setBroken({ url: placeholder, failed: false });
	const fallback = picture || text || broken.failed ? null : placeholder || null;

	const look: AvatarLook = {
		size: resolvedSize,
		round,
		cornerRadius,
		textSizeRatio,
		bgColor,
		fgColor,
		borderColor,
		autoColor,
		style: style as StyleObject | string
	};
	const paintedStyle = !current
		? undefined
		: toReactStyle(
				textual ? avatarInitialsStyle(look, () => service.getRandomColor(current.sourceId)) : avatarImageStyle(look)
			);

	useHubHandle(ref, {
		get element() {
			return host.current!;
		},
		fetchAvatarSource: () => void fetchAvatarSource()
	});

	const select = () => onClickOnAvatar?.(current);
	const onKeyDown = (event: KeyboardEvent) => {
		const plain = !(event.altKey || event.ctrlKey || event.metaKey || event.shiftKey);
		if (!interactive || !plain || (event.key !== 'Enter' && event.key !== ' ')) return;
		event.preventDefault();
		select();
	};
	const image = (
		url: string,
		{ key, ...extra }: { key: string; className: string; style?: CSSProperties; onError: () => void }
	) => (
		<img
			key={key}
			{...extra}
			src={url}
			alt={alt ?? name ?? ''}
			width={pixels}
			height={pixels}
			referrerPolicy={referrerpolicy ?? undefined}
			loading="lazy"
			/* The address may depend on the screen or be new each time, and the server cannot guess it. */
			suppressHydrationWarning
		/>
	);
	const painted = () => {
		if (picture)
			return image(picture, {
				key: 'picture',
				className: 'avatar-content',
				style: paintedStyle,
				onError: fetchAvatarSource
			});
		if (text)
			return (
				<div className="avatar-content" style={paintedStyle}>
					{text}
				</div>
			);
		if (fallback)
			return image(fallback, {
				key: 'placeholder',
				className: 'avatar-content hub-avatar__placeholder',
				style: toReactStyle(avatarImageStyle(look)),
				onError: () => setBroken({ url: placeholder, failed: true })
			});
		return null;
	};
	const label = avatarBadgeText(badge);

	return (
		<HubHost
			as="hub-avatar"
			{...rest}
			ref={host}
			className={hubClassNames(className)}
			data-badge-color={badgeColor || undefined}
			style={toReactStyle({
				'--hub-avatar-badge-color': resolveHubAccent(badgeColor),
				'--hub-avatar-size': resolvedSize.length
			})}
		>
			<div
				onClick={select}
				onKeyDown={onKeyDown}
				role={interactive ? 'button' : undefined}
				tabIndex={interactive ? 0 : undefined}
				className={hubClassNames('avatar-container', custom && 'hub-avatar--custom')}
				style={toReactStyle(avatarContainerStyle(look))}
			>
				<span
					ref={slot}
					className="hub-avatar__custom"
					style={custom ? toReactStyle(avatarCustomContentStyle(look)) : undefined}
				>
					{children}
				</span>
				{!custom && painted()}
			</div>
			{hasAvatarBadge(badge) && (
				<span
					className={`hub-avatar__badge hub-avatar__badge--${label === '' ? 'dot' : 'label'}`}
					aria-hidden={label === '' ? true : undefined}
				>
					{label}
				</span>
			)}
		</HubHost>
	);
});
