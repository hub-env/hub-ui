import { urlMatchesPanel } from '../../../projects/panels/src/lib/utils/panel-route';
import { fromPanelSelection, toPanelSelection } from '../../../projects/panels/src/lib/utils/panel-selection';
import { readByPath } from '../../../projects/panels/src/lib/utils/read-by-path';
import { closestEnabledIndex, neighbourIndex } from '../../../projects/panels/src/lib/utils/roving-index';
import { panelAnchor, showPanelIn } from './dom';
import { panelAddress } from './location';
import type { HubPanelHandle, HubPanelProps } from './panel';
import type { PanelChangeEvent } from './types';

/** What a panel tells its container about itself. */
export interface PanelRecord {
	readonly key: number;
	element: HTMLElement;
	props: HubPanelProps;
	id: string;
	active: boolean;
	setActive: (active: boolean) => void;
	navigate: () => void;
	handle: HubPanelHandle;
	/** State last requested from a panel whose `active` prop disagrees with the value. */
	asked?: boolean;
}

/** The settings of a container that its behaviour depends on. */
export interface PanelsSettings {
	accordion: boolean;
	multiple: boolean;
	/** `multiple`, or the card view, where every panel stays visible. */
	allowsMultiple: boolean;
	disabled: boolean;
	controlled: boolean;
	bindValue?: string;
	compareWith: (a: unknown, b: unknown) => boolean;
	onPanelChange?: (event: PanelChangeEvent) => void;
	onValueChange?: (value: unknown) => void;
	headerAt: (index: number) => HTMLElement | undefined;
}

/** The panels of one container and everything that changes which of them are active. */
export class PanelsController {
	settings!: PanelsSettings;
	/** Last value of the form, or `null` when the container is not bound to one. */
	formValue: unknown[] | null = null;
	/** Set by the container once it has made its first pass over the panels. */
	mounted = false;
	/** Panel whose header takes the focus once the container has drawn a removal. */
	focusNext?: PanelRecord;

	readonly #records: PanelRecord[] = [];
	readonly #removed = new Set<PanelRecord>();
	#syncing = false;

	constructor(readonly changed: () => void) {}

	/** Panels the container presents, in the order they were written. */
	panels(): PanelRecord[] {
		return this.#records.filter((record) => !this.#removed.has(record));
	}

	/** Panels taken away by the user, which stay mounted and out of the page. */
	removed(): Iterable<PanelRecord> {
		return this.#removed;
	}

	find(handle: HubPanelHandle): PanelRecord | undefined {
		return this.#records.find((record) => record.handle === handle);
	}

	activePanel(): PanelRecord | undefined {
		return this.panels().find((record) => record.active);
	}

