import { useContext, useMemo, useSyncExternalStore } from 'react';
import { HubEmitter, hubOutlet, hubStreamOf, useHubOutlet, type HubOutlet, type HubStream } from 'react-hub-ui-utils';
import type { HubToastConfig, HubToastType } from '../../../projects/toast/src/lib/models/toast-config.types';
import { admitHubToast, insertHubToast } from '../../../projects/toast/src/lib/services/toast-stack';
import { createHubToastConfig, HUB_TOAST_CONFIG } from './config';
import { MountedToastContainer } from './container';
import { commonToastStack, tellShown, ToastStackContext, type ToastStack } from './stack';
import type { HubToastData, HubToastEvent, HubToastRef } from './types';

/** Shows and removes toasts. */
export interface HubToastApi {
	/** The open toasts. */
	readonly toasts: readonly HubToastData[];
	/** Shows a success toast. */
	success(message: string, title?: string, config?: Partial<HubToastConfig>): HubToastRef;
	/** Shows an error toast. */
	error(message: string, title?: string, config?: Partial<HubToastConfig>): HubToastRef;
	/** Shows a warning toast. */
	warning(message: string, title?: string, config?: Partial<HubToastConfig>): HubToastRef;
	/** Shows an informational toast. */
	info(message: string, title?: string, config?: Partial<HubToastConfig>): HubToastRef;
	/** Shows a toast of any type, which colours it and is written in `data-type`. */
	show(message: string, title?: string, config?: Partial<HubToastConfig>, type?: HubToastType | (string & {})): HubToastRef;
	/** Removes one toast. */
	remove(toastId: number): void;
	/** Removes every toast, in every corner. */
	clear(): void;
}

let nextId = 0;

function ended(): HubEmitter<void> {
	const stream = new HubEmitter<void>();
	stream.complete();
	return stream;
}

function droppedRef(): HubToastRef {
	return {
		toastId: -1,
		dropped: true,
		onShown: ended(),
		onHidden: hubStreamOf<void>(undefined),
		onTap: ended(),
		manualClose: () => undefined,
		resetTimeout: () => undefined
	};
}

/** The same source without the methods that feed it. */
const readOnly = (source: HubToastEvent): HubStream<void> => ({
	subscribe: (next, complete) => source.subscribe(next, complete)
});

function toastRef(stack: ToastStack, { toastId, onShown$, onHidden$, onTap$ }: HubToastData): HubToastRef {
	return {
		toastId,
		dropped: false,
		onShown: readOnly(onShown$),
		onHidden: readOnly(onHidden$),
		onTap: readOnly(onTap$),
		manualClose: () => stack.remove(toastId),
		resetTimeout: () =>
			stack.set(
				stack.toasts().map((one) => (one.toastId === toastId ? { ...one, restartToken: one.restartToken + 1 } : one))
			)
	};
}

/** Puts in the body the container of a corner, the first time a toast asks for it. Says whether it did. */
function mountContainer(stack: ToastStack, position: string, outlet: () => HubOutlet): boolean {
	if (typeof document === 'undefined' || stack.containers.get(position)?.isConnected) return false;
	const host = document.createElement('hub-toast-container');
	host.className = `hub-toast-container ${position}`;
	document.body.appendChild(host);
	stack.containers.set(position, host);
	outlet().open(<MountedToastContainer stack={stack} position={position} host={host} />, host);
	return true;
}

export function toastApi(stack: ToastStack, override: Partial<HubToastConfig>, outlet: () => HubOutlet): HubToastApi {
	const options = createHubToastConfig(override);

	const show: HubToastApi['show'] = (message, title = '', config = {}, type = 'info') => {
		const resolved = options.resolve(config);
		const admission = admitHubToast(stack.toasts(), message, type, resolved);
		if (!admission.open) return admission.existing ? toastRef(stack, admission.existing) : droppedRef();
		if (admission.evict) stack.remove(admission.evict.toastId);

		const data: HubToastData = {
			toastId: ++nextId,
			type,
			message,
			title,
			config: resolved,
			onShown$: new HubEmitter<void>(),
			onHidden$: new HubEmitter<void>(),
			onTap$: new HubEmitter<void>(),
			restartToken: 0
		};
		stack.set(insertHubToast(stack.toasts(), data, resolved.newestOnTop));
		/*
		 * In a corner that is already on the page, the toast is shown before this returns, as in Angular:
		 * nobody has been able to subscribe, and only the first toast of each corner is heard.
		 */
		if (!mountContainer(stack, resolved.positionClass, outlet)) tellShown(data.onShown$);
		return toastRef(stack, data);
	};

	return {
		get toasts() {
			return stack.toasts();
		},
		success: (message, title, config) => show(message, title, config, 'success'),
		error: (message, title, config) => show(message, title, config, 'error'),
		warning: (message, title, config) => show(message, title, config, 'warning'),
		info: (message, title, config) => show(message, title, config, 'info'),
		show,
		remove: stack.remove,
		clear: () => stack.clear()
	};
}

/**
 * The toasts from anywhere: an HTTP client, a store, a plain function. It shares the stack with
 * `useHubToast`; the options are the ones given here.
 */
export function createHubToast(config: Partial<HubToastConfig> = {}): HubToastApi {
	return toastApi(commonToastStack, config, hubOutlet);
}

/** Shows toasts, with the options of the closest `HubToastProvider`. */
export function useHubToast(): HubToastApi {
	const config = useContext(HUB_TOAST_CONFIG);
	const stack = useContext(ToastStackContext);
	const outlet = useHubOutlet();
	/* Whoever reads `toasts` while painting has to paint again when they change. */
	useSyncExternalStore(stack.subscribe, stack.toasts, stack.toasts);
	return useMemo(() => toastApi(stack, config, outlet), [stack, config, outlet]);
}
