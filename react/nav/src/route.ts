import { createContext, useContext, useMemo, useSyncExternalStore } from 'react';
import type { HubNavItem } from '../../../projects/nav/src/models/nav-item.model';

/** Where the application is, as the nav needs to know it. */
export interface NavRoute {
	/** Path with query and fragment. */
	url: string;
	/** Whether the last change of the URL replaced the history entry. */
	replaced: boolean;
}

/** Route given to the closest nav or list. */
export const NavRouteContext = createContext<NavRoute | null>(null);

function followLocation(listener: () => void): () => void {
	window.addEventListener('popstate', listener);
	window.addEventListener('hashchange', listener);
	return () => {
		window.removeEventListener('popstate', listener);
		window.removeEventListener('hashchange', listener);
	};
}

const location = () => window.location.pathname + window.location.search + window.location.hash;

/**
 * The route of this component: the one it was given, the one of the closest nav or, without any,
 * the address of the page.
 */
export function useNavRoute(url?: string, replaced?: boolean): NavRoute {
	const above = useContext(NavRouteContext);
	const page = useSyncExternalStore(followLocation, location, () => '');
	const current = url ?? above?.url ?? page;
	const isReplaced = url === undefined ? (above?.replaced ?? false) : (replaced ?? false);

	return useMemo(() => ({ url: current, replaced: isReplaced }), [current, isReplaced]);
}

/** The `href` of an entry: its route, its query parameters and its fragment. */
export function navHref(item: HubNavItem): string {
	const segments = Array.isArray(item.route) ? item.route.join('/') : (item.route ?? '');
	/* A `?` or a `#` of a segment is part of its name, as for the router of Angular. */
	const path = encodeURI(`/${segments}`.replace(/\/{2,}/g, '/'))
		.replace(/\?/g, '%3F')
		.replace(/#/g, '%23');
	const query = new URLSearchParams(item.queryParams).toString();
	const fragment = item.fragment ? `#${encodeURI(item.fragment)}` : '';

	return `${path}${query ? `?${query}` : ''}${fragment}`;
}
