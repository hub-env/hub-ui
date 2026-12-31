import {
	AfterContentInit,
	ChangeDetectionStrategy,
	Component,
	ElementRef,
	OnDestroy,
	SecurityContext,
	ViewChild,
	booleanAttribute,
	computed,
	effect,
	inject,
	input,
	linkedSignal,
	output,
	signal,
	untracked
} from '@angular/core';

import { DomSanitizer, SafeUrl, SafeValue } from '@angular/platform-browser';
import { map, takeWhile } from 'rxjs/operators';
import { AvatarSize, DEFAULT_AVATAR_PIXELS, resolveAvatarSize } from './avatar-size';
import { HubAvatarService } from './avatar.service';
import { AsyncSource } from './sources/async-source';
import { AvatarSource } from './sources/avatar-source.enum';
import { resolveHubAccent } from 'ng-hub-ui-utils';
import {
	AvatarLook,
	HubAvatarBadgeColor,
	StyleObject,
	avatarBadgeText,
	avatarContainerStyle,
	avatarCustomContentStyle,
	avatarImageStyle,
	avatarInitialsStyle,
	avatarSourceChain,
	hasAvatarBadge,
	nextUsableSource,
	watchAvatarContent
} from './avatar-view';
import { Source } from './sources/source';
import { SourceFactory } from './sources/source.factory';

export type { HubAvatarBadgeColor };

type Style = StyleObject | string;

/**
 * Universal avatar component that generates an avatar from several sources, falling
 * back from one to the next as each fails to resolve.
 */

@Component({
	// tslint:disable-next-line:component-selector
	selector: 'hub-avatar',
	standalone: true,
	changeDetection: ChangeDetectionStrategy.OnPush,
	styleUrl: './avatar.component.scss',
	template: `
		<div
			(click)="onAvatarClicked()"
			(keydown.enter)="onAvatarKeydown($event)"
			(keydown.space)="onAvatarKeydown($event)"
			[attr.role]="interactive() ? 'button' : null"
			[attr.tabindex]="interactive() ? 0 : null"
			class="avatar-container"
			[class.hub-avatar--custom]="hasCustomContent()"
			[style]="hostStyle()"
		>
			<span #customContent class="hub-avatar__custom" [style]="customContentStyle()"><ng-content></ng-content></span>
			@if (!hasCustomContent()) {
				@if (avatarSrc(); as src) {
					<img
						[src]="src"
						[alt]="avatarAlt()"
						[attr.width]="requestedPixels()"
						[attr.height]="requestedPixels()"
						[style]="avatarStyle()"
						[referrerPolicy]="referrerpolicy()"
						(error)="fetchAvatarSource()"
						class="avatar-content"
						loading="lazy"
					/>
				} @else if (avatarText(); as text) {
					<div class="avatar-content" [style]="avatarStyle()">
						{{ text }}
					</div>
				} @else if (placeholderSrc(); as src) {
					<img
						[src]="src"
						[alt]="avatarAlt()"
						[attr.width]="requestedPixels()"
						[attr.height]="requestedPixels()"
						[style]="placeholderStyle()"
						[referrerPolicy]="referrerpolicy()"
						(error)="onPlaceholderError()"
						class="avatar-content hub-avatar__placeholder"
						loading="lazy"
					/>
				}
			}
		</div>
		@if (_hasBadge()) {
			<span
				class="hub-avatar__badge"
				[class.hub-avatar__badge--dot]="_isDot()"
				[class.hub-avatar__badge--label]="!_isDot()"
				[attr.aria-hidden]="_isDot() ? 'true' : null"
				>{{ _badgeText() }}</span
			>
		}
	`,
	host: {
		'[attr.data-badge-color]': 'badgeColor() || null',
		'[style.--hub-avatar-badge-color]': 'badgeColorVar()',
		'[style.--hub-avatar-size]': 'avatarSize().length'
	}
})
export class HubAvatarComponent implements AfterContentInit, OnDestroy {
	private readonly sourceFactory = inject(SourceFactory);
	private readonly avatarService = inject(HubAvatarService);
	private readonly sanitizer = inject(DomSanitizer);

