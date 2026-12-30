import { ModalDismissReasons } from './modal-dismiss-reasons';
import type { ModalStackRef } from './modal-stack-core';

/** History-state key that marks an entry pushed by a dialog, as opposed to one the router pushed. */
const BACK_ENTRY_KEY = 'hubModalBackEntry';

/**
 * Gives each dialog its own history entry, so Back closes it instead of the page under it.
 *
 * The entry keeps the current URL, so neither a router nor the navigation watcher reacts. A single
 * `popstate` listener serves the whole stack: one per dialog breaks when listeners come and go
 * in the middle of a dispatch.
 */
export class ModalBackStack<Ref extends ModalStackRef> {
	private readonly _refs: Ref[] = [];
	/** Pops caused by our own `history.back()`, which must not be read as the reader's. */
	private _ownPops = 0;
	private _listening = false;

	constructor(private readonly _window: Window) {}

	/** Pushes the entry of a dialog and takes it back when its result is settled. */
	track(ref: Ref): void {
		if (!this._listening) {
			this._listening = true;
			this._window.addEventListener('popstate', this._onPopState);
		}

		this._refs.push(ref);
		this._pushEntry();

		ref.result.then(
			() => this._release(ref, false),
			(reason) => this._release(ref, reason === ModalDismissReasons.NAVIGATION)
		);
	}

	/** Removes the listener. */
	destroy(): void {
		this._window.removeEventListener('popstate', this._onPopState);
		this._listening = false;
	}

	private readonly _onPopState = () => {
		if (this._ownPops > 0) {
			this._ownPops--;
			return;
		}
		const top = this._refs.at(-1);
		if (!top) {
			return;
		}
		this._pushEntry();
		top.dismiss(ModalDismissReasons.ESC);
	};

	/**
	 * Pushes the dialog's entry with the same state plus a marker, so releasing it can tell later
	 * whether the entry under the reader is still one of ours or the router has moved past it.
	 */
	private _pushEntry(): void {
		const state = this._window.history.state;
		this._window.history.pushState({ ...(state && typeof state === 'object' ? state : {}), [BACK_ENTRY_KEY]: true }, '');
	}

	private _release(ref: Ref, byNavigation: boolean): void {
		const index = this._refs.indexOf(ref);
		if (index < 0) {
			return;
		}
		this._refs.splice(index, 1);
		// A page change leaves the entry behind: going back now would undo it. The same goes for a
		// dialog closed by a guard after the router already pushed the next page: the current entry
		// is no longer ours, so there is nothing to pop.
		if (!byNavigation && this._window.history.state?.[BACK_ENTRY_KEY]) {
			this._ownPops++;
			this._window.history.back();
		}
	}
}
