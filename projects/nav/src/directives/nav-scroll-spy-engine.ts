/** What a scroll spy reads from whoever owns it. Each is asked for when it is needed. */
export interface NavScrollSpyHost {
	/** Element that holds the sections. */
	element(): HTMLElement;
	offset(): number;
	sectionSelector(): string;
	scrollContainer(): HTMLElement | null;
	clickSettleMs(): number;
	activeId(): string | null;
	/** A new section is under the reader, or was asked for. */
	change(id: string): void;
	/** Runs work that should not wake the framework up. */
	quietly(work: () => void): void;
	/** Runs work whose changes the framework has to see. */
	loudly(work: () => void): void;
}

/**
 * Slack for "the container has nothing left to scroll". Fractional layouts and zoom leave the
 * last pixel or two unreachable.
 */
const END_SLACK_PX = 2;

const idOf = (element: HTMLElement): string | null =>
	element.getAttribute('data-hub-nav-scroll-spy-section') ?? element.id ?? null;

/** Tracks which section is under the reader, with `IntersectionObserver`. */
export class NavScrollSpyEngine {
	private observer: IntersectionObserver | null = null;
	/** Sections currently inside the observation band. */
	private readonly intersecting = new Set<HTMLElement>();
	private detachScroll?: () => void;
	private detachIntent?: () => void;
	/**
	 * Section the reader asked for, which outranks the geometry until they scroll on their own:
	 * near the end of a page several sections share the last screen.
	 */
	private pinnedId: string | null = null;
	/** Whether the quiet period after a click is still running. */
	private settling = false;
	private settleTimer?: ReturnType<typeof setTimeout>;

	constructor(private readonly host: NavScrollSpyHost) {}

	/** Starts observing once the sections have been laid out. */
	schedule(): void {
		this.host.quietly(() => {
			requestAnimationFrame(() => {
				requestAnimationFrame(() => {
					this.host.loudly(() => this.observe());
				});
			});
		});
	}

	destroy(): void {
		this.observer?.disconnect();
		this.observer = null;
		this.intersecting.clear();
		this.detachScroll?.();
		this.detachScroll = undefined;
		this.detachIntent?.();
		this.detachIntent = undefined;
		this.pinnedId = null;
		clearTimeout(this.settleTimer);
		this.settling = false;
	}

	/**
	 * Scrolls to a tracked section by id.
	 *
	 * @returns `true` when the target exists and scroll was requested.
	 */
	scrollTo(sectionId: string, behavior: ScrollBehavior = 'smooth'): boolean {
		const target = this.sections().find((element) => idOf(element) === sectionId);
		if (!target) {
			return false;
		}

		this.pin(sectionId);

		if (sectionId !== this.host.activeId()) {
			this.host.change(sectionId);
		}

		this.scrollToElement(target, behavior);
		return true;
	}

	/** Holds a section as the answer, and starts the window in which gestures do not undo it. */
	private pin(sectionId: string): void {
		this.pinnedId = sectionId;
		clearTimeout(this.settleTimer);

		const settle = this.host.clickSettleMs();

		this.settling = settle > 0;
		if (this.settling) {
			this.settleTimer = setTimeout(() => {
				this.settling = false;
			}, settle);
		}
	}

	/**
	 * Scrolls one container. Not `scrollIntoView`, which scrolls every ancestor that can and
	 * takes no offset.
	 */
	private scrollToElement(target: HTMLElement, behavior: ScrollBehavior): void {
		const scroller = this.scroller();
		const targetTop = target.getBoundingClientRect().top;

		if (!scroller || scroller === document.scrollingElement) {
			window.scrollTo({ top: Math.max(0, window.scrollY + targetTop - this.host.offset()), behavior });
			return;
		}

		const top = scroller.scrollTop + targetTop - scroller.getBoundingClientRect().top - this.host.offset();
		scroller.scrollTo({ top: Math.max(0, top), behavior });
	}

	private observe(): void {
		this.destroy();

		const sections = this.sections();
		if (sections.length === 0) {
			return;
		}

		this.observer = new IntersectionObserver((entries) => this.handleEntries(entries), {
			root: null,
			rootMargin: `-${this.host.offset()}px 0px -55% 0px`,
			threshold: [0.05, 0.2, 0.4, 0.6, 0.8]
		});

		sections.forEach((section) => this.observer?.observe(section));
		this.observeScrollEnd();
	}

	/** No intersection announces the end of the container: nothing moves, so nothing fires. */
	private observeScrollEnd(): void {
		const scroller = this.scroller();
		const target: EventTarget = scroller === document.scrollingElement ? window : (scroller ?? window);
		let queued = false;

		const onScroll = () => {
			if (queued) {
				return;
			}

			queued = true;
			requestAnimationFrame(() => {
				queued = false;
				this.host.loudly(() => this.syncActiveSection());
			});
		};

		this.host.quietly(() => target.addEventListener('scroll', onScroll, { passive: true }));
		this.detachScroll = () => target.removeEventListener('scroll', onScroll);
		this.observeReaderIntent();
	}

	/**
	 * A wheel, a drag or a key is the reader taking over; a scroll is anybody, including the
	 * smooth scroll a click starts.
	 */
	private observeReaderIntent(): void {
		const release = () => {
			if (!this.settling) {
				this.pinnedId = null;
			}
		};
		const events: Array<keyof WindowEventMap> = ['wheel', 'touchmove', 'keydown'];

		this.host.quietly(() => events.forEach((name) => window.addEventListener(name, release, { passive: true })));
		this.detachIntent = () => events.forEach((name) => window.removeEventListener(name, release));
	}

	private sections(): HTMLElement[] {
		return Array.from(this.host.element().querySelectorAll(this.host.sectionSelector())).filter(
			(node): node is HTMLElement => node instanceof HTMLElement
		);
	}

	private handleEntries(entries: IntersectionObserverEntry[]): void {
		for (const entry of entries) {
			const section = entry.target as HTMLElement;

			if (entry.isIntersecting) {
				this.intersecting.add(section);
			} else {
				this.intersecting.delete(section);
			}
		}

		this.syncActiveSection();
	}

	/**
	 * The topmost section of the band wins, not the largest slice, and at the end of the scroll
	 * the last one does, because the final sections never reach the band.
	 */
	private syncActiveSection(): void {
		if (this.pinnedId) {
			return;
		}

		const sections = this.sections();

		if (sections.length === 0) {
			return;
		}

		const chosen = this.atEnd()
			? sections[sections.length - 1]
			: [...this.intersecting].sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0];

		if (!chosen) {
			return;
		}

		const id = idOf(chosen);
		if (id && id !== this.host.activeId()) {
			this.host.change(id);
		}
	}

	private atEnd(): boolean {
		const scroller = this.scroller();

		return !!scroller && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - END_SLACK_PX;
	}

	/** The declared container, or the nearest scrolling ancestor, or the document's scroller. */
	private scroller(): HTMLElement | null {
		const declared = this.host.scrollContainer();
		if (declared) {
			return declared;
		}

		let node: HTMLElement | null = this.host.element().parentElement;

		while (node) {
			const overflowY = getComputedStyle(node).overflowY;

			if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) {
				return node;
			}

			node = node.parentElement;
		}

		return (document.scrollingElement as HTMLElement | null) ?? null;
	}
}