	/** Puts the panels in the order of the page and draws the container again. */
	refresh(): void {
		this.#records.sort((a, b) =>
			panelAnchor(a.element).compareDocumentPosition(panelAnchor(b.element)) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
		);
		this.changed();
	}

	add(record: PanelRecord): void {
		this.#records.push(record);
		this.refresh();
		this.#scheduleSync();
	}

	drop(record: PanelRecord): void {
		const index = this.#records.indexOf(record);
		if (index === -1) return;
		this.#records.splice(index, 1);
		const wasRemoved = this.#removed.delete(record);
		this.changed();
		// Deferred: an effect that runs twice adds the same panel back at once.
		queueMicrotask(() => {
			if (wasRemoved || !this.mounted || !record.active || this.#records.includes(record)) return;
			record.setActive(false);
			this.#emitValue();
		});
		this.#scheduleSync();
	}

	remove(record: PanelRecord, { reselect = true, emit = true, track = true } = {}): void {
		const panels = this.panels();
		const index = panels.indexOf(record);
		if (index === -1) return;
		if (reselect && record.active && !this.settings.accordion) {
			const closest = closestEnabledIndex(panels.length, (at) => !panels[at].props.disabled, index);
			panels[closest]?.setActive(true);
		}
		if (emit) record.props.onRemoved?.(record.handle);
		if (track) this.#removed.add(record);
		showPanelIn(record.element, null);
		if (record.active) {
			record.setActive(false);
			this.#emitValue();
		}
		this.changed();
		this.#scheduleSync();
	}

	/** Removes a panel on behalf of the user, leaving the focus to move to its neighbour. */
	removeAndRefocus(record: PanelRecord): void {
		const panels = this.panels();
		const index = panels.indexOf(record);
		if (index === -1) return;
		this.focusNext = panels[neighbourIndex(panels.length, (at) => !panels[at].props.disabled, index)];
		this.remove(record);
	}

	/** Leaves the first active panel as the only one, once the view stops showing several. */
	keepOne(): void {
		const extra = this.panels()
			.filter((record) => record.active)
			.slice(1);
		if (extra.length) {
			for (const record of extra) record.setActive(false);
			this.#emitValue();
		}
		this.ensureActive();
	}

	/** Activation from the strip: an active panel only closes under `multiple`. */
	select(record: PanelRecord): void {
		if (record.props.disabled || this.settings.disabled) return;
		if (this.settings.allowsMultiple) {
			if (record.active) record.setActive(false);
			else {
				record.setActive(true);
				record.navigate();
				this.settings.onPanelChange?.({ prev: undefined, current: record.handle });
			}
		} else {
			if (record.active) return;
			const previous = this.activePanel();
			// Closed first, so the value reported below holds the new panel alone.
			previous?.setActive(false);
			record.setActive(true);
			record.navigate();
			this.settings.onPanelChange?.({ prev: previous?.handle, current: record.handle });
		}
		this.#emitValue();
	}

	/** Activation from an accordion header. */
	toggle(record: PanelRecord): void {
		if (record.props.disabled || this.settings.disabled) return;
		if (record.active) record.setActive(false);
		else {
			const previous = this.settings.allowsMultiple ? undefined : this.activePanel();
			record.setActive(true);
			this.settings.onPanelChange?.({ prev: previous?.handle, current: record.handle });
		}
		this.#emitValue();
	}

	/** Activates the routed panel of the current address. */
	activateFromAddress(): void {
		if (this.settings.accordion) return;
		for (const record of this.panels()) {
			const { routerLink, pathMatch = 'route', queryParams } = record.props;
			if (!routerLink || !urlMatchesPanel(panelAddress(window.location), pathMatch, routerLink, queryParams)) continue;
			record.setActive(true);
			break;
		}
	}

	/** Takes a value that comes from the form and activates the panels it names. */
	write(value: unknown): void {
		this.formValue = toPanelSelection(value, this.settings.multiple);
		this.applyValue();
	}

	applyValue(): void {
		const selected = this.formValue;
		if (selected === null) return;
		const panels = this.panels();
		/* A disabled panel closes itself again, so asking it to open on every render would never end. */
		const named = panels.filter((record) => {
			const own = this.#valueOf(record);
			return !record.props.disabled && selected.some((value) => this.settings.compareWith(value, own));
		});
		/* Where one panel may be open, two with the same value would close each other forever. */
		const open = this.settings.allowsMultiple ? named : named.slice(0, 1);
		for (const record of panels) {
			const next = open.includes(record);
			if (record.props.active === undefined || record.props.active === next) record.asked = undefined;
			/* A panel controlled by its own `active` prop is asked once: its owner may say no. */
			else if (record.asked === next) continue;
			else record.asked = next;
			record.setActive(next);
		}
	}

	/** Values of the active panels, mapped with `bindValue`: what the form holds. */
	values(): unknown[] {
		return this.panels()
			.filter((record) => record.active)
			.map((record) => this.#valueOf(record));
	}

	/** Activates the first enabled panel of a strip that has none, unless the form or the URL rule. */
	ensureActive(): void {
		if (this.settings.accordion || this.settings.allowsMultiple || this.formValue !== null) return;
		const panels = this.panels();
		if (panels.some((record) => record.active || record.props.routerLink)) return;
		panels.find((record) => !record.props.disabled)?.setActive(true);
	}

	#valueOf(record: PanelRecord): unknown {
		const value = record.props.value !== undefined ? record.props.value : record.id;
		return this.settings.bindValue ? readByPath(value, this.settings.bindValue) : value;
	}

	#emitValue(): void {
		const values = this.values();
		if (this.formValue !== null && !this.settings.controlled) this.formValue = values;
		this.settings.onValueChange?.(fromPanelSelection(values, this.settings.multiple, this.settings.compareWith));
	}

	#scheduleSync(): void {
		if (this.#syncing || !this.mounted) return;
		this.#syncing = true;
		queueMicrotask(() => {
			this.#syncing = false;
			if (!this.mounted) return;
			this.applyValue();
			this.ensureActive();
			this.changed();
		});
	}
}
