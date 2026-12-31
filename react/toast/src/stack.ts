import { createContext } from 'react';
import { endHubToastLifecycle } from '../../../projects/toast/src/lib/services/toast-stack';
import type { HubToastData, HubToastEvent } from './types';

const told = new WeakSet<HubToastEvent>();

/**
 * Tells that a toast is on the page, only the first time it is asked to. It waits for the running code to
 * finish, so whoever opened the toast can subscribe first.
 */
export function tellShown(onShown: HubToastEvent): void {
	if (told.has(onShown)) return;
	told.add(onShown);
	queueMicrotask(() => onShown.next());
}

/** The open toasts of a page, and the corners that already have a container in it. */
export class ToastStack {
	#toasts: readonly HubToastData[] = [];
	#listeners = new Set<() => void>();
	/** The element of each corner that has one. */
	readonly containers = new Map<string, HTMLElement>();

	readonly subscribe = (listener: () => void): (() => void) => {
		this.#listeners.add(listener);
		return () => void this.#listeners.delete(listener);
	};

	readonly toasts = (): readonly HubToastData[] => this.#toasts;

	set(toasts: readonly HubToastData[]): void {
		this.#toasts = toasts;
		[...this.#listeners].forEach((listener) => listener());
	}

	readonly remove = (toastId: number): void => {
		const toast = this.#toasts.find((one) => one.toastId === toastId);
		if (!toast) return;
		endHubToastLifecycle(toast);
		this.set(this.#toasts.filter((one) => one.toastId !== toastId));
	};

	clear(): void {
		this.#toasts.forEach(endHubToastLifecycle);
		this.set([]);
	}
}

/** Every toast of the application is in the same stack, so `maxOpened` counts them all. */
export const commonToastStack = new ToastStack();

export const ToastStackContext = createContext(commonToastStack);
