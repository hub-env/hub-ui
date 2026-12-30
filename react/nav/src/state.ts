import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useHubTranslation } from 'react-hub-ui-utils';
import type { HubNavConfig, HubNavVerticalExpandMode } from '../../../projects/nav/src/models/nav-config.model';
import type { HubNavLabels } from '../../../projects/nav/src/models/nav-labels.model';
import type { HubNavPanelState } from '../../../projects/nav/src/models/nav-panel-state.model';
import type { HubNavItemIconContext } from '../../../projects/nav/src/models/nav-template-context.model';
import {
	NAV_STATE_INITIAL_CONFIG,
	NavStateCore,
	type NavCell,
	type NavStateCells
} from '../../../projects/nav/src/services/nav-state-core';

/** Cells that tell their listeners when a value changes. */
function createCells() {
	const listeners = new Set<() => void>();
	let version = 0;
	let silent = false;
	const cell = <T>(initial: T): NavCell<T> => {
		let value = initial;
		const read = (() => value) as NavCell<T>;
		read.set = (next) => {
			if (Object.is(next, value)) return;
			value = next;
			if (silent) return;
			version++;
			[...listeners].forEach((listener) => listener());
		};
		return read;
	};
	const cells: NavStateCells = {
		config: cell(NAV_STATE_INITIAL_CONFIG),
		openDropdowns: cell(new Set<string>()),
		mobileOpen: cell<boolean>(false),
		collapsed: cell<boolean>(false),
		rail: cell<boolean>(false),
		panelStack: cell<HubNavPanelState[]>([])
	};

	return {
		cells,
		subscribe: (listener: () => void) => {
			listeners.add(listener);
			return () => void listeners.delete(listener);
		},
		version: () => version,
		silently: (work: () => void) => {
			silent = true;
			try {
				work();
			} finally {
				silent = false;
			}
		}
	};
}

/**
 * State of one nav: configuration, open dropdowns, mobile menu, panel stack and active entry.
 * Create one with {@link createHubNavState}; `HubNav` makes its own.
 */
export class HubNavStateStore extends NavStateCore {
	readonly #store: ReturnType<typeof createCells>;
	#activeSource: () => string | null = () => null;
	#iconSource: () => ((context: HubNavItemIconContext) => ReactNode) | null = () => null;

	/** @internal Reads the shared dictionary of the closest translation provider. */
	translate: (key: string) => unknown = () => undefined;

	constructor() {
		const store = createCells();
		super(store.cells, () => this.#activeSource());
		this.#store = store;
	}

	/** @internal Lets React watch the state. */
	readonly subscribe = (listener: () => void): (() => void) => this.#store.subscribe(listener);

	/** @internal */
	readonly snapshot = (): number => this.#store.version();

	/** @internal Writes while React paints, when whoever reads the state is painted right after. */
	readonly silently = (work: () => void): void => this.#store.silently(work);

	/** Names where the entry marked by the application is read from. */
	bindActiveItemId(source: () => string | null): void {
		this.#activeSource = source;
	}

	/** Names where the icon renderer of the entries is read from. */
	bindIconTemplate(source: () => ((context: HubNavItemIconContext) => ReactNode) | null): void {
		this.#iconSource = source;
	}

	/** Resolved configuration. */
	get config(): HubNavConfig {
		return this.#store.cells.config();
	}

	/** Whether the mobile panel is open. */
	get mobileOpen(): boolean {
		return this.#store.cells.mobileOpen();
	}

	/** Whether the viewport is below the collapse breakpoint. */
	get collapsed(): boolean {
		return this.#store.cells.collapsed();
	}

	/** Whether the application asked for the icon rail. */
	get rail(): boolean {
		return this.#store.cells.rail();
	}

	/** Entry marked by the application, or `null` while the URL decides. */
	get activeItemId(): string | null {
		return this.#activeSource();
	}

	/** Renderer of the icons, or `null` when the icon class is drawn. */
	get iconTemplate(): ((context: HubNavItemIconContext) => ReactNode) | null {
		return this.#iconSource();
	}

	/** Whether the icon rail is in effect: desktop and vertical only. */
	get railActive(): boolean {
		return this.computeRailActive();
	}

	/** Accessible labels of the built-in controls. */
	get labels(): HubNavLabels {
		return this.resolveLabels(this.translate);
	}

	/** Open panels, outermost first. */
	get panelStack(): HubNavPanelState[] {
		return this.#store.cells.panelStack();
	}

	/** Number of open panels. */
	get panelCount(): number {
		return this.panelStack.length;
	}

	/** Orientation of the nav. */
	get orientation(): HubNavConfig['orientation'] {
		return this.config.orientation;
	}

	/** Whether one mark travels between the entries. */
	get activeIndicator(): boolean {
		return this.config.activeIndicator ?? false;
	}

	/** How a replaced URL reaches the active mark. */
	get followReplacedUrls(): boolean | number {
		return this.config.followReplacedUrls ?? true;
	}

	/** Quiet period a stream of replaced URLs must clear, or 0 to follow each one. */
	get replacedUrlSettleMs(): number {
		return this.computeReplacedUrlSettleMs();
	}

	/** How vertical entries expand. */
	get verticalExpandMode(): HubNavVerticalExpandMode {
		return this.config.verticalExpandMode;
	}

	/** What opens a dropdown; the rail always asks for a click. */
	get dropdownTrigger(): HubNavConfig['dropdownTrigger'] {
		return this.computeDropdownTrigger();
	}

	/** Accessible label of the control that opens the section of an entry. */
	toggleSectionLabel(itemLabel: string): string {
		return this.labels.toggleSection.replace('{label}', itemLabel);
	}
}

/** Creates the state of a nav outside `HubNav`, for components used on their own. */
export const createHubNavState = (): HubNavStateStore => new HubNavStateStore();

/** State of the closest nav. Provide one to use its parts on their own. */
export const HubNavStateContext = createContext<HubNavStateStore | null>(null);

/**
 * The state of the closest nav, or one of its own outside any. The component follows its changes.
 */
export function useHubNavState(): HubNavStateStore {
	const provided = useContext(HubNavStateContext);
	const [own] = useState(() => (provided ? null : createHubNavState()));
	const state = provided ?? own!;
	state.translate = useHubTranslation().getTranslation;
	useSyncExternalStore(state.subscribe, state.snapshot, state.snapshot);
	return state;
}
