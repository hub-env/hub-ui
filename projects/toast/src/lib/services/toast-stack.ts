import type { HubToastConfig } from '../models/toast-config.types';

/** What the rules of the stack need to know of an open toast. */
export interface HubToastIdentity {
	/** Goes up with each toast. */
	toastId: number;
	/** One of the built-in types, or any other word. */
	type: string;
	/** Text of the body. */
	message: string;
}

/** The three sources of the lifecycle of a toast, whatever emits them. */
interface ToastSources {
	onShown$: { complete(): void };
	onHidden$: { next(value: void): void; complete(): void };
	onTap$: { complete(): void };
}

/** Whether a new call opens a toast, and which one has to make room for it. */
export type HubToastAdmission<T> = { open: true; evict?: T } | { open: false; existing?: T };

/** The options that carry a value. One left `undefined` must not erase the default under it. */
function definedOptions(options: Partial<HubToastConfig>): Partial<HubToastConfig> {
	return Object.fromEntries(Object.entries(options).filter(([, value]) => value !== undefined));
}

/**
 * The options of one toast: the defaults, what the application sets over them and what the call asks for.
 *
 * A toast that does not close by itself gets no `extendedTimeOut` unless its own call asks for one,
 * so that passing the pointer over it does not start a countdown.
 */
export function resolveHubToastConfig(
	defaults: HubToastConfig,
	override: Partial<HubToastConfig>,
	perCall: Partial<HubToastConfig> = {}
): HubToastConfig {
	const asked = definedOptions(perCall);
	const config = { ...defaults, ...definedOptions(override), ...asked };
	const stays = config.disableTimeOut === true || config.disableTimeOut === 'timeOut' || config.timeOut <= 0;
	return stays && asked.extendedTimeOut === undefined ? { ...config, extendedTimeOut: 0 } : config;
}

/** The open toast that says the same with the same type. */
export function findHubToast<T extends HubToastIdentity>(toasts: readonly T[], message: string, type: string): T | undefined {
	return toasts.find((toast) => toast.message === message && toast.type === type);
}

/**
 * Applies `preventDuplicates`, `maxOpened` and `autoDismiss` to a new call. The cap counts the whole
 * stack, and the toast evicted is the oldest one, whose place depends on the order of the stack.
 */
export function admitHubToast<T extends HubToastIdentity>(
	toasts: readonly T[],
	message: string,
	type: string,
	config: HubToastConfig
): HubToastAdmission<T> {
	const duplicate = config.preventDuplicates ? findHubToast(toasts, message, type) : undefined;
	if (duplicate) {
		return { open: false, existing: duplicate };
	}
	if (config.maxOpened <= 0 || toasts.length < config.maxOpened) {
		return { open: true };
	}
	return config.autoDismiss ? { open: true, evict: toasts[config.newestOnTop ? toasts.length - 1 : 0] } : { open: false };
}

/** The stack with one more toast, at the end the configuration asks for. */
export function insertHubToast<T>(toasts: readonly T[], toast: T, newestOnTop: boolean): T[] {
	return newestOnTop ? [toast, ...toasts] : [...toasts, toast];
}

/**
 * Closes the lifecycle of a toast that is leaving. All three complete, so no subscription outlives a
 * toast that can never emit again.
 */
export function endHubToastLifecycle(toast: ToastSources): void {
	toast.onHidden$.next();
	toast.onHidden$.complete();
	toast.onShown$.complete();
	toast.onTap$.complete();
}

/**
 * Paint level of each toast by id: the more recently opened, the higher. DOM order cannot decide it,
 * because with `newestOnTop` the newest comes first and would paint beneath its siblings.
 */
export function hubToastStackOrder(toasts: readonly { toastId: number }[]): Map<number, number> {
	const oldestFirst = [...toasts].sort((a, b) => a.toastId - b.toastId);
	return new Map(oldestFirst.map((toast, index) => [toast.toastId, index + 1]));
}
