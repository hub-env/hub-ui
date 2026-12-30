/** What the pieces of the bench share: the view being created, the pending effects and the injector. */
import type { Watch } from '@angular/core/primitives/signals';

export interface View {
	/** Finds what `viewChild` asks for: a class, or the name of a reference. */
	query(token: any, read?: any): any[];
	/** Says that somebody reads the results, so they have to be there before the test goes on. */
	watchQueries(): void;
	afterRender(work: () => void): void;
}

const views: View[] = [];
export const currentView = (): View => {
	const view = views.at(-1);
	if (!view) throw new Error('This only works while a component is being created');
	return view;
};
export function withView<T>(view: View, work: () => T): T {
	views.push(view);
	try {
		return work();
	} finally {
		views.pop();
	}
}

export const pendingWatches = new Set<Watch>();
/** Runs the effects whose signals have changed. */
export function runEffects(): boolean {
	const ready = [...pendingWatches];
	pendingWatches.clear();
	ready.forEach((watch) => watch.run());
	return ready.length > 0;
}

type Lookup = (token: any, options?: { optional?: boolean }) => any;
let lookup: Lookup = () => undefined;
export const setInjector = (next: Lookup): void => void (lookup = next);
export const injectFrom: Lookup = (token, options) => lookup(token, options);
