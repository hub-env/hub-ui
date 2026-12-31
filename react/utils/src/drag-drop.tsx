import { useMemo, useSyncExternalStore, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createDragImageHolder, type DragImageResult } from '../../../projects/utils/src/lib/drag-drop/drag-image-core';
import { DragRegistry } from '../../../projects/utils/src/lib/drag-drop/drag-registry';
import type { ActiveDrag, DragRegistration, DragTarget } from '../../../projects/utils/src/lib/drag-drop/types';
import { hubOutlet, type HubOutlet } from './outlet';

export type { DragImageResult } from '../../../projects/utils/src/lib/drag-drop/drag-image-core';

/** What is being dragged and where it would land. */
export interface HubDragState {
	/** The drag currently in progress, or `null`. */
	readonly active: ActiveDrag | null;
	/** The current drop target, or `null`. */
	readonly target: DragTarget | null;
	/** Whether a drag is in progress. */
	readonly isDragging: boolean;
}

const IDLE: HubDragState = { active: null, target: null, isDragging: false };

/**
 * Coordinates drags between components that do not know each other, such as two lists that share a
 * group. The browser hides what is dragged until it is dropped, so they need a place to look.
 *
 * It only keeps the state of the drag; the collections are moved by their owners.
 */
export class HubDragDrop implements HubDragState {
	readonly #registry = new DragRegistry();
	readonly #listeners = new Set<() => void>();
	#state = IDLE;

	get active(): ActiveDrag | null {
		return this.#state.active;
	}

	get target(): DragTarget | null {
		return this.#state.target;
	}

	get isDragging(): boolean {
		return this.#state.isDragging;
	}

	/** Calls `listener` each time the drag changes. Returns the way to stop it. */
	readonly subscribe = (listener: () => void): (() => void) => {
		this.#listeners.add(listener);
		return () => void this.#listeners.delete(listener);
	};

	/** The state of the drag, the same object until something changes. */
	readonly getSnapshot = (): HubDragState => this.#state;

	/** Registers an owner so it can take part in drags between owners, and be a target of them. */
	readonly register = (registration: DragRegistration): void => this.#registry.register(registration);

	/** Removes an owner. Call it when the component goes away. */
	readonly unregister = (ownerId: string): void => this.#registry.unregister(ownerId);

	/** Starts a drag and forgets any previous target. */
	readonly begin = (drag: ActiveDrag): void => this.#set({ active: drag, target: null, isDragging: true });

	/** Changes the drop target while hovering, or clears it with `null`. */
	readonly setTarget = (target: DragTarget | null): void => {
		if (target !== this.#state.target) this.#set({ ...this.#state, target });
	};

	/** Ends the drag. */
	readonly end = (): void => this.#set(IDLE);

	/**
	 * Tells whether the active drag may be dropped on an owner. An owner always accepts its own
	 * items; another one accepts them only when both share the same group.
	 */
	readonly canDrop = (targetOwnerId: string): boolean => this.#registry.accepts(this.#state.active, targetOwnerId);

	/** Asks the owner an item came from to paint itself again, after another one took the item. */
	readonly refreshSource = (ownerId: string): void => this.#registry.refresh(ownerId);

	/** Asks the owner an item goes to to commit the drop, when the gesture is run by the other one. */
	readonly requestCommit = (ownerId: string): void => this.#registry.commit(ownerId);

	/** Finds the drop target under a point of the window, for gestures without native drag events. */
	readonly resolveTargetAt = (clientX: number, clientY: number): DragTarget | null =>
		this.#registry.targetAt(this.#state.active, clientX, clientY);

	#set(state: HubDragState): void {
		if (state === this.#state) return;
		this.#state = state;
		[...this.#listeners].forEach((listener) => listener());
	}
}

/** The coordinator every component of the page shares. */
export const hubDragDrop = new HubDragDrop();

/** The state of the drag in progress and the methods to drive it. The component follows its changes. */
export function useHubDragDrop(): HubDragState &
	Pick<
		HubDragDrop,
		| 'register'
		| 'unregister'
		| 'begin'
		| 'setTarget'
		| 'end'
		| 'canDrop'
		| 'refreshSource'
		| 'requestCommit'
		| 'resolveTargetAt'
	> {
	const state = useSyncExternalStore(hubDragDrop.subscribe, hubDragDrop.getSnapshot, () => IDLE);
	return useMemo(() => {
		const { register, unregister, begin, setTarget, end, canDrop, refreshSource, requestCommit, resolveTargetAt } =
			hubDragDrop;
		return {
			...state,
			register,
			unregister,
			begin,
			setTarget,
			end,
			canDrop,
			refreshSource,
			requestCommit,
			resolveTargetAt
		};
	}, [state]);
}

/**
 * Paints something out of sight so it can be used as a native drag image. Call it while handling
 * `dragstart`, pass its node to `dataTransfer.setDragImage` and destroy it on `dragend`.
 *
 * @param render Paints the preview.
 * @param context What `render` receives, for example `{ item }`.
 * @param container Element to paint in; without it, a holder is added to the body.
 * @param outlet Outlet that paints it. The last one of the page by default.
 * @returns The image and the way to remove it, or `null` when nothing is painted.
 */
export function createNativeDragImage<Context extends Record<string, unknown>>(
	render: (context: Context) => ReactNode,
	context: Context,
	container?: HTMLElement,
	outlet?: HubOutlet
): DragImageResult | null {
	if (typeof document === 'undefined') return null;
	const holder = container ? null : createDragImageHolder();
	const place = container ?? holder!;
	/* One destroyed a moment ago may still be there, and leave while this one is painted. */
	const before = new Set<Element>(place.children);
	/* The browser takes the picture before the event ends, so the content cannot wait for React. */
	const entry = flushSync(() => (outlet ?? hubOutlet()).open(render(context), place));
	const destroy = () => {
		entry.close();
		holder?.remove();
	};
	const node = Array.from(place.children).find((child) => !before.has(child)) as HTMLElement | undefined;
	if (node) return { node, destroy };
	destroy();
	return null;
}
