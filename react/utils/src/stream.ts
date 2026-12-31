/** What a subscription hands back: the way to end it. */
export interface HubSubscription {
	/** Stops the calls. Calling it again does nothing. */
	unsubscribe(): void;
}

/**
 * Anything that can be subscribed to. An Observable of rxjs is one, and so are most stores, so the
 * packages accept them without depending on any library.
 */
export interface HubSubscribable<T> {
	/** Calls `next` with every value until the subscription ends. */
	subscribe(next: (value: T) => void): HubSubscription;
}

/** What the packages return when something happens over time: values, and perhaps an end. */
export interface HubStream<T> extends HubSubscribable<T> {
	/** Calls `next` with every value, and `complete` once when there will be no more. */
	subscribe(next?: (value: T) => void, complete?: () => void): HubSubscription;
}

interface Listener<T> {
	next?: (value: T) => void;
	complete?: () => void;
}

const nothing: HubSubscription = { unsubscribe: () => undefined };

/* Marks the streams that are not a `HubEmitter`, for `hubIsObservable` to know them. */
const STREAM = Symbol.for('hub-ui.stream');

/** A {@link HubStream} together with the way to feed it. */
export class HubEmitter<T> implements HubStream<T> {
	#listeners = new Set<Listener<T>>();
	#closed = false;

	/** Whether the stream has ended. */
	get closed(): boolean {
		return this.#closed;
	}

	/** Hands a value to whoever is listening now. */
	next(value: T): void {
		if (!this.#closed) [...this.#listeners].forEach((listener) => listener.next?.(value));
	}

	/** Ends the stream. Who subscribes later only hears that it is over. */
	complete(): void {
		if (this.#closed) return;
		this.#closed = true;
		const listeners = [...this.#listeners];
		this.#listeners.clear();
		listeners.forEach((listener) => listener.complete?.());
	}

	subscribe(next?: (value: T) => void, complete?: () => void): HubSubscription {
		if (this.#closed) {
			complete?.();
			return nothing;
		}
		const listener = { next, complete };
		this.#listeners.add(listener);
		return { unsubscribe: () => void this.#listeners.delete(listener) };
	}

	/** The same stream without the methods that feed it, for handing out. */
	asStream(): HubStream<T> {
		const stream = { [STREAM]: true, subscribe: this.subscribe.bind(this) };
		return stream;
	}
}

/** A stream that already has its value: it gives it to each subscriber and ends. */
export function hubStreamOf<T>(value: T): HubStream<T> {
	const stream: HubStream<T> & { [STREAM]: true } = {
		[STREAM]: true,
		subscribe: (next, complete) => {
			next?.(value);
			complete?.();
			return nothing;
		}
	};
	return stream;
}

/** Tells whether a value can be subscribed to. */
export function isHubSubscribable<T>(value: unknown): value is HubSubscribable<T> {
	return typeof (value as HubSubscribable<T> | null | undefined)?.subscribe === 'function';
}
