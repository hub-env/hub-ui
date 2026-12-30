import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { BreadcrumbItem } from '../../../projects/breadcrumbs/src/lib/models/breadcrumb-item';
import { toBreadcrumbItem } from '../../../projects/breadcrumbs/src/lib/models/breadcrumb-trail';

/**
 * A route matched by your router. The ones of `useMatches()` of React Router fit. The crumb of a
 * route is what it declares in `handle.breadcrumb`.
 */
export interface HubBreadcrumbMatch {
	/** URL of the route, the parents included. */
	pathname: string;
	/** Static data of the route. `breadcrumb` is a label, a function of the data, or an object. */
	handle?: unknown;
	/** What the loader of the route returned. */
	loaderData?: unknown;
	/** The same, under its older name. */
	data?: unknown;
}

/**
 * Builds the trail from the matches of a router, the outermost first. Routes with no
 * `handle.breadcrumb` add no crumb.
 */
export function createHubBreadcrumbs(matches: readonly HubBreadcrumbMatch[]): BreadcrumbItem[] {
	return matches.flatMap((match) => {
		const config = (match.handle as { breadcrumb?: any } | undefined)?.breadcrumb;
		return config ? [toBreadcrumbItem(config, match.loaderData ?? match.data ?? {}, match.pathname)] : [];
	});
}

const NO_CRUMBS: BreadcrumbItem[] = [];

/** The trail of the closest {@link HubBreadcrumbsProvider}. */
export const TrailContext = createContext<BreadcrumbItem[]>(NO_CRUMBS);

export interface HubBreadcrumbsProviderProps {
	/** Matches of your router for the current location. */
	matches: readonly HubBreadcrumbMatch[];
	/** Everything whose breadcrumbs show this trail. */
	children?: ReactNode;
}

/** Gives the trail of the current route to the breadcrumbs inside it that have no `items`. */
export function HubBreadcrumbsProvider({ matches, children }: HubBreadcrumbsProviderProps) {
	const trail = useMemo(() => createHubBreadcrumbs(matches), [matches]);
	return <TrailContext.Provider value={trail}>{children}</TrailContext.Provider>;
}

/** Reads the trail. */
export interface HubBreadcrumbsApi {
	/** The crumbs of the current route. */
	readonly breadcrumbs: BreadcrumbItem[];
}

/**
 * The trail of the current route: built from the matches given or, without them, the one of the
 * closest `HubBreadcrumbsProvider`.
 *
 * ```tsx
 * const { breadcrumbs } = useHubBreadcrumbs(useMatches());
 * ```
 */
export function useHubBreadcrumbs(matches?: readonly HubBreadcrumbMatch[]): HubBreadcrumbsApi {
	const provided = useContext(TrailContext);
	const breadcrumbs = useMemo(() => (matches ? createHubBreadcrumbs(matches) : provided), [matches, provided]);
	return useMemo(() => ({ breadcrumbs }), [breadcrumbs]);
}
