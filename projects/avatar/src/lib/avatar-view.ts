/**
 * Everything an avatar paints that is a function of its inputs: the fallback chain, the badge and
 * the inline styles.
 */
import { readableAvatarInk } from './avatar-ink';
import type { AvatarSize } from './avatar-size';
import { AvatarSource } from './sources/avatar-source.enum';
import type { Source } from './sources/source';

/** Inline declarations, by property name. */
export type StyleObject = Record<string, string | number | null | undefined>;

/**
 * Semantic colours for the avatar badge and the avatar colour variants. Each maps
 * to a design-system `--hub-sys-color-*` token. Use them to colour a presence dot
 * (e.g. `success` = online, `warning` = away, `danger` = busy, `secondary` = offline)
 * or a labelled badge. Any custom string is also accepted (set `--hub-avatar-badge-color`).
 */
export type HubAvatarBadgeColor = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'light' | 'dark';

/** The inputs that shape what is painted. */
export interface AvatarLook {
	readonly size: AvatarSize;
	readonly round: boolean;
	readonly cornerRadius: string | number;
	readonly textSizeRatio: number;
	readonly bgColor: string | undefined;
	readonly fgColor: string | undefined;
	readonly borderColor: string | undefined;
	readonly autoColor: boolean;
	readonly style: StyleObject | string | null | undefined;
}

/**
 * The sources to try, in the configured order.
 *
 * @param declared Each source type with the value its input carries.
 * @param service Says which types are enabled and which one goes first.
 * @param resolveId Turns an input value into an id, or `null` to drop it.
 * @param create Builds the source.
 */
export function avatarSourceChain(
	declared: ReadonlyArray<readonly [AvatarSource, unknown]>,
	service: {
		isSource(source: string): boolean;
		compareSources(first: AvatarSource, second: AvatarSource): number;
	},
	resolveId: (value: unknown) => string | null,
	create: (type: AvatarSource, id: string) => Source
): Source[] {
	return declared
		.filter(([sourceType]) => service.isSource(sourceType))
		.reduce<Source[]>((sources, [sourceType, rawValue]) => {
			const sourceId = resolveId(rawValue);
			if (sourceId) {
				sources.push(create(sourceType, sourceId));
			}
			return sources;
		}, [])
		.sort((source1, source2) => service.compareSources(source1.sourceType, source2.sourceType));
}

/**
 * First index at or after `from` whose source has not already failed, or the chain's
 * length when there is none left to try.
 */
export function nextUsableSource(
	sources: Source[],
	from: number,
	service: { sourceHasFailedBefore(source: Source): boolean }
): number {
	let index = from;
	while (index < sources.length && service.sourceHasFailedBefore(sources[index])) {
		index++;
	}

	return index;
}

/** Whether the `badge` value paints anything at all. */
export function hasAvatarBadge(badge: string | number | boolean | null | undefined): boolean {
	return badge !== null && badge !== undefined && badge !== false;
}

/** The badge's text content; empty for a plain dot. */
export function avatarBadgeText(badge: string | number | boolean | null | undefined): string {
	return badge === true || !hasAvatarBadge(badge) ? '' : String(badge);
}

/** Inline size and shape of the avatar container. */
export function avatarContainerStyle({ size, round, cornerRadius }: AvatarLook): StyleObject {
	return {
		width: size.length,
		height: size.length,
		borderRadius: round ? '50%' : cornerRadius + 'px'
	};
}

/**
 * Inline style of the initials (or raw value).
 *
 * @param look Inputs of the avatar.
 * @param hashColor Gives the background derived from the name; only asked when it will be painted.
 */
export function avatarInitialsStyle(look: AvatarLook, hashColor: () => string): StyleObject {
	const { size, round, cornerRadius, borderColor, bgColor, autoColor } = look;
	const hasCornerRadius = !round || +cornerRadius > 0;
	// Explicit `bgColor` wins; otherwise the hash colour is applied inline only
	// while `autoColor` is on. With it off no inline background is emitted, so
	// `.avatar-content { background-color: var(--hub-avatar-bg-color, …) }`
	// takes over and the consumer can theme the avatar through the token.
	const background = bgColor ? bgColor : autoColor ? hashColor() : undefined;
	return {
		textAlign: 'center',
		borderRadius: hasCornerRadius ? (round ? '100%' : cornerRadius + 'px') : undefined,
		border: borderColor ? '1px solid ' + borderColor : undefined,
		textTransform: 'uppercase',
		color: inkFor(look, background),
		backgroundColor: background,
		// Only the size is set inline (it scales with `size`); the family comes from
		// `.avatar-content { font-family: var(--hub-avatar-font-family, …) }` so the
		// initials honour the same token as the rest of the avatar (a `font` shorthand
		// here would pin Helvetica and shadow it).
		fontSize: initialsFontSize(look),
		lineHeight: size.length,
		...customStyleObject(look.style)
	};
}

