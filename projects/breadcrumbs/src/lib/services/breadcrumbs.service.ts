import { inject, Injectable, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { BreadcrumbItem } from '../models/breadcrumb-item';
import { toBreadcrumbItem } from '../models/breadcrumb-trail';

@Injectable({
	providedIn: 'root'
})
export class HubBreadcrumbsService {
	#router = inject(Router);
	#activatedRoute = inject(ActivatedRoute);

	/** The trail as a stream, for consumers already composing with rxjs. */
	breadcrumbs$ = this.#router.events.pipe(
		filter((event) => event instanceof NavigationEnd),
		startWith(undefined),
		map(() => this.createBreadcrumbs(this.#activatedRoute.root))
	);

	/**
	 * The trail as a signal, and the surface the component reads. Published here
	 * rather than left to each consumer, because a stream that only ever carries
	 * the current trail is one every caller was wrapping in the same `toSignal`
	 * — the component included. Wrapped once, subscribed once.
	 */
	readonly breadcrumbs: Signal<BreadcrumbItem[]> = toSignal(this.breadcrumbs$, { initialValue: [] as BreadcrumbItem[] });

	private createBreadcrumbs(route: ActivatedRoute, url: string = '', breadcrumbs: BreadcrumbItem[] = []): BreadcrumbItem[] {
		const children: ActivatedRoute[] = route.children;

		if (children.length === 0) {
			return breadcrumbs;
		}

		for (const child of children) {
			// A route is recognised before it is activated, and carries `_futureSnapshot`
			// in between while `snapshot` is still unset. `breadcrumbs$` opens with
			// `startWith(undefined)`, so a shell that draws its breadcrumb on the first
			// paint walks the tree inside that window — and reading `.url` there threw,
			// out of a subscription that draws the whole page header, taking the header
			// with it. There is nothing to name yet either: a route with no snapshot has
			// no segments and no resolved data, so it is skipped rather than guessed at.
			if (!child.snapshot) {
				continue;
			}

			const routeSegments = child.snapshot.url;

			// URL of this level
			const routeURL: string = routeSegments.map((segment) => segment.path).join('/');

			const nextUrl = routeURL ? `${url}/${routeURL}` : url;

			// Only the routes declaring their own breadcrumb become a crumb
			const hasBreadcrumbData = this.hasOwnBreadcrumbData(child);

			if (hasBreadcrumbData) {
				const data = child.snapshot.data;
				breadcrumbs.push(toBreadcrumbItem(data['breadcrumb'], data, nextUrl));
			}

			return this.createBreadcrumbs(child, nextUrl, breadcrumbs);
		}

		return breadcrumbs;
	}

	private hasOwnBreadcrumbData(route: ActivatedRoute): boolean {
		const routeConfig = route.routeConfig;
		return !!(routeConfig && routeConfig.data && routeConfig.data['breadcrumb']);
	}
}