	readonly round = input(true);
	/**
	 * Side of the avatar box. A bare number — or a numeric string — is pixels; anything
	 * carrying units (`1.75rem`, `50%`, `calc(2rem + 4px)`) is painted as written. A value
	 * CSS could not paint falls back to the default instead of collapsing the avatar.
	 */
	readonly size = input<string | number>(DEFAULT_AVATAR_PIXELS);

	/**
	 * Marks the avatar as an interactive control. When `true`, the container
	 * exposes `role="button"`, becomes focusable and triggers `clickOnAvatar`
	 * with Enter/Space. Enable it whenever you bind `(clickOnAvatar)`.
	 */
	readonly interactive = input(false, { transform: booleanAttribute });
	readonly textSizeRatio = input(3);
	readonly bgColor = input<string>();
	/**
	 * Colour of the initials (and of projected content). Leave it unset and the avatar picks
	 * black or white per background, whichever reads — see {@link readableAvatarInk}. Set it
	 * to pin one colour: an explicit value always wins, including one that fails contrast,
	 * because a brand that insists on white initials is a decision this component does not get
	 * to overrule.
	 */
	readonly fgColor = input<string>();
	readonly borderColor = input<string>();
	/**
	 * When `true` (default) an initials avatar gets a background colour derived from
	 * a hash of its `name`, applied inline. Set to `false` to suppress that inline
	 * colour so the avatar can be themed via the `--hub-avatar-bg-color` CSS variable
	 * without needing `!important`. An explicit `bgColor` always wins over both.
	 */
	readonly autoColor = input(true, { transform: booleanAttribute });
	readonly style = input<Style>({});
	readonly cornerRadius = input<string | number>(0);
	readonly facebook = input<string | null>(undefined, { alias: 'facebookId' });
	readonly gravatar = input<string | null>(undefined, { alias: 'gravatarId' });
	readonly github = input<string | null>(undefined, { alias: 'githubId' });
	readonly custom = input<string | SafeUrl | null>(undefined, { alias: 'src' });
	readonly customAlt = input<string | null>(undefined, { alias: 'alt' });
	readonly initials = input<string | null>(undefined, { alias: 'name' });
	readonly value = input<string | null>();
	readonly referrerpolicy = input<string | null>();
	/**
	 * Picture of last resort: the URL painted while the avatar has nothing else to show —
	 * every declared source failed, none was declared at all, or an async one has not
	 * answered yet — and there are no initials to fall back on either. Without it the
	 * avatar renders an empty circle, which reads as a layout bug rather than as a missing
	 * person.
	 *
	 * It is deliberately NOT a source: it never joins the fallback chain, so it cannot
	 * outrank the initials the way handing the same URL to `src` would. A placeholder that
	 * fails to load is dropped rather than retried, because there is nothing after it.
	 */
	readonly placeholder = input<string>();
	readonly initialsSize = input<string | number>(0);
	/**
	 * Overlay badge at the bottom-end corner. A boolean / empty value renders a plain
	 * dot (great for a presence indicator); a string or number renders a labelled badge
	 * (e.g. a count like `"4k"`). `null` / absent (default) renders nothing.
	 *
	 * @example <hub-avatar badge badgeColor="success" />      // dot
	 * @example <hub-avatar badge="4k" badgeColor="danger" />  // labelled
	 */
	readonly badge = input<string | number | boolean | null>(null);

	/**
	 * Semantic colour of the {@link badge} (and, as a host class, of the avatar itself).
	 * Maps to a `--hub-sys-color-*` token; any custom string also works (set
	 * `--hub-avatar-badge-color`). When unset the badge uses a neutral default.
	 */
	readonly badgeColor = input<HubAvatarBadgeColor | (string & {}) | null>(null);