/** Inline style of a picture, the placeholder included. */
export function avatarImageStyle({ size, round, cornerRadius, borderColor, style }: AvatarLook): StyleObject {
	const hasCornerRadius = !round || +cornerRadius > 0;
	return {
		maxWidth: '100%',
		borderRadius: hasCornerRadius ? (round ? '50%' : cornerRadius + 'px') : undefined,
		border: borderColor ? '1px solid ' + borderColor : undefined,
		width: size.length,
		height: size.length,
		...customStyleObject(style)
	};
}

/**
 * Inline style of the slot for the consumer's own content. Visible defaults come from CSS
 * tokens; the colour inputs and `style` override them when set.
 */
export function avatarCustomContentStyle(look: AvatarLook): StyleObject {
	const { bgColor, borderColor } = look;
	return {
		backgroundColor: bgColor ? bgColor : undefined,
		color: inkFor(look, bgColor),
		border: borderColor ? '1px solid ' + borderColor : undefined,
		...customStyleObject(look.style)
	};
}

/**
 * Returns true when the slot holds a real element or non-whitespace text, so whitespace
 * alone does not turn the avatar into a custom one.
 *
 * @param host The element wrapping the content.
 */
export function hasMeaningfulContent(host: HTMLElement): boolean {
	return Array.from(host.childNodes).some(
		(node) =>
			node.nodeType === Node.ELEMENT_NODE ||
			(node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim().length > 0)
	);
}

/**
 * Follows whether the slot holds something, now and each time its content comes, goes or changes.
 *
 * @param host The element wrapping the content.
 * @param report Told whether there is content.
 * @returns Stops following.
 */
export function watchAvatarContent(host: HTMLElement, report: (filled: boolean) => void): () => void {
	const look = () => report(hasMeaningfulContent(host));

	look();

	if (typeof MutationObserver === 'undefined') {
		return () => undefined;
	}

	const observer = new MutationObserver(look);

	observer.observe(host, { childList: true, characterData: true, subtree: true });

	return () => observer.disconnect();
}

/**
 * The colour to write on `background`.
 *
 * An explicit `fgColor` wins outright. Failing that, the ink is derived from the colour
 * the avatar is about to paint inline, which is the only moment it is known, since a
 * hashed background is chosen per name and a `bgColor` is chosen per consumer. Returns
 * `undefined` when there is no inline background, or when it cannot be measured, so the
 * stylesheet's `--hub-avatar-fg-color` keeps the decision and token theming still works.
 */
function inkFor({ fgColor }: AvatarLook, background: string | undefined): string | undefined {
	if (fgColor) {
		return fgColor;
	}

	return (background ? readableAvatarInk(background) : null) ?? undefined;
}

/**
 * Font size of the initials, a fraction of the avatar's own size. Pixels are divided
 * here and floored, while a relative length is handed to `calc()` so the browser
 * divides it once it knows what a `rem` is worth on that page.
 */
function initialsFontSize({ size, textSizeRatio }: AvatarLook): string {
	const { length, pixels } = size;
	return pixels === null ? `calc(${length} / ${textSizeRatio})` : `${Math.floor(pixels / textSizeRatio)}px`;
}

function customStyleObject(style: AvatarLook['style']): StyleObject {
	if (!style) {
		return {};
	}

	return typeof style === 'string' ? parseInlineStyle(style) : style;
}

function parseInlineStyle(styleString: string): StyleObject {
	const styleObject: StyleObject = {};
	styleString
		.split(';')
		.map((declaration) => declaration.trim())
		.filter((declaration) => declaration.length > 0)
		.forEach((declaration) => {
			const separatorIndex = declaration.indexOf(':');
			if (separatorIndex <= 0) {
				return;
			}
			const property = declaration.slice(0, separatorIndex).trim();
			const value = declaration.slice(separatorIndex + 1).trim();
			if (property && value) {
				styleObject[property] = value;
			}
		});
	return styleObject;
}
