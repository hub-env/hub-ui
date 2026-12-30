import { createHubLoadingBar, type HubLoadingBarApi } from './bar-service';

/** Key that, set in the options of a request, hides it from the loading bar. */
export const HUB_LOADING_BAR_SKIP: unique symbol = Symbol('hubLoadingBarSkip');

/**
 * Hides one request from the loading bar: a poll, a heartbeat, an autosave.
 *
 * ```ts
 * api('/api/notifications', withoutHubLoadingBar());
 * ```
 *
 * @param init Options of the request to extend.
 */
export function withoutHubLoadingBar(init: RequestInit = {}): RequestInit & { [HUB_LOADING_BAR_SKIP]: true } {
	return { ...init, [HUB_LOADING_BAR_SKIP]: true };
}

/**
 * Wraps `fetch`, or any function with its shape, so the loading bar stays up while each request is
 * pending. It completes when the response arrives, fails or is aborted; reading the body is not
 * counted.
 *
 * ```ts
 * export const api = hubLoadingBarInterceptor(fetch);
 * ```
 *
 * @param next Function that makes the request. The `fetch` of the platform by default.
 * @param bar Bar to drive. The one of the page by default.
 */
export function hubLoadingBarInterceptor(
	next: typeof fetch = (input, init) => fetch(input, init),
	bar: HubLoadingBarApi = createHubLoadingBar()
): typeof fetch {
	return async (input, init) => {
		if ((init as { [HUB_LOADING_BAR_SKIP]?: boolean } | undefined)?.[HUB_LOADING_BAR_SKIP]) return next(input, init);
		bar.start();
		try {
			return await next(input, init);
		} finally {
			bar.complete();
		}
	};
}