	/**
	 * Normalises {@link badgeColor} into a paintable value for the `--hub-avatar-badge-color`
	 * accent slot, accepting ANY colour. A bareword (a semantic name, a host-registered accent,
	 * or a CSS named colour) resolves to its design-system token `var(--hub-sys-color-<name>,
	 * <name>)` — the raw word is the fallback so an unregistered name still paints. A literal
	 * `#hex` / `rgb()` / `oklch()` / `var(...)` is passed through unchanged. `null` when unset,
	 * so the SCSS default (and the builtin `@each` per `data-badge-color`) takes over.
	 */
	protected readonly badgeColorVar = computed(() => resolveHubAccent(this.badgeColor()));

	/** True when a badge should be rendered (the `badge` input is set to anything but `null` / `false`). */
	protected readonly _hasBadge = computed(() => hasAvatarBadge(this.badge()));

	/** The badge's text content; empty for a plain dot (`badge` is `true` or an empty string). */
	protected readonly _badgeText = computed(() => avatarBadgeText(this.badge()));

	/** True when the badge is a plain dot (shown, but with no text content). */
	protected readonly _isDot = computed(() => this._hasBadge() && this._badgeText() === '');

	/**
	 * Fires when the avatar is clicked, or activated with Enter/Space while `interactive`.
	 * It carries the {@link Source} currently painting the avatar, and `null` when there is
	 * none: an avatar built only from projected content has nothing to report, and neither
	 * has one whose every source failed. The `null` is declared rather than leaked so a
	 * handler is told to expect it instead of tripping over an undefined payload.
	 */
	readonly clickOnAvatar = output<Source | null>();

	/** Wrapper around the projected content (`<ng-content>`), used to detect whether the consumer projected anything. */
	@ViewChild('customContent', { static: true }) private customContentRef?: ElementRef<HTMLElement>;

	/** True when the consumer projected custom content (an icon, SVG, image, …) into the avatar. */
	protected readonly hasCustomContent = signal(false);

	/** Inline style applied to the projected-content slot (honours `bgColor` / `fgColor` / `borderColor` / `style`). */
	protected readonly customContentStyle = computed<StyleObject>(() =>
		this.hasCustomContent() ? avatarCustomContentStyle(this.look()) : {}
	);

	isAlive = true;
	private stopWatching: (() => void) | null = null;

	/**
	 * Accessible name of the avatar image. An explicit `alt` wins; otherwise the person's
	 * `name` describes the picture, and with neither the image is decorative and the
	 * attribute stays empty. It must never fall back to the resolved source, or a screen
	 * reader announces the whole Gravatar URL instead of naming anyone.
	 */
	readonly avatarAlt = computed(() => this.customAlt() ?? this.initials() ?? '');

	/**
	 * The fallback chain, rebuilt whole from the source inputs and ordered by the priority the
	 * service is configured with. It is derived rather than patched entry by entry: walking
	 * `SimpleChanges` to add and remove sources reconstructed this same function by hand, and
	 * got it wrong at the edges — emptying the chain left the last resolved avatar on screen.
	 */
	private readonly sources = computed<Source[]>(() => {
		const declared: ReadonlyArray<readonly [AvatarSource, unknown]> = [
			[AvatarSource.FACEBOOK, this.facebook()],
			[AvatarSource.GRAVATAR, this.gravatar()],
			[AvatarSource.GITHUB, this.github()],
			[AvatarSource.CUSTOM, this.custom()],
			[AvatarSource.INITIALS, this.initials()],
			[AvatarSource.VALUE, this.value()]
		];

		return avatarSourceChain(
			declared,
			this.avatarService,
			(rawValue) => this.resolveSourceId(rawValue),
			(sourceType, sourceId) => this.sourceFactory.newInstance(sourceType, sourceId)
		);
	});

	/**
	 * Cursor into {@link sources}. Linked to the chain so a new chain restarts at its first
	 * usable entry, while a picture that fails to load — or a fetch that errors — advances it
	 * by hand. It legitimately sits past the end: that is the "nothing left to try" position.
	 */
	private readonly cursor = linkedSignal<Source[], number>({
		source: () => this.sources(),
		computation: (sources) => nextUsableSource(sources, 0, this.avatarService)
	});

