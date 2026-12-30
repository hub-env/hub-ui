import {
	createContext,
	Fragment,
	useCallback,
	useContext,
	useEffect,
	useState,
	useSyncExternalStore,
	type ReactNode
} from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';

interface Entry {
	readonly id: number;
	readonly container: Element | DocumentFragment;
	readonly content: ReactNode;
}

/** Something painted by a {@link HubOutlet}. */
export interface HubOutletEntry {
	/** Replaces what is painted, keeping the state of what stays. */
	update(content: ReactNode): void;
	/** Takes it away. */
	close(): void;
}

/**
 * Paints content that nobody wrote in a tree: a dialog opened from a service, a toast, a menu that
 * hangs from the body. React needs a tree to paint in, and this is the one they share.
 */
export class HubOutlet {
	#entries: readonly Entry[] = [];
	#listeners = new Set<() => void>();
	#nextId = 0;

	/** @internal Lets React watch what has to be painted. */
	readonly subscribe = (listener: () => void): (() => void) => {
		this.#listeners.add(listener);
		return () => void this.#listeners.delete(listener);
	};

	/** @internal */
	readonly entries = (): readonly Entry[] => this.#entries;

	/** Paints content inside an element of the page, wherever it is. */
	open(content: ReactNode, container: Element | DocumentFragment): HubOutletEntry {
		const id = this.#nextId++;
		this.#set([...this.#entries, { id, container, content }]);
		return {
			update: (next) => this.#set(this.#entries.map((entry) => (entry.id === id ? { ...entry, content: next } : entry))),
			close: () => {
				if (this.#entries.some((entry) => entry.id === id)) this.#set(this.#entries.filter((entry) => entry.id !== id));
			}
		};
	}

	#set(entries: readonly Entry[]): void {
		this.#entries = entries;
		[...this.#listeners].forEach((listener) => listener());
	}
}

function OutletPortals({ outlet }: { outlet: HubOutlet }) {
	const entries = useSyncExternalStore(outlet.subscribe, outlet.entries, outlet.entries);
	return entries.map(({ id, container, content }) => (
		<Fragment key={id}>{createPortal(content, container as Element)}</Fragment>
	));
}

const OutletContext = createContext<HubOutlet | null>(null);

/* The outlets of the page, the last one first in line, and one with a tree of its own for when there is none. */
const mounted: HubOutlet[] = [];
let fallback: HubOutlet | null = null;

/**
 * The outlet to use where there is no component to ask: the last {@link HubOutletProvider} of the
 * page or, without any, one in a separate tree, whose content cannot read the contexts of yours.
 */
export function hubOutlet(): HubOutlet {
	const last = mounted.at(-1);
	if (last) return last;
	if (!fallback) {
		fallback = new HubOutlet();
		createRoot(document.createElement('div')).render(<OutletPortals outlet={fallback} />);
	}
	return fallback;
}

/**
 * Gives what the services open (dialogs, toasts, menus…) a place in your tree, so it can read your
 * contexts. Put it inside your other providers, around the application.
 *
 * It is optional: without it they open all the same, in a tree of their own.
 */
export function HubOutletProvider({ children }: { /** Your application. */ children?: ReactNode }) {
	const [outlet] = useState(() => new HubOutlet());
	useEffect(() => {
		mounted.push(outlet);
		return () => void mounted.splice(mounted.indexOf(outlet), 1);
	}, [outlet]);
	return (
		<OutletContext.Provider value={outlet}>
			{children}
			<OutletPortals outlet={outlet} />
		</OutletContext.Provider>
	);
}

/** The outlet of the closest {@link HubOutletProvider}, or a function that finds one when it is needed. */
export function useHubOutlet(): () => HubOutlet {
	const outlet = useContext(OutletContext);
	return useCallback(() => outlet ?? hubOutlet(), [outlet]);
}
