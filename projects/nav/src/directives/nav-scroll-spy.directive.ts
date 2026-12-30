import { isPlatformBrowser } from '@angular/common';
import {
	AfterViewInit,
	Directive,
	ElementRef,
	NgZone,
	OnDestroy,
	PLATFORM_ID,
	computed,
	effect,
	inject,
	input,
	output,
	signal
} from '@angular/core';
import { HubNavComponent } from '../components/nav/nav.component';
import { HubNavItem } from '../models/nav-item.model';
import { NavScrollSpyEngine } from './nav-scroll-spy-engine';

/**
 * Scroll spy container directive that tracks the currently visible section and
 * emits section changes using `IntersectionObserver`.
 */
@Directive({
	selector: '[hubNavScrollSpy]',
	standalone: true,
	exportAs: 'hubNavScrollSpy'
})
export class HubNavScrollSpyDirective implements AfterViewInit, OnDestroy {
	/** Enables or disables section tracking. */
	readonly enabled = input<boolean>(true, { alias: 'hubNavScrollSpy' });

	/** Top offset in pixels to compensate sticky headers. */
	readonly offset = input<number>(120);

	/** CSS selector used to locate section elements inside the host container. */
	readonly sectionSelector = input<string>('[data-hub-nav-scroll-spy-section]');

	/**
	 * The nav this spy answers for. Bound, the two halves join up: the section under the
	 * reader marks the matching entry — by `id` or by `fragment`, and without writing a
	 * URL — and a click on an entry scrolls here.
	 *
	 * Left unbound the spy only reports through `activeSectionChange`, which is what
	 * every consumer then had to turn into a mark by hand.
	 */
	readonly nav = input<HubNavComponent | null>(null);

	/**
	 * The element these sections actually scroll in, when it is not the one the spy would
	 * find by walking up from them — an application shell that scrolls its own column,
	 * a container that only becomes scrollable once its content arrives.
	 *
	 * It is also what `scrollTo` moves. The old implementation asked the browser to bring
	 * the section into view, and the browser obliges by scrolling every ancestor that can
	 * scroll: the shell slid under its own header, and a page inside an overflowing
	 * wrapper travelled sideways.
	 */
	readonly scrollContainer = input<HTMLElement | null>(null);

	/**
	 * How long, in milliseconds, a click's answer survives the reader appearing to
	 * take over.
	 *
	 * A click already pins the section it asked for until the reader scrolls under their
	 * own steam — but the smooth scroll it starts passes under the pointer, and one
	 * notch of a wheel or a stray touch hands the question straight back to the geometry
	 * mid-flight, landing the mark somewhere between where they were and where they
	 * asked to be. During this window those events are ignored.
	 *
	 * `0`, the default, keeps the previous behaviour. Consumers that hit this settled on
	 * roughly a second.
	 */
	readonly clickSettleMs = input<number>(0);

	/** Emits the active section id whenever it changes. */
	readonly activeSectionChange = output<string>();

	private readonly el = inject(ElementRef<HTMLElement>);
	private readonly zone = inject(NgZone);

	/** Section tracking relies on browser-only APIs (rAF, IntersectionObserver); inert on the server. */
	private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

	/** The observing, shared with the other renderers of the nav. */
	private readonly engine = new NavScrollSpyEngine({
		element: () => this.el.nativeElement,
		offset: () => this.offset(),
		sectionSelector: () => this.sectionSelector(),
		scrollContainer: () => this.scrollContainer(),
		clickSettleMs: () => this.clickSettleMs(),
		activeId: () => this.activeId(),
		change: (id) => {
			this.activeId.set(id);
			this.activeSectionChange.emit(id);
		},
		quietly: (work) => this.zone.runOutsideAngular(work),
		loudly: (work) => this.zone.run(work)
	});

	private activeId = signal<string | null>(null);
	private initialized = signal<boolean>(false);

	/** Current active section id (readonly signal). */
	readonly activeSectionId = computed(() => this.activeId());

	private readonly configEffect = effect(() => {
		if (!this.initialized()) {
			return;
		}

		const isEnabled = this.enabled();
		const topOffset = this.offset();
		const selector = this.sectionSelector();
		// A new container is a new element to listen on, so the observer is rebuilt for it.
		const container = this.scrollContainer();
		void topOffset;
		void selector;
		void container;

		if (!isEnabled) {
			this.engine.destroy();
			return;
		}

		this.scheduleInit();
	});

	/**
	 * Marks the bound nav's entry for the section under the reader.
	 *
	 * Through the nav's own `activeItemId` rather than a URL: naming a section by
	 * replacing the URL is a documentation-site convention, not a general one, and it
	 * costs a router navigation and a history entry per section the reader passes.
	 */
	private readonly navMarkEffect = effect(() => {
		this.nav()?.activeItemId.set(this.activeId());
	});

	/**
	 * Scrolls here when an entry of the bound nav is clicked.
	 *
	 * The entry names its section through `fragment` or, failing that, its own `id`.
	 * An entry that names no tracked section is left alone — a link to another page
	 * still navigates, and nothing here interferes.
	 */
	private readonly navClickEffect = effect((onCleanup) => {
		const nav = this.nav();

		if (!nav) {
			return;
		}

		const subscription = nav.itemClick.subscribe((item: HubNavItem) => this.scrollTo(item.fragment ?? item.id));

		onCleanup(() => {
			subscription.unsubscribe();
			nav.activeItemId.set(null);
		});
	});

	/** @inheritDoc */
	ngAfterViewInit(): void {
		this.initialized.set(true);
		if (this.enabled()) {
			this.scheduleInit();
		}
	}

	/** @inheritDoc */
	ngOnDestroy(): void {
		this.engine.destroy();
	}

	/**
	 * Scrolls to a tracked section by id.
	 *
	 * @param sectionId - Target section id.
	 * @param behavior - Native scroll behavior.
	 * @returns `true` when the target exists and scroll was requested.
	 */
	scrollTo(sectionId: string, behavior: ScrollBehavior = 'smooth'): boolean {
		return this.engine.scrollTo(sectionId, behavior);
	}

	private scheduleInit(): void {
		if (this.isBrowser) {
			this.engine.schedule();
		}
	}
}