	/**
	 * The source painting the avatar right now, and the only place the chain is indexed:
	 * the cursor sits outside it whenever nothing has resolved, so a raw read yields
	 * `undefined`. Anything that leaves the component gets the declared `null` instead.
	 */
	private readonly currentSource = computed<Source | null>(() => this.sources()[this.cursor()] ?? null);

	/** Picture the network came back with for an {@link AsyncSource}; cleared whenever the cursor moves. */
	private readonly asyncAvatarSrc = signal<string | null>(null);

	/**
	 * The picture painted right now — the source's own URL for a plain image source, the
	 * fetched one for an async source. `null` while the avatar is textual, unresolved, or
	 * still waiting for that response.
	 */
	protected readonly avatarSrc = computed<SafeUrl | null>(() => {
		const source = this.currentSource();
		if (!source || this.avatarService.isTextAvatar(source.sourceType)) {
			return null;
		}

		return source instanceof AsyncSource
			? this.asyncAvatarSrc()
			: this.sanitizer.bypassSecurityTrustUrl(source.getAvatar(this.requestedPixels()));
	});

	/** The initials (or raw value) painted right now; `null` while the avatar is a picture or unresolved. */
	protected readonly avatarText = computed<string | null>(() => {
		const source = this.currentSource();
		return source && this.avatarService.isTextAvatar(source.sourceType) ? source.getAvatar(+this.initialsSize()) : null;
	});

	/**
	 * Whether the {@link placeholder} itself failed to load. Linked to the input so a
	 * replacement gets its own chance; without the flag the browser re-requests the same
	 * dead URL on every error, because the error handler is what re-renders the image.
	 */
	private readonly placeholderFailed = linkedSignal<string | undefined, boolean>({
		source: () => this.placeholder(),
		computation: () => false
	});

	/** The placeholder to paint, or `null` when something else is painting or it has failed. */
	protected readonly placeholderSrc = computed<string | null>(() => {
		if (this.avatarSrc() || this.avatarText() || this.placeholderFailed()) {
			return null;
		}

		return this.placeholder() || null;
	});

	/** The placeholder is dressed as any other picture, so it lands where a real avatar would. */
	protected readonly placeholderStyle = computed<StyleObject>(() => avatarImageStyle(this.look()));

	/** Inline style of whatever is painted — initials and pictures are dressed differently. */
	protected readonly avatarStyle = computed<StyleObject>(() => {
		const source = this.currentSource();
		if (!source) {
			return {};
		}

		return this.avatarService.isTextAvatar(source.sourceType)
			? avatarInitialsStyle(this.look(), () => this.avatarService.getRandomColor(source.sourceId))
			: avatarImageStyle(this.look());
	});

	/** Inline size and shape of the avatar container. */
	protected readonly hostStyle = computed<StyleObject>(() => avatarContainerStyle(this.look()));

	constructor() {
		// The one step of the chain that cannot be derived: an async source has to leave the
		// component, comes back later and may never come back at all. Everything else about the
		// avatar is a function of the inputs and is computed; this bridges that function to the
		// network, and re-runs whenever the cursor lands on another source.
		effect(() => {
			const source = this.currentSource();
			untracked(() => {
				this.asyncAvatarSrc.set(null);
				if (source instanceof AsyncSource) {
					this.fetchAndProcessAsyncAvatar(source);
				}
			});
		});
	}

	onAvatarClicked(): void {
		this.clickOnAvatar.emit(this.currentSource());
	}

	/**
	 * Keyboard activation for the interactive avatar (Enter/Space). Inert unless
	 * `interactive` is enabled; prevents the default Space scroll.
	 *
	 * @param event Keyboard event from the container.
	 */
	onAvatarKeydown(event: Event): void {
		if (!this.interactive()) {
			return;
		}
		event.preventDefault();
		this.onAvatarClicked();
	}

