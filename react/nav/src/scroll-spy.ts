import { useCallback, useEffect, useRef, useState, type RefCallback, type RefObject } from 'react';
import { useHubEvent, useHubLayoutEffect } from 'react-hub-ui-utils';
import { NavScrollSpyEngine } from '../../../projects/nav/src/directives/nav-scroll-spy-engine';
import type { HubNavHandle } from './nav';
import type { HubNavStateStore } from './state';

/** Options of {@link useHubNavScrollSpy}. */
export interface HubNavScrollSpyOptions {
	/** Pixels taken by sticky headers at the top. @default 120 */
	offset?: number;
	/** CSS selector of the sections inside the container. @default '[data-hub-nav-scroll-spy-section]' */
	sectionSelector?: string;
	/** Nav to mark and whose presses scroll here: its `ref`, or what it holds. @default null */
	nav?: HubNavHandle | RefObject<HubNavHandle | null> | null;
	/** Element the sections scroll in, when it is not the nearest scrolling ancestor. @default null */
	scrollContainer?: HTMLElement | null;
	/** Milliseconds during which the gestures of the reader do not undo a press. @default 0 */
	clickSettleMs?: number;
	/** Called with the id of the section under the reader. */
	onActiveSectionChange?: (id: string) => void;
}

/** What {@link useHubNavScrollSpy} gives. */
export interface HubNavScrollSpy<T extends HTMLElement> {
	/** Attaches the spy to the element that holds the sections. */
	ref: RefCallback<T>;
	/** Section under the reader, or `null` before the first one. */
	activeSectionId: string | null;
	/** Scrolls to a section. Gives `false` when there is none with that id. */
	scrollTo(sectionId: string, behavior?: ScrollBehavior): boolean;
}

/**
 * Tracks the section under the reader.
 *
 * ```tsx
 * const spy = useHubNavScrollSpy(true, { nav });
 * <div ref={spy.ref}>…</div>
 * ```
 *
 * @param enabled Turns the tracking on and off.
 * @param options Offset, sections, nav and container.
 */
export function useHubNavScrollSpy<T extends HTMLElement = HTMLElement>(
	enabled = true,
	{
		offset = 120,
		sectionSelector = '[data-hub-nav-scroll-spy-section]',
		nav = null,
		scrollContainer = null,
		clickSettleMs = 0,
		onActiveSectionChange
	}: HubNavScrollSpyOptions = {}
): HubNavScrollSpy<T> {
	const [element, setElement] = useState<T | null>(null);
	const [activeSectionId, setActive] = useState<string | null>(null);
	const current = useRef({ element, offset, sectionSelector, scrollContainer, clickSettleMs, activeSectionId });
	const alive = useRef(false);
	useHubLayoutEffect(() => {
		Object.assign(current.current, { element, offset, sectionSelector, scrollContainer, clickSettleMs });
	});
	const notify = useHubEvent(onActiveSectionChange);
	const [engine] = useState(
		() =>
			new NavScrollSpyEngine({
				element: () => current.current.element!,
				offset: () => current.current.offset,
				sectionSelector: () => current.current.sectionSelector,
				scrollContainer: () => current.current.scrollContainer,
				clickSettleMs: () => current.current.clickSettleMs,
				activeId: () => current.current.activeSectionId,
				change: (id) => {
					current.current.activeSectionId = id;
					setActive(id);
					notify(id);
				},
				quietly: (work) => work(),
				/* A frame asked for before the spy left the page must not start it again. */
				loudly: (work) => {
					if (alive.current) work();
				}
			})
	);

	useEffect(() => {
		if (!element || !enabled) return;
		alive.current = true;
		engine.schedule();
		return () => {
			alive.current = false;
			engine.destroy();
		};
	}, [engine, element, enabled, offset, sectionSelector, scrollContainer]);

	/*
	 * A ref is read after every paint, as the nav it points to can appear later than the spy. What is bound is the
	 * state of the nav: its handle is a new object in every paint of an application that writes the ref inline.
	 */
	const handle = useRef<HubNavHandle | null>(null);
	const [bound, setBound] = useState<HubNavStateStore | null>(null);
	useEffect(() => {
		handle.current = nav && 'current' in nav ? nav.current : nav;
		setBound(handle.current?.state ?? null);
	});

	useEffect(() => {
		handle.current?.setActiveItemId(activeSectionId);
	}, [bound, activeSectionId]);

	const scrollTo = useCallback(
		(sectionId: string, behavior?: ScrollBehavior) =>
			current.current.element ? engine.scrollTo(sectionId, behavior) : false,
		[engine]
	);

	useEffect(() => {
		if (!handle.current) return;
		/* Kept now: on the way out the nav may be gone already. */
		const { setActiveItemId, subscribeItemClick } = handle.current;
		const stop = subscribeItemClick((item) => scrollTo(item.fragment ?? item.id));
		return () => {
			stop();
			setActiveItemId(null);
		};
	}, [bound, scrollTo]);

	return { ref: setElement, activeSectionId, scrollTo };
}

/** Attribute that marks a section for the spy. */
const SECTION = 'data-hub-nav-scroll-spy-section';

/**
 * Marks an element as a section the spy tracks.
 *
 * @param sectionId Id of the section; the `id` of the element by default.
 * @returns The props of the element.
 */
export function useHubNavScrollSpySection(sectionId?: string | null): {
	ref: RefCallback<HTMLElement>;
	'data-hub-nav-scroll-spy-section'?: string;
} {
	const [element, setElement] = useState<HTMLElement | null>(null);

	useHubLayoutEffect(() => {
		const id = sectionId || element?.id;
		if (id) element?.setAttribute(SECTION, id);
		else element?.removeAttribute(SECTION);
	});

	return sectionId ? { ref: setElement, [SECTION]: sectionId } : { ref: setElement };
}
