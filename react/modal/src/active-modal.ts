import { createContext, useContext } from 'react';
import type { HubModalUpdatableOptions } from './types';

/**
 * The modal as its own content sees it. The content receives it as the `activeModal` prop, and
 * any component inside can ask for it with {@link useHubActiveModal}.
 *
 * `D` types the `data` of the options and `R` the value the modal closes with.
 */
export class HubActiveModal<D = unknown, R = any> {
	readonly #data: D;

	/** @param data - The `data` of the options, if any. */
	constructor(data: D = null as D) {
		this.#data = data;
	}

	/** The `data` the modal was opened with, or `null`. */
	get data(): D {
		return this.#data;
	}

	/** Updates options of the open modal. */
	update(options: HubModalUpdatableOptions): void {}
	/** Closes the modal, which resolves `HubModalRef.result` with this value. */
	close(result?: R): void {}
	/** Dismisses the modal, which rejects `HubModalRef.result` with this reason. */
	dismiss(reason?: any): void {}
}

/** Gives the components inside a modal the modal they are in. */
export const HubActiveModalContext = createContext<HubActiveModal<any, any> | null>(null);

/** Gives the components inside a modal the `data` it was opened with, or `null`. */
export const HUB_MODAL_DATA = createContext<unknown>(null);

/** The modal the component is in, or `null` outside one. */
export function useHubActiveModal<D = unknown, R = any>(): HubActiveModal<D, R> | null {
	return useContext(HubActiveModalContext) as HubActiveModal<D, R> | null;
}
