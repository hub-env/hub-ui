import type { ActiveDrag, DragRegistration, DragTarget } from './types';

/**
 * Owners that take part in drags, and the questions that can be asked about them.
 *
 * The drag in progress is not kept here: each framework holds it in what it can watch (a signal, an
 * external store) and hands it over with every question.
 */
export class DragRegistry {
	readonly #registrations = new Map<string, DragRegistration>();

	/** Adds an owner, or replaces the one with the same identifier. */
	register(registration: DragRegistration): void {
		this.#registrations.set(registration.ownerId, registration);
	}

	/** Forgets an owner. */
	unregister(ownerId: string): void {
		this.#registrations.delete(ownerId);
	}

	/**
	 * Tells whether a drag may be dropped on an owner. An owner always accepts its own items
	 * (in-owner reorder); a different owner accepts only when both share the same non-null group.
	 */
	accepts(active: ActiveDrag | null, targetOwnerId: string): boolean {
		if (!active) {
			return false;
		}
		if (targetOwnerId === active.sourceId) {
			return true;
		}
		const registration = this.#registrations.get(targetOwnerId);
		if (!registration) {
			return false;
		}
		const targetGroup = registration.group();
		return active.sourceGroup != null && targetGroup != null && active.sourceGroup === targetGroup;
	}

	/** Asks an owner to paint itself again. */
	refresh(ownerId: string): void {
		this.#registrations.get(ownerId)?.refresh?.();
	}

	/** Asks an owner to commit the pending drop as its destination. */
	commit(ownerId: string): void {
		this.#registrations.get(ownerId)?.commit?.();
	}

	/**
	 * Finds the drop target under a viewport point by hit-testing the DOM and asking the owner
	 * found there, which is the one that knows its own collections.
	 */
	targetAt(active: ActiveDrag | null, clientX: number, clientY: number): DragTarget | null {
		if (typeof document === 'undefined') {
			return null;
		}
		const element = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
		const hostEl = element?.closest('[data-hub-drag-owner]') as HTMLElement | null;
		const ownerId = hostEl?.getAttribute('data-hub-drag-owner');
		if (!element || !ownerId || !this.accepts(active, ownerId)) {
			return null;
		}
		return this.#registrations.get(ownerId)?.resolveTarget?.(element, clientX, clientY) ?? null;
	}
}
