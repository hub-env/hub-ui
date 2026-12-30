import { inject, Injectable } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { hideScrollbar, type ScrollbarReverter } from './scrollbar-core';

export type { ScrollbarReverter } from './scrollbar-core';

/**
 * Utility to handle the scrollbar.
 *
 * It allows to hide the scrollbar and compensate the lack of a vertical scrollbar
 * by adding an equivalent padding on the right of the body, and to revert this change.
 */
@Injectable({ providedIn: 'root' })
export class ScrollBar {
	private _document = inject(DOCUMENT);

	/**
	 * To be called to hide a potential vertical scrollbar:
	 * - if a scrollbar is there and has a width greater than 0, adds some compensation
	 * padding to the body to keep the same layout as when the scrollbar is there
	 * - adds overflow: hidden
	 *
	 * @return a callback used to revert the change
	 */
	hide(): ScrollbarReverter {
		return hideScrollbar(this._document);
	}
}