	/**
	 * Detects projected content once it is available, and follows it from then on: it may arrive or
	 * leave later, under an `@if`. Runs after content init so the `<ng-content>` nodes are already
	 * in place; everything downstream derives from the flag.
	 */
	ngAfterContentInit(): void {
		const host = this.customContentRef?.nativeElement;

		if (host) {
			this.stopWatching = watchAvatarContent(host, (filled) => this.hasCustomContent.set(filled));
		}
	}

	/**
	 * The `size` input read as a CSS length. Exposed on the host as `--hub-avatar-size`
	 * so the badge (and any token-driven child) scales with the avatar, whatever unit it
	 * was sized in.
	 */
	readonly avatarSize = computed<AvatarSize>(() => resolveAvatarSize(this.size()));

	/**
	 * Pixels to ask a remote source for, and to advertise as the image's intrinsic size.
	 * A relative length is worth whatever the page makes of it, which only layout knows, so
	 * the default resolution is requested rather than a guess derived from an assumed root
	 * font size.
	 */
	protected readonly requestedPixels = computed<number>(() => this.avatarSize().pixels ?? DEFAULT_AVATAR_PIXELS);

	/**
	 * Retires the source painting the avatar and hands over to the next usable one. Bound to
	 * the image's `(error)`, which is how a picture that never loads gives up its turn.
	 */
	fetchAvatarSource(): void {
		const failedSource = untracked(this.currentSource);
		if (failedSource) {
			this.avatarService.markSourceAsFailed(failedSource);
		}

		this.cursor.set(nextUsableSource(untracked(this.sources), untracked(this.cursor) + 1, this.avatarService));
	}

	/**
	 * Retires a broken placeholder. Bound to the placeholder image's `(error)`: there is no
	 * further fallback, so the avatar goes back to painting nothing rather than looping on
	 * a URL that has already answered once with a failure.
	 */
	protected onPlaceholderError(): void {
		this.placeholderFailed.set(true);
	}

	/**
	 * The id a source input carries, as a plain string. A string is taken as it is; anything
	 * else — notably the `SafeUrl` a consumer may hand to `src` — is unwrapped through the
	 * sanitizer, and a value that is absent or unsafe drops its source from the chain.
	 */
	private resolveSourceId(rawValue: unknown): string | null {
		if (rawValue && typeof rawValue === 'string') {
			return rawValue;
		}

		return rawValue == null ? null : this.sanitizer.sanitize(SecurityContext.URL, rawValue as SafeValue);
	}

	ngOnDestroy(): void {
		this.isAlive = false;
		this.stopWatching?.();
	}

	/** The inputs the styles are worked out from. */
	private look(): AvatarLook {
		return {
			size: this.avatarSize(),
			round: this.round(),
			cornerRadius: this.cornerRadius(),
			textSizeRatio: this.textSizeRatio(),
			bgColor: this.bgColor(),
			fgColor: this.fgColor(),
			borderColor: this.borderColor(),
			autoColor: this.autoColor(),
			style: this.style()
		};
	}

	/**
	 * Fetch avatar image asynchronously.
	 *
	 * param {Source} source represents avatar source
	 * memberof HubAvatarComponent
	 */
	private fetchAndProcessAsyncAvatar(source: AsyncSource): void {
		if (this.avatarService.sourceHasFailedBefore(source)) {
			return;
		}

		this.avatarService
			.fetchAvatar(source.getAvatar(this.requestedPixels()))
			.pipe(
				takeWhile(() => this.isAlive),
				map((response) => source.processResponse(response, this.requestedPixels()))
			)
			.subscribe({
				// Both land after the pass that would have painted them, so under OnPush nothing
				// would repaint them — except that both end in a signal write the template depends
				// on, and that marks the view on its own. Hence no ChangeDetectorRef here.
				next: (avatarSrc) => this.asyncAvatarSrc.set(avatarSrc),
				error: () => this.fetchAvatarSource()
			});
	}
}
