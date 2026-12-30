/** Absolute route path of a panel link, or `null` when there is none. */
export function panelRoute(link: string | string[] | null | undefined): string | null {
	if (!link) {
		return null;
	}
	let route = (Array.isArray(link) ? link : [link]).join('/').replace(/\/\/+/g, '/');
	if (route.charAt(0) === '.') {
		route = route.substring(1);
	}
	return route.charAt(0) !== '/' ? `/${route}` : route;
}

/** Query params serialised as `key=value&…`, or `null` when empty. */
export function panelQueryString(params: Record<string, unknown> | null | undefined): string | null {
	if (!params || !Object.keys(params).length) {
		return null;
	}
	return Object.entries(params)
		.map(([key, value]) => `${key}=${value}`)
		.join('&');
}

/** Route path plus query string, or `null` when the panel is not routed. */
export function panelFullRoute(
	link: string | string[] | null | undefined,
	params: Record<string, unknown> | null | undefined
): string | null {
	const route = panelRoute(link);
	const query = route ? panelQueryString(params) : null;
	return query ? `${route}?${query}` : route;
}

/** Whether a URL is the one of a routed panel, comparing the query only under `'full'`. */
export function urlMatchesPanel(
	url: string,
	pathMatch: 'route' | 'full',
	link: string | string[],
	params: Record<string, unknown> | null | undefined
): boolean {
	const [route, queryString] = url.split('?');
	if (pathMatch !== 'full') {
		return route === panelRoute(link);
	}
	const current = queryString?.trim() ? `${route}?${queryString.trim()}` : route;
	return current === panelFullRoute(link, params);
}
