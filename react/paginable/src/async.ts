import { isHubSubscribable, type HubSubscribable, type HubSubscription } from 'react-hub-ui-utils';

/** A text that may arrive later: as it is, from a promise or from anything with `subscribe`. */
export type HubPaginableText = string | Promise<string> | HubSubscribable<string>;

/**
 * Follows several values that may arrive over time and tells all of them together, from the moment
 * the last one has answered and again with each change. Plain values answer at once.
 *
 * @returns Stops following them.
 */
export function watchAll(sources: ReadonlyArray<unknown>, next: (values: any[]) => void): () => void {
	const values: any[] = new Array(sources.length);
	const answered = new Set<number>();
	const subscriptions: HubSubscription[] = [];
	let listening = true;
	let ready = false;
	const receive = (index: number) => (value: unknown) => {
		values[index] = value;
		answered.add(index);
		if (listening && ready && answered.size === sources.length) next([...values]);
	};
	sources.forEach((source, index) => {
		if (isHubSubscribable(source)) subscriptions.push(source.subscribe(receive(index)));
		else if (source instanceof Promise) source.then(receive(index), () => undefined);
		else receive(index)(source);
	});
	ready = true;
	if (answered.size === sources.length) next([...values]);
	return () => {
		listening = false;
		subscriptions.forEach((subscription) => subscription.unsubscribe());
	};
}
