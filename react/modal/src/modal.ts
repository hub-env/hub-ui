import { useMemo } from 'react';
import { hubOutlet, useHubOutlet, type HubOutlet, type HubStream } from 'react-hub-ui-utils';
import { commonModalConfig, useHubModalConfig, type HubModalConfig } from './config';
import type { HubModalRef } from './ref';
import { commonModalStack, type ModalStack } from './stack';
import type { HubModalContent, HubModalOptions } from './types';

/** Opens modals with the default options of the application. */
export interface HubModal {
	/**
	 * Opens a modal on top of the ones already open.
	 *
	 * `C` is what the content component gives to its `ref`, `R` the value the modal closes with and
	 * `D` the `data` of the options.
	 */
	open<C = any, R = any, D = unknown>(content: HubModalContent<C>, options?: HubModalOptions<D>): HubModalRef<C, R>;
	/** Gives the open modals every time one opens or leaves. */
	readonly activeInstances: HubStream<HubModalRef[]>;
	/** Dismisses every open modal with this reason. */
	dismissAll(reason?: any): void;
	/** Whether any modal is open. */
	hasOpenModals(): boolean;
}

/** A modal service over a stack, which paints in the outlet asked for when there is one. */
export function modalService(config: HubModalConfig, stack: ModalStack, outlet: () => HubOutlet = hubOutlet): HubModal {
	return {
		open: (content, options) => stack.open(content, { ...config, ...options }, outlet()),
		get activeInstances() {
			return stack.activeInstances;
		},
		dismissAll: (reason) => stack.dismissAll(reason),
		hasOpenModals: () => stack.hasOpenModals()
	};
}

/** The modal service outside a component. What it opens shares the stack of the application. */
export function createHubModal(config: HubModalConfig = commonModalConfig): HubModal {
	return modalService(config, commonModalStack);
}

/** The modal service, with the closest defaults and `HubOutletProvider`. */
export function useHubModal(): HubModal {
	const config = useHubModalConfig();
	const outlet = useHubOutlet();
	return useMemo(() => modalService(config, commonModalStack, outlet), [config, outlet]);
}
